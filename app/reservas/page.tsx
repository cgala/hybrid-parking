import Link from 'next/link';
import {
  misReservas,
  cancelarReserva,
  iniciarEstadia,
  finalizarEstadia,
} from '@/utils/actions/reserva';
import { formatearMoneda, formatearFecha } from '@/utils/formato';
import FormContainer from '@/components/form/FormContainer';
import { IconButton, SubmitButton } from '@/components/form/Buttons';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const colorEstado: Record<string, string> = {
  CONFIRMADA: 'bg-green-100 text-green-800',
  EN_CURSO: 'bg-amber-100 text-amber-800',
  FINALIZADA: 'bg-gray-100 text-gray-700',
  CANCELADA: 'bg-red-100 text-red-700',
  NO_PRESENTADA: 'bg-red-100 text-red-700',
};

async function ReservasPage() {
  const reservas = await misReservas();

  if (reservas.length === 0) {
    return (
      <section className='mt-16'>
        <h1 className='text-2xl font-semibold mb-4'>Todavía no tenés reservas</h1>
        <Link href='/' className='text-primary underline'>
          Buscá un garaje
        </Link>
      </section>
    );
  }

  return (
    <section className='mt-16'>
      <h4 className='mb-4 capitalize'>reservas: {reservas.length}</h4>
      <Table>
        <TableCaption>
          Tus reservas como conductor (las confirmadas se pueden cancelar hasta
          el día previo al inicio)
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Garaje</TableHead>
            <TableHead>Desde</TableHead>
            <TableHead>Hasta</TableHead>
            <TableHead>Días</TableHead>
            <TableHead>Total alquiler</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Contrato</TableHead>
            <TableHead>Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reservas.map((reserva) => {
            const puedeCancelar =
              reserva.estado === 'CONFIRMADA' &&
              reserva.fechaInicio > new Date();
            const puedeIniciar =
              reserva.estado === 'CONFIRMADA' &&
              reserva.fechaInicio <= new Date();
            const cancelar = cancelarReserva.bind(null, {
              reservaId: reserva.id,
            });
            const iniciar = iniciarEstadia.bind(null, {
              reservaId: reserva.id,
            });
            const finalizar = finalizarEstadia.bind(null, {
              reservaId: reserva.id,
            });
            return (
              <TableRow key={reserva.id}>
                <TableCell>
                  {reserva.garaje ? (
                    <Link
                      href={`/garajes/${reserva.garaje.id}`}
                      className='underline text-muted-foreground'
                    >
                      {reserva.garaje.nombre}
                    </Link>
                  ) : (
                    <span className='text-muted-foreground'>
                      (garaje eliminado)
                    </span>
                  )}
                </TableCell>
                <TableCell>{formatearFecha(reserva.fechaInicio)}</TableCell>
                <TableCell>{formatearFecha(reserva.fechaFin)}</TableCell>
                <TableCell>{reserva.cantidadDias}</TableCell>
                <TableCell>
                  {formatearMoneda(reserva.totalAlquiler.toString())}
                </TableCell>
                <TableCell>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      colorEstado[reserva.estado] ?? ''
                    }`}
                  >
                    {reserva.estado.replace('_', ' ').toLowerCase()}
                  </span>
                </TableCell>
                <TableCell>
                  {reserva.contrato ? (
                    <a
                      href={reserva.contrato.archivoPdf}
                      target='_blank'
                      rel='noreferrer'
                      className='text-primary underline'
                    >
                      {reserva.contrato.numero}
                    </a>
                  ) : (
                    <span className='text-muted-foreground'>—</span>
                  )}
                </TableCell>
                <TableCell>
                  {puedeCancelar ? (
                    <FormContainer action={cancelar}>
                      <IconButton accion='eliminar' />
                    </FormContainer>
                  ) : puedeIniciar ? (
                    <FormContainer action={iniciar}>
                      <SubmitButton
                        text='Iniciar estadía'
                        className='h-8 px-3 text-xs'
                      />
                    </FormContainer>
                  ) : reserva.estado === 'EN_CURSO' ? (
                    <div className='flex flex-col gap-2'>
                      <FormContainer action={finalizar}>
                        <SubmitButton
                          text='Finalizar estadía'
                          className='h-8 px-3 text-xs'
                        />
                      </FormContainer>
                      <Link
                        href='/mis-cargas'
                        className='text-primary underline text-xs'
                      >
                        Ver consumo ⚡
                      </Link>
                    </div>
                  ) : reserva.estado === 'FINALIZADA' &&
                    reserva.pago?.estado === 'PENDIENTE' ? (
                    <Link
                      href={`/pagos/${reserva.id}`}
                      className='inline-block rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground'
                    >
                      Pagar {formatearMoneda(reserva.pago.montoTotal.toString())}
                    </Link>
                  ) : reserva.estado === 'FINALIZADA' &&
                    reserva.pago?.estado === 'APROBADO' ? (
                    <div className='flex flex-col gap-1'>
                      <span className='text-xs font-semibold text-primary'>
                        Pagado ✓
                      </span>
                      {!reserva.calificaciones.some(
                        (c) => c.sentido === 'CONDUCTOR_A_GARAJE'
                      ) && (
                        <Link
                          href={`/calificar/${reserva.id}`}
                          className='text-primary underline text-xs'
                        >
                          Calificar garaje
                        </Link>
                      )}
                    </div>
                  ) : reserva.estado === 'FINALIZADA' && !reserva.pago ? (
                    <span className='text-xs text-muted-foreground'>
                      cobro pendiente de lectura
                    </span>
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

export default ReservasPage;
