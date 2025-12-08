import type { UpgradeId, UpgradeLevels } from '../game/upgrades';

export type GameSnapshot = {
  count: number;
  perClick: number;
  perSecond: number;
  upgrades: UpgradeLevels;
};

export type InitResponse = {
  type: 'init';
  postId: string;
  username: string;
  state: GameSnapshot;
};

export type ClickRequest = {
  clicks?: number;
};

export type ClickResponse = {
  type: 'click';
  postId: string;
  state: GameSnapshot;
};

export type UpgradeRequest = {
  upgradeId: UpgradeId;
};

export type UpgradeResponse = {
  type: 'upgrade';
  postId: string;
  state: GameSnapshot;
};

export type SyncResponse = {
  type: 'sync';
  postId: string;
  state: GameSnapshot;
};

export type ApiError = {
  status: 'error';
  message: string;
};
