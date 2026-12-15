'use server';

// AccionesGaraje (tesis 10.8.1 §3): crearGaraje, actualizarGaraje, eliminarGaraje,
// misGarajes, buscarGarajes, obtenerGaraje, alternarFavorito.
// Pendientes para el paso 5: buscarGarajes, obtenerGaraje (ficha), alternarFavorito.

import db from '@/utils/db';
import { esquemaGaraje, esquemaImagen, validarConEsquema } from '@/utils/schemas';
import { subirImagen } from '@/utils/supabase';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { obtenerUsuarioAutenticado, renderError } from './helpers';
import { auth } from '@clerk/nextjs/server';

export const crearGaraje = async (
  prevState: any,
  formData: FormData
): Promise<{ message: string }> => {
  const user = await obtenerUsuarioAutenticado();
  try {
    const datos = Object.fromEntries(formData);
    const archivo = formData.get('imagen') as File;

    const campos = validarConEsquema(esquemaGaraje, datos);
    const { imagen } = validarConEsquema(esquemaImagen, { imagen: archivo });

    const fotoUrl = await subirImagen(imagen);

    await db.garaje.create({
      data: {
        ...campos,
        nivelCarga: campos.conCarga ? campos.nivelCarga ?? null : null,
        foto: fotoUrl,
        propietarioId: user.id,
      },
    });
  } catch (error) {
    return renderError(error);
  }
  redirect('/mis-garajes');
};

// UC-08 (lectura PUBLICA, sin exigir sesion): busqueda de la portada con filtros.
export const buscarGarajes = async ({
  busqueda = '',
  zona,
  conCarga,
}: {
  busqueda?: string;
  zona?: string;
  conCarga?: boolean;
}) => {
  return db.garaje.findMany({
    where: {
      ...(zona ? { zona:zona } : {}),
      ...(conCarga ? { conCarga: true } : {}),
      OR: [
        { nombre: { contains: busqueda, mode: 'insensitive' } },
        { descripcion: { contains: busqueda, mode: 'insensitive' } },
        { direccion: { contains: busqueda, mode: 'insensitive' } },
      ],
    },
    select: {
      id: true,
      nombre: true,
      zona: true,
      ciudad: true,
      precioPorDia: true,
      foto: true,
      conCarga: true,
      nivelCarga: true,
    },
    orderBy: { createdAt: 'desc' },
  });
};

// UC-06: lista los garajes del propietario con sus reservas activas.
export const misGarajes = async () => {
  const user = await obtenerUsuarioAutenticado();

  return db.garaje.findMany({
    where: { propietarioId: user.id },
    select: {
      id: true,
      nombre: true,
      precioPorDia: true,
      conCarga: true,
      medidor: { select: { id: true } },
      _count: {
        select: {
          reservas: {
            where: { estado: { in: ['CONFIRMADA', 'EN_CURSO'] } },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};

// UC-04 (lectura): trae un garaje solo si es del propietario que lo pide.
export const obtenerGarajeDelPropietario = async (garajeId: string) => {
  const user = await obtenerUsuarioAutenticado();
  return db.garaje.findUnique({
    where: { id: garajeId, propietarioId: user.id },
    include: { medidor: true },
  });
};

// UC-04: actualizar los datos del garaje.
export const actualizarGaraje = async (
  prevState: any,
  formData: FormData
): Promise<{ message: string }> => {
  const user = await obtenerUsuarioAutenticado();
  try {
    const garajeId = formData.get('id') as string;
    const datos = Object.fromEntries(formData);
    const campos = validarConEsquema(esquemaGaraje, datos);

    await db.garaje.update({
      where: { id: garajeId, propietarioId: user.id },
      data: {
        ...campos,
        nivelCarga: campos.conCarga ? campos.nivelCarga ?? null : null,
      },
    });
  } catch (error) {
    return renderError(error);
  }
  // fuera del try/catch: redirect() lanza una excepción interna de Next
  // y nuestro catch la confundiría con un error real
  revalidatePath('/mis-garajes');
  redirect('/mis-garajes');
};

// UC-05: eliminar garaje (rechaza si hay reservas confirmadas o en curso).
export const eliminarGaraje = async (prevState: {
  garajeId: string;
}): Promise<{ message: string }> => {
  const { garajeId } = prevState;
  const user = await obtenerUsuarioAutenticado();

  try {
    const reservasActivas = await db.reserva.count({
      where: {
        garajeId,
        estado: { in: ['CONFIRMADA', 'EN_CURSO'] },
      },
    });

    if (reservasActivas > 0) {
      return {
        message:
          'No se puede eliminar: el garaje tiene reservas confirmadas o en curso',
      };
    }

    await db.garaje.delete({
      where: { id: garajeId, propietarioId: user.id },
    });

    revalidatePath('/mis-garajes');
    return { message: 'Garaje eliminado' };
  } catch (error) {
    return renderError(error);
  }
};

// ---------- Favoritos (UC-10) ----------

// Lectura: ¿este garaje es favorito del usuario actual? (null para visitantes)
export const obtenerIdFavorito = async ({ garajeId }: { garajeId: string }) => {
  const { userId } = auth();
  if (!userId) return null;

  const favorito = await db.favorito.findFirst({
    where: { garajeId, usuarioId: userId },
    select: { id: true },
  });
  return favorito?.id ?? null;
};

// Alternar (la operacion "alternar" de la clase Favorito en la tesis):
// si existe lo borra, si no existe lo crea.
export const alternarFavorito = async (prevState: {
  garajeId: string;
  favoritoId: string | null;
  pathname: string;
}): Promise<{ message: string }> => {
  const user = await obtenerUsuarioAutenticado();
  const { garajeId, favoritoId, pathname } = prevState;
  try {
    if (favoritoId) {
      await db.favorito.delete({
        where: { id: favoritoId, usuarioId: user.id }, // solo el dueño puede borrarlo
      });
    } else {
      await db.favorito.create({
        data: { garajeId, usuarioId: user.id },
      });
    }
    revalidatePath(pathname);
    return { message: favoritoId ? 'Quitado de favoritos' : 'Agregado a favoritos' };
  } catch (error) {
    return renderError(error);
  }
};

// Lectura: los garajes favoritos del usuario, listos para las tarjetas.
export const misFavoritos = async () => {
  const user = await obtenerUsuarioAutenticado();
  const favoritos = await db.favorito.findMany({
    where: { usuarioId: user.id },
    select: {
      garaje: {
        select: {
          id: true,
          nombre: true,
          zona: true,
          ciudad: true,
          precioPorDia: true,
          foto: true,
          conCarga: true,
        },
      },
    },
  });
  return favoritos.map((favorito) => favorito.garaje);
};

// UC-09 (lectura PUBLICA): la ficha completa del garaje.
export const obtenerGaraje = async (garajeId: string) => {
  return db.garaje.findUnique({
    where: { id: garajeId },
    include: {
      medidor: {
        select: { tuyaDeviceId: true, nombre: true, soportaComando: true },
      },
      propietario: {
        select: { nombre: true, apellido: true, fotoPerfil: true },
      },
    },
  });
};
