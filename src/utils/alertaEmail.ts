import { formatarMoedaBRL } from "./export.ts";
import { sanitizarLinkOrigem } from "./pncp.ts";

const EMAIL_SIMPLE_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_TIMEOUT_MS = 15_000;

export interface EditalAderenteResumo {
  numero_pncp?: string;
  orgao: string;
  uf?: string;
  valor_estimado?: number;
  objeto_resumido: string;
  link_origem?: string | null;
}

export interface ConfigAlertaEmail {
  apiKey: string;
  from: string;
  to: string[];
}

export function obterConfigAlertaEmail(env: NodeJS.ProcessEnv = process.env): ConfigAlertaEmail | null {
  const apiKey = (env.RESEND_API_KEY || "").trim();
  const from = (env.ALERT_EMAIL_FROM || "").trim();
  const to = (env.ALERT_EMAIL_TO || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  if (!apiKey || !from || to.length === 0) {
    return null;
  }
  const enderecoFrom = from.match(/<([^>]+)>$/)?.[1] ?? from;
  if (!EMAIL_SIMPLE_REGEX.test(enderecoFrom) || !to.every((email) => EMAIL_SIMPLE_REGEX.test(email))) {
    return null;
  }

  return { apiKey, from, to };
}

export function formatarResumoAderentes(
  itens: EditalAderenteResumo[],
  contexto: string,
  totalAnalisados: number
): { assunto: string; texto: string } {
  const contextoLimpo = contexto.replace(/[\r\n]+/g, " ").trim();
  const assunto = `[LicitRadar] ${itens.length} edital(is) aderente(s) — ${contextoLimpo}`;
  const linhas = itens.map((item, idx) => {
    const orgao = (item.orgao || "Órgão não informado").trim();
    const uf = (item.uf || "N/I").trim();
    const valor =
      typeof item.valor_estimado === "number" && Number.isFinite(item.valor_estimado)
        ? formatarMoedaBRL(item.valor_estimado)
        : "Não informado";
    const objeto = (item.objeto_resumido || "Objeto não informado").trim();
    const linkSeguro = sanitizarLinkOrigem(item.link_origem) || "Link indisponível";
    return [
      `${idx + 1}. ${orgao} (${uf}) — ${valor}`,
      `   PNCP: ${item.numero_pncp || "Não informado"}`,
      `   Objeto: ${objeto}`,
      `   Link: ${linkSeguro}`
    ].join("\n");
  });

  const texto = [
    `Contexto: ${contextoLimpo}`,
    `Editais analisados no lote: ${totalAnalisados} | Aderentes: ${itens.length}`,
    "",
    ...linhas
  ].join("\n");

  return { assunto, texto };
}

export async function enviarAlertaEmail(
  itens: EditalAderenteResumo[],
  contexto: string,
  totalAnalisados: number,
  env: NodeJS.ProcessEnv = process.env
): Promise<{ enviado: boolean; motivo: string }> {
  if (itens.length === 0) {
    return { enviado: false, motivo: "sem_editais_aderentes" };
  }

  const config = obterConfigAlertaEmail(env);
  if (!config) {
    return { enviado: false, motivo: "configuracao_email_ausente" };
  }

  const { assunto, texto } = formatarResumoAderentes(itens, contexto, totalAnalisados);
  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: config.from,
      to: config.to,
      subject: assunto,
      text: texto
    }),
    signal: AbortSignal.timeout(RESEND_TIMEOUT_MS)
  });

  if (!resp.ok) {
    const detalhe = await resp.text().catch(() => "");
    console.error(`[alertaEmail] Resend HTTP ${resp.status}:`, detalhe.slice(0, 200));
    throw new Error(`Falha ao enviar e-mail (status ${resp.status}).`);
  }

  return { enviado: true, motivo: "enviado" };
}

export function deveExecutarRotinaDiaria(
  agora: Date = new Date(),
  ultimoDiaExecutado: string | null = null,
  horaAlvo = 17,
  minutoAlvo = 0,
  timeZone = "America/Sao_Paulo"
): { deveExecutar: boolean; chaveDia: string | null } {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });

  const parts = formatter.formatToParts(agora);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const weekday = (map.weekday || "").toLowerCase();
  const isWeekday = !weekday.startsWith("sat") && !weekday.startsWith("sun");
  const chaveDia = `${map.year}-${map.month}-${map.day}`;
  const horaAtual = Number(map.hour);
  const minutoAtual = Number(map.minute);

  if (!isWeekday) {
    return { deveExecutar: false, chaveDia: null };
  }

  if (ultimoDiaExecutado === chaveDia) {
    return { deveExecutar: false, chaveDia };
  }

  const atingiuHorario =
    horaAtual > horaAlvo || (horaAtual === horaAlvo && minutoAtual >= minutoAlvo);

  return { deveExecutar: atingiuHorario, chaveDia };
}
