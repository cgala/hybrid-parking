'use server';

// AccionesPerfil (tesis 10.8.1 §3): crearPerfil, actualizarPerfil, actualizarFotoPerfil.
// actualizarFotoPerfil llega cuando exista utils/supabase.ts (ServicioStorage).

import db from '@/utils/db';
import { esquemaPerfil, validarConEsquema } from '@/utils/schemas';
import { clerkClient, currentUser } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { obtenerUsuarioAutenticado, renderError } from './helpers';

export const crearPerfil = async (prevState: any, formData: FormData) => {
  try {
    const user = await currentUser();
    if (!user) throw new Error('Iniciá sesión para crear un perfil');

    const datos = Object.fromEntries(formData);
    const campos = validarConEsquema(esquemaPerfil, datos);

    await db.usuario.create({
      data: {
        clerkId: user.id,
        email: user.emailAddresses[0].emailAddress,
        fotoPerfil: user.imageUrl ?? '',
        ...campos,
      },
    });

    await clerkClient.users.updateUserMetadata(user.id, {
      privateMetadata: { hasProfile: true },
    });
  } catch (error) {
    return renderError(error);
  }
  redirect('/');
};

export const actualizarPerfil = async (
  prevState: any,
  formData: FormData
): Promise<{ message: string }> => {
  const user = await obtenerUsuarioAutenticado();
  try {
    const datos = Object.fromEntries(formData);
    const campos = validarConEsquema(esquemaPerfil, datos);

    await db.usuario.update({
      where: { clerkId: user.id },
      data: campos,
    });
    revalidatePath('/perfil');
    return { message: 'Perfil actualizado' };
  } catch (error) {
    return renderError(error);
  }
};

// --- Lecturas (reciben parámetros directos y devuelven datos tipados) ---

export const obtenerPerfil = async () => {
  const user = await obtenerUsuarioAutenticado();
  const perfil = await db.usuario.findUnique({
    where: { clerkId: user.id },
  });
  if (!perfil) redirect('/perfil/crear');
  return perfil;
};

export const obtenerFotoPerfil = async () => {
  const user = await currentUser();
  if (!user) return null;

  const perfil = await db.usuario.findUnique({
    where: { clerkId: user.id },
    select: { fotoPerfil: true },
  });
  return perfil?.fotoPerfil;
};
