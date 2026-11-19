import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

// Cadena de responsabilidad (tesis 10.8.2): admin -> sesión -> pantalla.

const esRutaPublica = createRouteMatcher([
  '/',
  '/garajes(.*)',
  '/como-funciona',
  '/api/mercadopago',
]);

const esRutaAdmin = createRouteMatcher(['/admin(.*)']);

export default clerkMiddleware((auth, req) => {
  // Eslabón 1: ¿ruta de administración? Solo el admin pasa.
  const esAdmin = auth().userId === process.env.ADMIN_USER_ID;
  if (esRutaAdmin(req) && !esAdmin) {
    return NextResponse.redirect(new URL('/', req.url));
  }
  // Eslabón 2: si la ruta no es pública, exige sesión.
  if (!esRutaPublica(req)) auth().protect();
  // Eslabón 3: la request sigue a la pantalla.
});

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
};
