import { buscarGarajes } from '@/utils/actions/garaje';
import TarjetaGaraje from '@/components/home/TarjetaGaraje';
import FiltrosBusqueda from '@/components/home/FiltrosBusqueda';

type HomeProps = {
  searchParams: { busqueda?: string; zona?: string; carga?: string };
};

async function HomePage({ searchParams }: HomeProps) {
  const garajes = await buscarGarajes({
    busqueda: searchParams.busqueda,
    zona: searchParams.zona,
    conCarga: searchParams.carga === 'si',
  });

  return (
    <section>
      <FiltrosBusqueda searchParams={searchParams} />

      {garajes.length === 0 ? (
        <div className='mt-16 text-center'>
          <h3 className='text-lg font-medium'>No se encontraron garajes</h3>
          <p className='text-muted-foreground mt-1'>
            Probá cambiando la búsqueda o los filtros.
          </p>
        </div>
      ) : (
        <div className='grid gap-8 sm:grid-cols-2 lg:grid-cols-3'>
          {garajes.map((garaje) => (
            <TarjetaGaraje key={garaje.id} garaje={garaje} />
          ))}
        </div>
      )}
    </section>
  );
}

export default HomePage;
