import { getDeviceStatus } from '@/utils/tuya';
import { obtenerTarifaVigente } from '@/utils/actions/carga';
import { nivelesCarga } from '@/utils/listas';

type PanelCargaProps = {
  nivelCarga: string | null;
  ciudad: string;
  medidor: { tuyaDeviceId: string; nombre: string } | null;
};

async function PanelCarga({ nivelCarga, ciudad, medidor }: PanelCargaProps) {
  const etiquetaNivel =
    nivelesCarga.find((n) => n.value === nivelCarga)?.label ?? nivelCarga;

  const tarifa = await obtenerTarifaVigente(ciudad);

  // Estado del medidor a demanda (RNF-06: si Tuya no responde, se avisa y se sigue)
  let estado: Awaited<ReturnType<typeof getDeviceStatus>> | null = null;
  let sinRespuesta = false;
  if (medidor) {
    try {
      estado = await getDeviceStatus(medidor.tuyaDeviceId);
    } catch (error) {
      console.log('Medidor sin respuesta:', error);
      sinRespuesta = true;
    }
  }

  const precioConMargen = tarifa
    ? Number(tarifa.precioPorKwh) * (1 + Number(tarifa.margen))
    : null;

  return (
    <div className='border rounded-md p-6 border-primary/40 bg-primary/5'>
      <h3 className='text-lg font-bold flex items-center gap-2'>
        ⚡ Punto de carga
      </h3>
      <p className='text-sm text-muted-foreground mt-1'>{etiquetaNivel}</p>

      <div className='mt-4 text-sm space-y-2'>
        {medidor ? (
          <>
            <p className='font-medium'>{medidor.nombre}</p>
            {estado && (
              <p>
                🟢 en línea · {estado.encendido ? 'encendido' : 'apagado'} ·{' '}
                {estado.potencia_W} W
              </p>
            )}
            {sinRespuesta && (
              <p className='text-muted-foreground'>
                ⚫ el medidor no responde en este momento
              </p>
            )}
          </>
        ) : (
          <p className='text-muted-foreground'>
            Consumo medido con medidor inteligente.
          </p>
        )}

        <div className='pt-2 border-t'>
          {tarifa ? (
            <>
              <p>
                Energía:{' '}
                <span className='font-semibold'>
                  $ {precioConMargen?.toFixed(2)} / kWh
                </span>
              </p>
              <p className='text-xs text-muted-foreground'>
                Tarifa {ciudad} · {tarifa.fuente}
              </p>
            </>
          ) : (
            <p className='text-xs text-muted-foreground'>
              Sin tarifa cargada para {ciudad} todavía.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default PanelCarga;
