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

// ---------------------------------------------------------------------------
// CPF — mascaramento dedicado (usado ao gerar os dados e nas telas administrativas)
// ---------------------------------------------------------------------------

/** Confere os dígitos verificadores de um CPF (11 dígitos, sem pontuação). */
export function isValidCpf(digits: string): boolean {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) return false;
  const check = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(digits[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return check(9) === Number(digits[9]) && check(10) === Number(digits[10]);
}

// 000.000.000-00, 000 000 000 00, 000.000.00000, 00000000000 ...
const RX_CPF_ANY = /(?<!\d)\d{3}[. ]?\d{3}[. ]?\d{3}[ .-]?\d{2}(?!\d)/g;

/**
 * Substitui todo CPF encontrado no texto por "[CPF oculto]".
 * Com pontuação/espaços, mascara sempre; com 11 dígitos colados, só se os dígitos verificadores
 * baterem (evita esconder telefones e protocolos).
 */
export function maskCpfs(text: string): string {
  return text.replace(RX_CPF_ANY, (m) => {
    const digits = m.replace(/\D/g, "");
    if (digits.length !== 11) return m;
    return m === digits && !isValidCpf(digits) ? m : "[CPF oculto]";
  });
}

/** Exibição parcial de um CPF cadastrado: ***.456.789-** */
export function maskCpfDisplay(cpf: string | null | undefined): string {
  const d = String(cpf ?? "").replace(/\D/g, "");
  if (d.length !== 11) return cpf ? "***.***.***-**" : "";
  return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
}
