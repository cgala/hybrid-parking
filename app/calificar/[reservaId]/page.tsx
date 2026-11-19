import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  obtenerReservaParaCalificar,
  calificar,
} from '@/utils/actions/calificacion';
import { formatearFecha } from '@/utils/formato';
import FormContainer from '@/components/form/FormContainer';
import { SubmitButton } from '@/components/form/Buttons';
import SelectInput from '@/components/form/SelectInput';
import TextAreaInput from '@/components/form/TextAreaInput';
import CheckboxInput from '@/components/form/CheckboxInput';

// Una sola pantalla para UC-14 y UC-15: el SENTIDO lo decide el servidor
// segun quien sos en la reserva (propietario -> conductor, conductor -> garaje).
async function CalificarPage({ params }: { params: { reservaId: string } }) {
  const datos = await obtenerReservaParaCalificar(params.reservaId);
  if (!datos) redirect('/reservas');

  const { reserva, sentido, yaCalificada } = datos;
  const esPropietario = sentido === 'PROPIETARIO_A_CONDUCTOR';
  const noPresentada = reserva.estado === 'NO_PRESENTADA';

  if (yaCalificada) {
    return (
      <section className='mt-16 max-w-lg mx-auto text-center'>
        <h1 className='text-2xl font-semibold mb-4'>
          Ya calificaste esta reserva
        </h1>
        <Link href='/' className='text-primary underline text-sm'>
          Volver al inicio
        </Link>
      </section>
    );
  }

  const puntajes = [5, 4, 3, 2, 1].map((n) => ({
    value: String(n),
    label: `${'★'.repeat(n)}${'☆'.repeat(5 - n)}  (${n})`,
  }));

  return (
    <section className='mt-16 max-w-lg mx-auto'>
      <h1 className='text-2xl font-semibold mb-2'>
        {esPropietario
          ? `Calificar a ${reserva.conductor.nombre} ${reserva.conductor.apellido}`
          : `Calificar ${reserva.garaje?.nombre ?? 'el garaje'}`}
      </h1>
      <p className='text-sm text-muted-foreground mb-8'>
        Reserva del {formatearFecha(reserva.fechaInicio)} al{' '}
        {formatearFecha(reserva.fechaFin)}
        {noPresentada && ' · el conductor no se presentó'}
      </p>

      <div className='border rounded-md p-6'>
        <FormContainer action={calificar}>
          <input type='hidden' name='reservaId' value={reserva.id} />
          <div className='grid gap-4'>
            <SelectInput
              name='puntaje'
              labelText='puntaje'
              opciones={puntajes}
              defaultValue={noPresentada ? '1' : '5'}
            />
            <TextAreaInput
              name='comentario'
              labelText='comentario (10 a 1000 caracteres)'
            />
            {esPropietario && noPresentada && (
              <CheckboxInput
                name='incumplimiento'
                label='no cumplió la reserva'
                defaultChecked
              />
            )}
            <SubmitButton text='Enviar calificación' className='mt-2' />
          </div>
        </FormContainer>
      </div>
    </section>
  );
}

export default CalificarPage;
