import { LuUser } from 'react-icons/lu';
import { obtenerFotoPerfil } from '@/utils/actions/perfil';

async function UserIcon() {
  const fotoPerfil = await obtenerFotoPerfil();
  if (fotoPerfil) {
    return <img src={fotoPerfil} className='w-6 h-6 rounded-full object-cover' />;
  }

  return <LuUser className='w-6 h-6 bg-primary rounded-full text-white' />;
}

export default UserIcon;
