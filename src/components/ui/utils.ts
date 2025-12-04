import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// cn = classnames - é a função mais usada no projeto inteiro!
// Ela combina classes CSS de forma inteligente, mesclando classes do Tailwind
// Exemplo: cn("bg-red-500", "bg-blue-500") => "bg-blue-500" (a última prevalece)
// Usamos em TODOS os componentes da UI pra permitir customização via className
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}