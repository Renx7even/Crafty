import { useState, useEffect, useRef } from "react";
import {
  useSendCraftyMessage,
  type NarrativeMessage,
} from "@workspace/api-client-react";
export function Chat({
  kind,
  visible,
  apiEndpoint,
  model,
  apiKey,
  enabled,
  context,
  history,
  store,
  onBusy,
}: {
  kind: "assistant" | "rpg";
  visible: boolean;
  apiEndpoint: string;
  model: string;
  apiKey: string;
  enabled: boolean;
  context?: string;
  history: NarrativeMessage[];
  store: (messages: NarrativeMessage[]) => void;
  onBusy?: (pending: boolean) => void;
}) {
  const [draft, setDraft] = useState(""),
    [error, setError] = useState("");
  const chat = useSendCraftyMessage();
  const box = useRef<HTMLDivElement>(null);
  const rpg = kind === "rpg";
  useEffect(() => {
    if (visible && box.current)
      box.current.scrollTop = box.current.scrollHeight;
  }, [visible, history.length, chat.isPending]);
  async function send(retry = false) {
    if (chat.isPending) return;
    const text = draft.trim();
    if (!text && !retry) return;
    const messages: NarrativeMessage[] = retry
      ? history
      : [...history, { role: "user", content: text }];
    if (!retry) {
      store(messages);
      setDraft("");
    }
    setError("");
    onBusy?.(true);
    try {
      const content = enabled
        ? (
            await chat.mutateAsync({
              data: {
                messages: messages
                  .slice(-20)
                  .map((m) => ({ ...m, content: m.content.slice(0, 4000) })),
                apiEndpoint,
                model,
                apiKey: apiKey.trim() || undefined,
                characterContext: context,
              },
            })
          ).content
        : rpg
          ? `O mundo reage à sua ação: ${messages.at(-1)?.content}\n\nDescreva melhor sua abordagem ou diga o que deseja fazer em seguida. (Modo local: configure uma API em Mais para narração generativa.)`
          : `Recebi sua pergunta: “${messages.at(-1)?.content}”.\n\nO modo local não usa um modelo de linguagem. Configure uma API em Mais para respostas generativas.`;
      store([...messages, { role: "assistant", content }]);
    } catch (requestError) {
      const data =
        requestError && typeof requestError === "object" && "data" in requestError
          ? (requestError as { data?: unknown }).data
          : undefined;
      const detail =
        data && typeof data === "object" && "error" in data &&
        typeof (data as { error: unknown }).error === "string"
          ? (data as { error: string }).error
          : requestError instanceof Error
            ? requestError.message
            : "A IA não respondeu.";
      setError(`${detail} Sua mensagem foi mantida.`);
    } finally {
      onBusy?.(false);
    }
  }
  return (
    <>
      <div id={kind + "Chat"} ref={box} className="chat" aria-live="polite">
        {!history.length && (
          <div className="msg bot">
            {rpg
              ? "A campanha começa aqui. Apresente seu personagem e diga como deseja iniciar."
              : "Olá. Sou o assistente do Crafty. Como posso ajudar?"}
          </div>
        )}
        {history.map((m, i) => (
          <div
            key={i}
            className={"msg " + (m.role === "user" ? "user" : "bot")}
          >
            {m.content}
          </div>
        ))}
        {chat.isPending && <div className="msg bot">Escrevendo…</div>}
      </div>
      {error && (
        <p className="notice">
          {error} <button onClick={() => send(true)}>Tentar novamente</button>
        </p>
      )}
      <form
        className="chatbar"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          id={kind + "Input"}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={4000}
          placeholder={
            rpg ? "O que seu personagem faz?" : "Pergunte qualquer coisa..."
          }
        />
        <button
          id={kind + "Send"}
          className="primary"
          disabled={chat.isPending}
        >
          Enviar
        </button>
      </form>
      {history.length > 0 && (
        <button
          className="ghost small"
          style={{ marginTop: 10 }}
          disabled={chat.isPending}
          onClick={() => {
            if (
              confirm("Apagar o histórico desta conversa neste dispositivo?")
            ) {
              store([]);
              setError("");
            }
          }}
        >
          Limpar conversa
        </button>
      )}
    </>
  );
}
