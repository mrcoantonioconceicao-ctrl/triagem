export type EsferaAdministrativa = 'FEDERAL' | 'ESTADUAL' | 'MUNICIPAL' | 'NAO_INFORMADO';

export type FiltroEsfera = 'TODAS' | 'FEDERAL' | 'ESTADUAL' | 'MUNICIPAL';

export interface PerfilEmpresa {
  nomePreset: string;
  cnaes: string;
  atividades: string;
}

export interface EditalEntrada {
  id: string;
  numero_pncp: string;
  orgao: string;
  uf: string;
  esfera: EsferaAdministrativa;
  valor_estimado: number | null;
  modalidade: string;
  data_publicacao: string;
  origem: 'PNCP_API' | 'LOTE_COLADO';
  texto_completo: string;
  link_origem?: string;
}

export interface TriagemResultadoIA {
  uf: string;
  esfera: EsferaAdministrativa;
  valor_estimado: number;
  objeto_resumido: string;
  match_escopo: boolean;
}

export interface EditalTriado {
  id: string;
  numero_pncp: string;
  orgao: string;
  modalidade: string;
  data_publicacao: string;
  origem: EditalEntrada['origem'];
  trecho_enviado: string;
  caracteres_enviados: number;
  caracteres_originais: number;
  duracao_ms: number;
  ok: boolean;
  erro?: string;
  resultado?: TriagemResultadoIA;
  isNovo?: boolean;
}

export interface TriagemBatchResponse {
  tempo_total_ms: number;
  total_processados: number;
  total_aderentes: number;
  total_descartados: number;
  total_erros: number;
  resultados: EditalTriado[];
}

export interface ProgressoVarreduraPNCP {
  ativo: boolean;
  paginaAtual: number;
  totalPaginasAlvo: number;
  coletados: number;
  mensagem: string;
}

export interface AlertaNovoMatch {
  quantidade: number;
  horario: string;
  itens: EditalTriado[];
}
