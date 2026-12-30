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
const UNRESTRICTED_MODEL_IDS = [
  "unrestricted",
  "unrestricted-fast",
  "deepseek-flash-v1214-unrestricted",
  "deepseek-flash-v1214-unrestricted-fast",
];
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
  const [providerPreset, setProviderPreset] = useState(
    connection.apiEndpoint === UNRESTRICTED_ENDPOINT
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
      : ai?.customKeyConfigured;
  const draftHost = endpointHost(connectionDraft.apiEndpoint);
  const draftKeyConfigured =
    draftHost === "unrestricted.gg"
      ? ai?.unrestrictedKeyConfigured
      : ai?.customKeyConfigured;
  const unchangedConnection =
    connection.apiEndpoint.trim() === connectionDraft.apiEndpoint.trim() &&
    connection.model.trim() === connectionDraft.model.trim();
  const online = Boolean(
    currentKeyConfigured &&
      unchangedConnection &&
      connection.apiEndpoint.trim() &&
      connection.model.trim(),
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
        <div className="panel">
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
                    setFeedback("");
                  }
                }}
              >
                <option value="custom">Outro endpoint compatível</option>
                <option value="unrestricted">Unrestricted.gg</option>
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
                  setProviderPreset("custom");
                  setConnectionDraft({
                    ...connectionDraft,
                    apiEndpoint: event.target.value,
                  });
                  setFeedback("");
                }}
              />
              <small className="small">
                Unrestricted.gg usa https://unrestricted.gg/v1. Para outros
                serviços, cole a URL base ou a URL completa terminada em
                /chat/completions.
              </small>
            </div>
            <div className="field">
              <label htmlFor="apiModel">Modelo</label>
              <input
                id="apiModel"
                list="unrestrictedModelIds"
                maxLength={200}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Digite o identificador do modelo"
                value={connectionDraft.model}
                onChange={(event) => {
                  setConnectionDraft({
                    ...connectionDraft,
                    model: event.target.value,
                  });
                  setFeedback("");
                }}
              />
              <datalist id="unrestrictedModelIds">
                {UNRESTRICTED_MODEL_IDS.map((modelId) => (
                  <option key={modelId} value={modelId} />
                ))}
              </datalist>
              <small className="small">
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
              </small>
            </div>
          </div>
          <p className="small">
            Para usar Unrestricted.gg, gere em{" "}
            <a
              href="https://unrestricted.gg/account/api#keys"
              target="_blank"
              rel="noreferrer"
            >
              unrestricted.gg/account/api
            </a>{" "}
            uma chave caller com escopo <code>gateway:invoke</code>. No Replit,
            em Ferramentas → Secrets, salve-a com o nome{" "}
            <code>UNRESTRICTED_GG_API_KEY</code>. A chave de conta <code>sbk_</code>
            não funciona nas rotas de modelo; use a chave caller <code>sbc_</code>.
            Para outros endpoints, use <code>CRAFTY_AI_API_KEY</code>. Nunca
            cole a chave aqui: o servidor envia a autenticação Bearer. Reinicie
            o servidor da API depois de salvar Secrets.
          </p>
          <div className="footer-actions">
            <button
              className="primary"
              id="connectAI"
              disabled={
                test.isPending ||
                !draftKeyConfigured ||
                !connectionDraft.apiEndpoint.trim() ||
                !connectionDraft.model.trim()
              }
              onClick={() => {
                const value = {
                  apiEndpoint: connectionDraft.apiEndpoint.trim(),
                  model: connectionDraft.model.trim(),
                };
                test.mutate(
                  { data: value },
                  {
                    onSuccess: (result) => {
                      if (write(STORAGE_AI_CONNECTION, value)) {
                        setConnection(value);
                        setConnectionDraft(value);
                        setFeedback(result.message);
                      } else {
                        setFeedback(
                          "Conexão testada, mas não foi possível salvar a URL neste dispositivo.",
                        );
                      }
                    },
                    onError: (error) =>
                      setFeedback(errorMessage(error)),
                  },
                );
              }}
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
                  : !draftKeyConfigured
                  ? draftHost === "unrestricted.gg"
                    ? "Falta UNRESTRICTED_GG_API_KEY em Secrets. A conexão ainda não foi testada."
                    : "Falta CRAFTY_AI_API_KEY em Secrets. A conexão ainda não foi testada."
                  : test.isPending
                    ? "Testando conexão…"
                    : feedback ||
                      (online
                        ? `Último teste bem-sucedido com o modelo ${connection.model}.`
                        : "Preencha URL e modelo. A conexão só fica ativa depois de um teste bem-sucedido.")}
          </p>
        </div>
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
