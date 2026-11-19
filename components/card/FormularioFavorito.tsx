'use client';

import { usePathname } from 'next/navigation';
import FormContainer from '@/components/form/FormContainer';
import { alternarFavorito } from '@/utils/actions/garaje';
import { BotonCorazon } from './BotonesFavorito';

type Props = {
  garajeId: string;
  favoritoId: string | null;
};

function FormularioFavorito({ garajeId, favoritoId }: Props) {
  // la ruta actual viaja a la accion para que revalide ESTA pantalla
  const pathname = usePathname();
  const accion = alternarFavorito.bind(null, { garajeId, favoritoId, pathname });

  return (
    <FormContainer action={accion}>
      <BotonCorazon esFavorito={Boolean(favoritoId)} />
    </FormContainer>
  );
}

export default FormularioFavorito;
