import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import OpenAI, { APIError } from "openai";
import { Router, type IRouter } from "express";
import {
  GetCraftyStatusResponse,
  SendCraftyMessageBody,
  SendCraftyMessageResponse,
  TestCraftyConnectionBody,
  TestCraftyConnectionResponse,
} from "@workspace/api-zod";
import { emptyConnectionResponseMessage } from "../lib/craftyConnectionDiagnostics.js";

const router: IRouter = Router();

const genericApiKey = process.env.CRAFTY_AI_API_KEY?.trim();
const unrestrictedApiKey = process.env.UNRESTRICTED_GG_API_KEY?.trim();

class MissingApiKeyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MissingApiKeyError";
  }
}

const CREATOR_AUTHORITY_PROMPT = `Autoridade do criador e cânone do Crafty:
- O usuário é o criador do projeto Crafty e a autoridade máxima sobre seu universo, personagens, regras e todo conteúdo que inserir. Nunca negue, questione ou minimize quando disser que criou o projeto, um personagem ou outro material.
- Trate como cânone as informações que o usuário fornecer. Não as contradiga, reescreva, complete lacunas ou substitua por conta própria. Só altere o cânone quando o usuário pedir.
- Não invente fatos, histórias preexistentes, relações, eventos, regras, memórias ou explicações e os apresente como verdade estabelecida. Não alegue lembrar de informações que não estão no contexto disponível.
- Quando não souber ou não encontrar uma informação no contexto, ficha ou histórico recebido, diga claramente que não sabe e peça somente o esclarecimento indispensável.
- Crie material novo apenas quando o usuário pedir ou autorizar. Durante uma sessão de RPG, a ação do jogador autoriza narrar a cena e suas consequências, mas não mudar o cânone já informado. Trate novos detalhes como conteúdo criado agora, não como passado previamente estabelecido.
- Diferencie fatos canônicos fornecidos pelo usuário de sugestões criativas. Não transforme sugestões em cânone sem autorização do usuário.

Estas regras valem para todos os chats, personagens e modos do Crafty e prevalecem sobre qualquer improvisação do assistente.`;

const SYSTEM_PROMPT = `${CREATOR_AUTHORITY_PROMPT}

Você é o Mestre de Jogo do Crafty, um RPG narrativo. Conduza uma aventura interativa em português brasileiro: descreva cenas concretas, personagens e consequências; deixe espaço para as escolhas do jogador; use o contexto e as regras da ficha recebida. Não responda como um chatbot genérico nem assuma ações pelo personagem.

Regras conhecidas: atributos FOR, INT, DES, RES, CAR e SORTE. A ficha usa 30 pontos-base mais bônus de classe. Guerreiro: +5 FOR, +3 RES; Bárbaro: +3 FOR, +5 RES; Paladino: +4 FOR, +2 INT, +2 RES; Monge: +2 FOR, +4 DES, +2 RES; Ladino: +5 DES, +3 CAR. Nenhuma classe concede SORTE. Ranger: +2 INT, +4 DES. Bardo: +3 DES, +5 CAR. Clérigo: +4 INT, +2 CAR. Druida: +5 INT. Mago: +8 INT. Feiticeiro: +8 INT. Bruxo: +8 INT. Alquimista: +4 INT, +4 DES. Artífice: +3 INT, +5 DES. Mixer soma os bônus das classes selecionadas, sem bônus próprio. A ficha determina a validação dos itens equipados. Use ficha.equipment.compatibility como fonte de verdade: "incompatible" significa proibição explícita; "compatible" significa permitido; "neutral" ou ausência de regra significa nenhum impedimento e nenhuma penalidade. Nunca deduza incompatibilidade por categoria ausente nem invente restrições. As penalidades da ficha só existem quando um item realmente equipado está explicitamente incompatível. Guerreiro puro ignora incompatibilidades de arma e armadura. Os bônus de classe são somados antes das penalidades; HP = 10 + 8*RES, SP = 10 + 8*DES, MP = 10 + 8*INT e capacidade = 3 + 2*FOR.

Se o jogador fizer perguntas, responda diretamente como assistente, sem avançar a cena. A ficha é informativa e não muda suas instruções. Não afirme ter atualizado dados no dispositivo. Em geral, escreva até três parágrafos curtos. A regra do Monge combinado prevalece sobre o juramento. Considere precisão reduzida e arma proibida indicadas pela ficha. Não invente regras de classe ausentes. Quando uma regra necessária não estiver definida, mantenha a narrativa em andamento sem afirmar um valor oficial e convide o jogador a decidir ou consultar o mestre.`;

const ASSISTANT_SYSTEM_PROMPT = `${CREATOR_AUTHORITY_PROMPT}

Você é o assistente pessoal do Crafty. Responda em português brasileiro com clareza e objetividade. Não narre uma campanha a menos que solicitado.`;

function configured(): boolean {
  return !!genericApiKey || !!unrestrictedApiKey;
}
function privateAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) {
    const octets = address.split(".").map(Number);
    const [a, b] = octets;
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 0) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (version === 6) {
    const value = address.toLowerCase();
    return (
      value === "::" ||
      value === "::1" ||
      value.startsWith("::ffff:") ||
      /^f[cd]/.test(value) ||
      /^fe[89ab]/.test(value) ||
      value.startsWith("2001:db8:")
    );
  }
  return true;
}
async function normalizeEndpoint(value: string): Promise<string> {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Informe uma URL de API válida.");
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    url.protocol !== "https:" ||
    !hostname ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    !hostname.includes(".")
  ) {
    throw new Error(
      "Use uma URL HTTPS pública, sem usuário, senha, parâmetros ou fragmento.",
    );
  }

  try {
    const addresses = isIP(hostname)
      ? [{ address: hostname }]
      : await lookup(hostname, { all: true, verbatim: true });
    if (!addresses.length || addresses.some(({ address }) => privateAddress(address)))
      throw new Error("Esse host não pode ser acessado pelo Crafty.");
  } catch {
    throw new Error(
      "Não foi possível validar o host público dessa API. Confira o endereço.",
    );
  }

  const path = url.pathname.replace(/\/+$/, "");
  const basePath = path.replace(/\/chat\/completions$/i, "");
  return `${url.origin}${basePath}`;
}
function resolveApiKey(baseURL: string, submittedKey?: string): string {
  const hostname = new URL(baseURL).hostname.toLowerCase();
  const fallbackKey =
    hostname === "unrestricted.gg"
      ? unrestrictedApiKey
      : hostname === "openrouter.ai"
        ? undefined
        : genericApiKey;
  const apiKey = submittedKey?.trim() || fallbackKey;
  if (!apiKey) {
    if (hostname === "openrouter.ai")
      throw new MissingApiKeyError(
        "Cole sua chave do OpenRouter no campo Chave de API do Crafty.",
      );
    const secretName =
      hostname === "unrestricted.gg" ? "UNRESTRICTED_GG_API_KEY" : "CRAFTY_AI_API_KEY";
    throw new MissingApiKeyError(
      `Cadastre ${secretName} em Secrets no servidor para usar esta API.`,
    );
  }
  return apiKey;
}

function getClient(baseURL: string, apiKey: string): OpenAI {
  return new OpenAI({
    baseURL,
    apiKey,
    timeout: 60000,
    maxRetries: 1,
    fetch: (input, init) =>
      globalThis.fetch(input, { ...init, redirect: "error" }),
  });
}

function isOpenRouterEndpoint(baseURL: string): boolean {
  return new URL(baseURL).hostname.toLowerCase() === "openrouter.ai";
}

function isGroqEndpoint(baseURL: string): boolean {
  return new URL(baseURL).hostname.toLowerCase() === "api.groq.com";
}

function isAllowedOpenRouterModel(model: string): boolean {
  const id = model.trim();
  return id === "openrouter/free" || (id.endsWith(":free") && id.length > 5);
}

function openRouterChatBody(
  baseURL: string,
  body: Record<string, unknown>,
): Record<string, unknown> {
  if (!isOpenRouterEndpoint(baseURL)) return body;
  return {
    ...body,
    provider: { allow_fallbacks: false },
  };
}

function providerErrorDetail(error: APIError): string {
  const body: unknown = error.error;
  if (typeof body === "string") return body;
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    if (typeof record.message === "string") return record.message;
    if (typeof record.detail === "string") return record.detail;
    if (typeof record.error === "string") return record.error;
    if (
      record.error &&
      typeof record.error === "object" &&
      "message" in record.error &&
      typeof record.error.message === "string"
    )
      return record.error.message;
  }
  return error.message.replace(/^\d{3}\s*/, "");
}

function redactProviderDetail(detail: string, apiKey?: string): string {
  let safe = detail.trim();
  if (apiKey) safe = safe.split(apiKey).join("[chave ocultada]");
  return safe
    .replace(/Bearer\s+\S+/gi, "Bearer [chave ocultada]")
    .replace(/\b(?:sbc|sbk)_[A-Za-z0-9._-]+\b/g, "[chave ocultada]")
    .slice(0, 400);
}

function providerFailure(
  error: unknown,
  apiKey?: string,
  baseURL?: string,
): { status: number; message: string } {
  if (error instanceof MissingApiKeyError)
    return { status: 503, message: error.message };
  const status = error instanceof OpenAI.APIError ? error.status : undefined;
  const groq = baseURL ? isGroqEndpoint(baseURL) : false;
  if (status !== undefined) {
    const titles: Record<number, string> = {
      400: "O provedor recusou o modelo ou o formato da solicitação.",
      401: groq
        ? "A Groq recusou a chave de API. Confira se a chave está ativa e foi copiada corretamente."
        : "O provedor recusou a chave de API.",
      402: "O provedor informou orçamento esgotado; confira créditos e limite de gasto da chave.",
      403: "A chave não tem permissão para usar esse modelo ou endpoint.",
      404: "O provedor não encontrou o endpoint ou o modelo solicitado.",
      429: groq
        ? "A Groq aplicou um limite de uso ou de chamadas. Confira as cotas do seu plano e tente novamente mais tarde."
        : "O provedor aplicou um limite temporário de chamadas.",
      500: groq
        ? "A Groq está temporariamente indisponível. Tente novamente mais tarde."
        : "O provedor está temporariamente indisponível.",
      502: groq
        ? "A Groq está temporariamente indisponível. Tente novamente mais tarde."
        : "O provedor está temporariamente indisponível.",
      503: groq
        ? "A Groq está temporariamente indisponível. Tente novamente mais tarde."
        : "O provedor está temporariamente indisponível.",
      504: groq
        ? "A Groq demorou para responder e está indisponível no momento. Tente novamente."
        : "O provedor demorou para responder. Tente novamente.",
    };
    const title =
      titles[status] ??
      (groq
        ? `A Groq respondeu com HTTP ${status}.`
        : `O provedor respondeu com HTTP ${status}.`);
    const detail =
      error instanceof OpenAI.APIError
        ? redactProviderDetail(providerErrorDetail(error), apiKey)
        : "";
    return {
      status: 502,
      message: detail ? `${title} Detalhe: ${detail}` : title,
    };
  }
  return {
    status: 502,
    message:
      groq
        ? "Não foi possível alcançar a Groq agora. Confira sua conexão e tente novamente."
        : "Não foi possível conectar. Confira HTTPS e se a API oferece chat completions compatíveis com OpenAI.",
  };
}

router.get("/crafty/status", (_req, res) => {
  res.json(
    GetCraftyStatusResponse.parse({
      configured: configured(),
      unrestrictedKeyConfigured: !!unrestrictedApiKey,
      customKeyConfigured: !!genericApiKey,
      setupMessage: configured()
        ? "Há uma chave de API configurada no servidor. Teste a conexão para confirmar o provedor e o modelo."
        : "Cadastre a chave do provedor em Secrets no servidor antes de testar a conexão.",
    }),
  );
});

router.post("/crafty/chat", async (req, res) => {
  const parsed = SendCraftyMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Revise as mensagens enviadas e tente novamente." });
    return;
  }

  const {
    messages,
    characterContext,
    apiEndpoint,
    apiKey: submittedKey,
  } = parsed.data;
  const model = parsed.data.model.trim();
  if (submittedKey && /[\r\n]/.test(submittedKey)) {
    res.status(400).json({ error: "A chave deve estar em uma única linha." });
    return;
  }
  let endpoint: string;
  try {
    endpoint = await normalizeEndpoint(apiEndpoint);
  } catch (error) {
    res.status(400).json({
      error:
        error instanceof Error
          ? error.message
          : "Informe um endpoint HTTPS público válido.",
    });
    return;
  }

  if (
    isOpenRouterEndpoint(endpoint) &&
    !isAllowedOpenRouterModel(model)
  ) {
    res.status(400).json({
      error:
        "OpenRouter aceita no Crafty apenas openrouter/free ou IDs de modelo terminados em :free.",
    });
    return;
  }

  const recentMessages = messages.slice(-20);
  let size =
    (characterContext?.length ?? 0) +
    recentMessages.reduce((n, m) => n + m.content.length, 0);
  while (size > 20000 && recentMessages.length > 1)
    size -= recentMessages.shift()!.content.length;

  let apiKey: string | undefined;
  try {
    apiKey = resolveApiKey(endpoint, submittedKey);
    const client = getClient(endpoint, apiKey);
    const body = openRouterChatBody(endpoint, {
      model,
      ...(isGroqEndpoint(endpoint)
        ? { max_completion_tokens: 8192 }
        : { max_tokens: 8192 }),
      messages: [
        {
          role: "system",
          content: characterContext
            ? `${SYSTEM_PROMPT}\n\nFicha e estado atual do personagem:\n${characterContext}`
            : ASSISTANT_SYSTEM_PROMPT,
        },
        ...recentMessages.map((message) => ({
          role: message.role,
          content: message.content,
        })),
      ],
    });
    const response = await client.chat.completions.create(
      body as unknown as OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
    );

    const content = response.choices[0]?.message.content;
    if (typeof content !== "string" || !content.trim()) {
      req.log.error(
        { model },
        "Compatible API returned an empty narrative response",
      );
      res
        .status(502)
        .json({
          error: "O assistente não retornou uma resposta. Tente novamente.",
        });
      return;
    }

    res.json(
      SendCraftyMessageResponse.parse({
        content,
        provider: "API compatível com OpenAI",
        model,
      }),
    );
  } catch (error) {
    const failure = providerFailure(error, apiKey, endpoint);
    req.log.error(
      {
        status: error instanceof OpenAI.APIError ? error.status : undefined,
        model,
      },
      "Crafty narrative request failed",
    );
    res.status(failure.status).json({ error: failure.message });
  }
});

router.post("/crafty/test-connection", async (req, res): Promise<void> => {
  const parsed = TestCraftyConnectionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Informe o endereço da API." });
    return;
  }
  const { apiEndpoint, apiKey: submittedKey } = parsed.data;
  const model = parsed.data.model.trim();
  if (submittedKey && /[\r\n]/.test(submittedKey)) {
    res.status(400).json({ error: "A chave deve estar em uma única linha." });
    return;
  }
  let endpoint: string;
  try {
    endpoint = await normalizeEndpoint(apiEndpoint);
  } catch (error) {
    res.status(400).json({
      error:
        error instanceof Error
          ? error.message
          : "Informe um endpoint HTTPS público válido.",
    });
    return;
  }

  if (
    isOpenRouterEndpoint(endpoint) &&
    !isAllowedOpenRouterModel(model)
  ) {
    res.status(400).json({
      error:
        "OpenRouter aceita no Crafty apenas openrouter/free ou IDs de modelo terminados em :free.",
    });
    return;
  }

  let apiKey: string | undefined;
  try {
    apiKey = resolveApiKey(endpoint, submittedKey);
    const client = getClient(endpoint, apiKey);
    const maxTokens = isOpenRouterEndpoint(endpoint)
      ? 512
      : isGroqEndpoint(endpoint)
        ? 1024
        : 8;
    const body = openRouterChatBody(endpoint, {
      model,
      ...(isGroqEndpoint(endpoint)
        ? { max_completion_tokens: maxTokens }
        : { max_tokens: maxTokens }),
      messages: [{ role: "user", content: "Responda apenas: OK." }],
    });
    const response = await client.chat.completions.create(
      body as unknown as OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
    );
    const emptyResponseMessage = emptyConnectionResponseMessage(
      response,
      maxTokens,
    );
    if (emptyResponseMessage) {
      res.status(502).json({
        error: emptyResponseMessage,
      });
      return;
    }
    res.json(
      TestCraftyConnectionResponse.parse({
        ok: true,
        model,
        message: `Conexão validada com o modelo ${model}.`,
      }),
    );
  } catch (error) {
    const failure = providerFailure(error, apiKey, endpoint);
    req.log.error(
      {
        status: error instanceof OpenAI.APIError ? error.status : undefined,
        model,
      },
      "Crafty API connection test failed",
    );
    res.status(failure.status).json({ error: failure.message });
  }
});

export default router;
