import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PRESETS_EMPRESA } from './data/initialData';
import {
  AlertaNovoMatch,
  EditalEntrada,
  EditalTriado,
  PerfilEmpresa,
  ProgressoVarreduraPNCP,
  TriagemBatchResponse,
} from './types/licitacao';
import { PerfilEmpresaSection } from './components/PerfilEmpresaSection';
import {
  BuscaFiltroSection,
  ConfiguracaoBuscaPNCP,
  FiltrosCamada1,
  StatusBuscaPNCP,
} from './components/BuscaFiltroSection';
import { PainelTriagemSection } from './components/PainelTriagemSection';
import { ArquivoVerificavelSection } from './components/ArquivoVerificavelSection';
import { DetalheDrawer, ImportarLoteModal } from './components/EditalModalDrawer';
import { RadarMonitorBar } from './components/RadarMonitorBar';
import {
  carregarHistoricoTriados,
  limparHistoricoTriadosStorage,
  salvarHistoricoTriados,
} from './utils/deduplication';
import { tocarAlertaSonoroMatch } from './utils/audioAlert';

const FILTROS_INICIAIS: FiltrosCamada1 = {
  uf: 'TODAS',
  esfera: 'TODAS',
  valorMin: '',
  valorMax: '',
  palavrasChave: '',
  palavrasNegativas: '',
};

function hojeISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function diasAtrasISO(dias: number): string {
  return new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function normalizarTexto(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function parseTermosNegativos(raw: string): string[] {
  const norm = normalizarTexto(raw).trim();
  if (!norm) return [];
  const separador = norm.includes(',') || norm.includes(';') || norm.includes('\n') ? /[,;\n]+/ : /\s+/;
  return norm
    .split(separador)
    .map((t) => t.trim())
    .filter(Boolean);
}

function aplicarFiltroFrio(lista: EditalEntrada[], filtros: FiltrosCamada1): EditalEntrada[] {
  const minVal = filtros.valorMin.trim() !== '' ? Number(filtros.valorMin) : null;
  const maxVal = filtros.valorMax.trim() !== '' ? Number(filtros.valorMax) : null;
  const tokensPositivos = normalizarTexto(filtros.palavrasChave)
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const termosNegativos = parseTermosNegativos(filtros.palavrasNegativas);

  return lista.filter((item) => {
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

    if (tokensPositivos.length > 0 || termosNegativos.length > 0) {
      const baseBusca = normalizarTexto(
        `${item.orgao} ${item.numero_pncp} ${item.modalidade} ${item.uf} ${item.esfera} ${item.texto_completo}`
      );

      if (tokensPositivos.length > 0) {
        const todosBatem = tokensPositivos.every((tk) => baseBusca.includes(tk));
        if (!todosBatem) return false;
      }

      if (termosNegativos.length > 0) {
        const temNegativo = termosNegativos.some((neg) => baseBusca.includes(neg));
        if (temNegativo) return false;
      }
    }

    return true;
  });
}

export default function App() {
  const [perfil, setPerfil] = useState<PerfilEmpresa>({ ...PRESETS_EMPRESA[0].perfil });
  const [editais, setEditais] = useState<EditalEntrada[]>([]);
  const [filtros, setFiltros] = useState<FiltrosCamada1>(FILTROS_INICIAIS);

  const [pncpConfig, setPncpConfig] = useState<ConfiguracaoBuscaPNCP>({
    dataInicial: diasAtrasISO(14),
    dataFinal: hojeISO(),
    modalidadePncp: '6',
    tamanhoPagina: 50,
    maxPaginas: 3,
  });

  const [buscandoPncp, setBuscandoPncp] = useState(false);
  const [progressoPncp, setProgressoPncp] = useState<ProgressoVarreduraPNCP | null>(null);
  const [statusPncp, setStatusPncp] = useState<StatusBuscaPNCP | null>(null);

  const [triadosHistorico, setTriadosHistorico] = useState<Set<string>>(() =>
    carregarHistoricoTriados()
  );
  const [tokenAcesso, setTokenAcesso] = useState<string>(() => {
    try {
      return window.localStorage.getItem("licitradar_api_token") || "";
    } catch {
      return "";
    }
  });

  const atualizarTokenAcesso = (valor: string) => {
    tokenAcessoRef.current = valor;
    setTokenAcesso(valor);
    try {
      const limpo = valor.trim();
      if (limpo) {
        window.localStorage.setItem("licitradar_api_token", limpo);
      } else {
        window.localStorage.removeItem("licitradar_api_token");
      }
    } catch {
      // ignora erro de armazenamento em ambiente restrito
    }
  };

  const [triagem, setTriagem] = useState<TriagemBatchResponse | null>(null);
  const [triando, setTriando] = useState(false);
  const [erroTriagem, setErroTriagem] = useState<string | null>(null);

  const [radarAtivo, setRadarAtivo] = useState(false);
  const [intervaloMinutos, setIntervaloMinutos] = useState<5 | 15 | 30>(5);
  const [segundosRestantes, setSegundosRestantes] = useState(5 * 60);
  const [cicloEmAndamento, setCicloEmAndamento] = useState(false);
  const [somMutado, setSomMutado] = useState(false);
  const [ultimoResumoCiclo, setUltimoResumoCiclo] = useState<string | null>(null);
  const [erroRadar, setErroRadar] = useState<string | null>(null);
  const [alertaNovoMatch, setAlertaNovoMatch] = useState<AlertaNovoMatch | null>(null);

  const [modalImportarAberto, setModalImportarAberto] = useState(false);
  const [editalInspecionado, setEditalInspecionado] = useState<EditalEntrada | null>(null);
  const [triadoInspecionado, setTriadoInspecionado] = useState<EditalTriado | null>(null);

  // Refs para evitar closures desatualizadas durante ciclos assíncronos do Radar
  const perfilRef = useRef(perfil);
  perfilRef.current = perfil;
  const editaisRef = useRef(editais);
  editaisRef.current = editais;
  const filtrosRef = useRef(filtros);
  filtrosRef.current = filtros;
  const pncpConfigRef = useRef(pncpConfig);
  pncpConfigRef.current = pncpConfig;
  const triadosHistoricoRef = useRef(triadosHistorico);
  triadosHistoricoRef.current = triadosHistorico;
  const triagemRef = useRef(triagem);
  triagemRef.current = triagem;
  const somMutadoRef = useRef(somMutado);
  somMutadoRef.current = somMutado;
  const tokenAcessoRef = useRef(tokenAcesso);
  useEffect(() => {
    tokenAcessoRef.current = tokenAcesso;
  }, [tokenAcesso]);
  const cicloLockRef = useRef(false);

  const editaisFiltrados = useMemo(
    () => aplicarFiltroFrio(editais, filtros),
    [editais, filtros]
  );

  const editaisIneditosFiltrados = useMemo(
    () => editaisFiltrados.filter((item) => !triadosHistorico.has(item.numero_pncp)),
    [editaisFiltrados, triadosHistorico]
  );

  const handleAdicionarEditais = useCallback((novos: EditalEntrada[]): EditalEntrada[] => {
    const atuais = editaisRef.current;
    const existentes = new Set(atuais.map((e) => e.numero_pncp));
    const vistosAgora = new Set<string>();
    const semDuplicados: EditalEntrada[] = [];

    for (const item of novos) {
      if (!existentes.has(item.numero_pncp) && !vistosAgora.has(item.numero_pncp)) {
        vistosAgora.add(item.numero_pncp);
        semDuplicados.push(item);
      }
    }

    const atualizado = [...semDuplicados, ...atuais];
    editaisRef.current = atualizado;
    setEditais(atualizado);
    return atualizado;
  }, []);

  const handleLimparPool = () => {
    editaisRef.current = [];
    setEditais([]);
    setFiltros(FILTROS_INICIAIS);
    setTriagem(null);
    triagemRef.current = null;
    setErroTriagem(null);
    setStatusPncp(null);
    setAlertaNovoMatch(null);
  };

  const handleRemoverEdital = (id: string) => {
    setEditais((prev) => {
      const next = prev.filter((item) => item.id !== id);
      editaisRef.current = next;
      return next;
    });
  };

  const handleLimparHistorico = () => {
    limparHistoricoTriadosStorage();
    const vazio = new Set<string>();
    triadosHistoricoRef.current = vazio;
    setTriadosHistorico(vazio);
  };

  const varrerPncpPaginado = useCallback(async (): Promise<{
    ok: boolean;
    poolAtualizado: EditalEntrada[];
    coletados: number;
    novosNoPool: number;
    paginasConsultadas: number;
    tempoTotalMs: number;
    erro?: string;
  }> => {
    const cfg = pncpConfigRef.current;
    const f = filtrosRef.current;

    setBuscandoPncp(true);
    setStatusPncp(null);

    const acumulados: EditalEntrada[] = [];
    let paginasConsultadas = 0;
    let totalPortal: number | null = null;
    let tempoTotalMs = 0;

    try {
      for (let pagina = 1; pagina <= cfg.maxPaginas; pagina++) {
        setProgressoPncp({
          ativo: true,
          paginaAtual: pagina - 1,
          totalPaginasAlvo: cfg.maxPaginas,
          coletados: acumulados.length,
          mensagem: `Coletando página ${pagina} de ${cfg.maxPaginas} no PNCP...`,
        });

        const token = tokenAcessoRef.current.trim();
        const resp = await fetch('/api/pncp/buscar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(token ? { 'x-api-token': token } : {}) },
          body: JSON.stringify({
            dataInicial: cfg.dataInicial.replace(/-/g, ''),
            dataFinal: cfg.dataFinal.replace(/-/g, ''),
            uf: f.uf,
            codigoModalidadeContratacao: Number(cfg.modalidadePncp),
            pagina,
            tamanhoPagina: cfg.tamanhoPagina,
          }),
        });

        const data = (await resp.json()) as {
          itens?: EditalEntrada[];
          totalRegistros?: number;
          totalPaginas?: number | null;
          paginasRestantes?: number | null;
          tempo_ms?: number;
          error?: string;
        };

        if (!resp.ok) {
          const msg = data.error || 'Não foi possível consultar a API pública do PNCP.';
          setStatusPncp({ tipo: 'erro', mensagem: msg });
          return {
            ok: false,
            poolAtualizado: editaisRef.current,
            coletados: acumulados.length,
            novosNoPool: 0,
            paginasConsultadas,
            tempoTotalMs,
            erro: msg,
          };
        }

        const recebidos = Array.isArray(data.itens) ? data.itens : [];
        paginasConsultadas = pagina;
        tempoTotalMs += data.tempo_ms ?? 0;
        if (typeof data.totalRegistros === 'number') {
          totalPortal = data.totalRegistros;
        }

        acumulados.push(...recebidos);

        setProgressoPncp({
          ativo: true,
          paginaAtual: pagina,
          totalPaginasAlvo: cfg.maxPaginas,
          coletados: acumulados.length,
          mensagem: `Página ${pagina}/${cfg.maxPaginas} concluída (${acumulados.length} registros)`,
        });

        const atingiuFim =
          recebidos.length === 0 ||
          recebidos.length < cfg.tamanhoPagina ||
          data.paginasRestantes === 0 ||
          (typeof data.totalPaginas === 'number' && data.totalPaginas > 0 && pagina >= data.totalPaginas);

        if (atingiuFim) {
          break;
        }
      }

      const tamanhoAntes = editaisRef.current.length;
      const poolAtualizado = handleAdicionarEditais(acumulados);
      const novosNoPool = Math.max(0, poolAtualizado.length - tamanhoAntes);

      if (acumulados.length === 0) {
        setStatusPncp({
          tipo: 'ok',
          mensagem: `Varredura concluída em ${tempoTotalMs.toLocaleString('pt-BR')} ms: nenhuma contratação encontrada para o período/UF selecionados.`,
        });
      } else {
        const infoPortal =
          totalPortal !== null ? ` (total no portal: ${totalPortal.toLocaleString('pt-BR')})` : '';
        setStatusPncp({
          tipo: 'ok',
          mensagem: `${acumulados.length} contratações coletadas em ${paginasConsultadas} ${paginasConsultadas === 1 ? 'página' : 'páginas'} (${novosNoPool} inéditas no pool) em ${tempoTotalMs.toLocaleString('pt-BR')} ms${infoPortal}.`,
        });
      }

      return {
        ok: true,
        poolAtualizado,
        coletados: acumulados.length,
        novosNoPool,
        paginasConsultadas,
        tempoTotalMs,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro de rede ao consultar API PNCP.';
      setStatusPncp({ tipo: 'erro', mensagem: msg });
      return {
        ok: false,
        poolAtualizado: editaisRef.current,
        coletados: acumulados.length,
        novosNoPool: 0,
        paginasConsultadas,
        tempoTotalMs,
        erro: msg,
      };
    } finally {
      setBuscandoPncp(false);
      setProgressoPncp(null);
    }
  }, [handleAdicionarEditais]);

  const executarTriagemEmLote = useCallback(
    async (
      itensParaTriar: EditalEntrada[],
      opcoes: { viaRadar?: boolean; scrollAoFinal?: boolean } = {}
    ): Promise<{ ok: boolean; novosMatches: EditalTriado[]; processados: number; erro?: string }> => {
      if (itensParaTriar.length === 0) {
        return { ok: true, novosMatches: [], processados: 0 };
      }

      setTriando(true);
      setErroTriagem(null);

      try {
        const perfilAtual = perfilRef.current;
        const payload = {
          perfilEmpresa: {
            cnaes: perfilAtual.cnaes.slice(0, 500),
            atividades: perfilAtual.atividades.slice(0, 2000),
          },
          editais: itensParaTriar.slice(0, 50).map((item) => ({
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

        const token = tokenAcessoRef.current.trim();
        const resp = await fetch('/api/triagem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(token ? { 'x-api-token': token } : {}) },
          body: JSON.stringify(payload),
        });

        const data = (await resp.json()) as TriagemBatchResponse & { error?: string };

        if (!resp.ok) {
          const msg = data.error || 'Erro ao executar a triagem em lote.';
          setErroTriagem(msg);
          return { ok: false, novosMatches: [], processados: 0, erro: msg };
        }

        // Atualiza memória de deduplicação no localStorage apenas para os itens processados com sucesso
        const novoHistorico = new Set(triadosHistoricoRef.current);
        for (const r of data.resultados) {
          if (r.ok && r.numero_pncp) {
            novoHistorico.add(r.numero_pncp);
          }
        }
        triadosHistoricoRef.current = novoHistorico;
        setTriadosHistorico(novoHistorico);
        salvarHistoricoTriados(novoHistorico);

        const novosMatches = data.resultados.filter(
          (r) => r.ok && r.resultado?.match_escopo === true
        );

        const resultadosMarcados: EditalTriado[] = data.resultados.map((r) => ({
          ...r,
          isNovo: r.ok && r.resultado?.match_escopo === true,
        }));

        const anterior = triagemRef.current;
        const mapaPorPncp = new Map<string, EditalTriado>();

        // Se houver novos matches neste ciclo, rebaixa a tag NOVO dos antigos para destacar os recém-encontrados
        const limparTagAnterior = novosMatches.length > 0;
        if (anterior) {
          for (const item of anterior.resultados) {
            mapaPorPncp.set(
              item.numero_pncp,
              limparTagAnterior ? { ...item, isNovo: false } : item
            );
          }
        }

        for (const novo of resultadosMarcados) {
          mapaPorPncp.set(novo.numero_pncp, novo);
        }

        const combinados = Array.from(mapaPorPncp.values()).sort(
          (a, b) => Number(Boolean(b.isNovo)) - Number(Boolean(a.isNovo))
        );

        const consolidado: TriagemBatchResponse = {
          tempo_total_ms: data.tempo_total_ms,
          total_processados: combinados.length,
          total_aderentes: combinados.filter((r) => r.ok && r.resultado?.match_escopo === true).length,
          total_descartados: combinados.filter((r) => r.ok && r.resultado?.match_escopo === false).length,
          total_erros: combinados.filter((r) => !r.ok).length,
          resultados: combinados,
        };

        triagemRef.current = consolidado;
        setTriagem(consolidado);

        if (novosMatches.length > 0 && opcoes.viaRadar) {
          const horario = new Date().toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });
          setAlertaNovoMatch({
            quantidade: novosMatches.length,
            horario,
            itens: novosMatches,
          });
          if (!somMutadoRef.current) {
            tocarAlertaSonoroMatch();
          }
        }

        if (opcoes.scrollAoFinal) {
          const el = document.getElementById('triagem');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }

        return {
          ok: true,
          novosMatches,
          processados: data.resultados.length,
        };
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Falha de comunicação com o servidor de triagem.';
        setErroTriagem(msg);
        return { ok: false, novosMatches: [], processados: 0, erro: msg };
      } finally {
        setTriando(false);
      }
    },
    []
  );

  const executarCicloRadar = useCallback(async () => {
    if (cicloLockRef.current) return;
    const p = perfilRef.current;
    if (!p.cnaes.trim() && !p.atividades.trim()) {
      setErroRadar('Defina ao menos um CNAE ou atividade no Perfil da Empresa antes de varrer.');
      setRadarAtivo(false);
      return;
    }

    cicloLockRef.current = true;
    setCicloEmAndamento(true);
    setErroRadar(null);

    try {
      const busca = await varrerPncpPaginado();
      if (!busca.ok) {
        setErroRadar(busca.erro || 'Falha ao consultar PNCP durante o ciclo automático.');
        return;
      }

      const filtrados = aplicarFiltroFrio(busca.poolAtualizado, filtrosRef.current);
      const historico = triadosHistoricoRef.current;
      const ineditos = filtrados.filter((item) => !historico.has(item.numero_pncp));

      const horario = new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      if (ineditos.length === 0) {
        setUltimoResumoCiclo(
          `Último ciclo às ${horario}: ${busca.coletados} coletados no PNCP · 0 editais inéditos após filtro frio e deduplicação.`
        );
        return;
      }

      const resTriagem = await executarTriagemEmLote(ineditos, { viaRadar: true });
      if (!resTriagem.ok) {
        setErroRadar(resTriagem.erro || 'Falha na triagem por IA durante o ciclo automático.');
        return;
      }

      setUltimoResumoCiclo(
        `Último ciclo às ${horario}: ${busca.coletados} coletados no PNCP · ${resTriagem.processados} inéditos triados pela IA · ${resTriagem.novosMatches.length} novo(s) match(es).`
      );
    } finally {
      cicloLockRef.current = false;
      setCicloEmAndamento(false);
      setSegundosRestantes(intervaloMinutos * 60);
    }
  }, [executarTriagemEmLote, intervaloMinutos, varrerPncpPaginado]);

  // Gerencia o temporizador regressivo do Radar Ativo (Auto-Scan)
  useEffect(() => {
    if (!radarAtivo) return;

    const timer = window.setInterval(() => {
      if (cicloLockRef.current) return;
      setSegundosRestantes((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [radarAtivo]);

  // Dispara o ciclo do radar quando a contagem regressiva atinge zero
  useEffect(() => {
    if (!radarAtivo) return;
    if (segundosRestantes === 0 && !cicloLockRef.current) {
      setSegundosRestantes(intervaloMinutos * 60);
      void executarCicloRadar();
    }
  }, [segundosRestantes, radarAtivo, intervaloMinutos, executarCicloRadar]);

  const handleToggleRadar = () => {
    if (radarAtivo) {
      setRadarAtivo(false);
      return;
    }

    if (!perfil.cnaes.trim() && !perfil.atividades.trim()) {
      setErroRadar('Informe ao menos um CNAE ou atividade no Perfil da Empresa para ligar o Radar Ativo.');
      return;
    }

    setErroRadar(null);
    setRadarAtivo(true);
    setSegundosRestantes(intervaloMinutos * 60);
    void executarCicloRadar();
  };

  const handleChangeIntervalo = (novoIntervalo: 5 | 15 | 30) => {
    setIntervaloMinutos(novoIntervalo);
    setSegundosRestantes(novoIntervalo * 60);
  };

  const handleExecutarTriagemManual = () => {
    void executarTriagemEmLote(editaisIneditosFiltrados, {
      viaRadar: radarAtivo,
      scrollAoFinal: true,
    });
  };

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col">
      <div className="w-full bg-slate-900/90 border-b border-slate-800 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span className="font-medium text-slate-200">Token de Acesso da API (x-api-token)</span>
        <input
          type="password"
          value={tokenAcesso}
          onChange={(e) => atualizarTokenAcesso(e.target.value)}
          placeholder="Cole aqui o API_ACCESS_TOKEN do Render"
          aria-label="Token de Acesso da API"
          className="w-full sm:w-80 rounded bg-slate-950 border border-slate-700 px-2.5 py-1 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
        />
      </div>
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
              Varredura PNCP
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
              Radar Ativo Contínuo de Licitações Públicas
            </h1>
            <p className="text-sm text-slate-400 mt-2 leading-relaxed">
              Monitoramento automatizado no portal oficial do PNCP com paginação real, filtro frio negativo, deduplicação persistente e triagem estrita por IA sobre os primeiros 2.500 caracteres.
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
              <span className="text-xs text-slate-400 block">Inéditos Após Filtro</span>
              <span className="text-xl font-semibold font-mono text-blue-300 tabular-nums mt-1 block">
                {editaisIneditosFiltrados.length}
              </span>
            </div>

            <div className="border border-slate-800/80 bg-[#0E1523] rounded-lg px-4 py-3.5">
              <span className="text-xs text-slate-400 block">Aderentes (Match)</span>
              <span className="text-xl font-semibold font-mono text-emerald-400 tabular-nums mt-1 block">
                {triagem ? triagem.total_aderentes : '—'}
              </span>
            </div>

            <div className="border border-slate-800/80 bg-[#0E1523] rounded-lg px-4 py-3.5">
              <span className="text-xs text-slate-400 block">Histórico Deduplicado</span>
              <span className="text-xl font-semibold font-mono text-slate-100 tabular-nums mt-1 block">
                {triadosHistorico.size.toLocaleString('pt-BR')}
              </span>
            </div>
          </div>
        </div>

        {/* Barra de Controle do Radar Ativo Contínuo & Alerta de Novo Match */}
        <RadarMonitorBar
          radarAtivo={radarAtivo}
          onToggleRadar={handleToggleRadar}
          intervaloMinutos={intervaloMinutos}
          onChangeIntervalo={handleChangeIntervalo}
          segundosRestantes={segundosRestantes}
          cicloEmAndamento={cicloEmAndamento}
          somMutado={somMutado}
          onToggleSom={() => setSomMutado((prev) => !prev)}
          onExecutarCicloAgora={() => void executarCicloRadar()}
          totalHistoricoTriados={triadosHistorico.size}
          onLimparHistorico={handleLimparHistorico}
          ultimoResumoCiclo={ultimoResumoCiclo}
          erroRadar={erroRadar}
          alertaNovoMatch={alertaNovoMatch}
          onFecharAlerta={() => setAlertaNovoMatch(null)}
        />

        {/* 1. Perfil da Empresa */}
        <PerfilEmpresaSection perfil={perfil} onChange={setPerfil} />

        {/* 2. Varredura Paginada PNCP e Filtro Frio (Camada 1) */}
        <BuscaFiltroSection
          editais={editais}
          editaisFiltrados={editaisFiltrados}
          editaisIneditosCount={editaisIneditosFiltrados.length}
          triadosHistorico={triadosHistorico}
          filtros={filtros}
          onChangeFiltros={setFiltros}
          onLimparFiltros={() => setFiltros(FILTROS_INICIAIS)}
          pncpConfig={pncpConfig}
          onChangePncpConfig={setPncpConfig}
          onConsultarPncp={() => void varrerPncpPaginado()}
          buscandoPncp={buscandoPncp}
          progressoPncp={progressoPncp}
          statusPncp={statusPncp}
          onAbrirImportar={() => setModalImportarAberto(true)}
          onLimparPool={handleLimparPool}
          onRemoverEdital={handleRemoverEdital}
          onInspecionarEdital={(edital) => {
            setTriadoInspecionado(null);
            setEditalInspecionado(edital);
          }}
          onExecutarTriagem={handleExecutarTriagemManual}
          triagemEmAndamento={triando}
        />

        {/* 3. Painel de Triagem (Camada 2) */}
        <PainelTriagemSection
          triagem={triagem}
          carregando={triando}
          erroGeral={erroTriagem}
          quantidadeEsperada={editaisIneditosFiltrados.length}
          onInspecionarTriado={(item) => {
            setEditalInspecionado(null);
            setTriadoInspecionado(item);
          }}
        />

        {/* 4. Arquivo verificável (.cljson) — widget local carregado sob demanda */}
        <ArquivoVerificavelSection />
      </main>

      <footer className="border-t border-slate-800/80 py-5 mt-8">
        <div className="max-w-[1360px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>LicitRadar — Radar Ativo Nacional de Licitações Públicas (PNCP)</span>
          <span>Camada 1 determinística · Deduplicação local · Camada 2 limitada a 2.500 caracteres/edital</span>
        </div>
      </footer>

      <ImportarLoteModal
        aberto={modalImportarAberto}
        onFechar={() => setModalImportarAberto(false)}
        onImportar={(novos) => {
          handleAdicionarEditais(novos);
        }}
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
