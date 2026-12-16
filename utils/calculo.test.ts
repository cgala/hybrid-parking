import { describe, it, expect } from 'vitest';
import { calcularTotales, COMISION } from './calculo';

// Seccion 10.9 del TFI: calcularTotales es codigo secuencial (sin if ni
// bucles): un solo camino completo, un caso cubre toda la estructura.
// Los casos extra provienen del analisis de valores limite (caja negra).

describe('calcularTotales (Reserva.calcularTotal, tesis 10.8.1)', () => {
  it('rango de 3 dias ambos inclusive: del 10 al 12 a $4000/dia', () => {
    const resultado = calcularTotales({
      precioPorDia: 4000,
      desde: new Date('2026-12-10'),
      hasta: new Date('2026-12-12'),
    });

    expect(resultado.cantidadDias).toBe(3);      // 10, 11 Y 12: el +1
    expect(resultado.totalAlquiler).toBe(12000); // 3 x 4000
    expect(resultado.comision).toBe(1800);       // 15% de 12000
    expect(resultado.netoPropietario).toBe(10200);
  });

  // Valor limite: la reserva mas corta posible
  it('mismo dia de inicio y fin = 1 dia', () => {
    const resultado = calcularTotales({
      precioPorDia: 4000,
      desde: new Date('2026-12-20'),
      hasta: new Date('2026-12-20'),
    });

    expect(resultado.cantidadDias).toBe(1);
    expect(resultado.totalAlquiler).toBe(4000);
  });

  // Regla de negocio de la tesis: la comision es 15% y solo sobre alquiler
  it('la comision de la plataforma es el 15%', () => {
    expect(COMISION).toBe(0.15);
  });
});
