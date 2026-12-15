import { EditalTriado } from '../types/licitacao';
import { montarUrlPncp } from './pncp';

export function formatarMoedaBRL(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) {
    return 'Não informado';
  }
  if (valor === 0) {
    return 'R$ 0,00 (Não informado)';
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
}

export function exportarAderentesJSON(itens: EditalTriado[]) {
  const payload = itens.map((item) => ({
    id: item.id,
    numero_pncp: item.numero_pncp,
    orgao: item.orgao,
    uf: item.resultado?.uf ?? 'NAO_INFORMADO',
    esfera: item.resultado?.esfera ?? 'NAO_INFORMADO',
    valor_estimado: item.resultado?.valor_estimado ?? 0,
    objeto_resumido: item.resultado?.objeto_resumido ?? '',
    match_escopo: item.resultado?.match_escopo ?? false,
    link_pncp: montarUrlPncp(item.numero_pncp) ?? null,
    duracao_ms: item.duracao_ms,
  }));

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  baixarArquivo(blob, `licitacoes_aderentes_${dataHojeISO()}.json`);
}

function escaparCSV(valor: string | number | boolean): string {
  let str = String(valor ?? '');
  // Neutraliza CSV Formula Injection (CWE-1236), inclusive com espaços à esquerda
  if (/^\s*[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[;"\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportarAderentesCSV(itens: EditalTriado[]) {
  const cabecalho = [
    'numero_pncp',
    'orgao',
    'uf',
    'esfera',
    'valor_estimado',
    'objeto_resumido',
    'match_escopo',
    'link_pncp',
    'tempo_triagem_ms',
  ];

  const linhas = itens.map((item) => [
    escaparCSV(item.numero_pncp),
    escaparCSV(item.orgao),
    escaparCSV(item.resultado?.uf ?? 'NAO_INFORMADO'),
    escaparCSV(item.resultado?.esfera ?? 'NAO_INFORMADO'),
    escaparCSV(item.resultado?.valor_estimado ?? 0),
    escaparCSV(item.resultado?.objeto_resumido ?? ''),
    escaparCSV(item.resultado?.match_escopo ? 'ADERENTE' : 'DESCARTADO'),
    escaparCSV(montarUrlPncp(item.numero_pncp) ?? ''),
    escaparCSV(item.duracao_ms),
  ]);

  const conteudo = '\uFEFF' + [cabecalho.join(';'), ...linhas.map((l) => l.join(';'))].join('\r\n');
  const blob = new Blob([conteudo], {
    type: 'text/csv;charset=utf-8',
  });
  baixarArquivo(blob, `licitacoes_aderentes_${dataHojeISO()}.csv`);
}

function dataHojeISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function baixarArquivo(blob: Blob, nomeArquivo: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
