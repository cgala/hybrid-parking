// GeneradorContrato (tesis 10.8.1 §3): generar(reserva) -> PDF numerado.
// Usa pdf-lib (genera el PDF en memoria, sin dependencias nativas).

import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import db from '@/utils/db';
import { formatearFecha, formatearMoneda } from '@/utils/formato';

// Numero correlativo unico: HP-AAAA-NNNN (Contrato.numero es @unique en el esquema)
export const generarNumeroContrato = async () => {
  const anio = new Date().getFullYear();
  const cantidad = await db.contrato.count();
  return `HP-${anio}-${String(cantidad + 1).padStart(4, '0')}`;
};

export type DatosContrato = {
  numero: string;
  conductor: { nombre: string; apellido: string; email: string };
  propietario: { nombre: string; apellido: string };
  garaje: { nombre: string; direccion: string; zona: string; ciudad: string };
  fechaInicio: Date;
  fechaFin: Date;
  cantidadDias: number;
  totalAlquiler: number;
  terminosAceptadosEn: Date;
};

// La aceptacion es un instante real (no una fecha de reserva): se muestra
// con hora, en horario argentino.
const formatearFechaHora = (fecha: Date) =>
  new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(fecha) + ' hs';

export const generarPdfContrato = async (datos: DatosContrato): Promise<Buffer> => {
  const documento = await PDFDocument.create();
  const pagina = documento.addPage([595.28, 841.89]); // A4
  const normal = await documento.embedFont(StandardFonts.Helvetica);
  const negrita = await documento.embedFont(StandardFonts.HelveticaBold);

  // pdf-lib mide desde la esquina INFERIOR izquierda: y arranca arriba y baja
  let y = 780;
  const linea = (
    texto: string,
    opciones: { negrita?: boolean; tamanio?: number; salto?: number } = {}
  ) => {
    pagina.drawText(texto, {
      x: 60,
      y,
      size: opciones.tamanio ?? 11,
      font: opciones.negrita ? negrita : normal,
      color: rgb(0.1, 0.1, 0.1),
    });
    y -= opciones.salto ?? 20;
  };

  linea('HYBRID PARKING', { negrita: true, tamanio: 18, salto: 10 });
  pagina.drawRectangle({
    x: 60,
    y: y + 2,
    width: 475,
    height: 2,
    color: rgb(0.09, 0.64, 0.29), // el verde de la marca
  });
  y -= 26;

  linea(`Contrato de alquiler de garaje N° ${datos.numero}`, {
    negrita: true,
    tamanio: 14,
    salto: 26,
  });
  linea(`Fecha de generación: ${formatearFecha(new Date())}`, { salto: 30 });

  linea('PARTES', { negrita: true, salto: 22 });
  linea(
    `Propietario: ${datos.propietario.nombre} ${datos.propietario.apellido}`
  );
  linea(
    `Conductor: ${datos.conductor.nombre} ${datos.conductor.apellido} (${datos.conductor.email})`,
    { salto: 30 }
  );

  linea('OBJETO', { negrita: true, salto: 22 });
  linea(`Garaje: ${datos.garaje.nombre}`);
  linea(
    `Ubicación: ${datos.garaje.direccion} — ${datos.garaje.zona}, ${datos.garaje.ciudad}`,
    { salto: 30 }
  );

  linea('PERÍODO Y PRECIO', { negrita: true, salto: 22 });
  linea(
    `Desde el ${formatearFecha(datos.fechaInicio)} hasta el ${formatearFecha(
      datos.fechaFin
    )} (${datos.cantidadDias} día${datos.cantidadDias > 1 ? 's' : ''}, ambos incluidos)`
  );
  linea(`Total del alquiler: ${formatearMoneda(datos.totalAlquiler)}`, {
    salto: 30,
  });

  linea('CONDICIONES', { negrita: true, salto: 22 });
  linea('El pago se realiza al finalizar la estadía por los medios habilitados.');
  linea('Si el garaje incluye punto de carga, la energía consumida se liquida');
  linea('según el medidor inteligente y la tarifa vigente de la ciudad.', {
    salto: 34,
  });

  linea('CONSTANCIA DE ACEPTACIÓN ELECTRÓNICA', { negrita: true, salto: 22 });
  linea(
    'Contrato celebrado por medios electrónicos (arts. 1015 y 1106 del Código'
  );
  linea('Civil y Comercial; Ley 25.506, art. 5 — firma electrónica).', {
    salto: 26,
  });
  linea(
    `El conductor ${datos.conductor.nombre} ${datos.conductor.apellido} aceptó los términos y condiciones`
  );
  linea(
    `el ${formatearFechaHora(datos.terminosAceptadosEn)}, quedando registrado junto con el presente`
  );
  linea(`documento N° ${datos.numero}, generado y resguardado por Hybrid Parking.`, {
    salto: 26,
  });
  linea(
    'El propietario manifestó su consentimiento al publicar y mantener activa'
  );
  linea('la oferta del garaje en la plataforma.');

  const bytes = await documento.save();
  return Buffer.from(bytes);
};
