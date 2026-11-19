import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// cn = combina clases condicionales (clsx) y resuelve conflictos de Tailwind (tailwind-merge).
// Ej: cn("px-2", isActive && "px-4") -> "px-4" (gana la última, sin duplicar px).
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
