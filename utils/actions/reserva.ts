'use server';

// AccionesReserva (tesis 10.8.1 §3): crearReserva, cancelarReserva, iniciarEstadia,
// finalizarEstadia, marcarNoPresentada, misReservas, reservasRecibidas, calcularTotal.
// Implementadas: crearReserva (UC-11), cancelarReserva (UC-12), misReservas,
// obtenerFechasOcupadas. (calcularTotal vive en utils/calculo.ts.)

import db from '@/utils/db';
import { esquemaReserva, validarConEsquema } from '@/utils/schemas';
import { calcularTotales } from '@/utils/calculo';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { obtenerUsuarioAutenticado, renderError } from './helpers';
import { generarNumeroContrato, generarPdfContrato } from '@/utils/contrato';
import { subirPdf } from '@/utils/supabase';
import { enviarContrato, enviarDetalleCobro } from '@/utils/email';
import { abrirSesionDeCarga, cerrarSesionDeCarga } from './carga';

export const crearReserva = async (
  prevState: any,
  formData: FormData
): Promise<{ message: string }> => {
  const user = await obtenerUsuarioAutenticado();
  try {
    const datos = Object.fromEntries(formData);
    const campos = validarConEsquema(esquemaReserva, datos);

    const garaje = await db.garaje.findUnique({
      where: { id: campos.garajeId },
      select: {
        precioPorDia: true,
        nombre: true,
        direccion: true,
        zona: true,
        ciudad: true,
        propietario: { select: { nombre: true, apellido: true } },
      },
    });
    if (!garaje) throw new Error('El garaje no existe');

    // Regla de la tesis: un conductor con un pago PENDIENTE no puede reservar
    const pagosPendientes = await db.pago.count({
      where: { estado: 'PENDIENTE', reserva: { conductorId: user.id } },
    });
    if (pagosPendientes > 0) {
      return {
        message:
          'Tenés un pago pendiente. Saldalo antes de hacer una reserva nueva.',
      };
    }

    // Solapamiento: dos rangos se pisan si inicioA <= finB y finA >= inicioB.
    const solapadas = await db.reserva.count({
      where: {
        garajeId: campos.garajeId,
        estado: { in: ['CONFIRMADA', 'EN_CURSO'] },
        fechaInicio: { lte: campos.fechaFin },
        fechaFin: { gte: campos.fechaInicio },
      },
    });
    if (solapadas > 0) {
      return { message: 'Esas fechas ya están reservadas. Elegí otro rango.' };
    }

    // El servidor recalcula SIEMPRE (nunca confiar en numeros del cliente)
    const totales = calcularTotales({
      precioPorDia: Number(garaje.precioPorDia),
      desde: campos.fechaInicio,
      hasta: campos.fechaFin,
    });

    const reserva = await db.reserva.create({
      data: {
        conductorId: user.id,
        garajeId: campos.garajeId,
        fechaInicio: campos.fechaInicio,
        fechaFin: campos.fechaFin,
        cantidadDias: totales.cantidadDias,
        totalAlquiler: totales.totalAlquiler,
        comision: totales.comision,
        netoPropietario: totales.netoPropietario,
        estado: 'CONFIRMADA', // se confirma sin pago previo (decision 14/11/2026)
        terminosAceptadosEn: new Date(),
      },
    });

    // Contrato PDF numerado + email simulado (UC-11, pasos finales).
    // Si esto falla, la reserva sigue valida: se registra el error y se continua.
    try {
      const conductor = await db.usuario.findUnique({
        where: { clerkId: user.id },
        select: { nombre: true, apellido: true, email: true },
      });

      const numero = await generarNumeroContrato();
      const pdf = await generarPdfContrato({
        numero,
        conductor: conductor!,
        propietario: garaje.propietario,
        garaje: {
          nombre: garaje.nombre,
          direccion: garaje.direccion,
          zona: garaje.zona,
          ciudad: garaje.ciudad,
        },
        fechaInicio: campos.fechaInicio,
        fechaFin: campos.fechaFin,
        cantidadDias: totales.cantidadDias,
        totalAlquiler: totales.totalAlquiler,
        terminosAceptadosEn: reserva.terminosAceptadosEn,
      });
      const urlPdf = await subirPdf(pdf, `${numero}.pdf`);

      await db.contrato.create({
        data: {
          reservaId: reserva.id,
          numero,
          archivoPdf: urlPdf,
          fechaEnvio: new Date(),
        },
      });

      await enviarContrato({ para: conductor!.email, numero, urlPdf });
    } catch (error) {
      console.log('No se pudo generar el contrato (la reserva es valida):', error);
    }

    revalidatePath('/reservas');
  } catch (error) {
    return renderError(error);
  }
  redirect('/reservas');
};

// UC-12: el conductor cancela una reserva CONFIRMADA antes del inicio.
export const cancelarReserva = async (prevState: {
  reservaId: string;
}): Promise<{ message: string }> => {
  const { reservaId } = prevState;
  const user = await obtenerUsuarioAutenticado();

  try {
    const reserva = await db.reserva.findUnique({
      where: { id: reservaId, conductorId: user.id }, // solo el conductor dueño
      select: { estado: true, fechaInicio: true },
    });
    if (!reserva) throw new Error('La reserva no existe');

    if (reserva.estado !== 'CONFIRMADA') {
      return { message: 'Solo se pueden cancelar reservas confirmadas' };
    }
    if (reserva.fechaInicio <= new Date()) {
      return { message: 'La estadía ya comenzó: no se puede cancelar' };
    }

    await db.reserva.update({
      where: { id: reservaId },
      data: { estado: 'CANCELADA' },
    });

    revalidatePath('/reservas');
    return { message: 'Reserva cancelada. Las fechas quedaron liberadas.' };
  } catch (error) {
    return renderError(error);
  }
};

// UC-13 2b + UC-T2: el conductor inicia la estadia (check-in).
// "No hay inicio automatico: el check-in del conductor es la prueba de que se presento."
export const iniciarEstadia = async (prevState: {
  reservaId: string;
}): Promise<{ message: string }> => {
  const { reservaId } = prevState;
  const user = await obtenerUsuarioAutenticado();

  try {
    const reserva = await db.reserva.findUnique({
      where: { id: reservaId, conductorId: user.id },
      include: {
        garaje: {
          select: {
            ciudad: true,
            conCarga: true,
            propietario: { select: { email: true } },
            medidor: {
              select: { id: true, tuyaDeviceId: true, soportaComando: true },
            },
          },
        },
      },
    });
    if (!reserva) throw new Error('La reserva no existe');

    if (reserva.estado !== 'CONFIRMADA') {
      return { message: 'Solo se puede iniciar una reserva confirmada' };
    }
    if (reserva.fechaInicio > new Date()) {
      return { message: 'Todavía no llegó la fecha de inicio de la reserva' };
    }

    await db.reserva.update({
      where: { id: reservaId },
      data: { estado: 'EN_CURSO' },
    });

    // Garaje con carga y medidor vinculado: se abre la sesion (UC-T2)
    if (reserva.garaje?.conCarga && reserva.garaje.medidor) {
      await abrirSesionDeCarga({
        reservaId,
        ciudad: reserva.garaje.ciudad,
        medidor: reserva.garaje.medidor,
        propietarioEmail: reserva.garaje.propietario.email,
        conductorClerkId: user.id,
      });
    }

    revalidatePath('/reservas');
    return { message: 'Estadía iniciada. ¡Bienvenido al garaje!' };
  } catch (error) {
    return renderError(error);
  }
};

// Lectura PUBLICA: rangos ocupados para bloquear el calendario de la ficha.
export const obtenerFechasOcupadas = async (garajeId: string) => {
  const reservas = await db.reserva.findMany({
    where: {
      garajeId,
      estado: { in: ['CONFIRMADA', 'EN_CURSO'] },
      fechaFin: { gte: new Date() },
    },
    select: { fechaInicio: true, fechaFin: true },
  });
  return reservas.map((reserva) => ({
    from: reserva.fechaInicio.toISOString(),
    to: reserva.fechaFin.toISOString(),
  }));
};

// Lectura: las reservas del conductor con sesion.
export const misReservas = async () => {
  const user = await obtenerUsuarioAutenticado();
  return db.reserva.findMany({
    where: { conductorId: user.id },
    include: {
      garaje: { select: { id: true, nombre: true, zona: true, ciudad: true } },
      contrato: { select: { numero: true, archivoPdf: true } },
      pago: { select: { estado: true, montoTotal: true } },
      sesionDeCarga: { select: { estado: true } },
      calificaciones: { select: { sentido: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
};

// UC-12 + UC-T4: el conductor finaliza la estadia (check-out).
// Cierra la sesion de carga, suma la energia y crea el Pago PENDIENTE.
export const finalizarEstadia = async (prevState: {
  reservaId: string;
}): Promise<{ message: string }> => {
  const { reservaId } = prevState;
  const user = await obtenerUsuarioAutenticado();

  try {
    const reserva = await db.reserva.findUnique({
      where: { id: reservaId, conductorId: user.id },
      include: {
        sesionDeCarga: { select: { id: true } },
        garaje: {
          select: {
            propietario: { select: { email: true } },
            medidor: {
              select: { id: true, tuyaDeviceId: true, soportaComando: true },
            },
          },
        },
      },
    });
    if (!reserva) throw new Error('La reserva no existe');

    if (reserva.estado !== 'EN_CURSO') {
      return { message: 'Solo se puede finalizar una estadía en curso' };
    }

    // UC-T4: cierre de la sesion de carga (si la hubo)
    let totalEnergia = 0;
    let energiaPendiente = false;
    if (reserva.sesionDeCarga && reserva.garaje?.medidor) {
      const cierre = await cerrarSesionDeCarga({
        reservaId,
        medidor: reserva.garaje.medidor,
        propietarioEmail: reserva.garaje.propietario.email,
        conductorClerkId: user.id,
      });
      totalEnergia = cierre.costoEnergia;
      energiaPendiente = cierre.pendiente;
    }

    // Regla de dinero de la tesis: la comision (15%) se aplica SOLO al
    // alquiler; la energia se traslada completa al propietario.
    const totalAlquiler = Number(reserva.totalAlquiler);
    const comision = Number(reserva.comision);
    await db.reserva.update({
      where: { id: reservaId },
      data: {
        estado: 'FINALIZADA',
        totalEnergia,
        netoPropietario: totalAlquiler - comision + totalEnergia,
      },
    });

    // UC-12 2a: sin lectura final no se puede liquidar. El Pago se genera
    // cuando el administrador cargue la lectura.
    if (energiaPendiente) {
      revalidatePath('/reservas');
      return {
        message:
          'Estadía finalizada, pero el medidor no respondió: el cobro queda pendiente de lectura.',
      };
    }

    // Un unico Pago = alquiler + energia, en estado PENDIENTE
    await db.pago.create({
      data: {
        reservaId,
        montoAlquiler: totalAlquiler,
        montoEnergia: totalEnergia,
        montoTotal: totalAlquiler + totalEnergia,
      },
    });

    revalidatePath('/reservas');
  } catch (error) {
    return renderError(error);
  }
  redirect(`/pagos/${reservaId}`); // al checkout (simulado), fuera del try/catch
};

// Lectura: el pago de una reserva del conductor, con el desglose para la pantalla.
export const obtenerPago = async (reservaId: string) => {
  const user = await obtenerUsuarioAutenticado();
  const pago = await db.pago.findUnique({
    where: { reservaId },
    include: {
      reserva: {
        select: {
          conductorId: true,
          cantidadDias: true,
          fechaInicio: true,
          fechaFin: true,
          garaje: { select: { nombre: true } },
          sesionDeCarga: {
            select: { kwhConsumidos: true, tarifaAplicada: true },
          },
        },
      },
    },
  });
  if (!pago || pago.reserva.conductorId !== user.id) return null;
  return pago;
};

// UC-12 pasos 5-8, SIMULADO: en la version final este paso lo confirma el
// webhook de Mercado Pago; en el prototipo lo aprueba el boton de la pantalla.
export const aprobarPago = async (prevState: {
  reservaId: string;
}): Promise<{ message: string }> => {
  const { reservaId } = prevState;
  const user = await obtenerUsuarioAutenticado();

  try {
    const pago = await obtenerPago(reservaId);
    if (!pago) throw new Error('El pago no existe');

    // 7a: idempotencia, un pago aprobado no se procesa dos veces
    if (pago.estado === 'APROBADO') {
      return { message: 'Este pago ya fue aprobado' };
    }

    await db.pago.update({
      where: { id: pago.id },
      data: {
        estado: 'APROBADO',
        fechaPago: new Date(),
        idPagoMercadoPago: `SIM-${Date.now()}`,
      },
    });

    // Email simulado con el detalle del cobro (paso 8 de UC-12)
    const conductor = await db.usuario.findUnique({
      where: { clerkId: user.id },
      select: { email: true },
    });
    const sesion = pago.reserva.sesionDeCarga;
    const detalle =
      `${pago.reserva.garaje?.nombre ?? 'Garaje'} | ` +
      `${pago.reserva.cantidadDias} día(s) de alquiler: $${Number(pago.montoAlquiler).toFixed(2)}` +
      (sesion && sesion.kwhConsumidos !== null
        ? ` | Energía: ${Number(sesion.kwhConsumidos).toFixed(3)} kWh × $${Number(sesion.tarifaAplicada ?? 0).toFixed(2)}/kWh = $${Number(pago.montoEnergia).toFixed(2)}`
        : '') +
      ` | TOTAL: $${Number(pago.montoTotal).toFixed(2)}`;
    await enviarDetalleCobro({ para: conductor!.email, detalle });

    revalidatePath('/reservas');
  } catch (error) {
    return renderError(error);
  }
  redirect('/reservas');
};

// UC-07: las reservas sobre los garajes del propietario, con la liquidacion.
export const reservasRecibidas = async () => {
  const user = await obtenerUsuarioAutenticado();
  return db.reserva.findMany({
    where: { garaje: { propietarioId: user.id } },
    include: {
      garaje: { select: { id: true, nombre: true } },
      conductor: { select: { nombre: true, apellido: true } },
      pago: { select: { estado: true } },
      sesionDeCarga: { select: { kwhConsumidos: true, costoEnergia: true } },
      calificaciones: { select: { sentido: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
};

// UC-07 2b: el conductor no se presento. Libera fechas, no genera cobro,
// y habilita la calificacion con marca de incumplimiento (UC-14 1b).
export const marcarNoPresentada = async (prevState: {
  reservaId: string;
}): Promise<{ message: string }> => {
  const { reservaId } = prevState;
  const user = await obtenerUsuarioAutenticado();

  try {
    const reserva = await db.reserva.findUnique({
      where: { id: reservaId, garaje: { propietarioId: user.id } }, // solo el dueño
      select: { estado: true, fechaInicio: true },
    });
    if (!reserva) throw new Error('La reserva no existe');

    // "Verificar que no hubo check-in": si esta EN_CURSO, el conductor vino.
    if (reserva.estado !== 'CONFIRMADA') {
      return {
        message: 'Solo una reserva confirmada puede marcarse como no presentada',
      };
    }
    if (reserva.fechaInicio > new Date()) {
      return { message: 'Todavía no llegó la fecha de inicio de la reserva' };
    }

    await db.reserva.update({
      where: { id: reservaId },
      data: { estado: 'NO_PRESENTADA' },
    });

    revalidatePath('/reservas-recibidas');
    return {
      message:
        'Reserva marcada como no presentada: fechas liberadas y sin cobro. Podés calificar al conductor.',
    };
  } catch (error) {
    return renderError(error);
  }
};
