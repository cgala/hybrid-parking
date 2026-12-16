// Calculos de dinero de la reserva (tesis 10.8.1: Reserva.calcularTotal).
// Es un modulo puro (sin 'use server') para poder usarlo en el servidor
// (crearReserva) y en el cliente (resumen en vivo del calendario).

export const COMISION = 0.15; // 15 % sobre el alquiler, la paga el propietario

//horas × minutos × segundos × milisegundos = 86.400.000
const MS_POR_DIA = 24 * 60 * 60 * 1000;

export const calcularTotales = ({
  precioPorDia,
  desde,
  hasta,
}: {
  precioPorDia: number;
  desde: Date;
  hasta: Date;
}) => {
  // Ambos dias incluidos (decision de la tesis): 10 al 12 = 3 dias
  const cantidadDias =
    Math.round((hasta.getTime() - desde.getTime()) / MS_POR_DIA) + 1;
  const totalAlquiler = cantidadDias * precioPorDia;
  const comision = Math.round(totalAlquiler * COMISION * 100) / 100;
  const netoPropietario = totalAlquiler - comision;

  return { cantidadDias, totalAlquiler, comision, netoPropietario };
};
