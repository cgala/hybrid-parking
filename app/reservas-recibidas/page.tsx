import Link from 'next/link';
import {
  reservasRecibidas,
  marcarNoPresentada,
} from '@/utils/actions/reserva';
import { formatearMoneda, formatearFecha } from '@/utils/formato';
import FormContainer from '@/components/form/FormContainer';
import { SubmitButton } from '@/components/form/Buttons';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// UC-07: la vista del PROPIETARIO sobre sus garajes. Muestra la liquidacion:
// alquiler, comision descontada (15%), energia (sin comision) y neto.
async function ReservasRecibidasPage() {
  const reservas = await reservasRecibidas();

  if (reservas.length === 0) {
    return (
      <section className='mt-16'>
        <h1 className='text-2xl font-semibold mb-4'>
          Todavía no recibiste reservas
        </h1>
        <p className='text-muted-foreground'>
          Cuando alguien reserve uno de tus garajes, lo vas a ver acá.
        </p>
      </section>
    );
  }

  return (
    <section className='mt-16'>
      <h4 className='mb-4 capitalize'>reservas recibidas: {reservas.length}</h4>
      <Table>
        <TableCaption>
          Reservas sobre tus garajes, con la liquidación de cada una
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Garaje</TableHead>
            <TableHead>Conductor</TableHead>
            <TableHead>Desde</TableHead>
            <TableHead>Hasta</TableHead>
            <TableHead>Alquiler</TableHead>
            <TableHead>Comisión</TableHead>
            <TableHead>Energía</TableHead>
            <TableHead>Neto a recibir</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Cobro</TableHead>
            <TableHead>Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reservas.map((reserva) => {
            const noSePresento =
              reserva.estado === 'CONFIRMADA' &&
              reserva.fechaInicio <= new Date();
            const yaCalifico = reserva.calificaciones.some(
              (c) => c.sentido === 'PROPIETARIO_A_CONDUCTOR'
            );
            const puedeCalificar =
              (reserva.estado === 'FINALIZADA' ||
                reserva.estado === 'NO_PRESENTADA') &&
              !yaCalifico;
            const marcar = marcarNoPresentada.bind(null, {
              reservaId: reserva.id,
            });
            const sesion = reserva.sesionDeCarga;
            return (
              <TableRow key={reserva.id}>
                <TableCell>{reserva.garaje?.nombre ?? '(eliminado)'}</TableCell>
                <TableCell>
                  {reserva.conductor.nombre} {reserva.conductor.apellido}
                </TableCell>
                <TableCell>{formatearFecha(reserva.fechaInicio)}</TableCell>
                <TableCell>{formatearFecha(reserva.fechaFin)}</TableCell>
                <TableCell>
                  {formatearMoneda(reserva.totalAlquiler.toString())}
                </TableCell>
                <TableCell className='text-destructive'>
                  −{formatearMoneda(reserva.comision.toString())}
                </TableCell>
                <TableCell>
                  {sesion && sesion.kwhConsumidos !== null
                    ? `${Number(sesion.kwhConsumidos).toFixed(3)} kWh · ${formatearMoneda((sesion.costoEnergia ?? 0).toString())}`
                    : '—'}
                </TableCell>
                <TableCell className='font-semibold'>
                  {formatearMoneda(reserva.netoPropietario.toString())}
                </TableCell>
                <TableCell>
                  <span className='text-xs'>
                    {reserva.estado.replace('_', ' ').toLowerCase()}
                  </span>
                </TableCell>
                <TableCell>
                  <span className='text-xs'>
                    {reserva.pago
                      ? reserva.pago.estado.toLowerCase()
                      : '—'}
                  </span>
                </TableCell>
                <TableCell>
                  {noSePresento ? (
                    <FormContainer action={marcar}>
                      <SubmitButton
                        text='No se presentó'
                        className='h-8 px-3 text-xs'
                      />
                    </FormContainer>
                  ) : puedeCalificar ? (
                    <Link
                      href={`/calificar/${reserva.id}`}
                      className='text-primary underline text-xs'
                    >
                      Calificar al conductor
                    </Link>
                  ) : (
                    <span className='text-muted-foreground'>—</span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </section>
  );
}

export default ReservasRecibidasPage;
