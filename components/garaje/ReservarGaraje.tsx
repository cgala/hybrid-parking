'use client';

import { useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { Calendar } from '@/components/ui/calendar';
import FormContainer from '@/components/form/FormContainer';
import { SubmitButton } from '@/components/form/Buttons';
import { crearReserva } from '@/utils/actions/reserva';
import { calcularTotales } from '@/utils/calculo';
import { formatearMoneda } from '@/utils/formato';

type Props = {
  garajeId: string;
  precioPorDia: number;
  ocupadas: { from: string; to: string }[];
};

function ReservarGaraje({ garajeId, precioPorDia, ocupadas }: Props) {
  const [rango, setRango] = useState<DateRange | undefined>();

  const deshabilitadas = [
    { before: new Date() }, // sin reservas en el pasado
    ...ocupadas.map((o) => ({ from: new Date(o.from), to: new Date(o.to) })),
  ];

  const completo = Boolean(rango?.from && rango?.to);
  const totales = completo
    ? calcularTotales({ precioPorDia, desde: rango!.from!, hasta: rango!.to! })
    : null;

  // el calendario entrega Date; el form necesita texto (yyyy-mm-dd)
  const aTexto = (fecha?: Date) =>
    fecha ? fecha.toISOString().slice(0, 10) : '';

  return (
    <div className='border rounded-md p-6'>
      <h3 className='text-lg font-bold mb-2'>Reservar</h3>
      <Calendar
        mode='range'
        selected={rango}
        onSelect={setRango}
        disabled={deshabilitadas}
      />

      {totales && (
        <div className='text-sm mt-4 space-y-2'>
          <p className='flex justify-between'>
            <span>
              {formatearMoneda(precioPorDia)} × {totales.cantidadDias} día
              {totales.cantidadDias > 1 ? 's' : ''}
            </span>
            <span className='font-semibold'>
              {formatearMoneda(totales.totalAlquiler)}
            </span>
          </p>
          <p className='text-xs text-muted-foreground'>
            Reservás sin pagar ahora: el alquiler (más la energía, si cargás) se
            abona al finalizar la estadía.
          </p>
        </div>
      )}

      <FormContainer action={crearReserva}>
        <input type='hidden' name='garajeId' value={garajeId} />
        <input type='hidden' name='fechaInicio' value={aTexto(rango?.from)} />
        <input type='hidden' name='fechaFin' value={aTexto(rango?.to)} />

        <label className='flex items-center gap-2 text-xs mt-4 mb-4'>
          <input type='checkbox' name='terminos' required />
          Acepto los términos y condiciones
        </label>

        <SubmitButton
          text='Confirmar reserva'
          className={`w-full ${completo ? '' : 'pointer-events-none opacity-50'}`}
        />
      </FormContainer>
    </div>
  );
}

export default ReservarGaraje;
