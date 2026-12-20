/**
 * Monta o link direto oficial no portal PNCP a partir do número de controle PNCP.
 * Padrão esperado: {CNPJ}-1-{SEQUENCIAL}/{ANO}
 * Exemplo: 46374500000194-1-000142/2026 -> https://pncp.gov.br/app/editais/46374500000194/2026/142
 */
const CNPJ_VALIDO_REGEX = /^(\d{14}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})-1-(\d+)\/(\d{4})$/;

export function montarUrlPncp(numeroControlePncp: string | null | undefined): string | null {
  if (!numeroControlePncp) return null;
  const limpo = numeroControlePncp.trim();
  const match = limpo.match(CNPJ_VALIDO_REGEX);
  if (!match) return null;

  const cnpj = match[1].replace(/\D/g, '');
  if (cnpj.length !== 14) return null;

  const sequencialNum = Number.parseInt(match[2], 10);
  if (!Number.isSafeInteger(sequencialNum) || sequencialNum < 1) return null;

  const ano = Number.parseInt(match[3], 10);
  if (!Number.isInteger(ano) || ano < 2021 || ano > 2100) return null;

  return sanitizarLinkOrigem(`https://pncp.gov.br/app/editais/${cnpj}/${ano}/${sequencialNum}`);
}

/**
 * Tenta localizar um número de controle PNCP válido dentro de um bloco de texto colado manualmente.
 */
export function extrairNumeroControlePncp(texto: string): string | null {
  const match = texto.match(/\b(\d{14}-1-\d+\/\d{4})\b/);
  return match ? match[1] : null;
}

export function sanitizarLinkOrigem(url?: string | null): string | null {
  if (!url) return null;
  const limpa = url.trim();
  if (!limpa) return null;
  try {
    const parsed = new URL(limpa);
    if (parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
