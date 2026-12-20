import { sanitizarLinkOrigem } from "../utils/pncp.ts";

export interface PncpEditalRaw {
  numeroControlePNCP?: string;
  ufSigla?: string;
  unidadeOrgao?: { ufSigla?: string };
  esferaId?: string;
  esferaNome?: string;
  orgaoEntidade?: { razaoSocial?: string };
  objetoCompra?: string;
  valorTotalEstimado?: number | string;
  linkSistemaOrigem?: string;
  dataPublicacaoPncp?: string;
  [key: string]: unknown;
}

export interface EditalNormalizado {
  numero_controle_pncp: string;
  uf: string | null;
  esfera: "FEDERAL" | "ESTADUAL" | "MUNICIPAL" | "NAO_INFORMADO";
  orgao_razao_social: string;
  objeto_compra: string;
  valor_estimado: number;
  link_origem: string | null;
  data_publicacao: string | null;
  payload_raw: PncpEditalRaw;
}

export interface IngestStore {
  marcarExecucao(fonte: string, status: "running" | "ok" | "error", ultimoErro?: string | null): Promise<void>;
  salvarCursor(fonte: string, cursor: string | null): Promise<void>;
  upsertEditais(editais: EditalNormalizado[]): Promise<{ inseridos: number; atualizados: number }>;
}

export interface FetchFn {
  (input: string, init?: RequestInit): Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;
}

export interface WorkerOptions {
  uf: string;
  dataInicial: string; // YYYYMMDD
  dataFinal: string;   // YYYYMMDD
  modalidadeCodigo?: number;
  tamanhoPagina?: number;
  maxPaginas?: number;
  maxRetries429?: number;
  baseBackoffMs?: number;
  store: IngestStore;
  fetchImpl?: FetchFn;
  sleepImpl?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function normalizarEsfera(raw?: string): EditalNormalizado["esfera"] {
  const v = (raw ?? "").trim().toUpperCase();
  if (v === "F" || v.includes("FEDERAL")) return "FEDERAL";
  if (v === "E" || v.includes("ESTADUAL")) return "ESTADUAL";
  if (v === "M" || v.includes("MUNICIPAL")) return "MUNICIPAL";
  return "NAO_INFORMADO";
}

function normalizarValor(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val) && val >= 0) return Number(val.toFixed(2));
  if (typeof val === "string") {
    const parsed = Number(val.replace(",", "."));
    if (Number.isFinite(parsed) && parsed >= 0) return Number(parsed.toFixed(2));
  }
  return 0;
}

export function normalizarEditalPncp(raw: PncpEditalRaw): EditalNormalizado | null {
  const numero = (raw.numeroControlePNCP ?? "").trim();
  if (!numero) return null;

  const ufRaw = (raw.ufSigla ?? raw.unidadeOrgao?.ufSigla ?? "").trim().toUpperCase();
  const uf = /^[A-Z]{2}$/.test(ufRaw) ? ufRaw : null;
  const linkSanitizado = sanitizarLinkOrigem(raw.linkSistemaOrigem ?? null);

  return {
    numero_controle_pncp: numero,
    uf,
    esfera: normalizarEsfera(raw.esferaNome ?? raw.esferaId),
    orgao_razao_social: (raw.orgaoEntidade?.razaoSocial ?? "Órgão não informado").trim(),
    objeto_compra: (raw.objetoCompra ?? "").trim(),
    valor_estimado: normalizarValor(raw.valorTotalEstimado),
    link_origem: linkSanitizado,
    data_publicacao: raw.dataPublicacaoPncp ?? null,
    payload_raw: raw,
  };
}

function montarUrlConsultaPncp(params: {
  dataInicial: string;
  dataFinal: string;
  uf: string;
  modalidadeCodigo?: number;
  pagina: number;
  tamanhoPagina: number;
}): string {
  const qs = new URLSearchParams({
    dataInicial: params.dataInicial,
    dataFinal: params.dataFinal,
    uf: params.uf.toUpperCase(),
    pagina: String(params.pagina),
    tamanhoPagina: String(params.tamanhoPagina),
  });
  if (typeof params.modalidadeCodigo === "number") {
    qs.set("codigoModalidadeContratacao", String(params.modalidadeCodigo));
  }
  return `https://pncp.gov.br/api/consulta/v1/contratacoes/publicacao?${qs.toString()}`;
}

export async function executarIngestaoPncp(opts: WorkerOptions): Promise<{
  paginasProcessadas: number;
  totalRecebidos: number;
  inseridos: number;
  atualizados: number;
}> {
  const fonte = `pncp:${opts.uf.toUpperCase()}`;
  const fetchImpl: FetchFn = opts.fetchImpl ?? (fetch as unknown as FetchFn);
  const sleep = opts.sleepImpl ?? defaultSleep;
  const tamanhoPagina = opts.tamanhoPagina ?? 50;
  const maxPaginas = opts.maxPaginas ?? 5;
  const maxRetries429 = opts.maxRetries429 ?? 4;
  const baseBackoffMs = opts.baseBackoffMs ?? 1000;

  let paginasProcessadas = 0;
  let totalRecebidos = 0;
  let inseridos = 0;
  let atualizados = 0;

  await opts.store.marcarExecucao(fonte, "running", null);

  try {
    for (let pagina = 1; pagina <= maxPaginas; pagina++) {
      const url = montarUrlConsultaPncp({
        dataInicial: opts.dataInicial,
        dataFinal: opts.dataFinal,
        uf: opts.uf,
        modalidadeCodigo: opts.modalidadeCodigo,
        pagina,
        tamanhoPagina,
      });

      let tentativa = 0;
      let data: { data?: PncpEditalRaw[]; totalPaginas?: number } | null = null;

      while (true) {
        const res = await fetchImpl(url, { headers: { Accept: "application/json" } });
        if (res.status === 429) {
          if (tentativa >= maxRetries429) {
            throw new Error(`PNCP retornou 429 após ${maxRetries429} tentativas na página ${pagina}`);
          }
          const espera = baseBackoffMs * 2 ** tentativa;
          tentativa++;
          await sleep(espera);
          continue;
        }
        if (!res.ok) {
          throw new Error(`Falha ao consultar PNCP (HTTP ${res.status}) na página ${pagina}`);
        }
        data = (await res.json()) as { data?: PncpEditalRaw[]; totalPaginas?: number };
        break;
      }

      const itens = Array.isArray(data?.data) ? data.data : [];
      paginasProcessadas++;
      totalRecebidos += itens.length;

      const normalizados = itens
        .map(normalizarEditalPncp)
        .filter((item): item is EditalNormalizado => item !== null);

      if (normalizados.length > 0) {
        const resUpsert = await opts.store.upsertEditais(normalizados);
        inseridos += resUpsert.inseridos;
        atualizados += resUpsert.atualizados;
      }

      await opts.store.salvarCursor(fonte, `${opts.dataFinal}:pagina=${pagina}`);

      const totalPaginas = typeof data?.totalPaginas === "number" ? data.totalPaginas : pagina;
      if (itens.length === 0 || pagina >= totalPaginas) break;
    }

    await opts.store.marcarExecucao(fonte, "ok", null);
    return { paginasProcessadas, totalRecebidos, inseridos, atualizados };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await opts.store.marcarExecucao(fonte, "error", msg);
    throw err;
  }
}
