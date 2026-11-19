import { misFavoritos } from '@/utils/actions/garaje';
import TarjetaGaraje from '@/components/home/TarjetaGaraje';
import Link from 'next/link';

async function FavoritosPage() {
  const garajes = await misFavoritos();

  if (garajes.length === 0) {
    return (
      <section className='mt-16'>
        <h1 className='text-2xl font-semibold mb-4'>Todavía no tenés favoritos</h1>
        <p className='text-muted-foreground'>
          Tocá el corazón de un garaje en la{' '}
          <Link href='/' className='text-primary underline'>
            portada
          </Link>{' '}
          para guardarlo acá.
        </p>
      </section>
    );
  }

  return (
    <section className='mt-16'>
      <h4 className='mb-8 capitalize'>favoritos: {garajes.length}</h4>
      <div className='grid gap-8 sm:grid-cols-2 lg:grid-cols-3'>
        {garajes.map((garaje) => (
          <TarjetaGaraje key={garaje.id} garaje={garaje} />
        ))}
      </div>
    </section>
  );
}

export default FavoritosPage;
