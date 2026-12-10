// Mascaramento automático de PII (CPF, telefone, e-mail e números de documento)
// Aplicado a todos os comentários exibidos, em observância à LGPD.

const RX_EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const RX_CPF = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const RX_CNPJ = /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g;
const RX_PHONE = /(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?\d{4,5}-?\d{4}\b/g;
// Sequência genérica de 6+ dígitos consecutivos (RG, protocolo, etc.)
const RX_LONG_DIGITS = /\b\d{6,}\b/g;

export function maskPII(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(RX_EMAIL, "[e-mail oculto]")
    .replace(RX_CNPJ, "[documento oculto]")
    .replace(RX_CPF, "[CPF oculto]")
    .replace(RX_PHONE, "[telefone oculto]")
    .replace(RX_LONG_DIGITS, "[número oculto]");
}
