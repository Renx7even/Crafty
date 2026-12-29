import { useState, useEffect } from "react";
import {
  useGetCraftyStatus,
  useSendCraftyMessage,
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
  const [model, setModel] = useState(() => readStorage("crafty.model", ""));
  const [choice, setChoice] = useState(model);
  const [feedback, setFeedback] = useState("");
  const test = useSendCraftyMessage();
  const status = useGetCraftyStatus();
  const ai = status.data;
  const online =
    ai?.configured && model !== "local"
      ? ai.supportedModels.includes(model)
        ? model
        : ai.model
      : "";
  const selected = ai?.supportedModels.includes(choice) ? choice : ai?.model;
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
          model={online}
          onBusy={setBusy}
          store={(messages) => {
            setHistory(messages);
            write(STORAGE_CONVERSATION + suffix(roster.active), { messages });
          }}
        />
        <p className="small">
          {online
            ? "O narrador recebe a campanha, a ficha salva e as mensagens recentes."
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
          model={online}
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
            O Crafty funciona localmente sem chave. Para respostas generativas,
            use o provedor configurado no servidor. A chave não fica no
            navegador.
          </p>
          <div className="grid">
            <div className="field">
              <label htmlFor="provider">Provedor</label>
              <select
                id="provider"
                value={
                  choice === "local" || !ai?.configured ? "local" : "server"
                }
                onChange={(e) => {
                  setChoice(
                    e.target.value === "local" ? "local" : (ai?.model ?? ""),
                  );
                  setFeedback("");
                }}
              >
                <option value="local">Modo local</option>
                {ai?.configured && (
                  <option value="server">{ai.provider}</option>
                )}
              </select>
            </div>
            <div className="field">
              <label htmlFor="model">Modelo</label>
              <select
                id="model"
                disabled={!ai?.configured || choice === "local"}
                value={selected}
                onChange={(e) => {
                  setChoice(e.target.value);
                  setFeedback("");
                }}
              >
                {ai?.supportedModels.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="footer-actions">
            <button
              className="primary"
              id="saveSettings"
              disabled={status.isLoading}
              onClick={() => {
                const value =
                  ai?.configured && choice !== "local"
                    ? selected || ""
                    : "local";
                if (write("crafty.model", value)) {
                  setModel(value);
                  setFeedback("Configurações salvas neste navegador.");
                }
              }}
            >
              Salvar configurações
            </button>
            <button
              id="testAI"
              disabled={test.isPending || !ai?.configured || choice === "local"}
              onClick={() =>
                test.mutate(
                  {
                    data: {
                      messages: [
                        {
                          role: "user",
                          content: "Responda apenas: conexão funcionando.",
                        },
                      ],
                      model: selected,
                    },
                  },
                  {
                    onSuccess: () => setFeedback("Conexão funcionando."),
                    onError: () =>
                      setFeedback(
                        "Falha ao consultar o provedor. Confira a configuração do servidor.",
                      ),
                  },
                )
              }
            >
              Testar conexão
            </button>
          </div>
          <p id="settingsStatus" role="status" className="notice">
            {status.isLoading
              ? "Verificando configuração…"
              : ai?.setupMessage ||
                (!ai
                  ? "Servidor indisponível. Modo local ativo."
                  : test.isPending
                    ? "Testando…"
                    : feedback ||
                      "Nenhuma chave é necessária para usar o modo local.")}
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
