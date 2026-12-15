import { createClient } from '@supabase/supabase-js';

// ServicioStorage (tesis 10.8.1 §3): patrón Adaptador sobre Supabase Storage.
// El resto de la app solo conoce subirImagen / subirPdf; si mañana cambiamos
// de proveedor de archivos, solo se toca este módulo.

export interface AlmacenDeArchivos {
  subirImagen(imagen: File): Promise<string>;
  subirPdf(archivo: Buffer, nombreArchivo: string): Promise<string>;
}

const bucket = 'hybrid-parking';

const url = process.env.SUPABASE_URL as string;
const key = process.env.SUPABASE_KEY as string;

const supabase = createClient(url, key);

export const subirImagen = async (imagen: File) => {
  // El nombre original puede traer espacios o acentos que rompen la URL:
  // generamos un nombre seguro y conservamos solo la extensión.
  const extension = imagen.name.split('.').pop() ?? 'jpg';
  const aleatorio = Math.random().toString(36).slice(2, 8);
  const nombreUnico = `${Date.now()}-${aleatorio}.${extension}`;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(nombreUnico, imagen, { cacheControl: '3600' });

  if (error || !data) {
    console.log('Error de Supabase Storage:', error);
    throw new Error(
      `No se pudo subir la imagen: ${error?.message ?? 'motivo desconocido'}`
    );
  }

  return supabase.storage.from(bucket).getPublicUrl(nombreUnico).data.publicUrl;
};

export const subirPdf = async (archivo: Buffer, nombreArchivo: string) => {
  const ruta = `contratos/${nombreArchivo}`;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(ruta, archivo, {
      contentType: 'application/pdf',
      cacheControl: '3600',
    });

  if (error || !data) {
    console.log('Error de Supabase Storage (PDF):', error);
    throw new Error(
      `No se pudo subir el contrato: ${error?.message ?? 'motivo desconocido'}`
    );
  }

  return supabase.storage.from(bucket).getPublicUrl(ruta).data.publicUrl;
};

// El adaptador, verificado contra el contrato: si una firma no coincide,
// TypeScript marca error aca mismo. (Solo tipos: se borra al compilar.)
export const almacenSupabase: AlmacenDeArchivos = {
  subirImagen: subirImagen,
  subirPdf: subirPdf,
};
