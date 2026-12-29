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
  | "neutral"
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
export type EquipmentSlot =
  | "arma"
  | "armadura"
  | "botas"
  | "capacete"
  | "escudo"
  | "acessorio1"
  | "acessorio2";
export type SlotRules = { allowed: string[]; prohibited: string[] };
export type ClassEquipmentRules = Record<EquipmentSlot, SlotRules> & {
  vetoUnlistedWeapons?: boolean;
};
export type EquipmentRules = {
  classes: Partial<Record<Exclude<ClassName, "Mixer">, ClassEquipmentRules>>;
  mixer: {
    monkWeaponVeto: boolean;
    monkAllowedWeapons: string[];
  };
};
// Compatibilidade é DADO DE REGRA: listas positivas e negativas são explícitas.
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
const emptySlotRules = (): SlotRules => ({ allowed: [], prohibited: [] });
const classRulesFromProfile = (
  className: Exclude<ClassName, "Mixer">,
): ClassEquipmentRules => {
  const profile = CLASS_EQUIPMENT_RULES[className];
  return {
    arma: {
      allowed:
        className === "Clérigo"
          ? [...CLERIC_WEAPON_OPTIONS]
          : [...profile.weapons],
      prohibited: [],
    },
    armadura: { allowed: [...profile.armor], prohibited: [] },
    botas: emptySlotRules(),
    capacete: { allowed: [...profile.helmet], prohibited: [] },
    escudo: {
      allowed:
        className === "Clérigo"
          ? [...profile.shield, "Escudo"]
          : [...profile.shield],
      prohibited: [],
    },
    acessorio1: emptySlotRules(),
    acessorio2: emptySlotRules(),
    vetoUnlistedWeapons: className === "Clérigo",
  };
};
export const DEFAULT_EQUIPMENT_RULES: EquipmentRules = {
  classes: Object.fromEntries(
    (CLASS_LIST.filter((name) => name !== "Mixer") as Exclude<
      ClassName,
      "Mixer"
    >[]).map((className) => [className, classRulesFromProfile(className)]),
  ) as EquipmentRules["classes"],
  mixer: {
    monkWeaponVeto: true,
    monkAllowedWeapons: ["nunchakus", "manoplas de guerra"],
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
  slot: "armadura" | "botas" | "capacete" | "escudo",
): GearTier | null => {
  const value = normalize(name);
  if (!value) return null;
  if (/^sem (armadura|capacete|escudo)$|^nenhuma$|^nenhum$/.test(value))
    return "none";
  if (/pesad|placa|plate|torre|tower/.test(value)) return "heavy";
  if (slot === "botas") {
    if (/leve|couro|light/.test(value)) return "light";
    return null;
  }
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

export const normalizeEquipmentRules = (value: unknown): EquipmentRules => {
  const source = value && typeof value === "object"
    ? (value as Partial<EquipmentRules>)
    : {};
  const classes: EquipmentRules["classes"] = {};
  for (const name of CLASS_LIST.filter((item) => item !== "Mixer") as Exclude<
    ClassName,
    "Mixer"
  >[]) {
    const fallback = DEFAULT_EQUIPMENT_RULES.classes[name]!;
    const incoming = source.classes?.[name];
    const rule: ClassEquipmentRules = { ...fallback };
    for (const slot of [
      "arma",
      "armadura",
      "botas",
      "capacete",
      "escudo",
      "acessorio1",
      "acessorio2",
    ] as EquipmentSlot[]) {
      const raw = incoming?.[slot];
      rule[slot] = {
        allowed: Array.isArray(raw?.allowed)
          ? raw.allowed.filter((item): item is string => typeof item === "string")
          : [...fallback[slot].allowed],
        prohibited: Array.isArray(raw?.prohibited)
          ? raw.prohibited.filter((item): item is string => typeof item === "string")
          : [...fallback[slot].prohibited],
      };
    }
    rule.vetoUnlistedWeapons =
      incoming?.vetoUnlistedWeapons ?? fallback.vetoUnlistedWeapons;
    classes[name] = rule;
  }
  return {
    classes,
    mixer: {
      monkWeaponVeto:
        source.mixer?.monkWeaponVeto ??
        DEFAULT_EQUIPMENT_RULES.mixer.monkWeaponVeto,
      monkAllowedWeapons: Array.isArray(source.mixer?.monkAllowedWeapons)
        ? source.mixer.monkAllowedWeapons.filter(
            (item): item is string => typeof item === "string",
          )
        : [...DEFAULT_EQUIPMENT_RULES.mixer.monkAllowedWeapons],
    },
  };
};

const classificationToken = (name: string, slot: EquipmentSlot): string | null => {
  if (slot === "arma") return classifyWeapon(name);
  if (slot === "armadura" || slot === "botas" || slot === "capacete" || slot === "escudo")
    return classifyGearTier(name, slot);
  return null;
};

const ruleMatches = (items: string[], name: string, slot: EquipmentSlot) => {
  const normalized = normalize(name);
  const token = classificationToken(name, slot);
  return items.some((item) => {
    const rule = normalize(item);
    return rule === normalized || (!!token && rule === token);
  });
};

export function checkEquipmentCompatibility(
  name: string,
  slot: EquipmentSlot,
  classes: ClassName[],
  rules: EquipmentRules = DEFAULT_EQUIPMENT_RULES,
): CompatibilityStatus {
  if (!name.trim()) return "empty";
  const active = activeClasses(classes);
  if (!active.length) return "neutral";
  if (isPureWarrior(classes)) return "compatible";

  const isMonkCombo =
    slot === "arma" && rules.mixer.monkWeaponVeto &&
    active.includes("Monge") && active.length > 1;
  if (
    isMonkCombo &&
    !ruleMatches(rules.mixer.monkAllowedWeapons, name, slot)
  )
    return "incompatible";

  let hasExplicitPermission = false;
  for (const className of active) {
    const classRule = rules.classes[className];
    if (!classRule) continue;
    const slotRule = classRule[slot];
    if (ruleMatches(slotRule.prohibited, name, slot)) return "incompatible";
    const explicitlyAllowed = ruleMatches(slotRule.allowed, name, slot);
    if (explicitlyAllowed) hasExplicitPermission = true;
    else if (
      slot === "arma" &&
      classRule.vetoUnlistedWeapons &&
      !isMonkCombo
    )
      return "incompatible";
  }
  return hasExplicitPermission ? "compatible" : "neutral";
}

// Penalidade é APLICAÇÃO separada: recebe apenas validação e regras de efeito já existentes.
type EquipmentValidation = Record<EquipmentSlot, CompatibilityStatus>;
export function applyEquipmentPenalties(
  totals: Attributes,
  compatibility: EquipmentValidation,
  armor: Equipment,
  pureWarrior: boolean,
) {
  const weaponPenalty =
    compatibility.arma === "incompatible" && !pureWarrior;
  const incompatibleArmor = compatibility.armadura === "incompatible";
  const incompatibleHelmet = compatibility.capacete === "incompatible";
  const incompatibleShield = compatibility.escudo === "incompatible";
  const incompatibleBoots = compatibility.botas === "incompatible";
  const incompatibleProtection =
    !pureWarrior &&
    (incompatibleArmor || incompatibleHelmet || incompatibleShield);
  const heavyArmor =
    incompatibleArmor &&
    (armor.heavy === true ||
      classifyGearTier(armor.name, "armadura") === "heavy");
  const precisionReduced = heavyArmor && !pureWarrior;
  const affected: Record<Attribute, boolean> = {
    FOR: weaponPenalty,
    INT: false,
    DES:
      weaponPenalty ||
      incompatibleProtection ||
      (incompatibleBoots && !pureWarrior) ||
      precisionReduced,
    RES: incompatibleProtection || (incompatibleBoots && !pureWarrior),
    CAR: false,
    SORTE: false,
  };
  const finalStats = emptyAttributes();
  for (const attribute of ATTRIBUTES) {
    finalStats[attribute] = affected[attribute]
      ? Math.floor(totals[attribute] / 2)
      : totals[attribute];
  }
  return {
    affected,
    finalStats,
    weaponPenalty,
    incompatibleArmor,
    incompatibleHelmet,
    incompatibleShield,
    incompatibleBoots,
    heavyArmor,
    heavyBoots: incompatibleBoots,
    precisionReduced,
  };
}

export function calculate(
  character: Character,
  rules: EquipmentRules = DEFAULT_EQUIPMENT_RULES,
) {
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
    arma: checkEquipmentCompatibility(arma.name, "arma", classes, rules),
    armadura: checkEquipmentCompatibility(
      armadura.name,
      "armadura",
      classes,
      rules,
    ),
    botas: checkEquipmentCompatibility(botas.name, "botas", classes, rules),
    capacete: checkEquipmentCompatibility(
      capacete.name,
      "capacete",
      classes,
      rules,
    ),
    escudo: checkEquipmentCompatibility(escudo.name, "escudo", classes, rules),
    acessorio1: checkEquipmentCompatibility(
      character.acessorio1?.name ?? "",
      "acessorio1",
      classes,
      rules,
    ),
    acessorio2: checkEquipmentCompatibility(
      character.acessorio2?.name ?? "",
      "acessorio2",
      classes,
      rules,
    ),
  };
  const totals = emptyAttributes();
  for (const a of ATTRIBUTES) {
    totals[a] = character.atributosBase[a] + bonuses[a];
  }
  const penalties = applyEquipmentPenalties(
    totals,
    compatibility,
    armadura,
    pureWarrior,
  );
  const derived = {
    HP: 10 + 8 * totals.RES,
    SP: 10 + 8 * totals.DES,
    MP: 10 + 8 * totals.INT,
  };
  return {
    bonuses,
    totals,
    affected: penalties.affected,
    finalStats: penalties.finalStats,
    derived,
    capacity: 3 + 2 * totals.FOR,
    isPureWarrior: pureWarrior,
    hasMonk,
    hasCleric,
    blocked: compatibility.arma === "incompatible",
    weaponPenalty: penalties.weaponPenalty,
    compatibility,
    precisionReduced: penalties.precisionReduced,
    heavyArmor: penalties.heavyArmor,
    heavyBoots: penalties.heavyBoots,
    incompatibleArmor: penalties.incompatibleArmor,
    incompatibleHelmet: penalties.incompatibleHelmet,
    incompatibleShield: penalties.incompatibleShield,
    incompatibleBoots: penalties.incompatibleBoots,
  };
}
