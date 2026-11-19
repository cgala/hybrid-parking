import Link from 'next/link';
import { redirect } from 'next/navigation';
import { obtenerGarajeDelPropietario } from '@/utils/actions/garaje';
import { listarDispositivos, vincularMedidor } from '@/utils/actions/carga';
import FormContainer from '@/components/form/FormContainer';
import { SubmitButton } from '@/components/form/Buttons';

async function VincularMedidorPage({ params }: { params: { id: string } }) {
  const garaje = await obtenerGarajeDelPropietario(params.id);
  if (!garaje) redirect('/mis-garajes');

  // Caso 1: ya tiene medidor
  if (garaje.medidor) {
    return (
      <section className='max-w-2xl'>
        <h1 className='text-2xl font-semibold mb-8'>Medidor de {garaje.nombre}</h1>
        <div className='border rounded-md p-6 border-primary/40 bg-primary/5'>
          <p className='font-medium'>⚡ {garaje.medidor.nombre}</p>
          <p className='text-sm text-muted-foreground mt-1'>
            Dispositivo: {garaje.medidor.tuyaDeviceId}
          </p>
          <p className='text-sm text-muted-foreground'>
            Última lectura: {garaje.medidor.ultimaLecturaKwh?.toString() ?? '—'} kWh
            acumulados
          </p>
        </div>
        <Link href='/mis-garajes' className='text-primary underline mt-6 inline-block'>
          Volver a mis garajes
        </Link>
      </section>
    );
  }

  const { tuyaUid, dispositivos, error } = await listarDispositivos();

  // Caso 2: el usuario todavía no tiene su cuenta Smart Life vinculada
  if (!tuyaUid) {
    return (
      <section className='max-w-2xl'>
        <h1 className='text-2xl font-semibold mb-8'>Vincular medidor</h1>
        <div className='border rounded-md p-6'>
          <p className='mb-2'>Tu cuenta Smart Life todavía no está vinculada.</p>
          <p className='text-sm text-muted-foreground'>
            Escaneá el código QR del proyecto desde la app Smart Life y pedile al
            administrador que cargue tu UID en tu perfil. Después volvé a esta pantalla.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className='max-w-2xl'>
      <h1 className='text-2xl font-semibold mb-2'>Vincular medidor</h1>
      <p className='text-sm text-muted-foreground mb-8'>
        Dispositivos de tu cuenta Smart Life (UID {tuyaUid.slice(0, 6)}…)
      </p>

      {error && (
        <div className='border rounded-md p-4 mb-6 border-destructive/40 text-destructive text-sm'>
          {error}
        </div>
      )}

      {!error && dispositivos.length === 0 && (
        <p className='text-muted-foreground'>
          No se encontraron medidores de energía en tu cuenta.
        </p>
      )}

      <div className='grid gap-4'>
        {dispositivos.map((dispositivo) => {
          const vincular = vincularMedidor.bind(null, {
            garajeId: garaje.id,
            deviceId: dispositivo.deviceId,
          });
          return (
            <div
              key={dispositivo.deviceId}
              className='border rounded-md p-4 flex items-center justify-between gap-4'
            >
              <div>
                <p className='font-medium'>{dispositivo.nombre}</p>
                <p className='text-xs text-muted-foreground'>
                  {dispositivo.deviceId.slice(0, 8)}… ·{' '}
                  {dispositivo.enLinea ? '🟢 en línea' : '⚫ fuera de línea'}
                </p>
              </div>
              {dispositivo.yaVinculado ? (
                <span className='text-xs text-muted-foreground'>
                  ya vinculado a otro garaje
                </span>
              ) : dispositivo.enLinea ? (
                <FormContainer action={vincular}>
                  <SubmitButton text='Vincular' className='w-32' />
                </FormContainer>
              ) : (
                <span className='text-xs text-muted-foreground'>no disponible</span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default VincularMedidorPage;
