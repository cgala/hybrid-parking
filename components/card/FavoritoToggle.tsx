import { auth } from '@clerk/nextjs/server';
import { obtenerIdFavorito } from '@/utils/actions/garaje';
import { BotonCorazonSignIn } from './BotonesFavorito';
import FormularioFavorito from './FormularioFavorito';

async function FavoritoToggle({ garajeId }: { garajeId: string }) {
  const { userId } = auth();
  if (!userId) return <BotonCorazonSignIn />;

  const favoritoId = await obtenerIdFavorito({ garajeId });
  return <FormularioFavorito garajeId={garajeId} favoritoId={favoritoId} />;
}

export default FavoritoToggle;
