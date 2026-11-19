import { redirect } from 'next/navigation';
import Link from 'next/link';
import { obtenerPago, aprobarPago } from '@/utils/actions/reserva';
import FormContainer from '@/components/form/FormContainer';
import { SubmitButton } from '@/components/form/Buttons';
import { formatearMoneda, formatearFecha } from '@/utils/formato';

// Pantalla de pago SIMULADA (decision de alcance de la tesis):
// en la version final este paso redirige al checkout real de Mercado Pago
// y la aprobacion llega por webhook. Aca la aprueba el boton.
async function PagoPage({ params }: { params: { id: string } }) {
  const pago = await obtenerPago(params.id);
  if (!pago) redirect('/reservas');

  const sesion = pago.reserva.sesionDeCarga;
  const hayEnergia = Number(pago.montoEnergia) > 0;
  const aprobar = aprobarPago.bind(null, { reservaId: params.id });

  return (
    <section className='mt-16 max-w-lg mx-auto'>
      <h1 className='text-2xl font-semibold mb-2'>Pagar estadía</h1>
      <p className='text-sm text-muted-foreground mb-8'>
        {pago.reserva.garaje?.nombre ?? 'Garaje'} ·{' '}
        {formatearFecha(pago.reserva.fechaInicio)} —{' '}
        {formatearFecha(pago.reserva.fechaFin)}
      </p>

      <div className='border rounded-md p-6'>
        <h2 className='font-semibold mb-4'>Detalle del cobro</h2>
        <dl className='grid gap-3 text-sm'>
          <div className='flex justify-between'>
            <dt>
              Alquiler ({pago.reserva.cantidadDias}{' '}
              {pago.reserva.cantidadDias === 1 ? 'día' : 'días'})
            </dt>
            <dd className='font-medium'>
              {formatearMoneda(pago.montoAlquiler.toString())}
            </dd>
          </div>
          {hayEnergia && sesion && (
            <div className='flex justify-between'>
              <dt>
                Energía ({Number(sesion.kwhConsumidos ?? 0).toFixed(3)} kWh × ${' '}
                {Number(sesion.tarifaAplicada ?? 0).toFixed(2)}/kWh)
              </dt>
              <dd className='font-medium'>
                {formatearMoneda(pago.montoEnergia.toString())}
              </dd>
            </div>
          )}
          <div className='flex justify-between border-t pt-3 text-base font-bold'>
            <dt>Total</dt>
            <dd>{formatearMoneda(pago.montoTotal.toString())}</dd>
          </div>
        </dl>

        {pago.estado === 'APROBADO' ? (
          <div className='mt-6 text-center'>
            <p className='text-primary font-semibold mb-2'>✓ Pago aprobado</p>
            <Link href='/reservas' className='text-sm underline'>
              Volver a mis reservas
            </Link>
          </div>
        ) : (
          <div className='mt-6'>
            <FormContainer action={aprobar}>
              <SubmitButton text='Pagar ahora (simulado)' className='w-full' />
            </FormContainer>
            <p className='text-xs text-muted-foreground mt-3 text-center'>
              Pago simulado para el prototipo: en la versión final este botón
              redirige al checkout de Mercado Pago.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default PagoPage;
