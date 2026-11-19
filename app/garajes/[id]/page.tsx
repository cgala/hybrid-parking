import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { redirect } from 'next/navigation';
import { obtenerGaraje } from '@/utils/actions/garaje';
import FavoritoToggle from '@/components/card/FavoritoToggle';
import ListaCalificaciones from '@/components/garaje/ListaCalificaciones';
import PanelCarga from '@/components/garaje/PanelCarga';
import PanelReserva from '@/components/garaje/PanelReserva';
import { formatearMoneda } from '@/utils/formato';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

// Leaflet usa window: solo puede cargarse en el navegador (sin SSR)
const MapaGaraje = dynamic(() => import('@/components/garaje/MapaGaraje'), {
  ssr: false,
  loading: () => (
    <div className='mt-4 h-[300px] w-full animate-pulse rounded-md bg-muted' />
  ),
});

async function FichaGarajePage({ params }: { params: { id: string } }) {
  const garaje = await obtenerGaraje(params.id);
  if (!garaje) redirect('/');

  return (
    <section>
      <Breadcrumb className='mb-4'>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href='/'>Inicio</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{garaje.nombre}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <header className='flex justify-between items-center mb-6'>
        <h1 className='text-3xl font-bold'>{garaje.nombre}</h1>
        <FavoritoToggle garajeId={garaje.id} />
      </header>

      <div className='relative h-[320px] md:h-[420px] rounded-md overflow-hidden mb-8'>
        <Image
          src={garaje.foto}
          alt={garaje.nombre}
          fill
          sizes='100vw'
          priority
          className='object-cover'
        />
      </div>

      <div className='grid gap-10 lg:grid-cols-12'>
        {/* columna principal */}
        <div className='lg:col-span-8'>
          <p className='text-sm text-muted-foreground'>
            {garaje.categoria} · {garaje.zona}, {garaje.ciudad} ·{' '}
            {garaje.direccion}
          </p>

          <div className='flex flex-wrap gap-4 mt-4 text-sm'>
            <span className='border rounded-full px-4 py-1'>
              {garaje.ancho.toString()} × {garaje.largo.toString()} ×{' '}
              {garaje.alto.toString()} m
            </span>
            <span className='border rounded-full px-4 py-1'>
              {garaje.techado ? 'Techado' : 'Descubierto'}
            </span>
            <span className='border rounded-full px-4 py-1'>
              {formatearMoneda(garaje.precioPorDia.toString())} / día
            </span>
          </div>

          <div className='flex items-center gap-3 mt-6'>
            <img
              src={garaje.propietario.fotoPerfil}
              alt={garaje.propietario.nombre}
              className='w-9 h-9 rounded-full object-cover'
            />
            <p className='text-sm'>
              Publicado por{' '}
              <span className='font-medium'>
                {garaje.propietario.nombre} {garaje.propietario.apellido}
              </span>
            </p>
          </div>

          <h2 className='text-xl font-semibold mt-8 mb-2'>Descripción</h2>
          <p className='leading-relaxed text-muted-foreground'>
            {garaje.descripcion}
          </p>

          <h2 className='text-xl font-semibold mt-8 mb-2'>Ubicación</h2>
          <MapaGaraje
            latitud={garaje.latitud}
            longitud={garaje.longitud}
            nombre={garaje.nombre}
          />

          <ListaCalificaciones garajeId={garaje.id} />
        </div>

        {/* columna lateral */}
        <div className='lg:col-span-4 flex flex-col gap-6'>
          {garaje.conCarga && (
            <PanelCarga
              nivelCarga={garaje.nivelCarga}
              ciudad={garaje.ciudad}
              medidor={garaje.medidor}
            />
          )}

          <PanelReserva
            garajeId={garaje.id}
            precioPorDia={Number(garaje.precioPorDia)}
          />
        </div>
      </div>
    </section>
  );
}

export default FichaGarajePage;
