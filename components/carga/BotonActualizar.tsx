'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { ReloadIcon } from '@radix-ui/react-icons';

// "Actualizar" vuelve a ejecutar la pagina en el servidor (router.refresh),
// que es quien consulta a Tuya. useTransition nos da el estado "pendiente".
function BotonActualizar() {
  const router = useRouter();
  const [pendiente, iniciarTransicion] = useTransition();

  return (
    <Button
      variant='outline'
      size='sm'
      disabled={pendiente}
      onClick={() => iniciarTransicion(() => router.refresh())}
    >
      <ReloadIcon
        className={`h-4 w-4 mr-2 ${pendiente ? 'animate-spin' : ''}`}
      />
      Actualizar
    </Button>
  );
}

export default BotonActualizar;
