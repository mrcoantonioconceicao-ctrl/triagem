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

const MAX_HISTORICO_ITENS = 5000;

export function salvarHistoricoTriados(codigos: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    const array = Array.from(codigos);
    const limitado = array.length > MAX_HISTORICO_ITENS ? array.slice(-MAX_HISTORICO_ITENS) : array;
    window.localStorage.setItem(STORAGE_KEY_TRIADOS, JSON.stringify(limitado));
  } catch {
    // Se a quota do navegador for atingida, retém os últimos 1000 itens para não quebrar a deduplicação
    try {
      const reduzido = Array.from(codigos).slice(-1000);
      window.localStorage.setItem(STORAGE_KEY_TRIADOS, JSON.stringify(reduzido));
    } catch {
      // Ignora falhas se a quota estiver severamente esgotada
    }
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
