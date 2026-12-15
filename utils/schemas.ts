import * as z from 'zod';
import { ZodSchema } from 'zod';

export const esquemaPerfil = z.object({
  nombre: z.string().min(2, { message: 'El nombre debe tener al menos 2 caracteres' }),
  apellido: z.string().min(2, { message: 'El apellido debe tener al menos 2 caracteres' }),
  nombreUsuario: z.string().min(2, { message: 'El nombre de usuario debe tener al menos 2 caracteres' }),
});

export const esquemaGaraje = z.object({
  nombre: z
    .string()
    .min(2, { message: 'El nombre debe tener al menos 2 caracteres' })
    .max(100, { message: 'El nombre no puede superar los 100 caracteres' }),
  descripcion: z.string().refine(
    (texto) => {
      const palabras = texto.trim().split(/\s+/).length;
      return palabras >= 10 && palabras <= 1000;
    },
    { message: 'La descripción debe tener entre 10 y 1000 palabras' }
  ),
  categoria: z.string().min(1, { message: 'Elegí una categoría' }),
  direccion: z.string().min(5, { message: 'Ingresá la dirección' }),
  ciudad: z.string().min(2, { message: 'Ingresá la ciudad' }),
  zona: z.string().min(1, { message: 'Elegí una zona' }),
  latitud: z.coerce.number().min(-90).max(90),
  longitud: z.coerce.number().min(-180).max(180),
  ancho: z.coerce.number().positive({ message: 'El ancho debe ser mayor a 0' }).max(99.99),
  largo: z.coerce.number().positive({ message: 'El largo debe ser mayor a 0' }).max(99.99),
  alto: z.coerce.number().positive({ message: 'El alto debe ser mayor a 0' }).max(99.99),
  techado: z.coerce.boolean(),
  precioPorDia: z.coerce
    .number()
    .positive({ message: 'El precio por día debe ser mayor a 0' }),
  conCarga: z.coerce.boolean(),
  nivelCarga: z.enum(['LENTA_10A', 'SEMIRAPIDA_20A']).optional(),
});

const validarArchivoImagen = () => {
  const maxMB = 1;
  return z
    .instanceof(File)
    .refine((archivo) => archivo.size > 0, { message: 'Elegí una foto' })
    .refine((archivo) => archivo.size <= maxMB * 1024 * 1024, {
      message: `La imagen no puede superar ${maxMB} MB`,
    })
    .refine((archivo) => archivo.type.startsWith('image/'), {
      message: 'El archivo debe ser una imagen',
    });
};

export const esquemaImagen = z.object({
  imagen: validarArchivoImagen(),
});

export const esquemaReserva = z
  .object({
    garajeId: z.string().min(1),
    fechaInicio: z.coerce.date({
      errorMap: () => ({ message: 'Elegí las fechas en el calendario' }),
    }),
    fechaFin: z.coerce.date({
      errorMap: () => ({ message: 'Elegí las fechas en el calendario' }),
    }),
  })
  .refine((datos) => datos.fechaFin >= datos.fechaInicio, {
    message: 'El rango de fechas es inválido',
  });

export const esquemaCalificacion = z.object({
  reservaId: z.string().min(1),
  puntaje: z.coerce
    .number()
    .int()
    .min(1, { message: 'El puntaje va de 1 a 5' })
    .max(5, { message: 'El puntaje va de 1 a 5' }),
  comentario: z
    .string()
    .min(10, { message: 'El comentario debe tener al menos 10 caracteres' })
    .max(1000, { message: 'El comentario no puede superar los 1000 caracteres' }),
  // El checkbox llega como 'on' o no llega: coerce lo convierte a boolean
  incumplimiento: z.coerce.boolean().optional().default(false),
});

export function validarConEsquema<T>(schema: ZodSchema<T>, data: unknown): T {
  //safeParse
  //{ success: true,  data: {...} }     // absuelto: datos limpios y tipados
  //{ success: false, error: {...} }    // culpable: el detalle de cada cargo
  const result = schema.safeParse(data);

  if (!result.success) {
    const errors = result.error.errors.map((error) => error.message);
    throw new Error(errors.join(', '));
  }
  return result.data;
}
