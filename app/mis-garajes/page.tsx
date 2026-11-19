import Link from 'next/link';
import { misGarajes, eliminarGaraje } from '@/utils/actions/garaje';
import FormContainer from '@/components/form/FormContainer';
import { IconButton } from '@/components/form/Buttons';
import { formatearMoneda } from '@/utils/formato';
import { LuPencil } from 'react-icons/lu';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

async function MisGarajesPage() {
  const garajes = await misGarajes();

  if (garajes.length === 0) {
    return (
      <section className='mt-16'>
        <h1 className='text-2xl font-semibold mb-4'>
          Todavía no publicaste ningún garaje
        </h1>
        <Link href='/publicar' className='text-primary underline'>
          Publicá el primero
        </Link>
      </section>
    );
  }

  return (
    <section className='mt-16'>
      <h4 className='mb-4 capitalize'>garajes publicados: {garajes.length}</h4>
      <Table>
        <TableCaption>Tus publicaciones</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
            <TableHead>Precio por día</TableHead>
            <TableHead>Carga eléctrica</TableHead>
            <TableHead>Medidor</TableHead>
            <TableHead>Reservas activas</TableHead>
            <TableHead>Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {garajes.map((garaje) => {
            const eliminar = eliminarGaraje.bind(null, { garajeId: garaje.id });
            return (
              <TableRow key={garaje.id}>
                <TableCell>
                  <Link
                    href={`/garajes/${garaje.id}`}
                    className='underline text-muted-foreground tracking-wide'
                  >
                    {garaje.nombre}
                  </Link>
                </TableCell>
                <TableCell>
                  {formatearMoneda(garaje.precioPorDia.toString())}
                </TableCell>
                <TableCell>{garaje.conCarga ? '⚡ sí' : '—'}</TableCell>
                <TableCell>
                  {garaje.medidor ? (
                    <Link
                      href={`/mis-garajes/${garaje.id}/medidor`}
                      className='text-primary underline'
                    >
                      vinculado
                    </Link>
                  ) : garaje.conCarga ? (
                    <Link
                      href={`/mis-garajes/${garaje.id}/medidor`}
                      className='text-primary underline'
                    >
                      vincular
                    </Link>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell>{garaje._count.reservas}</TableCell>
                <TableCell>
                  <div className='flex items-center gap-x-2'>
                    <Link
                      href={`/mis-garajes/${garaje.id}/editar`}
                      className='p-2 text-foreground/70 hover:text-foreground'
                    >
                      <LuPencil className='h-4 w-4' />
                    </Link>
                    <FormContainer action={eliminar}>
                      <IconButton accion='eliminar' />
                    </FormContainer>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </section>
  );
}

export default MisGarajesPage;
