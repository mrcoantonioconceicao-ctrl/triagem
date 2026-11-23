import React from 'react';
import {
  Radio,
  Volume2,
  VolumeX,
  History,
  RefreshCw,
  ExternalLink,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { AlertaNovoMatch } from '../types/licitacao';
import { formatarMoedaBRL } from '../utils/export';
import { montarUrlPncp } from '../utils/pncp';

interface RadarMonitorBarProps {
  radarAtivo: boolean;
  onToggleRadar: () => void;
  intervaloMinutos: 5 | 15 | 30;
  onChangeIntervalo: (minutos: 5 | 15 | 30) => void;
  segundosRestantes: number;
  cicloEmAndamento: boolean;
  somMutado: boolean;
  onToggleSom: () => void;
  onExecutarCicloAgora: () => void;
  totalHistoricoTriados: number;
  onLimparHistorico: () => void;
  ultimoResumoCiclo: string | null;
  erroRadar: string | null;
  alertaNovoMatch: AlertaNovoMatch | null;
  onFecharAlerta: () => void;
}

function formatarContagemRegressiva(totalSegundos: number): string {
  const safe = Math.max(0, totalSegundos);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const RadarMonitorBar: React.FC<RadarMonitorBarProps> = ({
  radarAtivo,
  onToggleRadar,
  intervaloMinutos,
  onChangeIntervalo,
  segundosRestantes,
  cicloEmAndamento,
  somMutado,
  onToggleSom,
  onExecutarCicloAgora,
  totalHistoricoTriados,
  onLimparHistorico,
  ultimoResumoCiclo,
  erroRadar,
  alertaNovoMatch,
  onFecharAlerta,
}) => {
  return (
    <div className="space-y-4">
      <section
        aria-label="Monitoramento Ativo Radar PNCP"
        className={`border rounded-lg px-5 py-4 transition-colors ${
          radarAtivo
            ? 'border-emerald-500/40 bg-[#0D1A1F]'
            : 'border-slate-800/90 bg-[#0E1523]'
        }`}
      >
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onToggleRadar}
              aria-pressed={radarAtivo}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                radarAtivo
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500'
                  : 'bg-[#162136] hover:bg-[#1E2C47] text-slate-100 border-slate-700'
              }`}
            >
              <Radio className="w-3.5 h-3.5 shrink-0" />
              {radarAtivo ? 'Radar Ativo (Auto-Scan): LIGADO' : 'Radar Ativo (Auto-Scan)'}
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="radar-intervalo" className="text-xs text-slate-400 whitespace-nowrap">
                Intervalo:
              </label>
              <select
                id="radar-intervalo"
                value={intervaloMinutos}
                onChange={(e) => onChangeIntervalo(Number(e.target.value) as 5 | 15 | 30)}
                className="px-3 py-2 text-xs font-mono bg-[#090D16] border border-slate-800 rounded-md text-slate-200 focus:outline-none focus:border-blue-500"
              >
                <option value={5}>A cada 5 min</option>
                <option value={15}>A cada 15 min</option>
                <option value={30}>A cada 30 min</option>
              </select>
            </div>

            {radarAtivo && (
              <div
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300 tabular-nums whitespace-nowrap"
              >
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"
                />
                {cicloEmAndamento
                  ? 'RADAR ATIVO • Varrendo PNCP e triando inéditos...'
                  : `RADAR ATIVO • Próxima varredura em ${formatarContagemRegressiva(segundosRestantes)}`}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {radarAtivo && (
              <button
                type="button"
                onClick={onExecutarCicloAgora}
                disabled={cicloEmAndamento}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#131C2E] hover:bg-[#19243B] disabled:opacity-40 text-slate-200 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${cicloEmAndamento ? 'animate-spin' : ''}`} />
                Varrer Agora
              </button>
            )}

            <button
              type="button"
              onClick={onToggleSom}
              title={somMutado ? 'Ativar alerta sonoro de novos matches' : 'Silenciar alerta sonoro'}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#131C2E] hover:bg-[#19243B] text-slate-300 border border-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {somMutado ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                  Alerta Mudo
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  Alerta Sonoro
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onLimparHistorico}
              disabled={totalHistoricoTriados === 0 || cicloEmAndamento}
              title="Limpa a memória local de numeroControlePNCP já processados pela IA"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#131C2E] hover:bg-[#19243B] disabled:opacity-40 disabled:pointer-events-none text-slate-300 border border-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-slate-400" />
              Limpar Histórico de Triados ({totalHistoricoTriados.toLocaleString('pt-BR')})
            </button>
          </div>
        </div>

        {(ultimoResumoCiclo || erroRadar) && (
          <div className="mt-3 pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs">
            {erroRadar ? (
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {erroRadar}
              </span>
            ) : (
              <span className="text-slate-400">{ultimoResumoCiclo}</span>
            )}
          </div>
        )}
      </section>

      {alertaNovoMatch && alertaNovoMatch.itens.length > 0 && (
        <div
          role="alert"
          className="border border-emerald-500/50 bg-emerald-950/35 rounded-lg p-5 space-y-3"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-emerald-200">
                    Novo Match Encontrado!
                  </h3>
                  <span className="text-xs font-mono text-emerald-300 tabular-nums">
                    {alertaNovoMatch.quantidade}{' '}
                    {alertaNovoMatch.quantidade === 1 ? 'novo edital aderente' : 'novos editais aderentes'} ·{' '}
                    {alertaNovoMatch.horario}
                  </span>
                </div>
                <p className="text-xs text-emerald-200/80 mt-1">
                  Os editais inéditos abaixo passaram no filtro frio e tiveram aderência confirmada ao seu perfil CNAE. Eles já estão no topo da aba Aderentes (Match).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href="#triagem"
                className="px-3 py-1.5 text-xs font-medium text-emerald-200 hover:text-white bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 rounded-md transition-colors whitespace-nowrap"
              >
                Ver Aderentes
              </a>
              <button
                type="button"
                onClick={onFecharAlerta}
                aria-label="Dispensar alerta de novo match"
                className="p-1.5 text-emerald-300/80 hover:text-white rounded hover:bg-emerald-900/40 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-emerald-500/20 border border-emerald-500/25 rounded-md bg-[#091412]/80">
            {alertaNovoMatch.itens.slice(0, 3).map((item) => {
              const urlPncp = montarUrlPncp(item.numero_pncp);
              return (
                <div
                  key={item.id}
                  className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-slate-100 font-medium truncate">
                      {item.resultado?.objeto_resumido || item.orgao}
                    </p>
                    <p className="text-slate-400 font-mono">
                      {item.resultado?.uf ?? 'NAO_INFORMADO'} · {item.resultado?.esfera ?? 'NAO_INFORMADO'} ·{' '}
                      {formatarMoedaBRL(item.resultado?.valor_estimado)} · {item.numero_pncp}
                    </p>
                  </div>
                  {urlPncp && (
                    <a
                      href={urlPncp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-300 hover:text-blue-200 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 rounded whitespace-nowrap shrink-0"
                    >
                      Abrir no PNCP
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
