import { useMemo, useState } from 'react';
import { EDITAIS_INICIAIS, PRESETS_EMPRESA } from './data/initialData';
import {
  EditalEntrada,
  EditalTriado,
  PerfilEmpresa,
  TriagemBatchResponse,
} from './types/licitacao';
import { PerfilEmpresaSection } from './components/PerfilEmpresaSection';
import { BuscaFiltroSection, FiltrosCamada1 } from './components/BuscaFiltroSection';
import { PainelTriagemSection } from './components/PainelTriagemSection';
import { DetalheDrawer, ImportarLoteModal } from './components/EditalModalDrawer';

const FILTROS_INICIAIS: FiltrosCamada1 = {
  uf: 'TODAS',
  esfera: 'TODAS',
  valorMin: '',
  valorMax: '',
  palavrasChave: '',
};

function normalizarTexto(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export default function App() {
  const [perfil, setPerfil] = useState<PerfilEmpresa>({ ...PRESETS_EMPRESA[0].perfil });
  const [editais, setEditais] = useState<EditalEntrada[]>(EDITAIS_INICIAIS);
  const [filtros, setFiltros] = useState<FiltrosCamada1>(FILTROS_INICIAIS);

  const [triagem, setTriagem] = useState<TriagemBatchResponse | null>(null);
  const [triando, setTriando] = useState(false);
  const [erroTriagem, setErroTriagem] = useState<string | null>(null);

  const [modalImportarAberto, setModalImportarAberto] = useState(false);
  const [editalInspecionado, setEditalInspecionado] = useState<EditalEntrada | null>(null);
  const [triadoInspecionado, setTriadoInspecionado] = useState<EditalTriado | null>(null);

  const editaisFiltrados = useMemo(() => {
    const minVal = filtros.valorMin.trim() !== '' ? Number(filtros.valorMin) : null;
    const maxVal = filtros.valorMax.trim() !== '' ? Number(filtros.valorMax) : null;
    const tokens = normalizarTexto(filtros.palavrasChave)
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean);

    return editais.filter((item) => {
      if (filtros.uf !== 'TODAS' && item.uf !== filtros.uf) {
        return false;
      }

      if (filtros.esfera !== 'TODAS' && item.esfera !== filtros.esfera) {
        return false;
      }

      if (minVal !== null && !Number.isNaN(minVal)) {
        if (item.valor_estimado === null || item.valor_estimado < minVal) {
          return false;
        }
      }

      if (maxVal !== null && !Number.isNaN(maxVal)) {
        if (item.valor_estimado === null || item.valor_estimado > maxVal) {
          return false;
        }
      }

      if (tokens.length > 0) {
        const baseBusca = normalizarTexto(
          `${item.orgao} ${item.numero_pncp} ${item.modalidade} ${item.uf} ${item.esfera} ${item.texto_completo}`
        );
        const todosBatem = tokens.every((tk) => baseBusca.includes(tk));
        if (!todosBatem) return false;
      }

      return true;
    });
  }, [editais, filtros]);

  const handleAdicionarEditais = (novos: EditalEntrada[]) => {
    setEditais((prev) => {
      const existentes = new Set(prev.map((e) => e.numero_pncp));
      const semDuplicados = novos.filter((n) => !existentes.has(n.numero_pncp));
      return [...semDuplicados, ...prev];
    });
  };

  const handleRestaurarBase = () => {
    setEditais(EDITAIS_INICIAIS);
    setFiltros(FILTROS_INICIAIS);
  };

  const handleRemoverEdital = (id: string) => {
    setEditais((prev) => prev.filter((item) => item.id !== id));
  };

  const handleExecutarTriagem = async () => {
    if (editaisFiltrados.length === 0) return;

    setTriando(true);
    setErroTriagem(null);

    try {
      const payload = {
        perfilEmpresa: {
          cnaes: perfil.cnaes,
          atividades: perfil.atividades,
        },
        editais: editaisFiltrados.map((item) => ({
          id: item.id,
          numero_pncp: item.numero_pncp,
          orgao: item.orgao,
          modalidade: item.modalidade,
          data_publicacao: item.data_publicacao,
          origem: item.origem,
          // Envia estritamente no máximo os primeiros 2.500 caracteres
          texto: item.texto_completo.slice(0, 2500),
        })),
      };

      const resp = await fetch('/api/triagem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await resp.json()) as TriagemBatchResponse & { error?: string };

      if (!resp.ok) {
        setErroTriagem(data.error || 'Erro ao executar a triagem em lote.');
        return;
      }

      setTriagem(data);

      const el = document.getElementById('triagem');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (err: unknown) {
      setErroTriagem(
        err instanceof Error ? err.message : 'Falha de comunicação com o servidor de triagem.'
      );
    } finally {
      setTriando(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col">
      {/* Top Bar Contract: 3 zonas separadas por gap-8 */}
      <header className="sticky top-0 z-30 bg-[#090D16]/95 backdrop-blur-sm border-b border-slate-800/80">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
          >
            LicitRadar
          </a>

          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400"
          >
            <a
              href="#perfil"
              className="hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Perfil CNAE
            </a>
            <a
              href="#busca"
              className="hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Busca PNCP
            </a>
            <a
              href="#triagem"
              className="hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Triagem IA
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setModalImportarAberto(true)}
              className="px-4 py-2 text-xs font-medium text-slate-100 bg-[#131C2E] hover:bg-[#1B2740] border border-slate-700/90 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Colar Lote
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1360px] w-full mx-auto px-6 py-8 space-y-6">
        {/* Cabeçalho operacional e barra de resumo tabular */}
        <div className="flex flex-col gap-5">
          <div className="max-w-3xl">
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100 tracking-tight text-balance">
              Busca e Triagem Nacional de Licitações Públicas
            </h1>
            <p className="text-sm text-slate-400 mt-2 leading-relaxed">
              Funil B2B em duas camadas para qualificação rápida de oportunidades: filtro frio determinístico no padrão PNCP seguido de triagem estruturada por IA sobre os primeiros 2.500 caracteres.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="border border-slate-800/80 bg-[#0E1523] rounded-lg px-4 py-3.5">
              <span className="text-xs text-slate-400 block">Editais no Pool</span>
              <span className="text-xl font-semibold font-mono text-slate-100 tabular-nums mt-1 block">
                {editais.length}
              </span>
            </div>

            <div className="border border-slate-800/80 bg-[#0E1523] rounded-lg px-4 py-3.5">
              <span className="text-xs text-slate-400 block">Após Filtro Frio</span>
              <span className="text-xl font-semibold font-mono text-slate-100 tabular-nums mt-1 block">
                {editaisFiltrados.length}
              </span>
            </div>

            <div className="border border-slate-800/80 bg-[#0E1523] rounded-lg px-4 py-3.5">
              <span className="text-xs text-slate-400 block">Aderentes (Match)</span>
              <span className="text-xl font-semibold font-mono text-emerald-400 tabular-nums mt-1 block">
                {triagem ? triagem.total_aderentes : '—'}
              </span>
            </div>

            <div className="border border-slate-800/80 bg-[#0E1523] rounded-lg px-4 py-3.5">
              <span className="text-xs text-slate-400 block">Execução da Triagem</span>
              <span className="text-xl font-semibold font-mono text-slate-100 tabular-nums mt-1 block">
                {triagem ? `${triagem.tempo_total_ms.toLocaleString('pt-BR')} ms` : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* 1. Perfil da Empresa */}
        <PerfilEmpresaSection perfil={perfil} onChange={setPerfil} />

        {/* 2. Busca Nacional e Filtro Frio (Camada 1) */}
        <BuscaFiltroSection
          editais={editais}
          editaisFiltrados={editaisFiltrados}
          filtros={filtros}
          onChangeFiltros={setFiltros}
          onLimparFiltros={() => setFiltros(FILTROS_INICIAIS)}
          onAbrirImportar={() => setModalImportarAberto(true)}
          onRestaurarBase={handleRestaurarBase}
          onRemoverEdital={handleRemoverEdital}
          onInspecionarEdital={(edital) => {
            setTriadoInspecionado(null);
            setEditalInspecionado(edital);
          }}
          onAdicionarPncp={handleAdicionarEditais}
          onExecutarTriagem={handleExecutarTriagem}
          triagemEmAndamento={triando}
        />

        {/* 3. Painel de Triagem (Camada 2) */}
        <PainelTriagemSection
          triagem={triagem}
          carregando={triando}
          erroGeral={erroTriagem}
          quantidadeEsperada={editaisFiltrados.length}
          onInspecionarTriado={(item) => {
            setEditalInspecionado(null);
            setTriadoInspecionado(item);
          }}
        />
      </main>

      <footer className="border-t border-slate-800/80 py-5 mt-8">
        <div className="max-w-[1360px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>LicitRadar — Triagem Nacional de Licitações Públicas (Padrão PNCP)</span>
          <span>Camada 1 determinística · Camada 2 limitada a 2.500 caracteres/edital</span>
        </div>
      </footer>

      <ImportarLoteModal
        aberto={modalImportarAberto}
        onFechar={() => setModalImportarAberto(false)}
        onImportar={handleAdicionarEditais}
      />

      <DetalheDrawer
        edital={editalInspecionado}
        triado={triadoInspecionado}
        onFechar={() => {
          setEditalInspecionado(null);
          setTriadoInspecionado(null);
        }}
      />
    </div>
  );
}
