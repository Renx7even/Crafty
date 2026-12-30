type UnknownRecord = Record<string, unknown>;

function record(value: unknown): UnknownRecord | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : undefined;
}

function tokenCount(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : undefined;
}

export function emptyConnectionResponseMessage(
  value: unknown,
  maxTokens: number,
): string | undefined {
  const response = record(value);
  const choices = Array.isArray(response?.choices) ? response.choices : [];
  const choice = record(choices[0]);
  const message = record(choice?.message);
  const content = message?.content;

  if (typeof content === "string" && content.trim()) return undefined;

  const finishReason =
    typeof choice?.finish_reason === "string"
      ? choice.finish_reason
      : undefined;
  const reasoning = message?.reasoning;
  const reasoningDetails = message?.reasoning_details;
  const hasReasoning =
    (typeof reasoning === "string" && reasoning.trim().length > 0) ||
    (reasoning !== undefined && reasoning !== null && typeof reasoning !== "string") ||
    (Array.isArray(reasoningDetails) && reasoningDetails.length > 0);
  const usage = record(response?.usage);
  const completionDetails = record(usage?.completion_tokens_details);
  const completionTokens = tokenCount(usage?.completion_tokens);
  const reasoningTokens = tokenCount(completionDetails?.reasoning_tokens);
  const usageSummary = [
    completionTokens === undefined
      ? undefined
      : `tokens de saída: ${completionTokens}`,
    reasoningTokens === undefined
      ? undefined
      : `tokens de raciocínio: ${reasoningTokens}`,
  ]
    .filter(Boolean)
    .join("; ");
  const usageSuffix = usageSummary ? ` (${usageSummary})` : "";

  if (finishReason === "length") {
    const reasoningSuffix = hasReasoning ? "; raciocínio reportado" : "";
    return `O modelo atingiu o limite de ${maxTokens} tokens do teste antes de gerar texto final (finish_reason: length${reasoningSuffix}${usageSuffix}). Aumente o orçamento ou reduza o raciocínio e tente novamente.`;
  }

  if (hasReasoning) {
    const finishSuffix = finishReason
      ? ` (finish_reason: ${finishReason}${usageSuffix})`
      : usageSuffix;
    return `O modelo retornou raciocínio, mas não texto final${finishSuffix}. O Crafty não exibe o conteúdo do raciocínio. Tente novamente.`;
  }

  const finishSuffix = finishReason
    ? ` (finish_reason: ${finishReason}${usageSuffix})`
    : usageSuffix;
  return `A API respondeu ao chat completion, mas choices[0].message.content veio vazio${finishSuffix}. Isso não indica, por si só, erro de endpoint.`;
}
