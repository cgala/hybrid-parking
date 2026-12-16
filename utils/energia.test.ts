import { describe, it, expect } from 'vitest';
import { calcularEnergia } from './energia';

// Seccion 10.9 del TFI: conjunto de prueba T = { d1, d2 } de caja blanca.
// Un caso por cada rama del unico if de la funcion (el Math.max destapado),
// por lo que T satisface todos los criterios de cubrimiento del apunte:
// sentencias, flechas, condiciones y caminos.

describe('calcularEnergia (CalculadoraEnergia, tesis 10.8.1)', () => {
  // d1 — camino r >= 0 (rama "kwh = r").
  // Caso verificado contra el hardware real.
  it('d1: consumo normal: 0.110 kWh a tarifa EPE 440.81 con margen 1%', () => {
    const resultado = calcularEnergia({
      lecturaInicial: 4.62,
      lecturaActual: 4.73,
      precioPorKwh: 440.81,
      margen: 0.01,
    });

    expect(resultado.kwh).toBe(0.11);
    expect(resultado.precioConMargen).toBe(445.22);
    expect(resultado.costo).toBe(48.97);
  });

  // d2 — camino r < 0 (rama "kwh = 0"): medidor reseteado en plena sesion.
  // El piso de Math.max garantiza que NUNCA se cobra consumo negativo.
  it('d2: medidor reseteado: consumo 0 y costo 0, jamas negativo', () => {
    const resultado = calcularEnergia({
      lecturaInicial: 4.62,
      lecturaActual: 0.05,
      precioPorKwh: 440.81,
      margen: 0.01,
    });

    expect(resultado.kwh).toBe(0);
    expect(resultado.precioConMargen).toBe(445.22);
    expect(resultado.costo).toBe(0);
  });
});
