import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Download,
  FileJson,
  Eye,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { EditalTriado, TriagemBatchResponse } from '../types/licitacao';
import {
  exportarAderentesCSV,
  exportarAderentesJSON,
  formatarMoedaBRL,
} from '../utils/export';
import { montarUrlPncp } from '../utils/pncp';

interface PainelTriagemSectionProps {
  triagem: TriagemBatchResponse | null;
  carregando: boolean;
  erroGeral: string | null;
  quantidadeEsperada: number;
  onInspecionarTriado: (item: EditalTriado) => void;
}

type AbaTriagem = 'ADERENTES' | 'DESCARTADOS' | 'ERROS';

export const PainelTriagemSection: React.FC<PainelTriagemSectionProps> = ({
  triagem,
  carregando,
  erroGeral,
  quantidadeEsperada,
  onInspecionarTriado,
}) => {
  const [abaAtiva, setAbaAtiva] = useState<AbaTriagem>('ADERENTES');

  const aderentes = (triagem?.resultados.filter((r) => r.ok && r.resultado?.match_escopo === true) ?? [])
    .slice()
    .sort((a, b) => Number(Boolean(b.isNovo)) - Number(Boolean(a.isNovo)));
  const descartados = triagem?.resultados.filter((r) => r.ok && r.resultado?.match_escopo === false) ?? [];
  const erros = triagem?.resultados.filter((r) => !r.ok) ?? [];

  const listaExibida =
    abaAtiva === 'ADERENTES'
      ? aderentes
      : abaAtiva === 'DESCARTADOS'
        ? descartados
        : erros;

  return (
    <section
      id="triagem"
      aria-labelledby="triagem-heading"
      className="border border-slate-800/90 bg-[#0E1523] rounded-lg p-6 space-y-5"
    >
      {/* Cabeçalho e Ações de Exportação */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h2 id="triagem-heading" className="text-lg font-semibold text-slate-100 tracking-tight">
            3. Painel de Triagem (Camada 2 — Resultado IA)
          </h2>
          {triagem ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1">
              <span className="inline-flex items-center gap-1.5 font-mono text-slate-200 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
                Tempo total: {triagem.tempo_total_ms.toLocaleString('pt-BR')} ms
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {triagem.total_processados} editais analisados
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-400 tabular-nums">
                {triagem.total_aderentes} aderentes
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400 tabular-nums">
                {triagem.total_descartados} descartados
              </span>
            </div>
          ) : (
            <p className="text-sm text-slate-400 mt-1">
              Execute a triagem em lote na Camada 1 para classificar editais aderentes ao seu CNAE.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={aderentes.length === 0}
            onClick={() => exportarAderentesJSON(aderentes)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#131C2E] hover:bg-[#19243B] disabled:opacity-40 disabled:pointer-events-none text-slate-200 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5 text-blue-400" />
            Exportar JSON ({aderentes.length})
          </button>

          <button
            type="button"
            disabled={aderentes.length === 0}
            onClick={() => exportarAderentesCSV(aderentes)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#131C2E] hover:bg-[#19243B] disabled:opacity-40 disabled:pointer-events-none text-slate-200 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            Exportar CSV ({aderentes.length})
          </button>
        </div>
      </div>

      {/* Erro global do endpoint */}
      {erroGeral && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 border border-rose-500/40 bg-rose-950/30 rounded-md text-sm text-rose-200"
        >
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Falha na execução da triagem em lote</p>
            <p className="text-xs text-rose-300/90 mt-1">{erroGeral}</p>
          </div>
        </div>
      )}

      {/* Abas Simples */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 p-1 bg-[#090D16] border border-slate-800 rounded-md"
          role="tablist"
          aria-label="Resultado da triagem"
        >
          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === 'ADERENTES'}
            onClick={() => setAbaAtiva('ADERENTES')}
            className={`px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              abaAtiva === 'ADERENTES'
                ? 'bg-[#172338] text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            Aderentes (Match) ({aderentes.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === 'DESCARTADOS'}
            onClick={() => setAbaAtiva('DESCARTADOS')}
            className={`px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              abaAtiva === 'DESCARTADOS'
                ? 'bg-[#172338] text-slate-100 border border-slate-700'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            Descartados ({descartados.length})
          </button>

          {erros.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={abaAtiva === 'ERROS'}
              onClick={() => setAbaAtiva('ERROS')}
              className={`px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                abaAtiva === 'ERROS'
                  ? 'bg-rose-950/60 text-rose-300 border border-rose-500/40'
                  : 'text-rose-400 hover:text-rose-300 border border-transparent'
              }`}
            >
              Erros ({erros.length})
            </button>
          )}
        </div>
      </div>

      {/* Estado de Carregamento (Skeleton com geometria compatível) */}
      {carregando && (
        <div className="border border-slate-800/80 rounded-md overflow-hidden bg-[#090D16]">
          <div className="divide-y divide-slate-800/60">
            {Array.from({ length: Math.min(Math.max(quantidadeEsperada, 3), 6) }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 px-4 py-4 animate-pulse">
                <div className="flex items-center gap-4 flex-1">
                  <div className="h-4 w-8 bg-slate-800 rounded" />
                  <div className="h-4 w-20 bg-slate-800 rounded" />
                  <div className="h-4 flex-1 max-w-md bg-slate-800 rounded" />
                </div>
                <div className="h-4 w-28 bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Estado Vazio antes da primeira triagem */}
      {!carregando && !triagem && !erroGeral && (
        <div className="border border-dashed border-slate-800 rounded-md p-10 text-center space-y-2 bg-[#090D16]/60">
          <p className="text-sm font-medium text-slate-300">
            Nenhuma triagem executada nesta sessão
          </p>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Selecione um preset de CNAE na seção 1, refine os filtros na Camada 1 e clique em &ldquo;Triar Editais Filtrados&rdquo; para gerar a classificação estruturada.
          </p>
        </div>
      )}

      {/* Tabela de Resultados */}
      {!carregando && triagem && (
        <div className="border border-slate-800/80 rounded-md overflow-hidden bg-[#090D16]">
          {listaExibida.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              {abaAtiva === 'ADERENTES'
                ? 'Nenhum edital filtrado apresentou aderência ao perfil CNAE configurado.'
                : abaAtiva === 'DESCARTADOS'
                  ? 'Nenhum edital foi descartado neste lote — todos apresentaram aderência.'
                  : 'Nenhum erro registrado neste lote.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800/80 text-xs font-medium text-slate-400 bg-[#0B111D]">
                    <th className="py-2.5 px-4 w-16">UF</th>
                    <th className="py-2.5 px-3 w-32">Esfera</th>
                    <th className="py-2.5 px-3 text-right w-40">Valor Estimado</th>
                    <th className="py-2.5 px-4">Objeto Resumido</th>
                    <th className="py-2.5 px-3 w-36">Aderência</th>
                    <th className="py-2.5 px-3 text-right w-24">Tempo</th>
                    <th className="py-2.5 px-4 text-right w-48">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-sm">
                  {listaExibida.map((item) => {
                    const res = item.resultado;
                    const match = res?.match_escopo === true;
                    const urlPncp = montarUrlPncp(item.numero_pncp);

                    return (
                      <tr key={item.id} className="hover:bg-[#11192A]/70 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-100 align-top">
                          {item.ok && res ? res.uf : '—'}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs text-slate-300 align-top">
                          {item.ok && res ? res.esfera : '—'}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-200 tabular-nums align-top whitespace-nowrap">
                          {item.ok && res ? formatarMoedaBRL(res.valor_estimado) : '—'}
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          {item.ok && res ? (
                            <>
                              <div className="flex items-start gap-2">
                                {item.isNovo && (
                                  <span className="mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold uppercase tracking-wide bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 shrink-0">
                                    NOVO
                                  </span>
                                )}
                                <p className="text-sm text-slate-100 leading-snug">
                                  {res.objeto_resumido}
                                </p>
                              </div>
                              <p className="text-xs text-slate-500 mt-1">
                                {item.orgao} <span aria-hidden="true">·</span>{' '}
                                <span className="font-mono">{item.numero_pncp}</span>
                              </p>
                            </>
                          ) : (
                            <p className="text-xs text-rose-400">
                              {item.erro || 'Erro ao processar este edital.'}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          {!item.ok ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              Erro API
                            </span>
                          ) : match ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              Aderente
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
                              <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                              Descartado
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-400 tabular-nums align-top whitespace-nowrap">
                          {item.duracao_ms} ms
                        </td>
                        <td className="py-3.5 px-4 text-right align-top">
                          <div className="inline-flex items-center justify-end gap-2">
                            {urlPncp && (
                              <a
                                href={urlPncp}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Conferir edital oficial no Portal PNCP"
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/25 rounded transition-colors whitespace-nowrap shrink-0"
                              >
                                Abrir no PNCP
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => onInspecionarTriado(item)}
                              className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              JSON
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
