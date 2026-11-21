import React, { useState } from 'react';
import { X, Plus, ExternalLink } from 'lucide-react';
import { EditalEntrada, EditalTriado } from '../types/licitacao';
import { formatarMoedaBRL } from '../utils/export';
import { extrairNumeroControlePncp, montarUrlPncp } from '../utils/pncp';

interface ImportarLoteModalProps {
  aberto: boolean;
  onFechar: () => void;
  onImportar: (novos: EditalEntrada[]) => void;
}

function extrairUfRapida(texto: string): string {
  const matchExplicito = texto.match(/\b(?:UF|ESTADO)\s*[:\-]?\s*(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b/i);
  if (matchExplicito) return matchExplicito[1].toUpperCase();
  const matchBarra = texto.match(/\/(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b/);
  if (matchBarra) return matchBarra[1].toUpperCase();
  return 'NAO_INFORMADO';
}

function extrairEsferaRapida(texto: string): EditalEntrada['esfera'] {
  const upper = texto.toUpperCase();
  if (upper.includes('ESFERA FEDERAL') || upper.includes('MINISTÉRIO') || upper.includes('MINISTERIO') || upper.includes('TRIBUNAL REGIONAL FEDERAL') || upper.includes('UASG')) {
    return 'FEDERAL';
  }
  if (upper.includes('ESFERA ESTADUAL') || upper.includes('GOVERNO DO ESTADO') || upper.includes('SECRETARIA DE ESTADO') || upper.includes('DER/')) {
    return 'ESTADUAL';
  }
  if (upper.includes('ESFERA MUNICIPAL') || upper.includes('PREFEITURA') || upper.includes('CÂMARA MUNICIPAL') || upper.includes('CAMARA MUNICIPAL')) {
    return 'MUNICIPAL';
  }
  return 'NAO_INFORMADO';
}

function extrairValorRapido(texto: string): number | null {
  const match = texto.match(/R\$\s*([\d.]+,\d{2})/);
  if (!match) return null;
  const limpo = match[1].replace(/\./g, '').replace(',', '.');
  const num = Number(limpo);
  return Number.isFinite(num) ? num : null;
}

export const ImportarLoteModal: React.FC<ImportarLoteModalProps> = ({
  aberto,
  onFechar,
  onImportar,
}) => {
  const [textoLote, setTextoLote] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  if (!aberto) return null;

  const handleConfirmar = () => {
    const bruto = textoLote.trim();
    if (!bruto) {
      setErro('Cole o texto de pelo menos um edital ou um JSON de lote PNCP.');
      return;
    }

    // Suporte opcional para JSON array colado diretamente
    if (bruto.startsWith('[')) {
      try {
        const parsed = JSON.parse(bruto);
        if (Array.isArray(parsed)) {
          const convertidos: EditalEntrada[] = parsed
            .filter((item) => item && typeof item === 'object')
            .map((item, idx) => {
              const texto = String(item.texto_completo || item.texto || item.objetoCompra || JSON.stringify(item));
              return {
                id: `lote-${Date.now()}-${idx}`,
                numero_pncp: String(item.numero_pncp || item.numeroControlePNCP || `LOTE-${idx + 1}`),
                orgao: String(item.orgao || item.razaoSocial || 'Órgão importado via lote JSON'),
                uf: String(item.uf || extrairUfRapida(texto)).toUpperCase(),
                esfera: item.esfera || extrairEsferaRapida(texto),
                valor_estimado: typeof item.valor_estimado === 'number' ? item.valor_estimado : extrairValorRapido(texto),
                modalidade: String(item.modalidade || 'Edital Importado'),
                data_publicacao: String(item.data_publicacao || new Date().toISOString().slice(0, 10)),
                origem: 'LOTE_COLADO',
                texto_completo: texto,
              };
            });

          if (convertidos.length === 0) {
            setErro('O array JSON informado não possui itens válidos.');
            return;
          }
          onImportar(convertidos);
          setTextoLote('');
          setErro(null);
          onFechar();
          return;
        }
      } catch {
        // Continua como texto livre
      }
    }

    // Divide por separador "---" em linhas próprias para múltiplos editais
    const blocos = bruto
      .split(/\n\s*---+\s*\n/)
      .map((b) => b.trim())
      .filter(Boolean);

    const novos: EditalEntrada[] = blocos.map((bloco, idx) => {
      const primeiraLinha = bloco.split('\n').find((l) => l.trim().length > 0)?.trim() || 'Edital colado manualmente';
      const pncpDetectado = extrairNumeroControlePncp(bloco);
      return {
        id: `colado-${Date.now()}-${idx}`,
        numero_pncp: pncpDetectado || `MANUAL-${String(Date.now()).slice(-5)}-${idx + 1}`,
        orgao: primeiraLinha.slice(0, 90),
        uf: extrairUfRapida(bloco),
        esfera: extrairEsferaRapida(bloco),
        valor_estimado: extrairValorRapido(bloco),
        modalidade: 'Texto Colado',
        data_publicacao: new Date().toISOString().slice(0, 10),
        origem: 'LOTE_COLADO',
        texto_completo: bloco,
      };
    });

    onImportar(novos);
    setTextoLote('');
    setErro(null);
    onFechar();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-importar-titulo"
    >
      <div className="w-full max-w-2xl bg-[#0E1523] border border-slate-800 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h3 id="modal-importar-titulo" className="text-base font-semibold text-slate-100">
              Colar Novos Textos ou Lotes de Editais
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Para enviar múltiplos editais de uma vez, separe cada texto com <code className="font-mono text-slate-300">---</code> em uma linha isolada ou cole um array JSON.
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar janela"
            className="p-2 text-slate-400 hover:text-slate-100 rounded-md hover:bg-slate-800/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <textarea
            rows={11}
            value={textoLote}
            onChange={(e) => {
              setTextoLote(e.target.value);
              if (erro) setErro(null);
            }}
            placeholder={`Exemplo:\nPREGÃO ELETRÔNICO Nº 045/2026 — PREFEITURA DE CURITIBA/PR (ESFERA MUNICIPAL)\nObjeto: Contratação de sistema de gestão escolar em nuvem...\nValor Estimado: R$ 890.000,00\n---\nCONCORRÊNCIA Nº 012/2026 — DNIT/GO (ESFERA FEDERAL)\nObjeto: Manutenção rodoviária na BR-153...\nValor Estimado: R$ 5.200.000,00`}
            className="w-full px-3.5 py-3 text-sm font-mono bg-[#090D16] border border-slate-800 rounded-md text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 leading-relaxed"
          />

          {erro && (
            <p className="text-xs text-rose-400" role="alert">
              {erro}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-800 bg-[#0B111D]">
          <button
            type="button"
            onClick={onFechar}
            className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-slate-100 bg-[#131C2E] border border-slate-800 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirmar}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar ao Pool (Camada 1)
          </button>
        </div>
      </div>
    </div>
  );
};

interface DetalheDrawerProps {
  edital: EditalEntrada | null;
  triado: EditalTriado | null;
  onFechar: () => void;
}

export const DetalheDrawer: React.FC<DetalheDrawerProps> = ({ edital, triado, onFechar }) => {
  if (!edital && !triado) return null;

  const titulo = triado?.orgao || edital?.orgao || 'Detalhes do Edital';
  const numero = triado?.numero_pncp || edital?.numero_pncp || '';
  const urlPncp = montarUrlPncp(numero);
  const texto = triado?.trecho_enviado || edital?.texto_completo || '';
  const caracteresOriginais = triado?.caracteres_originais ?? edital?.texto_completo.length ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-edital-titulo"
    >
      <div className="w-full max-w-2xl bg-[#0E1523] border-l border-slate-800 h-full flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-800">
          <div className="min-w-0">
            <p className="text-xs font-mono text-slate-400 truncate">{numero}</p>
            <h3 id="drawer-edital-titulo" className="text-base font-semibold text-slate-100 mt-1">
              {titulo}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {urlPncp && (
              <a
                href={urlPncp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/25 rounded-md transition-colors whitespace-nowrap"
              >
                Abrir no PNCP
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={onFechar}
              aria-label="Fechar painel de detalhes"
              className="p-2 text-slate-400 hover:text-slate-100 rounded-md hover:bg-slate-800/60 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {triado && triado.ok && triado.resultado && (
            <div className="border border-slate-800 bg-[#090D16] rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-medium text-slate-200">Saída Estruturada da IA (5 campos JSON)</span>
                <span className="font-mono tabular-nums">{triado.duracao_ms} ms</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80 text-xs">
                <div>
                  <span className="text-slate-500 block">UF</span>
                  <span className="font-mono text-slate-100">{triado.resultado.uf}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Esfera</span>
                  <span className="font-mono text-slate-100">{triado.resultado.esfera}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Valor Estimado</span>
                  <span className="font-mono text-slate-100 tabular-nums">
                    {formatarMoedaBRL(triado.resultado.valor_estimado)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">match_escopo</span>
                  <span className={`font-mono font-medium ${triado.resultado.match_escopo ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {String(triado.resultado.match_escopo)}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80">
                <span className="text-xs text-slate-500 block mb-1">JSON Bruto Validado</span>
                <pre className="text-xs font-mono text-slate-300 bg-[#0C121E] p-3 rounded border border-slate-800/80 overflow-x-auto">
                  {JSON.stringify(triado.resultado, null, 2)}
                </pre>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-300">
                {triado
                  ? `Trecho analisado pela IA (${triado.caracteres_enviados} de ${caracteresOriginais} caracteres)`
                  : `Texto do edital (${caracteresOriginais} caracteres · limite de 2.500 na triagem)`}
              </span>
            </div>
            <pre className="text-xs font-mono text-slate-300 bg-[#090D16] border border-slate-800 rounded-md p-4 whitespace-pre-wrap leading-relaxed">
              {texto}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
