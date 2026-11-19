type NavLink = {
  href: string;
  label: string;
};

export const links: NavLink[] = [
  { href: '/', label: 'inicio' },
  { href: '/favoritos', label: 'favoritos' },
  { href: '/reservas', label: 'mis reservas' },
  { href: '/mis-garajes', label: 'mis garajes' },
  { href: '/reservas-recibidas', label: 'reservas recibidas' },
  { href: '/publicar', label: 'publicar garaje' },
  { href: '/mis-cargas', label: 'mis cargas' },
  { href: '/perfil', label: 'perfil' },
];
