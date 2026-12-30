import { useState, useEffect } from "react";
import {
  useGetCraftyStatus,
  useTestCraftyConnection,
  type NarrativeMessage,
} from "@workspace/api-client-react";
import Frame, { type View } from "./Frame";
import { Sheet, sheet, mainClass } from "./Sheet";
import { Chat } from "./Chat";
import { EquipmentRulesAdmin } from "./EquipmentRulesAdmin";
import {
  DEFAULT_EQUIPMENT_RULES,
  emptyAttributes,
  normalizeEquipmentRules,
  type Character,
  type EquipmentRules,
  calculate,
} from "./rules";
type Conversation = { messages: NarrativeMessage[] };
const STORAGE_CHARACTER = "crafty.character.v1";
const STORAGE_CONVERSATION = "crafty.conversation.v1";
const STORAGE_EQUIPMENT_RULES = "crafty.equipment-rules.v1";
const STORAGE_AI_CONNECTION = "crafty.ai-connection.v1";
type AiConnection = { apiEndpoint: string; model: string };
const UNRESTRICTED_ENDPOINT = "https://unrestricted.gg/v1";
const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1";
const GROQ_ENDPOINT = "https://api.groq.com/openai/v1";
const GROQ_MODEL_IDS = ["openai/gpt-oss-120b"];
const UNRESTRICTED_MODEL_IDS = [
  "unrestricted",
  "unrestricted-fast",
  "deepseek-flash-v1214-unrestricted",
  "deepseek-flash-v1214-unrestricted-fast",
];
function isFreeOpenRouterModel(model: string): boolean {
  const id = model.trim();
  return id === "openrouter/free" || (id.endsWith(":free") && id.length > 5);
}
const defaultCharacter = (): Character => ({
  id: crypto.randomUUID(),
  nome: "",
  conceito: "",
  classes: ["Guerreiro"],
  atributosBase: emptyAttributes(),
  arma: { name: "" },
  armadura: { name: "" },
  botas: { name: "" },
  capacete: { name: "" },
  escudo: { name: "" },
  acessorio1: { name: "" },
  acessorio2: { name: "" },
  filosofia: "",
  inventory: [],
});
function normalizeCharacter(value: Character): Character {
  return {
    ...value,
    capacete: value.capacete ?? { name: "" },
    escudo: value.escudo ?? { name: "" },
    acessorio1: value.acessorio1 ?? { name: "" },
    acessorio2: value.acessorio2 ?? { name: "" },
  };
}
const readStorage = <T,>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
};
function readAiConnection(): AiConnection {
  const saved = readStorage<Partial<AiConnection>>(STORAGE_AI_CONNECTION, {});
  return {
    apiEndpoint:
      typeof saved.apiEndpoint === "string" ? saved.apiEndpoint : "",
    model: typeof saved.model === "string" ? saved.model : "",
  };
}
function errorMessage(error: unknown): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: unknown }).data;
    if (
      data &&
      typeof data === "object" &&
      "error" in data &&
      typeof (data as { error: unknown }).error === "string"
    )
      return (data as { error: string }).error;
  }
  return error instanceof Error
    ? error.message
    : "Falha no teste de conexão. Confira URL, modelo e chave no servidor.";
}
function endpointHost(value: string): string {
  try {
    return new URL(value.trim()).hostname.toLowerCase();
  } catch {
    return "";
  }
}

type Roster = { active: string; names: Record<string, string> };
const suffix = (id: string) => (id === "original" ? "" : "." + id);
const charKey = (id: string) => STORAGE_CHARACTER + suffix(id);
function load(id: string) {
  const c = normalizeCharacter(readStorage(charKey(id), defaultCharacter()));
  if (!c.classes.length) c.classes = ["Guerreiro"];
  return c;
}
function currentView(): View {
  const id = location.hash.slice(1);
  return id === "character" ||
    id === "rpg" ||
    id === "assistant" ||
    id === "settings" ||
    id === "equipment-rules"
    ? id
    : "home";
}
export default function CraftyPage() {
  const [view, setView] = useState(currentView);
  useEffect(() => {
    function change() {
      setView(currentView());
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const [roster, setRoster] = useState<Roster>(() =>
    readStorage("crafty.roster", {
      active: "original",
      names: { original: "" },
    }),
  );
  const [c, setC] = useState(() => load(roster.active));
  const [equipmentRules, setEquipmentRules] = useState<EquipmentRules>(() =>
    normalizeEquipmentRules(
      readStorage(STORAGE_EQUIPMENT_RULES, DEFAULT_EQUIPMENT_RULES),
    ),
  );
  const [draft, setDraft] = useState<Character>(() =>
    normalizeCharacter(readStorage("crafty.draft", c)),
  );
  const [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  const [campaign, setCampaign] = useState(() =>
    readStorage("crafty.campaign", ""),
  );
  const [assistant, setAssistant] = useState<NarrativeMessage[]>(() =>
    readStorage("crafty_assistantMessages", []),
  );
  const [history, setHistory] = useState<NarrativeMessage[]>(
    () =>
      readStorage<Conversation>(STORAGE_CONVERSATION + suffix(roster.active), {
        messages: [],
      }).messages,
  );
  const [connection, setConnection] = useState<AiConnection>(() =>
    readAiConnection(),
  );
  const [connectionDraft, setConnectionDraft] = useState(connection);
  const [apiKeyDraft, setApiKeyDraft] = useState("");
  const [connectionVerified, setConnectionVerified] = useState(false);
  const [providerPreset, setProviderPreset] = useState(
    connection.apiEndpoint === GROQ_ENDPOINT
      ? "groq"
      : connection.apiEndpoint === OPENROUTER_ENDPOINT
        ? "openrouter"
        : connection.apiEndpoint === UNRESTRICTED_ENDPOINT
          ? "unrestricted"
          : "custom",
  );
  const [feedback, setFeedback] = useState("");
  const test = useTestCraftyConnection();
  const status = useGetCraftyStatus();
  const ai = status.data;
  const currentHost = endpointHost(connection.apiEndpoint);
  const currentKeyConfigured =
    currentHost === "unrestricted.gg"
      ? ai?.unrestrictedKeyConfigured
      : currentHost === "openrouter.ai"
        ? false
        : ai?.customKeyConfigured;
  const draftHost = endpointHost(connectionDraft.apiEndpoint);
  const openRouterModelAllowed =
    draftHost !== "openrouter.ai" ||
    isFreeOpenRouterModel(connectionDraft.model);
  const draftKeyConfigured =
    draftHost === "unrestricted.gg"
      ? ai?.unrestrictedKeyConfigured
      : draftHost === "openrouter.ai"
        ? false
        : ai?.customKeyConfigured;
  const unchangedConnection =
    connection.apiEndpoint.trim() === connectionDraft.apiEndpoint.trim() &&
    connection.model.trim() === connectionDraft.model.trim();
  const online = Boolean(
    connectionVerified &&
      (apiKeyDraft.trim() || currentKeyConfigured) &&
      unchangedConnection &&
      connection.apiEndpoint.trim() &&
      connection.model.trim(),
  );
  const draftHasCredential = Boolean(
    apiKeyDraft.trim() || draftKeyConfigured,
  );
  function write(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  }
  function select(id: string, saved?: Character) {
    if (busy || failed) return false;
    const next = saved ? normalizeCharacter(saved) : load(id);
    const list = {
      active: id,
      names: { ...roster.names, ...(saved ? { [id]: saved.nome } : {}) },
    };
    if (saved && !write(charKey(id), saved)) return false;
    if (!write("crafty.roster", list) || !write("crafty.draft", next))
      return false;
    setRoster(list);
    setC(next);
    setDraft(next);
    setHistory(
      readStorage<Conversation>(STORAGE_CONVERSATION + suffix(id), {
        messages: [],
      }).messages,
    );
    return true;
  }
  function edit(p: Partial<Character>) {
    const next = { ...draft, ...p };
    setDraft(next);
    write("crafty.draft", next);
  }
  const hasChanges = JSON.stringify(c) !== JSON.stringify(draft);
  function discard() {
    return (
      !hasChanges || confirm("Descartar as alterações não salvas na ficha?")
    );
  }
  const r = calculate(c, equipmentRules);
  const summary = c.nome
    ? `${c.nome} — ${mainClass(c)}. HP ${r.derived.HP}, SP ${r.derived.SP}, MP ${r.derived.MP}.`
    : "Nenhum personagem salvo ainda. Crie sua primeira ficha para começar.";
  const data = sheet(c, equipmentRules);
  const context = JSON.stringify({
    campanha: campaign,
    ficha: c.nome
      ? {
          ...data,
          inventory: data.inventory.filter(Boolean).join("; ").slice(0, 1600),
        }
      : null,
  }).slice(0, 5000);
  const style = (v: View) => (view === v ? "view active" : "view");
  function connectApi() {
    const value = {
      apiEndpoint: connectionDraft.apiEndpoint.trim(),
      model: connectionDraft.model.trim(),
    };
    setConnectionVerified(false);
    setFeedback("");
    test.mutate(
      {
        data: {
          ...value,
          apiKey: apiKeyDraft.trim() || undefined,
        },
      },
      {
        onSuccess: (result) => {
          if (write(STORAGE_AI_CONNECTION, value)) {
            setConnection(value);
            setConnectionDraft(value);
            setConnectionVerified(true);
            setFeedback(result.message);
          } else {
            setFeedback(
              "Conexão testada, mas não foi possível salvar a URL neste dispositivo.",
            );
          }
        },
        onError: (error) => {
          setConnectionVerified(false);
          setFeedback(errorMessage(error));
        },
      },
    );
  }
  return (
    <Frame
      view={view}
      go={(v) => {
        location.hash = v;
        window.scrollTo(0, 0);
      }}
      summary={summary}
      mode={online ? "IA ativa" : "Modo local"}
      saveStatus={
        failed ? "Erro de salvamento" : "Salvamento neste dispositivo"
      }
    >
      {failed && (
        <p role="alert" className="notice">
          Não foi possível salvar neste navegador. Exporte a ficha antes de
          fechar.
        </p>
      )}
      <section id="rpg" className={style("rpg")}>
        <div className="row between">
          <h2>RPG narrativo</h2>
          <span className="pill">Campanha</span>
        </div>
        <div className="panel">
          <div className="grid">
            <div className="field">
              <label htmlFor="campaign">Nome da campanha</label>
              <input
                id="campaign"
                maxLength={120}
                placeholder="Uma nova aventura"
                value={campaign}
                onChange={(e) => {
                  setCampaign(e.target.value);
                  write("crafty.campaign", e.target.value);
                }}
              />
            </div>
            <div className="field">
              <label htmlFor="activeCharacter">Personagem ativo</label>
              <select
                disabled={busy || failed}
                id="activeCharacter"
                value={roster.active}
                onChange={(e) => {
                  if (discard()) select(e.target.value);
                }}
              >
                {Object.entries(roster.names).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name || "Nenhum personagem"}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <Chat
          key={roster.active}
          visible={view === "rpg"}
          kind="rpg"
          history={history}
          context={context}
          apiEndpoint={connection.apiEndpoint}
          model={connection.model}
          apiKey={apiKeyDraft}
          enabled={online}
          onBusy={setBusy}
          store={(messages) => {
            setHistory(messages);
            write(STORAGE_CONVERSATION + suffix(roster.active), { messages });
          }}
        />
        <p className="small">
          {online
            ? "O narrador usa a API conectada, além da ficha e das mensagens recentes."
            : "Modo local simples, sem narração generativa. Configure a IA em Mais."}
        </p>
      </section>
      <section id="character" className={style("character")}>
        <Sheet
          key={draft.id}
          c={draft}
          rules={equipmentRules}
          busy={busy}
          update={edit}
          save={() =>
            select(draft.id === c.id ? roster.active : draft.id, draft)
          }
          create={() => {
            if (discard()) {
              const next = defaultCharacter();
              setDraft(next);
              write("crafty.draft", next);
              window.scrollTo(0, 0);
            }
          }}
        />
      </section>
      <section id="assistant" className={style("assistant")}>
        <h2>Assistente</h2>
        <Chat
          kind="assistant"
          visible={view === "assistant"}
          apiEndpoint={connection.apiEndpoint}
          model={connection.model}
          apiKey={apiKeyDraft}
          enabled={online}
          history={assistant}
          store={(messages) => {
            setAssistant(messages);
            write("crafty_assistantMessages", messages);
          }}
        />
      </section>
      <section id="settings" className={style("settings")}>
        <h2>Configurações de IA</h2>
        <form
          className="panel"
          onSubmit={(event) => {
            event.preventDefault();
            connectApi();
          }}
        >
          <p className="muted">
            Escolha um preset ou informe qualquer endpoint HTTPS público
            compatível com OpenAI Chat Completions. URL e modelo continuam
            editáveis.
          </p>
          <div className="grid ai-config-grid">
            <div className="field">
              <label htmlFor="apiPreset">Preset de API</label>
              <select
                id="apiPreset"
                value={providerPreset}
                onChange={(event) => {
                  const preset = event.target.value;
                  setProviderPreset(preset);
                  if (preset === "unrestricted") {
                    setConnectionDraft({
                      apiEndpoint: UNRESTRICTED_ENDPOINT,
                      model: "unrestricted",
                    });
                    setApiKeyDraft("");
                    setConnectionVerified(false);
                    setFeedback("");
                  } else if (preset === "openrouter") {
                    setConnectionDraft({
                      apiEndpoint: OPENROUTER_ENDPOINT,
                      model: "openrouter/free",
                    });
                    setApiKeyDraft("");
                    setConnectionVerified(false);
                    setFeedback("");
                  } else if (preset === "groq") {
                    setConnectionDraft({
                      apiEndpoint: GROQ_ENDPOINT,
                      model: "openai/gpt-oss-120b",
                    });
                    setApiKeyDraft("");
                    setConnectionVerified(false);
                    setFeedback("");
                  }
                }}
              >
                <option value="custom">Outro endpoint compatível</option>
                <option value="unrestricted">Unrestricted.gg</option>
                <option value="openrouter">OpenRouter</option>
                <option value="groq">Groq</option>
              </select>
              <small className="small">
                O preset preenche a URL oficial e um modelo documentado; você
                pode editar os dois campos abaixo.
              </small>
            </div>
            <div className="field">
              <label htmlFor="apiEndpoint">API</label>
              <input
                id="apiEndpoint"
                type="url"
                inputMode="url"
                maxLength={500}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder={UNRESTRICTED_ENDPOINT}
                value={connectionDraft.apiEndpoint}
                onChange={(event) => {
                  const nextEndpoint = event.target.value;
                  if (
                    endpointHost(nextEndpoint) !==
                    endpointHost(connectionDraft.apiEndpoint)
                  )
                    setApiKeyDraft("");
                  setConnectionVerified(false);
                  setProviderPreset("custom");
                  setConnectionDraft({
                    ...connectionDraft,
                    apiEndpoint: nextEndpoint,
                  });
                  setFeedback("");
                }}
              />
              <small className="small">
                {draftHost === "api.groq.com"
                  ? "Groq usa https://api.groq.com/openai/v1."
                  : draftHost === "openrouter.ai"
                  ? "OpenRouter usa https://openrouter.ai/api/v1."
                  : "Unrestricted.gg usa https://unrestricted.gg/v1. Para outros serviços, cole a URL base ou a URL completa terminada em /chat/completions."}
              </small>
            </div>
            <div className="field">
              <label htmlFor="apiKey">Chave de API</label>
              <input
                id="apiKey"
                type="password"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={4096}
                placeholder="Cole a chave do provedor"
                value={apiKeyDraft}
                onChange={(event) => {
                  setApiKeyDraft(event.target.value);
                  setConnectionVerified(false);
                  setFeedback("");
                }}
              />
              <small className="small">
                Enviada ao servidor somente ao testar ou conversar. O Crafty
                mantém a chave apenas nesta aba e nunca a salva.
                {draftHost === "openrouter.ai"
                  ? " Para OpenRouter, preencha este campo; Secrets não são usados."
                  : " Se deixar vazio, pode usar uma Secret de servidor como alternativa."}
              </small>
            </div>
            <div className="field">
              <label htmlFor="apiModel">Modelo</label>
              <input
                id="apiModel"
                list={
                  draftHost === "api.groq.com"
                    ? "groqModelIds"
                    : draftHost === "openrouter.ai"
                      ? "openRouterModelIds"
                      : "unrestrictedModelIds"
                }
                maxLength={200}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Digite o identificador do modelo"
                value={connectionDraft.model}
                onChange={(event) => {
                  setConnectionVerified(false);
                  setConnectionDraft({
                    ...connectionDraft,
                    model: event.target.value,
                  });
                  setFeedback("");
                }}
              />
              {draftHost === "api.groq.com" ? (
                <datalist id="groqModelIds">
                  {GROQ_MODEL_IDS.map((modelId) => (
                    <option key={modelId} value={modelId} />
                  ))}
                </datalist>
              ) : draftHost === "openrouter.ai" ? (
                <datalist id="openRouterModelIds">
                  <option value="openrouter/free" />
                </datalist>
              ) : (
                <datalist id="unrestrictedModelIds">
                  {UNRESTRICTED_MODEL_IDS.map((modelId) => (
                    <option key={modelId} value={modelId} />
                  ))}
                </datalist>
              )}
              <small className="small">
                {draftHost === "api.groq.com" ? (
                  <>
                    <code>openai/gpt-oss-120b</code> aparece no catálogo atual
                    da{" "}
                    <a
                      href="https://console.groq.com/docs/models"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Groq
                    </a>
                    . É uma API remota; cotas e limites do plano Groq se aplicam.
                    Consulte os{" "}
                    <a
                      href="https://console.groq.com/docs/rate-limits"
                      target="_blank"
                      rel="noreferrer"
                    >
                      limites atuais
                    </a>
                    .
                  </>
                ) : draftHost === "openrouter.ai" ? (
                  <>
                    Use <code>openrouter/free</code> ou um ID terminado em{" "}
                    <code>:free</code>. Modelos grátis têm limites de uso e a
                    seleção automática pode variar.
                  </>
                ) : (
                  <>
                    IDs sugeridos pela{" "}
                    <a
                      href="https://unrestricted.gg/api"
                      target="_blank"
                      rel="noreferrer"
                    >
                      documentação da API
                    </a>{" "}
                    e pelo{" "}
                    <a
                      href="https://unrestricted.gg/models"
                      target="_blank"
                      rel="noreferrer"
                    >
                      catálogo oficial
                    </a>
                    . Você também pode digitar outro ID.
                  </>
                )}
              </small>
            </div>
          </div>
          <p className="small">
            {draftHost === "api.groq.com" ? (
              <>
                Gere sua chave no{" "}
                <a
                  href="https://console.groq.com/keys"
                  target="_blank"
                  rel="noreferrer"
                >
                  console da Groq
                </a>{" "}
                e cole-a no campo acima. O Crafty usa a API remota da Groq;
                existem cotas e limites de uso, que dependem do provedor e da
                conta.
              </>
            ) : draftHost === "openrouter.ai" ? (
              <>
                Crie uma chave em{" "}
                <a
                  href="https://openrouter.ai/settings/keys"
                  target="_blank"
                  rel="noreferrer"
                >
                  OpenRouter API Keys
                </a>{" "}
                e cole-a acima. O Crafty envia apenas o modelo grátis escolhido,
                desativa fallback de provedores e não inclui plugins pagos.
              </>
            ) : draftHost === "unrestricted.gg" ? (
              <>
                Para usar Unrestricted.gg, gere em{" "}
                <a
                  href="https://unrestricted.gg/account/api#keys"
                  target="_blank"
                  rel="noreferrer"
                >
                  unrestricted.gg/account/api
                </a>{" "}
                uma chave caller <code>sbc_</code> com escopo{" "}
                <code>gateway:invoke</code>; chave de conta <code>sbk_</code>{" "}
                não funciona nas rotas de modelo. Cole a chave acima.
              </>
            ) : (
              <>
                Cole a chave compatível com seu endpoint acima. A Secret de
                servidor é apenas uma alternativa se você não preencher o
                campo.
              </>
            )}
          </p>
          <div className="footer-actions">
            <button
              className="primary"
              id="connectAI"
              type="submit"
              disabled={
                test.isPending ||
                !draftHasCredential ||
                !connectionDraft.apiEndpoint.trim() ||
                !connectionDraft.model.trim() ||
                !openRouterModelAllowed
              }
            >
              {test.isPending ? "Conectando…" : "Conectar API"}
            </button>
          </div>
          <p id="settingsStatus" role="status" className="notice">
            {status.isLoading
              ? "Verificando configuração…"
              : !ai
                ? "Servidor indisponível. O modo local continua disponível."
                : !connectionDraft.apiEndpoint.trim()
                  ? "Escolha um preset ou cole a URL da API para ver as instruções de conexão."
                  : !draftHasCredential
                  ? connection.apiEndpoint.trim() &&
                    connectionDraft.apiEndpoint.trim() ===
                      connection.apiEndpoint.trim()
                    ? "A chave não é salva pelo Crafty e foi apagada ao recarregar. Cole-a novamente no campo acima."
                    : "Cole a chave no campo acima. A conexão ainda não foi testada nesta aba."
                  : !openRouterModelAllowed
                    ? "Para OpenRouter, use openrouter/free ou um modelo cujo ID termine em :free."
                  : test.isPending
                    ? "Testando conexão…"
                    : feedback ||
                      (online
                        ? `Conectado nesta aba com o modelo ${connection.model}.`
                        : !connectionVerified && !apiKeyDraft.trim()
                          ? "A chave digitada não é recuperada após recarregar. Cole-a novamente ou teste usando a Secret do servidor."
                          : "A conexão só fica ativa nesta aba depois de um teste bem-sucedido.")}
          </p>
        </form>
        <div className="panel">
          <h3>Sobre esta versão</h3>
          <p className="muted">
            Crafty Web — fichas, campanha e conversas são armazenadas neste
            navegador. O modo local não é um modelo generativo.
          </p>
        </div>
      </section>
      <section
        id="equipment-rules"
        className={style("equipment-rules")}
        aria-label="Regras internas de equipamento"
      >
        <EquipmentRulesAdmin
          rules={equipmentRules}
          save={(next) => {
            setEquipmentRules(next);
            write(STORAGE_EQUIPMENT_RULES, next);
          }}
          back={() => {
            location.hash = "character";
            window.scrollTo(0, 0);
          }}
        />
      </section>
    </Frame>
  );
}
