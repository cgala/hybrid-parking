'use client';

import { Input } from '../ui/input';
import { useSearchParams, useRouter } from 'next/navigation';
import { useDebouncedCallback } from 'use-debounce';
import { useState, useEffect } from 'react';

function NavSearch() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [valor, setValor] = useState(searchParams.get('busqueda') ?? '');

  // Espera 500 ms desde la ultima tecla antes de actualizar la URL
  const actualizarBusqueda = useDebouncedCallback((texto: string) => {
    const params = new URLSearchParams(searchParams);
    if (texto) {
      params.set('busqueda', texto);
    } else {
      params.delete('busqueda');
    }
    router.replace(`/?${params.toString()}`);
  }, 500);

  // Si la URL pierde el parametro (ej: click en el logo), limpia el input
  useEffect(() => {
    if (!searchParams.get('busqueda')) setValor('');
  }, [searchParams]);

  return (
    <Input
      type='text'
      placeholder='Buscá un garaje'
      className='max-w-xs dark:bg-muted'
      value={valor}
      onChange={(e) => {
        setValor(e.target.value);
        actualizarBusqueda(e.target.value);
      }}
    />
  );
}

export default NavSearch;
