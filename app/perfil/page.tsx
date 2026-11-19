import { SubmitButton } from '@/components/form/Buttons';
import FormContainer from '@/components/form/FormContainer';
import FormInput from '@/components/form/FormInput';
import { actualizarPerfil, obtenerPerfil } from '@/utils/actions/perfil';

async function PerfilPage() {
  const perfil = await obtenerPerfil();

  return (
    <section>
      <h1 className='text-2xl font-semibold mb-8 capitalize'>Perfil de usuario</h1>
      <div className='border p-8 rounded-md max-w-lg'>
        {/* acá va a ir la foto de perfil (actualizarFotoPerfil) */}
        <FormContainer action={actualizarPerfil}>
          <div className='grid gap-4 mt-4 md:grid-cols-2'>
            <FormInput
              type='text'
              name='nombre'
              label='Nombre'
              defaultValue={perfil.nombre}
            />
            <FormInput
              type='text'
              name='apellido'
              label='Apellido'
              defaultValue={perfil.apellido}
            />
            <FormInput
              type='text'
              name='nombreUsuario'
              label='Nombre de usuario'
              defaultValue={perfil.nombreUsuario}
            />
            <SubmitButton text='Actualizar perfil' className='mt-9' />
          </div>
        </FormContainer>
      </div>
    </section>
  );
}

export default PerfilPage;
