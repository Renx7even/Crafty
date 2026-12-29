import { useState } from "react";
import {
  ATTRIBUTES,
  CLASS_LIST,
  CLERIC_WEAPON_OPTIONS,
  WEAPON_OPTIONS,
  ARMOR_OPTIONS,
  BOOTS_OPTIONS,
  calculate,
  type Character,
  type ClassName,
} from "./rules";
const names = {
  FOR: "Força",
  INT: "Inteligência",
  DES: "Destreza",
  RES: "Resistência",
  CAR: "Carisma",
  SORTE: "Sorte",
};
export const mainClass = (c: Character) =>
  c.classes.includes("Mixer") ? "Mixer" : c.classes[0] || "Guerreiro";
export function slotsOf(c: Character) {
  return (
    c.slots ??
    c.inventory.flatMap((i) => [
      i.name,
      ...Array.from(
        { length: i.spaces - 1 },
        (_, n) => `${i.name} (${n + 2}/${i.spaces})`,
      ),
    ])
  );
}
export function sheet(c: Character) {
  const r = calculate(c);
  return {
    name: c.nome,
    mainClass: mainClass(c),
    mixerClasses: c.classes.filter((n) => n !== "Mixer"),
    base: c.atributosBase,
    bonuses: r.bonuses,
    final: r.totals,
    after: r.finalStats,
    hp: r.derived.HP,
    sp: r.derived.SP,
    mp: r.derived.MP,
    bio: c.conceito,
    equipment: {
      heavyArmor: !!c.armadura.restricted,
      boots: r.affected.DES && !!(c.botas.heavy || c.botas.restricted),
      weapon:
        !r.isPureWarrior &&
        (r.hasCleric || r.hasMonk
          ? r.blocked
          : r.blocked || !!c.arma.restricted),
      arma: c.arma.name,
      armadura: c.armadura.name,
      botas: c.botas.name,
      precisaoReduzida: r.precisionReduced,
    },
    juramento: c.filosofia,
    permitidas: c.permitidas,
    inventory: Array.from(
      { length: r.capacity },
      (_, i) => slotsOf(c)[i] || "",
    ),
  };
}
export function Sheet({
  c,
  update,
  create,
  save,
  busy,
}: {
  c: Character;
  update: (patch: Partial<Character>) => void;
  create: () => void;
  save: () => boolean;
  busy: boolean;
}) {
  const [notice, setNotice] = useState("");
  const r = calculate(c);
  const cls = mainClass(c);
  const sum = Object.values(c.atributosBase).reduce((a, b) => a + b, 0);
  const slots = slotsOf(c);
  function change(p: Partial<Character>) {
    setNotice("");
    update(p);
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(sheet(c), null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.download = "crafty-personagem.json";
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function stats(after: boolean) {
    return (
      <div className="statgrid" id={after ? "penaltyStats" : "finalStats"}>
        {ATTRIBUTES.map((a) => (
          <div key={a} className="stat">
            <small>{names[a]}</small>
            <strong>{after ? r.finalStats[a] : r.totals[a]}</strong>
            <small>
              {after
                ? r.affected[a]
                  ? "Penalidade de 50%"
                  : "Sem penalidade"
                : `Base ${c.atributosBase[a]} + bônus ${r.bonuses[a]}`}
            </small>
          </div>
        ))}
      </div>
    );
  }
  return (
    <>
      <div className="row between">
        <h2>Ficha de personagem</h2>
        <span className="pill">Sistema Crafty</span>
      </div>
      <div className="panel">
        <div className="grid">
          <div className="field">
            <label htmlFor="charName">Nome</label>
            <input
              id="charName"
              value={c.nome}
              placeholder="Nome do personagem"
              maxLength={80}
              onChange={(e) => change({ nome: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="charClass">Classe</label>
            <select
              id="charClass"
              value={cls}
              onChange={(e) =>
                change({ classes: [e.target.value as ClassName] })
              }
            >
              {CLASS_LIST.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </div>
          {Object.entries(r.derived).map(([k, v]) => (
            <div className="field" key={k}>
              <label htmlFor={k.toLowerCase()}>{k}</label>
              <input id={k.toLowerCase()} type="number" readOnly value={v} />
            </div>
          ))}
        </div>
        {cls === "Mixer" && (
          <div id="mixerBox">
            <h3>Classes do Mixer</h3>
            <p className="small">
              Selecione todas as classes que compõem a combinação. Os bônus são
              somados.
            </p>
            <div className="checks" id="mixerChecks">
              {CLASS_LIST.filter((n) => n !== "Mixer").map((n) => (
                <label className="check" key={n}>
                  <input
                    type="checkbox"
                    checked={c.classes.includes(n)}
                    onChange={(e) =>
                      change({
                        classes: e.target.checked
                          ? [...c.classes, n]
                          : c.classes.filter((x) => x !== n),
                      })
                    }
                  />
                  {n}
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="notice">
        Recursos calculados automaticamente: HP = 10 + 8 × RES; SP = 10 + 8 ×
        DES; MP = 10 + 8 × INT.
      </div>
      <div className="panel">
        <h3>Atributos base</h3>
        <p className="muted">
          Distribua exatamente 30 pontos entre FOR, INT, DES, RES, CAR e SORTE.
          Os bônus de classe são acrescentados depois.
        </p>
        <div className="grid" id="attrFields">
          {ATTRIBUTES.map((a) => (
            <div key={a} className="field">
              <label htmlFor={"a_" + a}>
                {names[a]} ({a})
              </label>
              <input
                id={"a_" + a}
                type="number"
                inputMode="numeric"
                min={0}
                max={30}
                placeholder="0"
                value={c.atributosBase[a] || ""}
                onChange={(e) =>
                  change({
                    atributosBase: {
                      ...c.atributosBase,
                      [a]: Math.min(
                        30,
                        Math.max(0, Math.trunc(Number(e.target.value))),
                      ),
                    },
                  })
                }
              />
            </div>
          ))}
        </div>
        <p
          id="pointCount"
          className="notice"
          style={{
            borderColor:
              sum === 30
                ? "var(--green)"
                : sum > 30
                  ? "var(--red)"
                  : "var(--cyan)",
          }}
        >
          {sum} / 30 pontos distribuídos
          {sum === 30 ? " — distribuição completa" : ""}
        </p>
      </div>
      <div className="panel">
        <h3>Atributos finais</h3>
        {stats(false)}
      </div>
      <div className="panel">
        <h3>Equipamentos</h3>
        <div className="checks">
          {(
            [
              ["armadura", "heavyArmor", "Armadura pesada incompatível"],
              ["botas", "boots", "Botas incompatíveis"],
              ["arma", "weapon", "Arma incompatível"],
            ] as const
          ).map(([key, id, label]) => (
            <label key={id} className="check">
              <input
                type="checkbox"
                id={id}
                checked={
                  key === "arma" && (r.hasCleric || r.hasMonk)
                    ? r.blocked
                    : !!c[key].restricted ||
                      (key === "arma" && r.blocked) ||
                      (key === "botas" && !!c.botas.heavy)
                }
                disabled={
                  key === "arma" && (r.hasCleric || r.hasMonk)
                }
                onChange={(e) => {
                  const checked = e.target.checked;
                  change({
                    [key]: {
                      ...c[key],
                      restricted: checked,
                      ...(key !== "arma"
                        ? {
                            heavy: checked,
                            name: checked
                              ? key === "armadura"
                                ? "Armadura pesada"
                                : "Botas pesadas"
                              : "",
                          }
                        : {}),
                    },
                  });
                }}
              />
              {label}
            </label>
          ))}
        </div>
        <p className="small">
          As penalidades afetam os atributos enquanto o equipamento incompatível
          estiver equipado. Guerreiro puro é exceção; Mixer com Guerreiro não é
          Guerreiro puro.
        </p>
        <details>
          <summary>Itens equipados e juramento</summary>
          <div className="grid">
            {(
              [
                ["arma", "Arma", WEAPON_OPTIONS],
                ["armadura", "Armadura", ARMOR_OPTIONS],
                ["botas", "Botas", BOOTS_OPTIONS],
              ] as const
            ).map(([key, title, options]) => (
              <div key={key} className="field">
                <label htmlFor={key}>{title}</label>
                <input
                  id={key}
                  list={key + "List"}
                  maxLength={60}
                  value={c[key].name}
                  onChange={(e) => {
                    const name = e.target.value;
                    const heavy = /pesada/i.test(name);
                    change({ [key]: { name, heavy, restricted: heavy } });
                  }}
                />
                <datalist id={key + "List"}>
                  {options
                    .filter((o) => o !== "Outro")
                    .map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                </datalist>
              </div>
            ))}
          </div>
          {r.hasCleric && (
            <>
              <p>
                Juramento do Clérigo:{" "}
                {CLERIC_WEAPON_OPTIONS.join(", ").toLowerCase()}.
              </p>
              <label>
                Filosofia
                <input
                  value={c.filosofia}
                  maxLength={180}
                  onChange={(e) => change({ filosofia: e.target.value })}
                />
              </label>
              <label>
                Outras armas permitidas, separadas por vírgula
                <input
                  maxLength={180}
                  value={c.permitidas ?? ""}
                  onChange={(e) => change({ permitidas: e.target.value })}
                />
              </label>
            </>
          )}
        </details>
        {r.hasMonk && (
          <p className="small">
            Monge combinado: apenas nunchakus e manoplas de guerra.
          </p>
        )}
        {r.blocked && (
          <p className="notice">
            Arma proibida pela combinação ou pelo juramento.
          </p>
        )}
        <h3>Atributos após penalidades</h3>
        {stats(true)}
        <p className="notice" id="penaltyMessage">
          {r.isPureWarrior
            ? "Guerreiro puro: sem penalidades de incompatibilidade de armas, armaduras ou botas."
            : "Penalidades aplicadas apenas ao equipamento marcado. Os bônus de classe permanecem na ficha; Mixer não recebe a exceção de Guerreiro puro."}
          {r.precisionReduced ? " Precisão reduzida pela armadura pesada." : ""}
        </p>
      </div>
      <div className="panel">
        <div className="row between">
          <h3>Inventário</h3>
          <span className="pill" id="inventoryCapacity">
            {r.capacity} espaços
          </span>
        </div>
        <p className="small">
          Capacidade: 3 espaços iniciais + 2 espaços por ponto de FOR final.
        </p>
        <div className="statgrid" id="inventorySlots">
          {Array.from({ length: r.capacity }, (_, i) => (
            <div className="field" key={i}>
              <label htmlFor={"slot" + i}>Espaço {i + 1}</label>
              <input
                id={"slot" + i}
                value={slots[i] ?? ""}
                placeholder="Item / equipamento"
                maxLength={100}
                onChange={(e) => {
                  const next = [...slots];
                  next[i] = e.target.value;
                  change({ slots: next });
                }}
              />
            </div>
          ))}
        </div>
        <p className="small" id="inventoryUsage">
          {slots.slice(0, r.capacity).filter((x) => x?.trim()).length} de{" "}
          {r.capacity} espaços ocupados
        </p>
        {slots.slice(r.capacity).some((x) => x?.trim()) && (
          <p className="notice">
            Itens fora da capacidade continuam guardados. Aumente FOR para
            recuperá-los antes de exportar.
          </p>
        )}
      </div>
      <div className="panel">
        <div className="field">
          <label htmlFor="charBio">Descrição / história do personagem</label>
          <textarea
            id="charBio"
            placeholder="Aparência, personalidade, passado, objetivos..."
            value={c.conceito}
            maxLength={1500}
            onChange={(e) => change({ conceito: e.target.value })}
          />
        </div>
        <div className="footer-actions">
          <button
            className="primary"
            id="saveChar"
            onClick={() =>
              setNotice(
                !c.nome.trim()
                  ? "Dê um nome ao personagem."
                  : sum !== 30
                    ? "Distribua exatamente 30 pontos antes de salvar."
                    : !c.classes.some((n) => n !== "Mixer")
                      ? "Selecione uma classe para o Mixer."
                      : save()
                        ? "Personagem salvo neste dispositivo."
                        : "Não foi possível salvar.",
              )
            }
          >
            Salvar personagem
          </button>
          <button id="newChar" disabled={busy} onClick={create}>
            Nova ficha
          </button>
          <button id="exportChar" onClick={download}>
            Exportar ficha
          </button>
        </div>
        {notice && (
          <p role="status" className="notice">
            {notice}
          </p>
        )}
      </div>
    </>
  );
}
