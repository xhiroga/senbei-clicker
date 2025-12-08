export type UpgradeDefinition = {
  id: UpgradeId;
  name: string;
  description: string;
  baseCost: number;
  costScale: number;
  perClickBonus?: number;
  perSecondBonus?: number;
};

export type UpgradeId =
  | 'bambooFan'
  | 'charcoalRoaster'
  | 'teaHouse'
  | 'festivalFloat';

export type UpgradeLevels = Record<UpgradeId, number>;

export const BASE_PER_CLICK = 1;

export const UPGRADE_DEFINITIONS: UpgradeDefinition[] = [
  {
    id: 'bambooFan',
    name: 'Bamboo Fan',
    description: '+1 senbei per tap. Keep your rice crackers crisp!',
    baseCost: 12,
    costScale: 1.55,
    perClickBonus: 1,
  },
  {
    id: 'charcoalRoaster',
    name: 'Charcoal Roaster',
    description: 'Slowly roasts senbei for +0.8/s.',
    baseCost: 45,
    costScale: 1.65,
    perSecondBonus: 0.8,
  },
  {
    id: 'teaHouse',
    name: 'Tea House',
    description: 'Local tea lovers nibble +3/s worth of senbei.',
    baseCost: 180,
    costScale: 1.7,
    perSecondBonus: 3,
  },
  {
    id: 'festivalFloat',
    name: 'Festival Float',
    description: 'A parade cart that serves +10/s during matsuri.',
    baseCost: 620,
    costScale: 1.75,
    perSecondBonus: 10,
  },
];

export const createEmptyUpgradeLevels = (): UpgradeLevels => ({
  bambooFan: 0,
  charcoalRoaster: 0,
  teaHouse: 0,
  festivalFloat: 0,
});

export const isUpgradeId = (value: string): value is UpgradeId =>
  UPGRADE_DEFINITIONS.some((def) => def.id === value);

export const getUpgradeDefinition = (id: UpgradeId): UpgradeDefinition => {
  const def = UPGRADE_DEFINITIONS.find((upgrade) => upgrade.id === id);
  if (!def) {
    throw new Error(`Unknown upgrade id: ${id}`);
  }
  return def;
};

export const getUpgradeCost = (id: UpgradeId, level: number): number => {
  const def = getUpgradeDefinition(id);
  return Math.ceil(def.baseCost * Math.pow(def.costScale, level));
};

export const calculatePerClick = (levels: UpgradeLevels): number =>
  UPGRADE_DEFINITIONS.reduce((total, def) => {
    const increase = (def.perClickBonus ?? 0) * (levels[def.id] ?? 0);
    return total + increase;
  }, BASE_PER_CLICK);

export const calculatePerSecond = (levels: UpgradeLevels): number =>
  UPGRADE_DEFINITIONS.reduce((total, def) => {
    const increase = (def.perSecondBonus ?? 0) * (levels[def.id] ?? 0);
    return total + increase;
  }, 0);
