import Link from 'next/link';
import {
  misCargas,
  obtenerConsumo,
  cambiarEstadoCarga,
} from '@/utils/actions/carga';
import FormContainer from '@/components/form/FormContainer';
import { SubmitButton } from '@/components/form/Buttons';
import BotonActualizar from '@/components/carga/BotonActualizar';
import { formatearFecha, formatearMoneda } from '@/utils/formato';

const horaLocal = (iso: string) =>
  new Intl.DateTimeFormat('es-AR', {
    timeStyle: 'medium',
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(new Date(iso));

async function MisCargasPage() {
  const sesiones = await misCargas();

  if (sesiones.length === 0) {
    return (
      <section className='mt-16'>
        <h1 className='text-2xl font-semibold mb-4'>
          Todavía no tenés sesiones de carga
        </h1>
        <p className='text-muted-foreground'>
          Cuando inicies una estadía en un garaje con punto de carga, tu sesión
          va a aparecer acá.{' '}
          <Link href='/reservas' className='text-primary underline'>
            Ver mis reservas
          </Link>
        </p>
      </section>
    );
  }

  return (
    <section className='mt-16 max-w-3xl'>
      <h1 className='text-2xl font-semibold mb-8'>Mis cargas</h1>
      <div className='grid gap-6'>
        {sesiones.map((sesion) =>
          sesion.reserva.estado === 'EN_CURSO' ? (
            <SesionActiva key={sesion.id} sesion={sesion} />
          ) : (
            <SesionCerrada key={sesion.id} sesion={sesion} />
          )
        )}
      </div>
    </section>
  );
}

type Sesion = Awaited<ReturnType<typeof misCargas>>[number];

// Sesion en curso: consulta el consumo real a Tuya al renderizar (UC-T3)
async function SesionActiva({ sesion }: { sesion: Sesion }) {
  const consumo = await obtenerConsumo(sesion.reserva.id);
  const soportaComando = Boolean(sesion.reserva.garaje?.medidor?.soportaComando);
  const encender = cambiarEstadoCarga.bind(null, {
    reservaId: sesion.reserva.id,
    encender: true,
  });
  const apagar = cambiarEstadoCarga.bind(null, {
    reservaId: sesion.reserva.id,
    encender: false,
  });

  return (
    <div className='border rounded-md p-6 border-primary/40 bg-primary/5'>
      <div className='flex justify-between items-start flex-wrap gap-2'>
        <div>
          <h3 className='text-lg font-bold'>
            ⚡ {sesion.reserva.garaje?.nombre ?? 'Garaje'}
          </h3>
          <p className='text-xs text-muted-foreground'>
            Sesión en curso desde {formatearFecha(sesion.fechaInicio)}
          </p>
        </div>
        <BotonActualizar />
      </div>

      {!consumo.ok ? (
        <p className='text-sm text-muted-foreground mt-4'>
          {consumo.pendiente
            ? 'Esperando la primera lectura del medidor…'
            : 'El medidor no responde en este momento. Probá actualizar.'}
        </p>
      ) : (
        <>
          <div className='grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 text-center'>
            <div>
              <p className='text-2xl font-bold'>{consumo.kwh.toFixed(3)}</p>
              <p className='text-xs text-muted-foreground'>kWh consumidos</p>
            </div>
            <div>
              <p className='text-2xl font-bold'>
                {consumo.hayTarifa ? formatearMoneda(consumo.costo) : '—'}
              </p>
              <p className='text-xs text-muted-foreground'>costo estimado</p>
            </div>
            <div>
              <p className='text-2xl font-bold'>{consumo.potenciaW}</p>
              <p className='text-xs text-muted-foreground'>W ahora</p>
            </div>
            <div>
              <p className='text-2xl font-bold'>
                {consumo.cargando ? '🔌' : '💤'}
              </p>
              <p className='text-xs text-muted-foreground'>
                {consumo.cargando ? 'cargando' : 'en reposo'}
              </p>
            </div>
          </div>

          <p className='text-xs text-muted-foreground mt-4'>
            Lectura {consumo.lecturaActual.toFixed(3)} −{' '}
            {consumo.lecturaInicial.toFixed(3)} = {consumo.kwh.toFixed(3)} kWh
            {consumo.hayTarifa &&
              ` × $ ${consumo.precioConMargen.toFixed(2)}/kWh (tarifa + margen)`}
            {' · '}leído a las {horaLocal(consumo.hora)}
          </p>
        </>
      )}

      {soportaComando && (
        <div className='flex gap-3 mt-6'>
          <FormContainer action={encender}>
            <SubmitButton text='Encender' className='h-9 px-4 text-xs' />
          </FormContainer>
          <FormContainer action={apagar}>
            <SubmitButton text='Apagar' className='h-9 px-4 text-xs' />
          </FormContainer>
        </div>
      )}
    </div>
  );
}

function SesionCerrada({ sesion }: { sesion: Sesion }) {
  return (
    <div className='border rounded-md p-6'>
      <div className='flex justify-between items-center flex-wrap gap-2'>
        <div>
          <h3 className='font-semibold'>
            {sesion.reserva.garaje?.nombre ?? 'Garaje'}
          </h3>
          <p className='text-xs text-muted-foreground'>
            {formatearFecha(sesion.reserva.fechaInicio)} —{' '}
            {formatearFecha(sesion.reserva.fechaFin)} · sesión{' '}
            {sesion.estado.replace('_', ' ').toLowerCase()}
          </p>
        </div>
        <div className='text-right'>
          <p className='font-semibold'>
            {sesion.kwhConsumidos !== null
              ? `${Number(sesion.kwhConsumidos).toFixed(3)} kWh`
              : 'consumo pendiente'}
          </p>
          <p className='text-xs text-muted-foreground'>
            {sesion.costoEnergia !== null
              ? formatearMoneda(sesion.costoEnergia.toString())
              : '—'}
          </p>
        </div>
      </div>
    </div>
  );
}

export default MisCargasPage;
