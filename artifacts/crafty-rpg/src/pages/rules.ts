export type Attribute = "FOR" | "INT" | "DES" | "RES" | "CAR" | "SORTE";
export type Attributes = Record<Attribute, number>;
export type ClassName =
  | "Guerreiro"
  | "Bárbaro"
  | "Paladino"
  | "Monge"
  | "Ladino"
  | "Clérigo"
  | "Mixer";
export type Equipment = {
  name: string;
  heavy?: boolean;
  restricted?: boolean;
  resPenalty?: number;
  forPenalty?: number;
  desPenalty?: number;
};
export type Character = {
  id: string;
  nome: string;
  conceito: string;
  classes: ClassName[];
  atributosBase: Attributes;
  arma: Equipment;
  armadura: Equipment;
  botas: Equipment;
  filosofia: string;
  permitidas?: string;
  inventory: { id: string; name: string; spaces: number }[];
};
export const ATTRIBUTES: Attribute[] = [
  "FOR",
  "INT",
  "DES",
  "RES",
  "CAR",
  "SORTE",
];
export const CLASS_LIST: ClassName[] = [
  "Guerreiro",
  "Bárbaro",
  "Paladino",
  "Monge",
  "Ladino",
  "Clérigo",
  "Mixer",
];
export const CLASS_BONUSES: Partial<Record<ClassName, Partial<Attributes>>> = {
  Guerreiro: { FOR: 5, RES: 3 },
  Bárbaro: { FOR: 3, RES: 5 },
  Paladino: { FOR: 4, INT: 2, RES: 2 },
  Monge: { FOR: 2, DES: 4, RES: 2 },
  Ladino: { DES: 5, CAR: 3 },
};
export const WEAPON_OPTIONS = [
  "Espada curta",
  "Espada média",
  "Punhal",
  "Adaga",
  "Nunchakus",
  "Manoplas de guerra",
  "Outro",
];
export const ARMOR_OPTIONS = [
  "Sem armadura",
  "Armadura leve",
  "Armadura média",
  "Armadura pesada",
  "Outro",
];
export const BOOTS_OPTIONS = ["Botas leves", "Botas pesadas", "Outro"];
export const emptyAttributes = (): Attributes => ({
  FOR: 0,
  INT: 0,
  DES: 0,
  RES: 0,
  CAR: 0,
  SORTE: 0,
});
export function calculate(character: Character) {
  const bonuses = emptyAttributes();
  for (const cls of character.classes) {
    const entry = CLASS_BONUSES[cls];
    if (entry) for (const attr of ATTRIBUTES) bonuses[attr] += entry[attr] ?? 0;
  }
  const { classes, arma, armadura, botas } = character;
  const isPureWarrior = classes.length === 1 && classes.includes("Guerreiro");
  const hasMonk = classes.includes("Monge") && classes.length > 1;
  const hasCleric = classes.includes("Clérigo");
  const permitted = hasMonk
    ? WEAPON_OPTIONS.slice(4, 6)
    : hasCleric
      ? [
          ...WEAPON_OPTIONS.slice(0, 4),
          ...(character.permitidas ?? "")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean),
        ]
      : null;
  const blocked =
    !!arma.name &&
    !!permitted &&
    !permitted.some((x) => x.toLowerCase() === arma.name.toLowerCase());
  const armor = !!armadura.name && armadura.name !== "Sem armadura";
  const precisionReduced =
    !isPureWarrior &&
    armor &&
    (armadura.heavy ?? armadura.name.includes("pesada"));
  const heavyBoots = botas.heavy ?? botas.name.includes("pesadas");
  const equipmentPenalties = emptyAttributes();
  if (!isPureWarrior) {
    if (blocked) equipmentPenalties.FOR = arma.forPenalty ?? 1;
    if (armor && armadura.restricted)
      equipmentPenalties.RES = armadura.resPenalty ?? 1;
    equipmentPenalties.DES =
      (precisionReduced ? (armadura.desPenalty ?? 1) : 0) +
      (botas.name && heavyBoots ? (botas.desPenalty ?? 1) : 0);
  }
  const finalStats = emptyAttributes();
  for (const attr of ATTRIBUTES)
    finalStats[attr] = Math.max(
      0,
      character.atributosBase[attr] + bonuses[attr] - equipmentPenalties[attr],
    );
  const derived = {
    HP: 10 + 8 * finalStats.RES,
    SP: 10 + 8 * finalStats.DES,
    MP: 10 + 8 * finalStats.INT,
  };
  return {
    bonuses,
    isPureWarrior,
    hasMonk,
    hasCleric,
    blocked,
    precisionReduced,
    equipmentPenalties,
    finalStats,
    derived,
    capacity: 3 + 2 * finalStats.FOR,
  };
}
