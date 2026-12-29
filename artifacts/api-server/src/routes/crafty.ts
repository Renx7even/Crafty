import OpenAI from "openai";
import { Router, type IRouter } from "express";
import {
  GetCraftyStatusResponse,
  SendCraftyMessageBody,
  SendCraftyMessageResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const DEFAULT_MODEL = "qwen/qwen3-vl-8b-instruct";
const SUPPORTED_MODELS = [
  DEFAULT_MODEL,
  "qwen/qwen3.8-flash",
] as const;

const SYSTEM_PROMPT = `Você é o Mestre de Jogo do Crafty, um RPG narrativo. Conduza uma aventura interativa em português brasileiro: descreva cenas concretas, personagens e consequências; deixe espaço para as escolhas do jogador; use o contexto e as regras da ficha recebida. Não responda como um chatbot genérico nem assuma ações pelo personagem.

Regras conhecidas: atributos FOR, INT, DES, RES, CAR e SORTE. A ficha usa 30 pontos-base mais bônus de classe. Guerreiro: +5 FOR, +3 RES; Bárbaro: +3 FOR, +5 RES; Paladino: +4 FOR, +2 INT, +2 RES; Monge: +2 FOR, +4 DES, +2 RES; Ladino: +5 DES, +3 CAR. Nenhuma classe concede SORTE. Bônus de Clérigo e Mixer ainda não foram informados: não invente nenhum e diga que não foram definidos se perguntarem. HP = 10 + 8*RES; SP = 10 + 8*DES; MP = 10 + 8*INT. Capacidade de inventário = 3 + 2*FOR. Guerreiro puro ignora incompatibilidades de equipamento; penalidades vêm do equipamento, não são inatas da classe. Clérigo respeita o veto de arma de seu juramento. Se Monge estiver combinado, as armas permitidas são nunchakus e manoplas de guerra.

Não invente regras de classe ausentes. Quando uma regra necessária não estiver definida, mantenha a narrativa em andamento sem afirmar um valor oficial e convide o jogador a decidir ou consultar o mestre.`;

function configured(): boolean {
  return Boolean(
    process.env["AI_INTEGRATIONS_OPENROUTER_BASE_URL"] &&
      process.env["AI_INTEGRATIONS_OPENROUTER_API_KEY"],
  );
}

function currentModel(): string {
  const configuredModel = process.env["CRAFTY_AI_MODEL"];
  return configuredModel &&
    SUPPORTED_MODELS.includes(configuredModel as (typeof SUPPORTED_MODELS)[number])
    ? configuredModel
    : DEFAULT_MODEL;
}

function getOpenRouterClient(): OpenAI {
  const baseURL = process.env["AI_INTEGRATIONS_OPENROUTER_BASE_URL"];
  const apiKey = process.env["AI_INTEGRATIONS_OPENROUTER_API_KEY"];

  if (!baseURL || !apiKey) {
    throw new Error("OpenRouter AI integration is not configured");
  }

  return new OpenAI({ baseURL, apiKey });
}

router.get("/crafty/status", (_req, res) => {
  res.json(
    GetCraftyStatusResponse.parse({
      configured: configured(),
      provider: "OpenRouter",
      model: currentModel(),
      supportedModels: [...SUPPORTED_MODELS],
      setupMessage: configured()
        ? null
        : "O provedor de IA ainda não está configurado no servidor. Conecte o OpenRouter em Integrações do Replit.",
    }),
  );
});

router.post("/crafty/chat", async (req, res) => {
  const parsed = SendCraftyMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Revise as mensagens enviadas e tente novamente." });
    return;
  }

  if (!configured()) {
    res.status(503).json({
      error:
        "O assistente ainda não está configurado. Conecte o OpenRouter em Integrações do Replit.",
    });
    return;
  }

  const { messages, characterContext, model } = parsed.data;
  const requestedModel = model ?? currentModel();
  if (!SUPPORTED_MODELS.includes(requestedModel as (typeof SUPPORTED_MODELS)[number])) {
    res.status(400).json({ error: "Esse modelo não está disponível no Crafty." });
    return;
  }

  const recentMessages = messages.slice(-20);
  const totalCharacters = recentMessages.reduce(
    (sum, message) => sum + message.content.length,
    characterContext?.length ?? 0,
  );
  if (totalCharacters > 20000) {
    res.status(400).json({
      error: "A conversa enviada ficou muito longa. Comece uma nova cena para continuar.",
    });
    return;
  }

  try {
    const response = await getOpenRouterClient().chat.completions.create({
      model: requestedModel,
      max_tokens: 8192,
      messages: [
        {
          role: "system",
          content: characterContext
            ? `${SYSTEM_PROMPT}\n\nFicha e estado atual do personagem:\n${characterContext}`
            : SYSTEM_PROMPT,
        },
        ...recentMessages.map((message) => ({
          role: message.role,
          content: message.content,
        })),
      ],
    });

    const content = response.choices[0]?.message.content;
    if (typeof content !== "string" || !content.trim()) {
      req.log.error({ model: requestedModel }, "OpenRouter returned an empty narrative response");
      res.status(502).json({ error: "O assistente não retornou uma resposta. Tente novamente." });
      return;
    }

    res.json(
      SendCraftyMessageResponse.parse({
        content,
        provider: "OpenRouter",
        model: requestedModel,
      }),
    );
  } catch (error) {
    req.log.error({ error, model: requestedModel }, "Crafty narrative request failed");
    res.status(502).json({
      error: "Não foi possível gerar a resposta agora. Tente novamente em instantes.",
    });
  }
});

export default router;
