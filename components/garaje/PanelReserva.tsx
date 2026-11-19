import { auth } from '@clerk/nextjs/server';
import { SignInButton } from '@clerk/nextjs';
import { Button } from '@/components/ui/button';
import { obtenerFechasOcupadas } from '@/utils/actions/reserva';
import ReservarGaraje from './ReservarGaraje';

type Props = { garajeId: string; precioPorDia: number };

async function PanelReserva({ garajeId, precioPorDia }: Props) {
  const { userId } = auth();

  if (!userId) {
    return (
      <div className='border rounded-md p-6'>
        <h3 className='text-lg font-bold mb-2'>Reservar</h3>
        <p className='text-sm text-muted-foreground mb-4'>
          Iniciá sesión para elegir tus fechas.
        </p>
        <SignInButton mode='modal'>
          <Button className='w-full'>Iniciar sesión</Button>
        </SignInButton>
      </div>
    );
  }

  const ocupadas = await obtenerFechasOcupadas(garajeId);
  return (
    <ReservarGaraje
      garajeId={garajeId}
      precioPorDia={precioPorDia}
      ocupadas={ocupadas}
    />
  );
}

export default PanelReserva;
