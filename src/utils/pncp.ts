/**
 * Monta o link direto oficial no portal PNCP a partir do número de controle PNCP.
 * Padrão esperado: {CNPJ}-1-{SEQUENCIAL}/{ANO}
 * Exemplo: 46374500000194-1-000142/2026 -> https://pncp.gov.br/app/editais/46374500000194/2026/142
 */
export function montarUrlPncp(numeroControlePncp: string | null | undefined): string | null {
  if (!numeroControlePncp) return null;
  const limpo = numeroControlePncp.trim();
  const match = limpo.match(/^([\d./-]+)-1-(\d+)\/(\d{4})$/);
  if (!match) return null;

  const cnpj = match[1].replace(/\D/g, '');
  if (cnpj.length !== 14) return null;

  const sequencialSemZeros = match[2].replace(/^0+/, '') || '0';
  const ano = match[3];

  return sanitizarLinkOrigem(`https://pncp.gov.br/app/editais/${cnpj}/${ano}/${sequencialSemZeros}`);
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
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
