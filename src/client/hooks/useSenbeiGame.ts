import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ClickRequest,
  ClickResponse,
  GameSnapshot,
  InitResponse,
  UpgradeRequest,
  UpgradeResponse,
} from '../../shared/types/api';
import type { UpgradeId, UpgradeLevels } from '../../shared/game/upgrades';
import { UPGRADE_DEFINITIONS } from '../../shared/game/upgrades';

const fetchJson = async <T>(input: RequestInfo, init?: RequestInit): Promise<T> => {
  const response = await fetch(input, init);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return (await response.json()) as T;
};

const defaultLevels = (): UpgradeLevels =>
  Object.fromEntries(UPGRADE_DEFINITIONS.map((def) => [def.id, 0])) as UpgradeLevels;

const useAnimationTicker = (perSecond: number, enabled: boolean, onTick: (delta: number) => void) => {
  useEffect(() => {
    if (!enabled || perSecond <= 0) {
      return;
    }
    let rafId: number;
    let last = performance.now();
    const loop = (now: number) => {
      const deltaSeconds = (now - last) / 1000;
      last = now;
      onTick(perSecond * deltaSeconds);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [perSecond, enabled, onTick]);
};

export const useSenbeiGame = () => {
  const [username, setUsername] = useState('');
  const [postId, setPostId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const snapshotRef = useRef<GameSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [displayCount, setDisplayCount] = useState(0);
  const [pendingUpgrade, setPendingUpgrade] = useState<UpgradeId | null>(null);

  const applySnapshot = useCallback((next: GameSnapshot) => {
    snapshotRef.current = next;
    setSnapshot(next);
    setDisplayCount(next.count);
    setError(null);
  }, []);

  const init = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchJson<InitResponse>('/api/init');
      setPostId(data.postId);
      setUsername(data.username);
      applySnapshot(data.state);
    } catch (err) {
      console.error('Failed to init game', err);
      setError(err instanceof Error ? err.message : 'Initialization failed');
    } finally {
      setLoading(false);
    }
  }, [applySnapshot]);

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    setDisplayCount((prev) => (snapshot ? Math.max(snapshot.count, prev) : prev));
  }, [snapshot?.count]);

  useAnimationTicker(
    snapshot?.perSecond ?? 0,
    Boolean(snapshot),
    useCallback((delta) => {
      setDisplayCount((prev) => (snapshot ? Math.max(snapshot.count, prev + delta) : prev));
    }, [snapshot])
  );

  const click = useCallback(
    async (clicks = 1) => {
      if (!postId || !snapshotRef.current) {
        return;
      }

      setSnapshot((prev) => {
        if (!prev) {
          return prev;
        }
        const next = { ...prev, count: prev.count + prev.perClick * clicks };
        snapshotRef.current = next;
        setDisplayCount(next.count);
        return next;
      });

      try {
        const data = await fetchJson<ClickResponse>('/api/click', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clicks } satisfies ClickRequest),
        });
        applySnapshot(data.state);
      } catch (err) {
        console.error('Click failed', err);
        setError(err instanceof Error ? err.message : 'Click failed');
        void init();
      }
    },
    [applySnapshot, init, postId]
  );

  const buyUpgrade = useCallback(
    async (upgradeId: UpgradeId) => {
      if (!postId || !snapshotRef.current) {
        return;
      }
      setPendingUpgrade(upgradeId);
      try {
        const data = await fetchJson<UpgradeResponse>('/api/upgrade', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ upgradeId } satisfies UpgradeRequest),
        });
        applySnapshot(data.state);
      } catch (err) {
        console.error('Upgrade failed', err);
        setError(err instanceof Error ? err.message : 'Upgrade failed');
      } finally {
        setPendingUpgrade(null);
      }
    },
    [applySnapshot, postId]
  );

  const upgrades = useMemo(() => snapshot?.upgrades ?? defaultLevels(), [snapshot?.upgrades]);

  return {
    username,
    loading,
    error,
    click,
    buyUpgrade,
    perClick: snapshot?.perClick ?? 0,
    perSecond: snapshot?.perSecond ?? 0,
    rawCount: snapshot?.count ?? 0,
    displayCount,
    upgrades,
    pendingUpgrade,
    retry: init,
  } as const;
};
