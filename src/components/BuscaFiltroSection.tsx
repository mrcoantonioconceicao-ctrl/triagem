import React from 'react';
import {
  Search,
  Globe,
  ClipboardPaste,
  Eye,
  Trash2,
  Play,
  Loader2,
  AlertCircle,
  ExternalLink,
  Ban,
} from 'lucide-react';
import { UFS_BRASIL } from '../data/initialData';
import {
  EditalEntrada,
  FiltroEsfera,
  ProgressoVarreduraPNCP,
} from '../types/licitacao';
import { formatarMoedaBRL } from '../utils/export';
import { montarUrlPncp } from '../utils/pncp';

export interface FiltrosCamada1 {
  uf: string;
  esfera: FiltroEsfera;
  valorMin: string;
  valorMax: string;
  palavrasChave: string;
  palavrasNegativas: string;
}

export interface ConfiguracaoBuscaPNCP {
  dataInicial: string;
  dataFinal: string;
  modalidadePncp: string;
  tamanhoPagina: 10 | 25 | 50;
  maxPaginas: 1 | 2 | 3;
}

export interface StatusBuscaPNCP {
  tipo: 'ok' | 'erro';
  mensagem: string;
}

interface BuscaFiltroSectionProps {
  editais: EditalEntrada[];
  editaisFiltrados: EditalEntrada[];
  editaisIneditosCount: number;
  triadosHistorico: Set<string>;
  filtros: FiltrosCamada1;
  onChangeFiltros: (novos: FiltrosCamada1) => void;
  onLimparFiltros: () => void;
  pncpConfig: ConfiguracaoBuscaPNCP;
  onChangePncpConfig: (nova: ConfiguracaoBuscaPNCP) => void;
  onConsultarPncp: () => void;
  buscandoPncp: boolean;
  progressoPncp: ProgressoVarreduraPNCP | null;
  statusPncp: StatusBuscaPNCP | null;
  onAbrirImportar: () => void;
  onLimparPool: () => void;
  onRemoverEdital: (id: string) => void;
  onInspecionarEdital: (edital: EditalEntrada) => void;
  onExecutarTriagem: () => void;
  triagemEmAndamento: boolean;
}

export const BuscaFiltroSection: React.FC<BuscaFiltroSectionProps> = ({
  editais,
  editaisFiltrados,
  editaisIneditosCount,
  triadosHistorico,
  filtros,
  onChangeFiltros,
  onLimparFiltros,
  pncpConfig,
  onChangePncpConfig,
  onConsultarPncp,
  buscandoPncp,
  progressoPncp,
  statusPncp,
  onAbrirImportar,
  onLimparPool,
  onRemoverEdital,
  onInspecionarEdital,
  onExecutarTriagem,
  triagemEmAndamento,
}) => {
  const esferas: Array<{ valor: FiltroEsfera; label: string }> = [
    { valor: 'TODAS', label: 'Todas' },
    { valor: 'FEDERAL', label: 'Federal' },
    { valor: 'ESTADUAL', label: 'Estadual' },
    { valor: 'MUNICIPAL', label: 'Municipal' },
  ];

  const temFiltroAtivo =
    filtros.uf !== 'TODAS' ||
    filtros.esfera !== 'TODAS' ||
    filtros.valorMin !== '' ||
    filtros.valorMax !== '' ||
    filtros.palavrasChave.trim() !== '' ||
    filtros.palavrasNegativas.trim() !== '';

  const jaTriadosFiltradosCount = Math.max(0, editaisFiltrados.length - editaisIneditosCount);
  const capacidadeMaximaBusca = pncpConfig.tamanhoPagina * pncpConfig.maxPaginas;
  const percentualProgresso =
    progressoPncp && progressoPncp.totalPaginasAlvo > 0
      ? Math.min(100, Math.round((progressoPncp.paginaAtual / progressoPncp.totalPaginasAlvo) * 100))
      : 0;

  return (
    <section
      id="busca"
      aria-labelledby="busca-heading"
      className="border border-slate-800/90 bg-[#0E1523] rounded-lg p-6 space-y-6"
    >
      {/* Cabeçalho da Camada 1 */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h2 id="busca-heading" className="text-lg font-semibold text-slate-100 tracking-tight">
            2. Varredura PNCP e Filtro Frio (Camada 1 — Sem IA)
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Varra páginas reais da API oficial do PNCP, descarte ruído com palavras negativas e envie apenas editais inéditos para a IA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onAbrirImportar}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#131C2E] hover:bg-[#19243B] text-slate-200 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5 text-slate-400" />
            Colar Editais / Lote
          </button>

          <button
            type="button"
            onClick={onLimparPool}
            disabled={editais.length === 0 || buscandoPncp || triagemEmAndamento}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#131C2E] hover:bg-[#19243B] disabled:opacity-40 disabled:pointer-events-none text-slate-300 border border-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 text-slate-400" />
            Limpar Pool
          </button>
        </div>
      </div>

      {/* Barra Estruturada API PNCP com Paginação Automática */}
      <div className="bg-[#090D16] border border-slate-800/80 rounded-md p-4 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-end gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 flex-1">
            <div className="sm:col-span-2">
              <label htmlFor="pncp-data-ini" className="block text-xs text-slate-400 mb-1.5">
                Publicação Inicial
              </label>
              <input
                id="pncp-data-ini"
                type="date"
                value={pncpConfig.dataInicial}
                onChange={(e) =>
                  onChangePncpConfig({ ...pncpConfig, dataInicial: e.target.value })
                }
                className="w-full px-2.5 py-2 text-xs font-mono bg-[#0E1523] border border-slate-800 rounded-md text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pncp-data-fim" className="block text-xs text-slate-400 mb-1.5">
                Publicação Final
              </label>
              <input
                id="pncp-data-fim"
                type="date"
                value={pncpConfig.dataFinal}
                onChange={(e) =>
                  onChangePncpConfig({ ...pncpConfig, dataFinal: e.target.value })
                }
                className="w-full px-2.5 py-2 text-xs font-mono bg-[#0E1523] border border-slate-800 rounded-md text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="col-span-2 sm:col-span-4">
              <label htmlFor="pncp-modalidade" className="block text-xs text-slate-400 mb-1.5">
                Modalidade (Padrão PNCP v1)
              </label>
              <select
                id="pncp-modalidade"
                value={pncpConfig.modalidadePncp}
                onChange={(e) =>
                  onChangePncpConfig({ ...pncpConfig, modalidadePncp: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-[#0E1523] border border-slate-800 rounded-md text-slate-200 focus:outline-none focus:border-blue-500"
              >
                <option value="6">06 — Pregão Eletrônico</option>
                <option value="4">04 — Concorrência Eletrônica</option>
                <option value="8">08 — Dispensa de Licitação</option>
                <option value="9">09 — Inexigibilidade</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pncp-quantidade" className="block text-xs text-slate-400 mb-1.5">
                Por Página
              </label>
              <select
                id="pncp-quantidade"
                value={pncpConfig.tamanhoPagina}
                onChange={(e) =>
                  onChangePncpConfig({
                    ...pncpConfig,
                    tamanhoPagina: Number(e.target.value) as 10 | 25 | 50,
                  })
                }
                className="w-full px-2.5 py-2 text-xs font-mono bg-[#0E1523] border border-slate-800 rounded-md text-slate-200 focus:outline-none focus:border-blue-500"
              >
                <option value={10}>10 / pág</option>
                <option value={25}>25 / pág</option>
                <option value={50}>50 / pág</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pncp-paginas" className="block text-xs text-slate-400 mb-1.5">
                Paginação
              </label>
              <select
                id="pncp-paginas"
                value={pncpConfig.maxPaginas}
                onChange={(e) =>
                  onChangePncpConfig({
                    ...pncpConfig,
                    maxPaginas: Number(e.target.value) as 1 | 2 | 3,
                  })
                }
                className="w-full px-2.5 py-2 text-xs font-mono bg-[#0E1523] border border-slate-800 rounded-md text-slate-200 focus:outline-none focus:border-blue-500"
              >
                <option value={1}>1 pág ({pncpConfig.tamanhoPagina})</option>
                <option value={2}>2 págs ({pncpConfig.tamanhoPagina * 2})</option>
                <option value={3}>3 págs ({pncpConfig.tamanhoPagina * 3})</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={onConsultarPncp}
            disabled={buscandoPncp}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium bg-[#162136] hover:bg-[#1E2C47] disabled:opacity-50 text-slate-100 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {buscandoPncp ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />
            ) : (
              <Globe className="w-3.5 h-3.5 text-blue-400" />
            )}
            {buscandoPncp
              ? 'Varrendo PNCP...'
              : `Varrer PNCP (até ${capacidadeMaximaBusca})`}
          </button>
        </div>

        {/* Barra de Progresso da Coleta Paginada */}
        {progressoPncp && progressoPncp.ativo && (
          <div className="pt-1 space-y-1.5" role="progressbar" aria-valuenow={percentualProgresso} aria-valuemin={0} aria-valuemax={100}>
            <div className="flex items-center justify-between text-xs text-slate-300 font-mono tabular-nums">
              <span>{progressoPncp.mensagem}</span>
              <span>
                {progressoPncp.coletados} coletados · {percentualProgresso}%
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-800 rounded overflow-hidden">
              <div
                className="h-full bg-blue-500 transition-[width] duration-200"
                style={{ width: `${Math.max(8, percentualProgresso)}%` }}
              />
            </div>
          </div>
        )}

        {statusPncp && (
          <div
            className={`flex items-center gap-2 text-xs pt-1 ${
              statusPncp.tipo === 'erro' ? 'text-amber-400' : 'text-emerald-400'
            }`}
            role="status"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{statusPncp.mensagem}</span>
          </div>
        )}
      </div>

      {/* Grade de Filtros Frios + Palavras-chave Negativas */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-2">
          <label htmlFor="filtro-uf" className="block text-xs font-medium text-slate-300 mb-1.5">
            UF
          </label>
          <select
            id="filtro-uf"
            value={filtros.uf}
            onChange={(e) => onChangeFiltros({ ...filtros, uf: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#090D16] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-blue-500"
          >
            <option value="TODAS">Todas (Brasil)</option>
            {UFS_BRASIL.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <span className="block text-xs font-medium text-slate-300 mb-1.5">Esfera</span>
          <div
            className="grid grid-cols-4 gap-1 p-1 bg-[#090D16] border border-slate-800 rounded-md"
            role="group"
            aria-label="Filtrar por esfera administrativa"
          >
            {esferas.map((item) => {
              const ativo = filtros.esfera === item.valor;
              return (
                <button
                  key={item.valor}
                  type="button"
                  onClick={() => onChangeFiltros({ ...filtros, esfera: item.valor })}
                  className={`py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    ativo
                      ? 'bg-[#1A263D] text-slate-100 border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="md:col-span-6 grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="filtro-vmin" className="block text-xs font-medium text-slate-300 mb-1.5">
              Valor Mín. (R$)
            </label>
            <input
              id="filtro-vmin"
              type="number"
              min="0"
              step="10000"
              value={filtros.valorMin}
              onChange={(e) => onChangeFiltros({ ...filtros, valorMin: e.target.value })}
              placeholder="0"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#090D16] border border-slate-800 rounded-md text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label htmlFor="filtro-vmax" className="block text-xs font-medium text-slate-300 mb-1.5">
              Valor Máx. (R$)
            </label>
            <input
              id="filtro-vmax"
              type="number"
              min="0"
              step="10000"
              value={filtros.valorMax}
              onChange={(e) => onChangeFiltros({ ...filtros, valorMax: e.target.value })}
              placeholder="Sem teto"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#090D16] border border-slate-800 rounded-md text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="md:col-span-6">
          <label htmlFor="filtro-kw" className="block text-xs font-medium text-slate-300 mb-1.5">
            Palavras-chave (Incluir)
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="filtro-kw"
              type="text"
              value={filtros.palavrasChave}
              onChange={(e) => onChangeFiltros({ ...filtros, palavrasChave: e.target.value })}
              placeholder="Ex: nuvem, asfalto, UTI..."
              className="w-full pl-8 pr-3 py-2 text-sm bg-[#090D16] border border-slate-800 rounded-md text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="md:col-span-6">
          <label htmlFor="filtro-neg" className="block text-xs font-medium text-slate-300 mb-1.5">
            Palavras-chave Negativas (Descartar antes da IA)
          </label>
          <div className="relative">
            <Ban className="w-3.5 h-3.5 text-rose-400/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="filtro-neg"
              type="text"
              value={filtros.palavrasNegativas}
              onChange={(e) => onChangeFiltros({ ...filtros, palavrasNegativas: e.target.value })}
              placeholder="Ex: hospital, medicamento, merenda, software"
              className="w-full pl-8 pr-3 py-2 text-sm bg-[#090D16] border border-slate-800 rounded-md text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-rose-500/70"
            />
          </div>
        </div>
      </div>

      {/* Tabela de Editais Filtrados (Camada 1) */}
      <div className="border border-slate-800/80 rounded-md overflow-hidden bg-[#090D16]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800/80 bg-[#0B111D]">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
            <span className="font-medium text-slate-200">
              {editaisFiltrados.length} de {editais.length} editais após filtro frio
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-blue-300 font-medium">
              {editaisIneditosCount} inéditos para IA
            </span>
            {jaTriadosFiltradosCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-400">
                  {jaTriadosFiltradosCount} já triados (poupados)
                </span>
              </>
            )}
          </div>

          {temFiltroAtivo && (
            <button
              type="button"
              onClick={onLimparFiltros}
              className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              Limpar filtros
            </button>
          )}
        </div>

        {editais.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-200">
              Pool de editais vazio (0 licitações carregadas)
            </p>
            <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
              Inicie uma varredura paginada na API oficial do PNCP, ative o Radar Ativo (Auto-Scan) acima ou cole lotes manualmente.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onConsultarPncp}
                disabled={buscandoPncp}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-100 bg-[#162136] hover:bg-[#1E2C47] border border-slate-700 rounded-md transition-colors cursor-pointer"
              >
                {buscandoPncp ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />
                ) : (
                  <Globe className="w-3.5 h-3.5 text-blue-400" />
                )}
                Varrer API PNCP (até {capacidadeMaximaBusca})
              </button>
              <button
                type="button"
                onClick={onAbrirImportar}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-200 bg-[#131C2E] hover:bg-[#19243B] border border-slate-700/80 rounded-md transition-colors cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5 text-slate-400" />
                Colar Editais / Lote
              </button>
            </div>
          </div>
        ) : editaisFiltrados.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-300">
              Nenhum edital encontrado com os filtros atuais da Camada 1.
            </p>
            <p className="text-xs text-slate-500">
              Ajuste os filtros positivos/negativos acima ou faça uma nova varredura paginada no PNCP.
            </p>
            {temFiltroAtivo && (
              <button
                type="button"
                onClick={onLimparFiltros}
                className="px-4 py-2 text-xs font-medium text-slate-200 bg-[#131C2E] border border-slate-700 rounded-md hover:bg-[#19243B] cursor-pointer"
              >
                Limpar Filtros Frios
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs font-medium text-slate-400 bg-[#0B111D]">
                  <th className="py-2.5 px-4">Órgão / Identificador PNCP</th>
                  <th className="py-2.5 px-3 w-16">UF</th>
                  <th className="py-2.5 px-3 w-28">Esfera</th>
                  <th className="py-2.5 px-3 text-right w-40">Valor Estimado</th>
                  <th className="py-2.5 px-3 text-right w-28">Status IA</th>
                  <th className="py-2.5 px-4 text-right w-52">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {editaisFiltrados.map((edital) => {
                  const urlPncp = montarUrlPncp(edital.numero_pncp);
                  const jaTriado = triadosHistorico.has(edital.numero_pncp);
                  return (
                    <tr
                      key={edital.id}
                      className={`hover:bg-[#11192A]/70 transition-colors ${jaTriado ? 'opacity-70' : ''}`}
                    >
                      <td className="py-3 px-4 align-middle">
                        <div className="font-medium text-slate-100 leading-snug line-clamp-1">
                          {edital.orgao}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5 font-mono">
                          <span className="truncate max-w-[260px]">{edital.numero_pncp}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans">{edital.modalidade}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-200 align-middle">
                        {edital.uf}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-300 align-middle">
                        {edital.esfera}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-200 tabular-nums align-middle whitespace-nowrap">
                        {formatarMoedaBRL(edital.valor_estimado)}
                      </td>
                      <td className="py-3 px-3 text-right align-middle whitespace-nowrap">
                        {jaTriado ? (
                          <span className="inline-block px-2 py-0.5 rounded text-[11px] font-mono text-slate-400 bg-slate-800/80 border border-slate-700/80">
                            Já Triado
                          </span>
                        ) : (
                          <span className="text-xs font-mono text-blue-300">
                            Inédito
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right align-middle">
                        <div className="inline-flex items-center justify-end gap-1.5">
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
                            onClick={() => onInspecionarEdital(edital)}
                            title="Visualizar texto do edital"
                            aria-label={`Visualizar ${edital.orgao}`}
                            className="p-1.5 text-slate-400 hover:text-slate-100 rounded hover:bg-slate-800/70 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoverEdital(edital.id)}
                            title="Remover do pool"
                            aria-label={`Remover ${edital.orgao}`}
                            className="p-1.5 text-slate-500 hover:text-rose-400 rounded hover:bg-slate-800/70 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* Barra de Disparo da Camada 2 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
        <p className="text-xs text-slate-400">
          {editaisFiltrados.length > 0 && editaisIneditosCount === 0 ? (
            <span>
              Todos os editais filtrados já constam como <strong className="text-slate-200 font-medium">Já Triado</strong> na memória local — nenhum envio redundante à IA.
            </span>
          ) : (
            <span>
              A Camada 2 analisa apenas os <strong className="text-slate-200 font-medium">{editaisIneditosCount} editais inéditos</strong> (máx. 2.500 caracteres/edital) com regra estrita de escopo.
            </span>
          )}
        </p>

        <button
          type="button"
          onClick={onExecutarTriagem}
          disabled={editaisIneditosCount === 0 || triagemEmAndamento || buscandoPncp}
          className="inline-flex items-center justify-center gap-2.5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          {triagemEmAndamento ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Triando {editaisIneditosCount} inéditos...
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              Triar Inéditos Filtrados ({editaisIneditosCount})
            </>
          )}
        </button>
      </div>
    </section>
  );
};
