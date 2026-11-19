'use server';

// AccionesCarga (tesis 10.8.1 §3): listarDispositivos, vincularMedidor,
// abrirSesionDeCarga, cerrarSesionDeCarga, obtenerConsumo, cambiarEstadoCarga,
// consultarEstadisticas. En este paso: listarDispositivos y vincularMedidor (UC-T1).

import db from '@/utils/db';
import {
  getUserDevices,
  getDeviceStatus,
  getEnergyStats,
  sendCommand,
  getEnergyHistory,
} from '@/utils/tuya';
import { avisarPropietario } from '@/utils/email';
import { calcularEnergia } from '@/utils/energia';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { obtenerUsuarioAutenticado, renderError } from './helpers';

// Tipo de retorno "Dispositivo" de la tesis: deviceId, nombre, enLinea, yaVinculado.
export const listarDispositivos = async () => {
  const user = await obtenerUsuarioAutenticado();

  const perfil = await db.usuario.findUnique({
    where: { clerkId: user.id },
    select: { tuyaUid: true },
  });

  if (!perfil?.tuyaUid) {
    return { tuyaUid: null, dispositivos: [], error: null };
  }

  try {
    const dispositivos = await getUserDevices(perfil.tuyaUid);
    const vinculados = await db.medidor.findMany({
      select: { tuyaDeviceId: true },
    });
    const idsVinculados = new Set(vinculados.map((m) => m.tuyaDeviceId));

    return {
      tuyaUid: perfil.tuyaUid,
      error: null,
      dispositivos: dispositivos
        .filter((d) => d.categoria === 'cz') // solo enchufes/medidores de energía
        .map((d) => ({
          deviceId: d.device_id,
          nombre: d.nombre,
          enLinea: d.online,
          yaVinculado: idsVinculados.has(d.device_id),
        })),
    };
  } catch (error) {
    console.log('Error al listar dispositivos Tuya:', error);
    return {
      tuyaUid: perfil.tuyaUid,
      dispositivos: [],
      error: 'No se pudo consultar Tuya. Revisá las credenciales o probá más tarde.',
    };
  }
};

// UC-T1: verificar que el dispositivo esté en línea, leer la energía acumulada
// y guardar la vinculación (controles del diagrama R-UCT1).
export const vincularMedidor = async (prevState: {
  garajeId: string;
  deviceId: string;
}): Promise<{ message: string }> => {
  const { garajeId, deviceId } = prevState;
  const user = await obtenerUsuarioAutenticado();

  try {
    const garaje = await db.garaje.findUnique({
      where: { id: garajeId, propietarioId: user.id },
      select: { id: true, medidor: { select: { id: true } } },
    });
    if (!garaje) throw new Error('El garaje no existe o no es tuyo');
    if (garaje.medidor) {
      return { message: 'Este garaje ya tiene un medidor vinculado' };
    }

    const perfil = await db.usuario.findUnique({
      where: { clerkId: user.id },
      select: { tuyaUid: true },
    });
    if (!perfil?.tuyaUid) throw new Error('Tu cuenta Smart Life no está vinculada');

    // El dispositivo tiene que pertenecer a TU cuenta y estar en línea (RF-34)
    const dispositivos = await getUserDevices(perfil.tuyaUid);
    const dispositivo = dispositivos.find((d) => d.device_id === deviceId);
    if (!dispositivo) throw new Error('El dispositivo no pertenece a tu cuenta Smart Life');
    if (!dispositivo.online) {
      return { message: 'El medidor está fuera de línea: conectalo y volvé a intentar' };
    }

    // Leer la energía acumulada y detectar si acepta encendido/apagado
    const energia = await getEnergyStats(deviceId);
    const estado = await getDeviceStatus(deviceId);

    await db.medidor.create({
      data: {
        garajeId,
        tuyaDeviceId: deviceId,
        nombre: dispositivo.nombre,
        enLinea: true,
        soportaComando: estado.encendido !== undefined,
        ultimaLecturaKwh: energia.total,
        fechaUltimaLectura: new Date(),
      },
    });
  } catch (error) {
    return renderError(error);
  }
  revalidatePath('/mis-garajes');
  redirect('/mis-garajes');
};

// Regla "vigente(ciudad, fecha)" de TarifaCiudad (tesis 10.8.1 §1):
// la ultima tarifa cuya vigencia empezo antes de la fecha. Lectura publica.
export const obtenerTarifaVigente = async (ciudad: string) => {
  return db.tarifaCiudad.findFirst({
    where: { ciudad, vigenteDesde: { lte: new Date() } },
    orderBy: { vigenteDesde: 'desc' },
  });
};

// UC-T2: abrir la sesion de carga al hacer check-in.
// Lectura inicial con 3 reintentos y espera creciente; si Tuya no responde,
// la sesion queda PENDIENTE_LECTURA, se avisa al propietario y la estadia sigue.
export const abrirSesionDeCarga = async ({
  reservaId,
  ciudad,
  medidor,
  propietarioEmail,
  conductorClerkId,
}: {
  reservaId: string;
  ciudad: string;
  medidor: { id: string; tuyaDeviceId: string; soportaComando: boolean };
  propietarioEmail: string;
  conductorClerkId: string;
}) => {
  const tarifa = await obtenerTarifaVigente(ciudad);

  // Lectura acumulada inicial: 3 intentos, esperando 1 s y 2 s entre medio
  let lecturaInicial: number | null = null;
  for (let intento = 1; intento <= 3; intento++) {
    try {
      const energia = await getEnergyStats(medidor.tuyaDeviceId);
      lecturaInicial = energia.total;
      break;
    } catch (error) {
      console.log(`Lectura inicial: intento ${intento} de 3 fallido`);
      if (intento < 3) {
        await new Promise((resolver) => setTimeout(resolver, intento * 1000));
      }
    }
  }

  await db.sesionDeCarga.create({
    data: {
      reservaId,
      tarifaId: tarifa?.id ?? null,
      lecturaInicialKwh: lecturaInicial,
      estado: lecturaInicial === null ? 'PENDIENTE_LECTURA' : 'ABIERTA',
    },
  });

  if (lecturaInicial === null) {
    await avisarPropietario({
      para: propietarioEmail,
      mensaje: `No pudimos leer el medidor al iniciar la reserva ${reservaId}. Vamos a reintentar en la proxima consulta.`,
    });
  }

  // UC-T2 4a: si el medidor acepta comandos, se enciende y queda auditado
  if (medidor.soportaComando) {
    let exitoso = false;
    try {
      await sendCommand(medidor.tuyaDeviceId, true);
      exitoso = true;
    } catch (error) {
      console.log('No se pudo encender el medidor en el check-in:', error);
    }
    await db.registroComando.create({
      data: {
        medidorId: medidor.id,
        reservaId,
        ejecutorId: conductorClerkId,
        accion: 'ENCENDER',
        forzado: false,
        exitoso,
      },
    });
  }
};

// UC-T3: consumo en tiempo real de la sesion abierta del conductor.
// Consulta a Tuya A DEMANDA (nunca polling) y guarda la ultima lectura.
export const obtenerConsumo = async (reservaId: string) => {
  const user = await obtenerUsuarioAutenticado();

  const sesion = await db.sesionDeCarga.findUnique({
    where: { reservaId },
    include: {
      tarifa: true,
      reserva: {
        select: {
          conductorId: true,
          garaje: {
            select: {
              medidor: { select: { id: true, tuyaDeviceId: true } },
            },
          },
        },
      },
    },
  });
  if (!sesion || sesion.reserva.conductorId !== user.id) {
    throw new Error('La sesión de carga no existe');
  }
  const medidor = sesion.reserva.garaje?.medidor;
  if (!medidor) throw new Error('El garaje no tiene medidor vinculado');

  let lecturaInicial =
    sesion.lecturaInicialKwh === null ? null : Number(sesion.lecturaInicialKwh);

  try {
    const energia = await getEnergyStats(medidor.tuyaDeviceId);
    const estado = await getDeviceStatus(medidor.tuyaDeviceId);

    // Flujo 3a de UC-T3: la lectura inicial quedo pendiente en el check-in,
    // se intenta ahora y la sesion pasa a ABIERTA.
    if (lecturaInicial === null) {
      lecturaInicial = energia.total;
      await db.sesionDeCarga.update({
        where: { id: sesion.id },
        data: { lecturaInicialKwh: energia.total, estado: 'ABIERTA' },
      });
    }

    // Postcondicion UC-T3: la ultima lectura queda guardada
    await db.medidor.update({
      where: { id: medidor.id },
      data: {
        ultimaLecturaKwh: energia.total,
        fechaUltimaLectura: new Date(),
        enLinea: true,
      },
    });

    const precioPorKwh = sesion.tarifa ? Number(sesion.tarifa.precioPorKwh) : 0;
    const margen = sesion.tarifa ? Number(sesion.tarifa.margen) : 0;
    const calculo = calcularEnergia({
      lecturaInicial,
      lecturaActual: energia.total,
      precioPorKwh,
      margen,
    });

    return {
      ok: true as const,
      ...calculo,
      lecturaInicial,
      lecturaActual: energia.total,
      potenciaW: estado.potencia_W,
      cargando: estado.potencia_W > 0,
      hora: new Date().toISOString(),
      hayTarifa: Boolean(sesion.tarifa),
    };
  } catch (error) {
    console.log('No se pudo consultar el consumo:', error);
    return { ok: false as const, pendiente: lecturaInicial === null };
  }
};

// UC-T5: encender / apagar el punto de carga durante la estadia.
// Todo comando queda auditado en RegistroComando, exitoso o no.
export const cambiarEstadoCarga = async (prevState: {
  reservaId: string;
  encender: boolean;
}): Promise<{ message: string }> => {
  const { reservaId, encender } = prevState;
  const user = await obtenerUsuarioAutenticado();

  try {
    const reserva = await db.reserva.findUnique({
      where: { id: reservaId, conductorId: user.id },
      select: {
        estado: true,
        garaje: {
          select: {
            medidor: {
              select: { id: true, tuyaDeviceId: true, soportaComando: true },
            },
          },
        },
      },
    });
    if (!reserva) throw new Error('La reserva no existe');
    if (reserva.estado !== 'EN_CURSO') {
      return { message: 'El comando solo está disponible con la estadía en curso' };
    }
    const medidor = reserva.garaje?.medidor;
    if (!medidor?.soportaComando) {
      return { message: 'Este medidor no acepta encendido remoto' };
    }

    let exitoso = false;
    try {
      await sendCommand(medidor.tuyaDeviceId, encender);
      exitoso = true;
    } catch (error) {
      console.log('El comando a Tuya falló:', error);
    }

    await db.registroComando.create({
      data: {
        medidorId: medidor.id,
        reservaId,
        ejecutorId: user.id,
        accion: encender ? 'ENCENDER' : 'APAGAR',
        forzado: false,
        exitoso,
      },
    });

    if (!exitoso) return { message: 'El medidor no respondió. Probá de nuevo.' };

    revalidatePath('/mis-cargas');
    return {
      message: encender ? 'Punto de carga encendido ⚡' : 'Punto de carga apagado',
    };
  } catch (error) {
    return renderError(error);
  }
};

// Lectura: las sesiones de carga del conductor (activas e historicas).
export const misCargas = async () => {
  const user = await obtenerUsuarioAutenticado();
  return db.sesionDeCarga.findMany({
    where: { reserva: { conductorId: user.id } },
    include: {
      tarifa: true,
      reserva: {
        select: {
          id: true,
          estado: true,
          fechaInicio: true,
          fechaFin: true,
          garaje: {
            select: {
              id: true,
              nombre: true,
              medidor: { select: { soportaComando: true } },
            },
          },
        },
      },
    },
    orderBy: { fechaInicio: 'desc' },
  });
};

// UC-T4: cerrar la sesion de carga en el check-out y liquidar la energia.
// La llama finalizarEstadia (no es una accion de formulario).
export const cerrarSesionDeCarga = async ({
  reservaId,
  medidor,
  propietarioEmail,
  conductorClerkId,
}: {
  reservaId: string;
  medidor: { id: string; tuyaDeviceId: string; soportaComando: boolean };
  propietarioEmail: string;
  conductorClerkId: string;
}): Promise<{ costoEnergia: number; pendiente: boolean }> => {
  const sesion = await db.sesionDeCarga.findUnique({
    where: { reservaId },
    include: { tarifa: true },
  });
  if (!sesion) return { costoEnergia: 0, pendiente: false };
  if (sesion.estado === 'CERRADA') {
    return { costoEnergia: Number(sesion.costoEnergia ?? 0), pendiente: false };
  }

  // Apagado automatico del punto de carga (UC-T4 6a), auditado como siempre
  if (medidor.soportaComando) {
    let exitoso = false;
    try {
      await sendCommand(medidor.tuyaDeviceId, false);
      exitoso = true;
    } catch (error) {
      console.log('El apagado automático falló:', error);
    }
    await db.registroComando.create({
      data: {
        medidorId: medidor.id,
        reservaId,
        ejecutorId: conductorClerkId,
        accion: 'APAGAR',
        forzado: false,
        exitoso,
      },
    });
  }

  // Lectura final con reintentos (mismo patron que en el check-in)
  let lecturaFinal: number | null = null;
  for (let intento = 1; intento <= 3; intento++) {
    try {
      const energia = await getEnergyStats(medidor.tuyaDeviceId);
      lecturaFinal = energia.total;
      break;
    } catch (error) {
      console.log(`Lectura final: intento ${intento} falló`, error);
      if (intento < 3) await new Promise((r) => setTimeout(r, intento * 1000));
    }
  }

  const lecturaInicial =
    sesion.lecturaInicialKwh === null ? null : Number(sesion.lecturaInicialKwh);

  // Flujo 1a de UC-T4: sin lectura no hay liquidacion. La sesion queda
  // PENDIENTE_LECTURA y el cobro espera a que el admin cargue la lectura.
  if (lecturaFinal === null || lecturaInicial === null) {
    await db.sesionDeCarga.update({
      where: { id: sesion.id },
      data: {
        estado: 'PENDIENTE_LECTURA',
        lecturaFinalKwh: lecturaFinal,
        fechaFin: new Date(),
      },
    });
    await avisarPropietario({
      para: propietarioEmail,
      mensaje: `No se pudo leer el medidor al cerrar la sesión de la reserva ${reservaId}. El cobro de energía queda pendiente de lectura.`,
    });
    return { costoEnergia: 0, pendiente: true };
  }

  // Tarifa CONGELADA al abrir la sesion (decision de la tesis): un cambio de
  // tarifa posterior no altera sesiones ya abiertas.
  const precioPorKwh = sesion.tarifa ? Number(sesion.tarifa.precioPorKwh) : 0;
  const margen = sesion.tarifa ? Number(sesion.tarifa.margen) : 0;
  const calculo = calcularEnergia({
    lecturaInicial,
    lecturaActual: lecturaFinal,
    precioPorKwh,
    margen,
  });

  // Se guarda TODO lo necesario para reconstruir el cobro (postcondicion UC-T4)
  await db.sesionDeCarga.update({
    where: { id: sesion.id },
    data: {
      lecturaFinalKwh: lecturaFinal,
      kwhConsumidos: calculo.kwh,
      tarifaAplicada: calculo.precioConMargen,
      margenAplicado: margen,
      costoEnergia: calculo.costo,
      fechaFin: new Date(),
      estado: 'CERRADA',
    },
  });

  return { costoEnergia: calculo.costo, pendiente: false };
};

// UC-T6: estadisticas del medidor de un garaje donde el conductor cargo.
// Se consulta a Tuya SOLO cuando el conductor presiona "Consultar".
export const consultarEstadisticas = async (garajeId: string) => {
  const user = await obtenerUsuarioAutenticado();

  // Privacidad: solo quien tuvo sesiones de carga en ese garaje ve su medidor
  const sesiones = await db.sesionDeCarga.count({
    where: { reserva: { conductorId: user.id, garajeId } },
  });
  if (sesiones === 0) {
    throw new Error('No tenés sesiones de carga en ese garaje');
  }

  const medidor = await db.medidor.findUnique({
    where: { garajeId },
    select: { tuyaDeviceId: true },
  });
  if (!medidor) throw new Error('El garaje no tiene medidor vinculado');

  try {
    const [stats, historial] = await Promise.all([
      getEnergyStats(medidor.tuyaDeviceId),
      getEnergyHistory(medidor.tuyaDeviceId),
    ]);
    return {
      ok: true as const,
      hoy: stats.hoy,
      mes: stats.mes,
      total: stats.total,
      porDia: historial.porDia,
      porMes: historial.porMes,
      hora: new Date().toISOString(),
    };
  } catch (error) {
    // 4a: Tuya no responde -> la pantalla conserva la lista de sesiones
    console.log('No se pudieron consultar las estadísticas:', error);
    return { ok: false as const };
  }
};
