const STORAGE_KEY_TRIADOS = 'licitradar:triados_pncp_v1';

export function carregarHistoricoTriados(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_TRIADOS);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    );
  } catch {
    return new Set();
  }
}

export function salvarHistoricoTriados(codigos: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_TRIADOS, JSON.stringify(Array.from(codigos)));
  } catch {
    // Ignora falhas de quota do navegador
  }
}

export function limparHistoricoTriadosStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY_TRIADOS);
  } catch {
    // Ignora erros de armazenamento
  }
}
