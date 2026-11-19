import { currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

// Ayudantes compartidos por todos los módulos de acciones.
// Detalle de implementación: no figura como módulo en la tesis porque
// no es un servicio del dominio, solo infraestructura.

export const obtenerUsuarioAutenticado = async () => {
  const user = await currentUser();
  if (!user) throw new Error('Debés iniciar sesión para acceder');
  if (!user.privateMetadata.hasProfile) redirect('/perfil/crear');
  return user;
};

export const renderError = (error: unknown): { message: string } => {
  console.log(error);
  return {
    message: error instanceof Error ? error.message : 'Se produjo un error',
  };
};
