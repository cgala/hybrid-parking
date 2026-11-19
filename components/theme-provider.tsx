"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

// Envoltorio fino sobre el ThemeProvider de next-themes.
// Usamos React.ComponentProps para que funcione con cualquier versión de la librería.
export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
