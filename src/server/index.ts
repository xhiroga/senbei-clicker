import express from 'express';
import {
  type ApiError,
  type ClickRequest,
  type ClickResponse,
  type InitResponse,
  type UpgradeRequest,
  type UpgradeResponse,
} from '../shared/types/api';
import { redis, reddit, createServer, context, getServerPort } from '@devvit/web/server';
import { createPost } from './core/post';
import {
  calculatePerClick,
  calculatePerSecond,
  createEmptyUpgradeLevels,
  getUpgradeCost,
  isUpgradeId,
  type UpgradeLevels,
} from '../shared/game/upgrades';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.text());

const router = express.Router();

type StoredGameState = {
  count: number;
  upgrades: UpgradeLevels;
  lastTick: number;
};

const INITIAL_STATE = (): StoredGameState => ({
  count: 0,
  upgrades: createEmptyUpgradeLevels(),
  lastTick: Date.now(),
});

const stateKey = (postId: string): string => `senbei:state:${postId}`;

const buildSnapshot = (state: StoredGameState) => ({
  count: state.count,
  perClick: calculatePerClick(state.upgrades),
  perSecond: calculatePerSecond(state.upgrades),
  upgrades: state.upgrades,
});

const applyPassiveGeneration = (state: StoredGameState): StoredGameState => {
  const now = Date.now();
  if (state.lastTick >= now) {
    return { ...state, lastTick: now };
  }
  const elapsedSeconds = (now - state.lastTick) / 1000;
  const gain = calculatePerSecond(state.upgrades) * elapsedSeconds;
  if (gain <= 0) {
    return { ...state, lastTick: now };
  }
  return { ...state, count: state.count + gain, lastTick: now };
};

const readState = async (postId: string): Promise<StoredGameState> => {
  const raw = await redis.get(stateKey(postId));
  if (!raw) {
    return INITIAL_STATE();
  }
  try {
    const parsed = JSON.parse(raw) as StoredGameState;
    if (!parsed.upgrades) {
      return INITIAL_STATE();
    }
    return parsed;
  } catch (error) {
    console.error('Failed to parse stored game state. Resetting...', error);
    return INITIAL_STATE();
  }
};

const saveState = async (postId: string, state: StoredGameState): Promise<void> => {
  await redis.set(stateKey(postId), JSON.stringify(state));
};

const loadAndRefreshState = async (postId: string): Promise<StoredGameState> => {
  const withPassive = applyPassiveGeneration(await readState(postId));
  await saveState(postId, withPassive);
  return withPassive;
};

const ensurePostId = (): string | null => {
  const { postId } = context;
  if (!postId) {
    console.error('postId missing from context');
  }
  return postId ?? null;
};

router.get<{ postId: string }, InitResponse | ApiError>('/api/init', async (_req, res) => {
  const postId = ensurePostId();
  if (!postId) {
    res.status(400).json({ status: 'error', message: 'postId is required but missing' });
    return;
  }

  try {
    const [state, username] = await Promise.all([loadAndRefreshState(postId), reddit.getCurrentUsername()]);
    res.json({
      type: 'init',
      postId,
      username: username ?? 'anonymous',
      state: buildSnapshot(state),
    });
  } catch (error) {
    console.error(`API Init Error for post ${postId}:`, error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ status: 'error', message });
  }
});

router.post<
  { postId: string },
  ClickResponse | ApiError,
  ClickRequest
>('/api/click', async (req, res) => {
  const postId = ensurePostId();
  if (!postId) {
    res.status(400).json({ status: 'error', message: 'postId is required' });
    return;
  }

  try {
    const state = await loadAndRefreshState(postId);
    const clicks = Math.max(1, Math.floor(req.body?.clicks ?? 1));
    const perClick = calculatePerClick(state.upgrades);
    state.count += perClick * clicks;
    state.lastTick = Date.now();
    await saveState(postId, state);

    res.json({
      type: 'click',
      postId,
      state: buildSnapshot(state),
    });
  } catch (error) {
    console.error(`Click route failed for post ${postId}:`, error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ status: 'error', message });
  }
});

router.post<
  { postId: string },
  UpgradeResponse | ApiError,
  UpgradeRequest
>('/api/upgrade', async (req, res) => {
  const postId = ensurePostId();
  if (!postId) {
    res.status(400).json({ status: 'error', message: 'postId is required' });
    return;
  }

  const { upgradeId } = req.body ?? {};
  if (!upgradeId || !isUpgradeId(upgradeId)) {
    res.status(400).json({ status: 'error', message: 'Invalid upgrade id' });
    return;
  }

  try {
    const state = await loadAndRefreshState(postId);
    const currentLevel = state.upgrades[upgradeId];
    const cost = getUpgradeCost(upgradeId, currentLevel);
    if (state.count < cost) {
      res.status(400).json({ status: 'error', message: 'Not enough senbei' });
      return;
    }

    state.count -= cost;
    state.upgrades[upgradeId] = currentLevel + 1;
    state.lastTick = Date.now();
    await saveState(postId, state);

    res.json({
      type: 'upgrade',
      postId,
      state: buildSnapshot(state),
    });
  } catch (error) {
    console.error(`Upgrade route failed for post ${postId}:`, error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ status: 'error', message });
  }
});

router.post('/internal/on-app-install', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();
    res.json({
      status: 'success',
      message: `Post created in subreddit ${context.subredditName} with id ${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: 'error',
      message: 'Failed to create post',
    });
  }
});

router.post('/internal/menu/post-create', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();
    res.json({
      navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: 'error',
      message: 'Failed to create post',
    });
  }
});

app.use(router);

const port = getServerPort();

const server = createServer(app);
server.on('error', (err) => console.error(`server error; ${err.stack}`));
server.listen(port);
