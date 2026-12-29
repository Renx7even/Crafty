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
export type CompatibilityStatus =
  | "empty"
  | "compatible"
  | "incompatible"
  | "unclassified";
export type Character = {
  id: string;
  nome: string;
  conceito: string;
  classes: ClassName[];
  atributosBase: Attributes;
  arma: Equipment;
  armadura: Equipment;
  botas: Equipment;
  capacete: Equipment;
  escudo: Equipment;
  acessorio1: Equipment;
  acessorio2: Equipment;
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
type WeaponFamily =
  | "sword"
  | "dagger"
  | "axe"
  | "blunt"
  | "polearm"
  | "bow"
  | "crossbow"
  | "staff"
  | "whip"
  | "martial"
  | "firearm"
  | "focus"
  | "instrument"
  | "scythe"
  | "alchemy"
  | "shield";
type GearTier = "none" | "cloth" | "light" | "medium" | "heavy";
type EquipmentProfile = {
  weapons: WeaponFamily[];
  armor: GearTier[];
  helmet: GearTier[];
  shield: Exclude<GearTier, "none">[];
};
const families: WeaponFamily[] = [
  "sword",
  "dagger",
  "axe",
  "blunt",
  "polearm",
  "bow",
  "crossbow",
  "staff",
  "whip",
  "martial",
  "firearm",
  "focus",
  "instrument",
  "scythe",
  "alchemy",
  "shield",
];
const tierLabels: Record<GearTier, string> = {
  none: "sem armadura",
  cloth: "tecido/robe",
  light: "leve",
  medium: "média",
  heavy: "pesada",
};
const familyLabels: Record<WeaponFamily, string> = {
  sword: "espadas",
  dagger: "adagas e punhais",
  axe: "machados",
  blunt: "maças e martelos",
  polearm: "lanças e armas de haste",
  bow: "arcos",
  crossbow: "bestas",
  staff: "cajados e bastões",
  whip: "chicotes",
  martial: "armas marciais",
  firearm: "armas de fogo",
  focus: "varinhas e focos mágicos",
  instrument: "instrumentos",
  scythe: "foices",
  alchemy: "bombas e armas alquímicas",
  shield: "escudos",
};
const CLASS_EQUIPMENT_RULES: Record<
  Exclude<ClassName, "Mixer">,
  EquipmentProfile
> = {
  Guerreiro: {
    weapons: families,
    armor: ["none", "cloth", "light", "medium", "heavy"],
    helmet: ["cloth", "light", "medium", "heavy"],
    shield: ["light", "medium", "heavy"],
  },
  Bárbaro: {
    weapons: ["sword", "axe", "blunt", "polearm", "martial", "shield"],
    armor: ["none", "cloth", "light", "medium", "heavy"],
    helmet: ["cloth", "light", "medium", "heavy"],
    shield: ["light", "medium"],
  },
  Paladino: {
    weapons: ["sword", "blunt", "polearm", "axe", "shield"],
    armor: ["none", "cloth", "light", "medium", "heavy"],
    helmet: ["light", "medium", "heavy"],
    shield: ["light", "medium", "heavy"],
  },
  Monge: {
    weapons: ["martial", "staff", "dagger"],
    armor: ["none", "cloth", "light"],
    helmet: ["cloth", "light"],
    shield: [],
  },
  Ladino: {
    weapons: ["sword", "dagger", "bow", "crossbow", "whip"],
    armor: ["none", "cloth", "light"],
    helmet: ["cloth", "light"],
    shield: ["light"],
  },
  Ranger: {
    weapons: ["sword", "dagger", "polearm", "bow", "crossbow"],
    armor: ["none", "cloth", "light", "medium"],
    helmet: ["cloth", "light", "medium"],
    shield: ["light"],
  },
  Bardo: {
    weapons: ["sword", "dagger", "bow", "whip", "instrument"],
    armor: ["none", "cloth", "light"],
    helmet: ["cloth", "light"],
    shield: ["light"],
  },
  Clérigo: {
    weapons: [],
    armor: ["none", "cloth", "light", "medium"],
    helmet: ["cloth", "light", "medium"],
    shield: ["light", "medium", "heavy"],
  },
  Druida: {
    weapons: ["dagger", "blunt", "polearm", "bow", "staff", "focus"],
    armor: ["none", "cloth", "light", "medium"],
    helmet: ["cloth", "light", "medium"],
    shield: ["light"],
  },
  Mago: {
    weapons: ["dagger", "staff", "focus"],
    armor: ["none", "cloth", "light"],
    helmet: ["cloth", "light"],
    shield: [],
  },
  Feiticeiro: {
    weapons: ["dagger", "staff", "focus"],
    armor: ["none", "cloth", "light"],
    helmet: ["cloth", "light"],
    shield: [],
  },
  Bruxo: {
    weapons: ["dagger", "staff", "focus", "scythe", "whip"],
    armor: ["none", "cloth", "light", "medium"],
    helmet: ["cloth", "light"],
    shield: ["light"],
  },
  Alquimista: {
    weapons: ["dagger", "blunt", "crossbow", "firearm", "staff", "alchemy"],
    armor: ["none", "cloth", "light", "medium"],
    helmet: ["cloth", "light", "medium"],
    shield: ["light"],
  },
  Artífice: {
    weapons: [
      "sword",
      "axe",
      "blunt",
      "polearm",
      "crossbow",
      "firearm",
      "staff",
      "focus",
      "alchemy",
    ],
    armor: ["none", "cloth", "light", "medium", "heavy"],
    helmet: ["light", "medium", "heavy"],
    shield: ["light", "medium", "heavy"],
  },
};
export const emptyAttributes = (): Attributes => ({
  FOR: 0,
  INT: 0,
  DES: 0,
  RES: 0,
  CAR: 0,
  SORTE: 0,
});
const normalize = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLocaleLowerCase("pt-BR")
    .replace(/\s+/g, " ");

const classifyWeapon = (name: string): WeaponFamily | null => {
  const value = normalize(name);
  if (/nunchaku|manopla/.test(value)) return "martial";
  if (/escudo|buckler/.test(value)) return "shield";
  if (/espada|sabre|rapier|florete|lamina/.test(value)) return "sword";
  if (/punhal|adaga|daga/.test(value)) return "dagger";
  if (/machado|machadinha|axe/.test(value)) return "axe";
  if (/martelo|maca|clava|porrete|maul/.test(value)) return "blunt";
  if (/lanca|tridente|alabarda|glaive|halberd/.test(value)) return "polearm";
  if (/arco/.test(value)) return "bow";
  if (/besta|crossbow/.test(value)) return "crossbow";
  if (/cajado|bastao|vara/.test(value)) return "staff";
  if (/chicote/.test(value)) return "whip";
  if (/revolver|pistola|mosquete|arma de fogo/.test(value)) return "firearm";
  if (/varinha|cetro|orbe|grimorio|foco magico|cristal/.test(value))
    return "focus";
  if (/alaude|lira|flauta|instrumento/.test(value)) return "instrument";
  if (/foice|scythe/.test(value)) return "scythe";
  if (/bomba|granada|frasco explosivo/.test(value)) return "alchemy";
  return null;
};

const classifyGearTier = (
  name: string,
  slot: "armadura" | "capacete" | "escudo",
): GearTier | null => {
  const value = normalize(name);
  if (!value) return null;
  if (/^sem (armadura|capacete|escudo)$|^nenhuma$|^nenhum$/.test(value))
    return "none";
  if (/pesad|placa|plate|torre|tower/.test(value)) return "heavy";
  if (/media|malha|cota|escamas|scale|chain|ferro|aco|metal|bronze/.test(value))
    return "medium";
  if (/robe|tunica|manto|tecido|pano|capuz|hood/.test(value)) return "cloth";
  if (/leve|couro|leather|buckler|pequeno|madeira|coifa/.test(value))
    return "light";
  if (slot === "escudo" && /escudo/.test(value)) return "medium";
  if (slot === "capacete" && /capacete|elmo|helmet/.test(value))
    return "medium";
  return null;
};

const activeClasses = (classes: ClassName[]) =>
  classes.filter(
    (className): className is Exclude<ClassName, "Mixer"> =>
      className !== "Mixer",
  );

const isPureWarrior = (classes: ClassName[]) => {
  const active = activeClasses(classes);
  return active.length === 1 && active[0] === "Guerreiro";
};

const clericAllowedWeapons = (extra = "") => [
  ...CLERIC_WEAPON_OPTIONS,
  ...extra
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean),
];

const isMonkComboWeapon = (name: string) =>
  /^(nunchakus?|manoplas? de guerra)$/.test(normalize(name));

function checkWeaponCompatibility(
  name: string,
  classes: ClassName[],
  extraClericWeapons = "",
): CompatibilityStatus {
  if (!name.trim()) return "empty";
  const active = activeClasses(classes);
  if (!active.length || isPureWarrior(classes)) return "compatible";
  const monkCombo = active.includes("Monge") && active.length > 1;
  if (monkCombo) return isMonkComboWeapon(name) ? "compatible" : "incompatible";

  const family = classifyWeapon(name);
  const allowedByCleric =
    !active.includes("Clérigo") ||
    clericAllowedWeapons(extraClericWeapons).some(
      (item) => normalize(item) === normalize(name),
    );
  if (!allowedByCleric) return "incompatible";
  if (
    !family &&
    active.some(
      (className) =>
        className !== "Clérigo" && className !== "Guerreiro",
    )
  )
    return "unclassified";

  return active.every((className) =>
    className === "Clérigo"
      ? allowedByCleric
      : className === "Guerreiro" ||
        (family !== null &&
          CLASS_EQUIPMENT_RULES[className].weapons.includes(family)),
  )
    ? "compatible"
    : "incompatible";
}

function checkGearCompatibility(
  name: string,
  slot: "armadura" | "capacete" | "escudo",
  classes: ClassName[],
): CompatibilityStatus {
  if (!name.trim()) return "empty";
  const active = activeClasses(classes);
  if (!active.length || isPureWarrior(classes)) return "compatible";
  const tier = classifyGearTier(name, slot);
  if (!tier) return "unclassified";
  if (tier === "none") return "compatible";
  const profileSlot =
    slot === "armadura" ? "armor" : slot === "capacete" ? "helmet" : "shield";
  return active.every((className) =>
    CLASS_EQUIPMENT_RULES[className][profileSlot].includes(
      tier as Exclude<GearTier, "none">,
    ),
  )
    ? "compatible"
    : "incompatible";
}

const intersection = <T,>(
  values: T[],
  classes: Exclude<ClassName, "Mixer">[],
  allowed: (className: Exclude<ClassName, "Mixer">) => T[],
) => values.filter((value) => classes.every((className) => allowed(className).includes(value)));

export function equipmentCompatibilitySummary(
  classes: ClassName[],
  extraClericWeapons = "",
) {
  const active = activeClasses(classes);
  if (!active.length) return "Selecione uma classe para ver as permissões.";
  if (isPureWarrior(classes))
    return "Guerreiro puro: Armas: todas. Armadura: todos os tipos. Capacete: todos os tipos. Escudo: todos os tipos. Acessórios livres.";

  const monkCombo = active.includes("Monge") && active.length > 1;
  let weaponSummary: string;
  if (monkCombo) {
    weaponSummary = "nunchakus e manoplas de guerra";
  } else if (active.includes("Clérigo")) {
    const clericItems = clericAllowedWeapons(extraClericWeapons).filter(
      (item) =>
        active.every((className) => {
          if (className === "Clérigo") return true;
          const family = classifyWeapon(item);
          return (
            className === "Guerreiro" ||
            (family !== null &&
              CLASS_EQUIPMENT_RULES[className].weapons.includes(family))
          );
        }),
    );
    weaponSummary = clericItems.length
      ? clericItems.join(", ").toLocaleLowerCase("pt-BR")
      : "nenhuma arma reconhecida";
  } else {
    const common = intersection(families, active, (className) =>
      CLASS_EQUIPMENT_RULES[className].weapons,
    );
    weaponSummary = common.length
      ? common.map((family) => familyLabels[family]).join(", ")
      : "nenhuma arma reconhecida";
  }

  const formatTiers = (values: GearTier[]) =>
    values.length
      ? values.map((tier) => tierLabels[tier]).join(", ")
      : "nenhum tipo";
  const armor = formatTiers(
    intersection(
      ["none", "cloth", "light", "medium", "heavy"] as GearTier[],
      active,
      (className) => CLASS_EQUIPMENT_RULES[className].armor,
    ),
  );
  const helmet = formatTiers(
    intersection(
      ["cloth", "light", "medium", "heavy"] as GearTier[],
      active,
      (className) => CLASS_EQUIPMENT_RULES[className].helmet,
    ),
  );
  const shield = formatTiers(
    intersection(
      ["light", "medium", "heavy"] as GearTier[],
      active,
      (className) => CLASS_EQUIPMENT_RULES[className].shield,
    ),
  );
  return `Armas: ${weaponSummary}. Armadura: ${armor}. Capacete: ${helmet}. Escudo: ${shield}. Botas e acessórios: livres.`;
}

export function calculate(character: Character) {
  const bonuses = emptyAttributes();
  for (const cls of character.classes) {
    const entry = CLASS_BONUSES[cls];
    if (entry) for (const attr of ATTRIBUTES) bonuses[attr] += entry[attr] ?? 0;
  }
  const {
    classes,
    arma = { name: "" },
    armadura = { name: "" },
    botas = { name: "" },
    capacete = { name: "" },
    escudo = { name: "" },
  } = character;
  const active = activeClasses(classes);
  const pureWarrior = isPureWarrior(classes);
  const hasMonk = active.includes("Monge") && active.length > 1;
  const hasCleric = classes.includes("Clérigo");
  const compatibility = {
    arma: checkWeaponCompatibility(arma.name, classes, character.permitidas),
    armadura: checkGearCompatibility(armadura.name, "armadura", classes),
    capacete: checkGearCompatibility(capacete.name, "capacete", classes),
    escudo: checkGearCompatibility(escudo.name, "escudo", classes),
  };
  const blocked = compatibility.arma === "incompatible";
  const weaponPenalty = blocked && !pureWarrior;
  const heavyArmor =
    !!armadura.name &&
    armadura.name !== "Sem armadura" &&
    (armadura.heavy === true ||
      classifyGearTier(armadura.name, "armadura") === "heavy");
  const heavyBoots =
    botas.heavy === true || /pesad[oa]s?/i.test(botas.name);
  const incompatibleArmor = compatibility.armadura === "incompatible";
  const incompatibleHelmet = compatibility.capacete === "incompatible";
  const incompatibleShield = compatibility.escudo === "incompatible";
  const incompatibleProtection =
    !pureWarrior &&
    (incompatibleArmor || incompatibleHelmet || incompatibleShield);
  const incompatibleBoots = heavyBoots && !pureWarrior;
  const precisionReduced = heavyArmor && !pureWarrior;
  const totals = emptyAttributes(),
    finalStats = emptyAttributes();
  const affected: Record<Attribute, boolean> = {
    FOR: weaponPenalty,
    INT: false,
    DES:
      weaponPenalty ||
      incompatibleProtection ||
      incompatibleBoots ||
      precisionReduced,
    RES: incompatibleProtection || incompatibleBoots,
    CAR: false,
    SORTE: false,
  };
  for (const a of ATTRIBUTES) {
    totals[a] = character.atributosBase[a] + bonuses[a];
    affected[a] = !pureWarrior && affected[a];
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
    isPureWarrior: pureWarrior,
    hasMonk,
    hasCleric,
    blocked,
    weaponPenalty,
    compatibility,
    compatibilitySummary: equipmentCompatibilitySummary(
      classes,
      character.permitidas,
    ),
    precisionReduced,
    heavyArmor,
    heavyBoots,
    incompatibleArmor,
    incompatibleHelmet,
    incompatibleShield,
    incompatibleBoots,
  };
}
