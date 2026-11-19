'use client';
import { ReloadIcon } from '@radix-ui/react-icons';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { LuTrash2, LuPencil } from 'react-icons/lu';

type SubmitButtonProps = {
  className?: string;
  text?: string;
};

export function SubmitButton({ className = '', text = 'Enviar' }: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button
      type='submit'
      disabled={pending}
      className={`capitalize ${className}`}
      size='lg'
    >
      {pending ? (
        <>
          <ReloadIcon className='mr-2 h-4 w-4 animate-spin' />
          Cargando...
        </>
      ) : (
        text
      )}
    </Button>
  );
}

type AccionIcono = 'editar' | 'eliminar';

export function IconButton({ accion }: { accion: AccionIcono }) {
  const { pending } = useFormStatus();

  const renderIcono = () => {
    if (pending) return <ReloadIcon className='h-4 w-4 animate-spin' />;
    if (accion === 'editar') return <LuPencil className='h-4 w-4' />;
    return <LuTrash2 className='h-4 w-4' />;
  };

  return (
    <Button
      type='submit'
      size='icon'
      variant='link'
      className='p-2 cursor-pointer'
      disabled={pending}
    >
      {renderIcono()}
    </Button>
  );
}
