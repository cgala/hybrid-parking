// CalculadoraEnergia (tesis 10.8.1 §3): formula kWh x tarifa x (1 + margen) y redondeo.
// Modulo puro: lo usan obtenerConsumo (estimado en vivo) y cerrarSesionDeCarga (final).

export const calcularEnergia = ({
  lecturaInicial,
  lecturaActual,
  precioPorKwh,
  margen,
}: {
  lecturaInicial: number;
  lecturaActual: number;
  precioPorKwh: number;
  margen: number;
}) => {
  // kWh con 3 decimales (la resolucion del medidor); nunca negativo
  const kwh = Math.max(
    0,
    Math.round((lecturaActual - lecturaInicial) * 1000) / 1000
  );
  // tarifa aplicada = precio de la ciudad + margen de la plataforma
  const precioConMargen = Math.round(precioPorKwh * (1 + margen) * 100) / 100;
  const costo = Math.round(kwh * precioConMargen * 100) / 100;

  return { kwh, precioConMargen, costo };
};
