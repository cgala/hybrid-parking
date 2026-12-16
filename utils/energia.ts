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
  //paso 1:  0.1099999 × 1000  =  109.9999
  //paso 2:  Math.round(109.9999)  =  110
  //paso 3:  110 ÷ 1000  =  0.110
  const kwh = Math.max(
    0,
    Math.round((lecturaActual - lecturaInicial) * 1000) / 1000
  );

  // tarifa aplicada = precio de la ciudad + margen de la plataforma
  // Tarifa con el margen de la plataforma. Ej: 440.81 × (1 + 0.01) = 445.2181
  //   → ida:    445.2181 × 100 = 44521.81
  //   → round:  44522
  //   → vuelta: 44522 / 100 = 445.22  ($/kWh, redondeado a centavos)
  
  const precioConMargen = Math.round(precioPorKwh * (1 + margen) * 100) / 100;
  // Costo de la sesion. Ej: 0.110 kWh × 445.22 = 48.9742
  //   → ida:    48.9742 × 100 = 4897.42
  //   → round:  4897
  //   → vuelta: 4897 / 100 = 48.97  (los $49 de la pantalla Mis cargas)
  const costo = Math.round(kwh * precioConMargen * 100) / 100;

  return { kwh, precioConMargen, costo };
};
