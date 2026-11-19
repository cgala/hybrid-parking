import { auth } from '@clerk/nextjs/server';
import {
  calificacionesDeGaraje,
  eliminarCalificacion,
} from '@/utils/actions/calificacion';
import FormContainer from '@/components/form/FormContainer';
import { IconButton } from '@/components/form/Buttons';

// Reseñas de la ficha (UC-15). Server Component: lee la base directamente.
// El promedio se calcula aca, al leer: nunca se guarda en una columna.
async function ListaCalificaciones({ garajeId }: { garajeId: string }) {
  const calificaciones = await calificacionesDeGaraje(garajeId);
  const { userId } = auth(); // puede ser null: la ficha es publica

  if (calificaciones.length === 0) return null;

  const promedio = (
    calificaciones.reduce((suma, c) => suma + c.puntaje, 0) /
    calificaciones.length
  ).toFixed(1);

  return (
    <div className='mt-8'>
      <h2 className='text-xl font-semibold mb-4'>
        Reseñas{' '}
        <span className='text-base font-normal text-muted-foreground'>
          ★ {promedio} · {calificaciones.length}{' '}
          {calificaciones.length === 1 ? 'opinión' : 'opiniones'}
        </span>
      </h2>
      <div className='grid gap-4'>
        {calificaciones.map((calificacion) => {
          const eliminar = eliminarCalificacion.bind(null, {
            calificacionId: calificacion.id,
          });
          return (
            <div key={calificacion.id} className='border rounded-md p-4'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-3'>
                  <img
                    src={calificacion.autor.fotoPerfil}
                    alt={calificacion.autor.nombre}
                    className='w-8 h-8 rounded-full object-cover'
                  />
                  <div>
                    <p className='text-sm font-medium'>
                      {calificacion.autor.nombre} {calificacion.autor.apellido}
                    </p>
                    <p className='text-xs text-muted-foreground'>
                      {'★'.repeat(calificacion.puntaje)}
                      {'☆'.repeat(5 - calificacion.puntaje)}
                    </p>
                  </div>
                </div>
                {userId === calificacion.autor.clerkId && (
                  <FormContainer action={eliminar}>
                    <IconButton accion='eliminar' />
                  </FormContainer>
                )}
              </div>
              <p className='text-sm text-muted-foreground mt-3 leading-relaxed'>
                {calificacion.comentario}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ListaCalificaciones;
