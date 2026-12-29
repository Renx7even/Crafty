import { useState } from "react";
import {
  CLASS_LIST,
  type ClassName,
  type EquipmentRules,
  type EquipmentSlot,
} from "./rules";

const slots: { id: EquipmentSlot; label: string }[] = [
  { id: "arma", label: "Armas" },
  { id: "armadura", label: "Armaduras" },
  { id: "botas", label: "Botas" },
  { id: "capacete", label: "Capacetes" },
  { id: "escudo", label: "Escudos" },
  { id: "acessorio1", label: "Acessório 1" },
  { id: "acessorio2", label: "Acessório 2" },
];
const classNames = CLASS_LIST.filter((name) => name !== "Mixer") as Exclude<
  ClassName,
  "Mixer"
>[];
const splitItems = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export function EquipmentRulesAdmin({
  rules,
  save,
  back,
}: {
  rules: EquipmentRules;
  save: (next: EquipmentRules) => void;
  back: () => void;
}) {
  const [selectedClass, setSelectedClass] =
    useState<Exclude<ClassName, "Mixer">>("Guerreiro");
  const [selectedSlot, setSelectedSlot] = useState<EquipmentSlot>("arma");
  const classRule = rules.classes[selectedClass]!;
  const slotRule = classRule[selectedSlot];
  function updateSlot(field: "allowed" | "prohibited", value: string) {
    save({
      ...rules,
      classes: {
        ...rules.classes,
        [selectedClass]: {
          ...classRule,
          [selectedSlot]: { ...slotRule, [field]: splitItems(value) },
        },
      },
    });
  }
  return (
    <>
      <div className="row between">
        <h2>Regras internas de equipamento</h2>
        <span className="pill">Avançado</span>
      </div>
      <p className="muted">
        Área de configuração. Ela não aparece na navegação normal do jogador.
        Compatibilidade não cadastrada é neutra; penalidades dependem apenas de
        itens marcados explicitamente como proibidos.
      </p>
      <div className="panel">
        <h3>Regras por classe e equipamento</h3>
        <div className="grid">
          <div className="field">
            <label htmlFor="rulesClass">Classe</label>
            <select
              id="rulesClass"
              value={selectedClass}
              onChange={(event) =>
                setSelectedClass(event.target.value as typeof selectedClass)
              }
            >
              {classNames.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rulesSlot">Equipamento</label>
            <select
              id="rulesSlot"
              value={selectedSlot}
              onChange={(event) =>
                setSelectedSlot(event.target.value as EquipmentSlot)
              }
            >
              {slots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {slot.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid" style={{ marginTop: 12 }}>
          <div className="field">
            <label htmlFor="ruleAllowed">Compatível / permitido</label>
            <textarea
              id="ruleAllowed"
              value={slotRule.allowed.join(", ")}
              onChange={(event) => updateSlot("allowed", event.target.value)}
              placeholder="Ex.: Espada média, sword, light"
            />
          </div>
          <div className="field">
            <label htmlFor="ruleProhibited">Incompatível / proibido</label>
            <textarea
              id="ruleProhibited"
              value={slotRule.prohibited.join(", ")}
              onChange={(event) => updateSlot("prohibited", event.target.value)}
              placeholder="Ex.: Machado de guerra"
            />
          </div>
        </div>
        <p className="small">
          Separe entradas por vírgulas. Cada entrada pode ser o nome exato de
          um item ou, para armas, uma categoria (sword, dagger, axe, blunt,
          polearm, bow, crossbow, staff, whip, martial, firearm, focus,
          instrument, scythe, alchemy, shield). Armaduras, capacetes, escudos e
          botas aceitam categorias cloth, light, medium e heavy. Campo vazio
          não cria restrição.
        </p>
        {selectedClass === "Clérigo" && selectedSlot === "arma" && (
          <label className="check">
            <input
              type="checkbox"
              checked={!!classRule.vetoUnlistedWeapons}
              onChange={(event) =>
                save({
                  ...rules,
                  classes: {
                    ...rules.classes,
                    Clérigo: {
                      ...classRule,
                      vetoUnlistedWeapons: event.target.checked,
                    },
                  },
                })
              }
            />
            Aplicar veto de armas não cadastradas do Clérigo
          </label>
        )}
        <p role="status" className="notice">
          Regras desta classe/equipamento: {slotRule.allowed.length} permitidas,
          {" "}{slotRule.prohibited.length} explicitamente proibidas.
          {slotRule.allowed.length === 0 && slotRule.prohibited.length === 0
            ? " Sem restrições cadastradas."
            : ""}
        </p>
      </div>
      <div className="panel">
        <h3>Exceção de arma do Monge no Mixer</h3>
        <p className="small">
          Mantém a regra definida para combinação com Monge. Outros campos
          ausentes continuam neutros.
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={rules.mixer.monkWeaponVeto}
            onChange={(event) =>
              save({
                ...rules,
                mixer: {
                  ...rules.mixer,
                  monkWeaponVeto: event.target.checked,
                },
              })
            }
          />
          Vedar armas fora da lista quando Monge estiver combinado
        </label>
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="monkWeaponRules">Armas permitidas nessa combinação</label>
          <input
            id="monkWeaponRules"
            value={rules.mixer.monkAllowedWeapons.join(", ")}
            onChange={(event) =>
              save({
                ...rules,
                mixer: {
                  ...rules.mixer,
                  monkAllowedWeapons: splitItems(event.target.value),
                },
              })
            }
          />
        </div>
      </div>
      <div className="footer-actions">
        <button type="button" onClick={back}>
          Voltar à ficha
        </button>
      </div>
    </>
  );
}
