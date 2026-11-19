import { SubmitButton } from '@/components/form/Buttons';
import FormContainer from '@/components/form/FormContainer';
import FormInput from '@/components/form/FormInput';
import { crearPerfil } from '@/utils/actions/perfil';
import { currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

async function CrearPerfilPage() {
  const user = await currentUser();
  if (user?.privateMetadata?.hasProfile) redirect('/');

  return (
    <section>
      <h1 className='text-2xl font-semibold mb-8 capitalize'>Nuevo usuario</h1>
      <div className='border p-8 rounded-md max-w-lg'>
        <FormContainer action={crearPerfil}>
          <div className='grid gap-4 mt-4 md:grid-cols-2'>
            <FormInput type='text' name='nombre' label='Nombre' />
            <FormInput type='text' name='apellido' label='Apellido' />
            <FormInput type='text' name='nombreUsuario' label='Nombre de usuario' />
            <SubmitButton text='Crear perfil' className='mt-9' />
          </div>
        </FormContainer>
      </div>
    </section>
  );
}

export default CrearPerfilPage;
