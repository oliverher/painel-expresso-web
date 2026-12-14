import { createFileRoute, redirect } from "@tanstack/react-router";

// A capa foi retirada; o endereço antigo continua válido e leva à Visão Geral.
export const Route = createFileRoute("/capa")({
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});
