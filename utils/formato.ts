// Formateadores de presentación.

export const formatearMoneda = (monto: number | string) => {
  const valor = typeof monto === 'string' ? Number(monto) : monto;
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(valor);
};

// Las fechas de reserva se guardan al inicio del dia en UTC (decision de la tesis):
// formateamos en UTC para que no se corran un dia al mostrarlas.
export const formatearFecha = (fecha: Date) => {
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(fecha);
};
