'use server';

// AccionesCalificacion (tesis 10.8.1 §3): calificar, eliminarCalificacion.
// UC-14 (propietario califica al conductor) y UC-15 (conductor califica el garaje).
// Los promedios NO se guardan: se calculan al leer (una columna menos que mantener).

import db from '@/utils/db';
import { revalidatePath } from 'next/cache';
import { esquemaCalificacion, validarConEsquema } from '@/utils/schemas';
import { obtenerUsuarioAutenticado, renderError } from './helpers';

export const calificar = async (
  prevState: any,
  formData: FormData
): Promise<{ message: string }> => {
  const user = await obtenerUsuarioAutenticado();

  try {
    const campos = validarConEsquema(
      esquemaCalificacion,
      Object.fromEntries(formData)
    );

    const reserva = await db.reserva.findUnique({
      where: { id: campos.reservaId },
      select: {
        estado: true,
        conductorId: true,
        garajeId: true,
        garaje: { select: { propietarioId: true } },
      },
    });
    if (!reserva) throw new Error('La reserva no existe');

    if (reserva.estado !== 'FINALIZADA' && reserva.estado !== 'NO_PRESENTADA') {
      return {
        message: 'Solo se puede calificar una reserva finalizada o no presentada',
      };
    }

    // El SENTIDO no lo manda el cliente: lo decide quien sos en la reserva.
    let sentido: 'CONDUCTOR_A_GARAJE' | 'PROPIETARIO_A_CONDUCTOR';
    if (reserva.garaje && reserva.garaje.propietarioId === user.id) {
      sentido = 'PROPIETARIO_A_CONDUCTOR';
    } else if (reserva.conductorId === user.id) {
      sentido = 'CONDUCTOR_A_GARAJE';
    } else {
      throw new Error('No participaste de esta reserva');
    }

    // El conductor solo califica estadias que se concretaron
    if (sentido === 'CONDUCTOR_A_GARAJE' && reserva.estado !== 'FINALIZADA') {
      return { message: 'Esa estadía no se concretó: no hay garaje que calificar' };
    }

    // Una calificacion por sentido y por reserva (la tesis lo fija con @@unique)
    const existente = await db.calificacion.findUnique({
      where: {
        reservaId_sentido: { reservaId: campos.reservaId, sentido },
      },
    });
    if (existente) return { message: 'Ya calificaste esta reserva' };

    await db.calificacion.create({
      data: {
        reservaId: campos.reservaId,
        autorId: user.id,
        sentido,
        puntaje: campos.puntaje,
        comentario: campos.comentario,
        // la marca de incumplimiento es exclusiva del propietario (UC-14 1b)
        incumplimiento:
          sentido === 'PROPIETARIO_A_CONDUCTOR' ? campos.incumplimiento : false,
      },
    });

    revalidatePath('/reservas');
    revalidatePath('/reservas-recibidas');
    return { message: '¡Gracias por tu calificación!' };
  } catch (error) {
    return renderError(error);
  }
};

// Flujo 4a de UC-14/UC-15: el autor borra su calificacion y el promedio
// se recalcula solo (porque nunca lo guardamos).
export const eliminarCalificacion = async (prevState: {
  calificacionId: string;
}): Promise<{ message: string }> => {
  const user = await obtenerUsuarioAutenticado();
  try {
    await db.calificacion.delete({
      where: { id: prevState.calificacionId, autorId: user.id }, // solo el autor
    });
    revalidatePath('/');
    return { message: 'Calificación eliminada' };
  } catch (error) {
    return renderError(error);
  }
};

// Lectura PUBLICA: las reseñas de un garaje para la ficha (UC-15 postcondicion).
export const calificacionesDeGaraje = async (garajeId: string) => {
  return db.calificacion.findMany({
    where: { sentido: 'CONDUCTOR_A_GARAJE', reserva: { garajeId } },
    include: {
      autor: {
        select: { nombre: true, apellido: true, fotoPerfil: true, clerkId: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};

// Lectura: datos para la pantalla de calificar (decide el sentido y si ya calificaste).
export const obtenerReservaParaCalificar = async (reservaId: string) => {
  const user = await obtenerUsuarioAutenticado();
  const reserva = await db.reserva.findUnique({
    where: { id: reservaId },
    select: {
      id: true,
      estado: true,
      fechaInicio: true,
      fechaFin: true,
      conductorId: true,
      conductor: { select: { nombre: true, apellido: true } },
      garaje: { select: { nombre: true, propietarioId: true } },
      calificaciones: { select: { sentido: true } },
    },
  });
  if (!reserva) return null;

  const esPropietario = reserva.garaje?.propietarioId === user.id;
  const esConductor = reserva.conductorId === user.id;
  if (!esPropietario && !esConductor) return null;

  const sentido = esPropietario
    ? ('PROPIETARIO_A_CONDUCTOR' as const)
    : ('CONDUCTOR_A_GARAJE' as const);

  return {
    reserva,
    sentido,
    yaCalificada: reserva.calificaciones.some((c) => c.sentido === sentido),
  };
};
