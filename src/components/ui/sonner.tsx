"use client";

import { Toaster as Sonner, ToasterProps } from "sonner@2.0.3";

// Toaster é o componente que mostra aquelas notificações que aparecem no canto da tela
// Tipo "Perfil criado com sucesso!", "Progresso salvo!", "Erro ao conectar"
// Usamos a biblioteca Sonner que é bem bonita e fácil de usar
// Pra usar: import { toast } from 'sonner@2.0.3' e chamar toast.success("Mensagem aqui!")
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      position="top-right"
      richColors
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };