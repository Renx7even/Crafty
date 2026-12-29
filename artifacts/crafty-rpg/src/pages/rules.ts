export type Attribute = "FOR" | "INT" | "DES" | "RES" | "CAR" | "SORTE";
export type Attributes = Record<Attribute, number>;
export const CLASS_LIST = [
  "Guerreiro",
  "Bárbaro",
  "Paladino",
  "Monge",
  "Ladino",
  "Ranger",
  "Bardo",
  "Clérigo",
  "Druida",
  "Mago",
  "Feiticeiro",
  "Bruxo",
  "Alquimista",
  "Artífice",
  "Mixer",
] as const;
export type ClassName = (typeof CLASS_LIST)[number];
export const CLASS_BONUSES: Record<ClassName, Partial<Attributes>> = {
  Guerreiro: { FOR: 5, RES: 3 },
  Bárbaro: { FOR: 3, RES: 5 },
  Paladino: { FOR: 4, INT: 2, RES: 2 },
  Monge: { FOR: 2, DES: 4, RES: 2 },
  Ladino: { DES: 5, CAR: 3 },
  Ranger: { INT: 2, DES: 4 },
  Bardo: { DES: 3, CAR: 5 },
  Clérigo: { INT: 4, CAR: 2 },
  Druida: { INT: 5 },
  Mago: { INT: 8 },
  Feiticeiro: { INT: 8 },
  Bruxo: { INT: 8 },
  Alquimista: { INT: 4, DES: 4 },
  Artífice: { INT: 3, DES: 5 },
  Mixer: {},
};
export type Equipment = {
  name: string;
  heavy?: boolean;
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
  slots?: string[];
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
export const WEAPON_OPTIONS = [
  "Espada curta",
  "Espada média",
  "Punhal",
  "Adaga",
  "Revólver elemental",
  "Cajado",
  "Maçã",
  "Martelo de guerra",
  "Escudo",
  "Arco curto",
  "Arco longo",
  "Chicote",
  "Lança",
  "Nunchakus",
  "Manoplas de guerra",
  "Outro",
];
export const CLERIC_WEAPON_OPTIONS = [
  "Espada curta",
  "Espada média",
  "Punhal",
  "Adaga",
  "Revólver elemental",
  "Cajado",
  "Maçã",
  "Martelo de guerra",
  "Escudo",
  "Arco curto",
  "Arco longo",
  "Chicote",
  "Lança",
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
const normalizeWeapon = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLocaleLowerCase("pt-BR")
    .replace(/\s+/g, " ");

export function calculate(character: Character) {
  const bonuses = emptyAttributes();
  for (const cls of character.classes) {
    const entry = CLASS_BONUSES[cls];
    if (entry) for (const attr of ATTRIBUTES) bonuses[attr] += entry[attr] ?? 0;
  }
  const { classes, arma, armadura, botas } = character;
  const activeClasses = classes.filter((className) => className !== "Mixer");
  const isPureWarrior =
    activeClasses.length === 1 && activeClasses[0] === "Guerreiro";
  const hasMonk = classes.includes("Monge") && classes.length > 1;
  const hasCleric = classes.includes("Clérigo");
  const permitted = hasMonk
    ? ["Nunchakus", "Manoplas de guerra"]
    : hasCleric
      ? [
            ...CLERIC_WEAPON_OPTIONS,
          ...(character.permitidas ?? "")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean),
        ]
      : null;
  const blocked =
    !!arma.name &&
    !!permitted &&
    !permitted.some((x) => normalizeWeapon(x) === normalizeWeapon(arma.name));
  const heavyArmor =
    !!armadura.name &&
    armadura.name !== "Sem armadura" &&
    (armadura.heavy === true || /pesad[oa]s?/i.test(armadura.name));
  const heavyBoots =
    botas.heavy === true || /pesad[oa]s?/i.test(botas.name);
  const incompatibleArmor = heavyArmor && !isPureWarrior;
  const incompatibleBoots = heavyBoots && !isPureWarrior;
  const precisionReduced = heavyArmor && !isPureWarrior;
  const totals = emptyAttributes(),
    finalStats = emptyAttributes();
  // Weapon restrictions come only from class vetoes, never a manual toggle.
  const weapon = (hasCleric || hasMonk) && blocked;
  const affected: Record<Attribute, boolean> = {
    FOR: weapon,
    INT: false,
    DES: weapon || incompatibleArmor || incompatibleBoots,
    RES: incompatibleArmor || incompatibleBoots,
    CAR: false,
    SORTE: false,
  };
  for (const a of ATTRIBUTES) {
    totals[a] = character.atributosBase[a] + bonuses[a];
    affected[a] = !isPureWarrior && affected[a];
    finalStats[a] = affected[a] ? Math.floor(totals[a] / 2) : totals[a];
  }
  const derived = {
    HP: 10 + 8 * totals.RES,
    SP: 10 + 8 * totals.DES,
    MP: 10 + 8 * totals.INT,
  };
  return {
    bonuses,
    totals,
    affected,
    finalStats,
    derived,
    capacity: 3 + 2 * totals.FOR,
    isPureWarrior,
    hasMonk,
    hasCleric,
    blocked,
    precisionReduced,
    heavyArmor,
    heavyBoots,
    incompatibleArmor,
    incompatibleBoots,
  };
}
