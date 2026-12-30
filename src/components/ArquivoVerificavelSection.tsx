import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, FileArchive, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';

export const COMPRESSOR_SCRIPT_URL = '/compressor/compressor-widget.js';
export const COMPRESSOR_MOUNT_SELECTOR = '#compressor-widget-mount';

export interface CompressorMountOptions {
  wasmUrl: string;
  wasmGlueUrl: string;
  dictUrl: string;
  tema: 'escuro';
  idioma: 'pt-BR';
}

export const COMPRESSOR_MOUNT_OPTIONS: CompressorMountOptions = {
  wasmUrl: '/compressor/wasm/motor_poc_bg.wasm',
  wasmGlueUrl: '/compressor/wasm/motor_poc.js',
  dictUrl: '/compressor/wasm/niche-v1.dict',
  tema: 'escuro',
  idioma: 'pt-BR',
};

export interface CompressorWidgetGlobal {
  mount: (selector: string, options: CompressorMountOptions) => unknown;
}

export interface LoaderDocumentLike {
  querySelector: (selector: string) => HTMLScriptElement | null;
  createElement: (tagName: 'script') => HTMLScriptElement;
  head: { appendChild: (node: Node) => Node };
}

export interface LoaderWindowLike {
  CompressorWidget?: CompressorWidgetGlobal;
}

export interface MountResult {
  ok: boolean;
  erro?: string;
}

export function buildScriptLoadErrorMessage(detail?: string): string {
  const motivo = detail ? ` (${detail})` : '';
  return (
    `Não foi possível carregar o script local ${COMPRESSOR_SCRIPT_URL}${motivo}. ` +
    'Verifique se os artefatos auditados foram copiados para public/compressor/ (veja public/compressor/ORIGEM.md) ' +
    'e se a política CSP permite script-src \'self\' \'wasm-unsafe-eval\' e worker-src \'self\' blob:. ' +
    'Sem fallback silencioso: o restante do LicitRadar continua funcionando normalmente. ' +
    'Caminho manual: quando o widget estiver carregado com restrição de WebAssembly/Worker, selecione o modo CLD1 v2 oferecido pelo próprio widget.'
  );
}

export function buildWasmOrMountErrorMessage(detail?: string): string {
  const motivo = detail ? ` (${detail})` : '';
  return (
    `Falha ao inicializar ou montar o motor WebAssembly do widget${motivo}. ` +
    'Confira se o servidor entrega /compressor/wasm/*.wasm com MIME application/wasm e se a CSP inclui ' +
    '\'wasm-unsafe-eval\' e worker-src \'self\' blob:. ' +
    'Sem fallback silencioso: você pode usar manualmente o modo CLD1 v2 disponível dentro do próprio widget.'
  );
}

export function loadAndMountCompressorWidget(deps: {
  doc: LoaderDocumentLike;
  win: LoaderWindowLike;
  scriptUrl?: string;
  selector?: string;
  options?: CompressorMountOptions;
}): Promise<MountResult> {
  const scriptUrl = deps.scriptUrl ?? COMPRESSOR_SCRIPT_URL;
  const selector = deps.selector ?? COMPRESSOR_MOUNT_SELECTOR;
  const options = deps.options ?? COMPRESSOR_MOUNT_OPTIONS;

  const tryMount = (): MountResult => {
    const api = deps.win.CompressorWidget;
    if (!api || typeof api.mount !== 'function') {
      return {
        ok: false,
        erro: buildScriptLoadErrorMessage(
          'window.CompressorWidget.mount indisponível após carregar o script'
        ),
      };
    }

    try {
      api.mount(selector, options);
      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        erro: buildWasmOrMountErrorMessage(msg),
      };
    }
  };

  if (deps.win.CompressorWidget && typeof deps.win.CompressorWidget.mount === 'function') {
    return Promise.resolve(tryMount());
  }

  return new Promise<MountResult>((resolve) => {
    const existing = deps.doc.querySelector(`script[src="${scriptUrl}"]`);
    if (existing) {
      const handleLoad = () => resolve(tryMount());
      const handleError = () =>
        resolve({
          ok: false,
          erro: buildScriptLoadErrorMessage('falha de rede, 404 ou bloqueio de CSP'),
        });
      existing.addEventListener('load', handleLoad, { once: true });
      existing.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = deps.doc.createElement('script');
    script.src = scriptUrl;
    script.async = true;

    script.addEventListener(
      'load',
      () => {
        resolve(tryMount());
      },
      { once: true }
    );

    script.addEventListener(
      'error',
      () => {
        script.remove?.();
        resolve({
          ok: false,
          erro: buildScriptLoadErrorMessage('falha de rede, 404 ou bloqueio de CSP'),
        });
      },
      { once: true }
    );

    deps.doc.head.appendChild(script);
  });
}

type EstadoWidget = 'ocioso' | 'carregando' | 'montado' | 'erro';

export const ArquivoVerificavelSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const iniciadoRef = useRef(false);

  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState<EstadoWidget>('ocioso');
  const [erro, setErro] = useState<string | null>(null);

  const iniciarMontagem = useCallback(async () => {
    if (iniciadoRef.current) return;
    iniciadoRef.current = true;
    setAberto(true);
    setEstado('carregando');
    setErro(null);

    const resultado = await loadAndMountCompressorWidget({
      doc: document,
      win: window as unknown as LoaderWindowLike,
    });

    if (resultado.ok) {
      setEstado('montado');
    } else {
      setEstado('erro');
      setErro(resultado.erro ?? buildScriptLoadErrorMessage());
    }
  }, []);

  // Montagem preguiçosa: só baixa ~1,1 MB quando a seção entra na viewport ou é aberta manualmente
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          void iniciarMontagem();
        }
      },
      { rootMargin: '0px', threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [iniciarMontagem]);

  const handleTentarNovamente = () => {
    iniciadoRef.current = false;
    void iniciarMontagem();
  };

  return (
    <section
      id="arquivo-verificavel"
      ref={sectionRef}
      aria-labelledby="arquivo-verificavel-heading"
      className="border border-slate-800/90 bg-[#0E1523] rounded-lg p-6 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div className="space-y-1.5 max-w-3xl">
          <h2
            id="arquivo-verificavel-heading"
            className="text-lg font-semibold text-slate-100 tracking-tight"
          >
            4. Arquivo verificável (.cljson)
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Exporte o JSON de aderentes na seção 3, solte o arquivo no widget abaixo e baixe o{' '}
            <code className="font-mono text-slate-200">.cljson</code> comprimido com SHA-256 embutido.
            Soltando o <code className="font-mono text-slate-200">.cljson</code> de volta, o widget
            verifica a integridade e devolve o arquivo original.
          </p>
          <p className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              Processamento 100% local no navegador
            </span>
            <span aria-hidden="true">·</span>
            <span>Nenhum documento é enviado a servidor</span>
            <span aria-hidden="true">·</span>
            <span>Ganho de tamanho medido na tela (sem percentual prometido)</span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!aberto && (
            <button
              type="button"
              onClick={() => void iniciarMontagem()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-100 bg-[#162136] hover:bg-[#1E2C47] border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <FileArchive className="w-3.5 h-3.5 text-blue-400" />
              Abrir widget (.cljson)
            </button>
          )}
          {estado === 'erro' && (
            <button
              type="button"
              onClick={handleTentarNovamente}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-100 bg-[#162136] hover:bg-[#1E2C47] border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <RefreshCw className="w-3.5 h-3.5 text-blue-400" />
              Tentar novamente
            </button>
          )}
        </div>
      </div>

      {/* Passo a passo curto e objetivo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="space-y-1">
          <span className="font-mono text-slate-500">Passo 1</span>
          <p className="text-slate-300 leading-relaxed">
            Clique em <strong className="font-medium text-slate-100">Exportar JSON</strong> no Painel de Triagem (seção 3) para baixar os aderentes.
          </p>
        </div>
        <div className="space-y-1">
          <span className="font-mono text-slate-500">Passo 2</span>
          <p className="text-slate-300 leading-relaxed">
            Solte o JSON no widget local e baixe o arquivo <code className="font-mono text-slate-200">.cljson</code> com SHA-256 embutido.
          </p>
        </div>
        <div className="space-y-1">
          <span className="font-mono text-slate-500">Passo 3</span>
          <p className="text-slate-300 leading-relaxed">
            Para auditar a integridade, solte o <code className="font-mono text-slate-200">.cljson</code> de volta e baixe o JSON original restaurado.
          </p>
        </div>
      </div>

      {/* Container do widget (montado sob demanda com Shadow DOM) */}
      <div className="pt-1">
        {estado === 'ocioso' && (
          <div className="border border-dashed border-slate-800 rounded-md px-6 py-8 text-center bg-[#090D16]/60 space-y-2">
            <p className="text-sm text-slate-300">
              Widget sob demanda não carregado (~1,1 MB de assets locais em <code className="font-mono text-slate-200">/compressor/</code>).
            </p>
            <p className="text-xs text-slate-500">
              Quem não utiliza esta seção não baixa o script nem o WebAssembly. Role até aqui ou clique em &ldquo;Abrir widget (.cljson)&rdquo;.
            </p>
          </div>
        )}

        {estado === 'carregando' && (
          <div
            role="status"
            aria-live="polite"
            className="border border-slate-800 rounded-md px-6 py-8 flex items-center justify-center gap-3 bg-[#090D16] text-sm text-slate-300"
          >
            <Loader2 className="w-4 h-4 animate-spin text-blue-400 shrink-0" />
            <span>Carregando widget local (/compressor/compressor-widget.js)...</span>
          </div>
        )}

        {estado === 'erro' && erro && (
          <div
            role="alert"
            className="border border-amber-500/40 bg-amber-950/25 rounded-md p-5 flex items-start gap-3 text-sm text-amber-100"
          >
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5 min-w-0">
              <p className="font-medium text-amber-200">
                Widget de arquivo verificável (.cljson) indisponível
              </p>
              <p className="text-xs text-amber-100/90 leading-relaxed">{erro}</p>
            </div>
          </div>
        )}

        <div
          id="compressor-widget-mount"
          className={estado === 'montado' ? 'min-h-[220px] rounded-md overflow-hidden' : 'hidden'}
        />
      </div>
    </section>
  );
};
