import Link from 'next/link';
import { zonas } from '@/utils/listas';

type FiltrosProps = {
  searchParams: { busqueda?: string; zona?: string; carga?: string };
};

// Arma la URL de un filtro conservando los demas parametros
function armarHref(
  actual: FiltrosProps['searchParams'],
  cambios: { zona?: string | null; carga?: string | null }
) {
  const params = new URLSearchParams();
  if (actual.busqueda) params.set('busqueda', actual.busqueda);

  const zona = cambios.zona === undefined ? actual.zona : cambios.zona;
  const carga = cambios.carga === undefined ? actual.carga : cambios.carga;
  if (zona) params.set('zona', zona);
  if (carga) params.set('carga', carga);

  const query = params.toString();
  return query ? `/?${query}` : '/';
}

function FiltrosBusqueda({ searchParams }: FiltrosProps) {
  const base = 'rounded-full border px-4 py-1 text-sm transition-colors';
  const activo = 'bg-primary text-primary-foreground border-primary';
  const inactivo = 'hover:bg-muted';

  return (
    <div className='flex flex-wrap items-center gap-3 mb-8'>
      <Link
        href={armarHref(searchParams, { zona: null })}
        className={`${base} ${!searchParams.zona ? activo : inactivo}`}
      >
        Todas las zonas
      </Link>
      {zonas.map((zona) => (
        <Link
          key={zona}
          href={armarHref(searchParams, { zona })}
          className={`${base} ${searchParams.zona === zona ? activo : inactivo}`}
        >
          {zona}
        </Link>
      ))}
      <span className='mx-2 h-5 w-px bg-border' />
      <Link
        href={armarHref(searchParams, {
          carga: searchParams.carga === 'si' ? null : 'si',
        })}
        className={`${base} ${searchParams.carga === 'si' ? activo : inactivo}`}
      >
        ⚡ Con carga eléctrica
      </Link>
    </div>
  );
}

export default FiltrosBusqueda;
