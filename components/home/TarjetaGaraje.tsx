import Image from 'next/image';
import Link from 'next/link';
import { formatearMoneda } from '@/utils/formato';
import FavoritoToggle from '@/components/card/FavoritoToggle';

type TarjetaGarajeProps = {
  garaje: {
    id: string;
    nombre: string;
    zona: string;
    ciudad: string;
    precioPorDia: { toString(): string };
    foto: string;
    conCarga: boolean;
  };
};

function TarjetaGaraje({ garaje }: TarjetaGarajeProps) {
  return (
    <article className='group relative'>
      <Link href={`/garajes/${garaje.id}`}>
        <div className='relative h-[300px] rounded-md overflow-hidden'>
          <Image
            src={garaje.foto}
            alt={garaje.nombre}
            fill
            sizes='(max-width:768px) 100vw, (max-width:1200px) 50vw, 33vw'
            className='object-cover transform group-hover:scale-105 transition-transform duration-500'
          />
          {garaje.conCarga && (
            <span className='absolute top-3 left-3 rounded-full bg-primary text-primary-foreground text-xs font-semibold px-3 py-1'>
              ⚡ con carga
            </span>
          )}
        </div>
        <div className='flex justify-between items-center mt-2'>
          <h3 className='text-sm font-semibold'>{garaje.nombre}</h3>
          <p className='text-sm font-light'>
            {formatearMoneda(garaje.precioPorDia.toString())}
            <span className='text-muted-foreground'> / día</span>
          </p>
        </div>
        <p className='text-sm text-muted-foreground'>
          {garaje.zona}, {garaje.ciudad}
        </p>
      </Link>
      <div className='absolute top-3 right-3 z-10'>
        <FavoritoToggle garajeId={garaje.id} />
      </div>
    </article>
  );
}

export default TarjetaGaraje;
