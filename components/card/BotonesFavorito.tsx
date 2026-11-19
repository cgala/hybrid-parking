'use client';

import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { FaHeart, FaRegHeart } from 'react-icons/fa';
import { ReloadIcon } from '@radix-ui/react-icons';
import { SignInButton } from '@clerk/nextjs';

// Corazon para usuarios con sesion: envia el form (alternar favorito)
export function BotonCorazon({ esFavorito }: { esFavorito: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type='submit'
      size='icon'
      variant='outline'
      className='p-2 cursor-pointer'
      disabled={pending}
    >
      {pending ? (
        <ReloadIcon className='h-4 w-4 animate-spin' />
      ) : esFavorito ? (
        <FaHeart className='h-4 w-4 text-primary' />
      ) : (
        <FaRegHeart className='h-4 w-4' />
      )}
    </Button>
  );
}

// Corazon para visitantes: abre el modal de inicio de sesion
export function BotonCorazonSignIn() {
  return (
    <SignInButton mode='modal'>
      <Button type='button' size='icon' variant='outline' className='p-2 cursor-pointer'>
        <FaRegHeart className='h-4 w-4' />
      </Button>
    </SignInButton>
  );
}
