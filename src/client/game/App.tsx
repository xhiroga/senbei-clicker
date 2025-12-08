import { useMemo } from 'react';
import { useSenbeiGame } from '../hooks/useSenbeiGame';
import { UPGRADE_DEFINITIONS, getUpgradeCost } from '../../shared/game/upgrades';

const formatter = new Intl.NumberFormat('ja-JP', {
  maximumFractionDigits: 1,
});

const formatValue = (value: number) => {
  if (value >= 1_000_000) {
    return `${formatter.format(value / 1_000_000)}M`;
  }
  if (value >= 1000) {
    return `${formatter.format(value / 1000)}K`;
  }
  return formatter.format(value);
};

export const App = () => {
  const {
    username,
    loading,
    error,
    click,
    buyUpgrade,
    perClick,
    perSecond,
    rawCount,
    displayCount,
    upgrades,
    pendingUpgrade,
    retry,
  } = useSenbeiGame();

  const upgradeCards = useMemo(
    () =>
      UPGRADE_DEFINITIONS.map((upgrade) => {
        const owned = upgrades[upgrade.id] ?? 0;
        const cost = getUpgradeCost(upgrade.id, owned);
        return {
          ...upgrade,
          owned,
          cost,
          canAfford: rawCount >= cost,
        };
      }),
    [rawCount, upgrades]
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50 to-amber-100 text-slate-900">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:py-10">
        <header className="text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-amber-600">Senbei Clicker</p>
          <h1 className="mt-2 text-3xl font-bold text-amber-950 md:text-5xl">Crunch your way up the subreddit</h1>
          <p className="mt-3 text-base text-amber-800">
            {loading
              ? '炙りたての煎餅を準備中...'
              : username
                ? `${username} さん、ようこそ！`
                : 'ようこそ！'}
          </p>
          {error ? (
            <div className="mt-3 inline-flex items-center gap-3 rounded-full bg-red-100 px-4 py-2 text-sm text-red-800">
              <span>{error}</span>
              <button className="font-semibold underline" onClick={retry}>
                Retry
              </button>
            </div>
          ) : null}
        </header>

        <main className="grid gap-5 md:grid-cols-[minmax(0,1fr)_320px]">
          <section className="rounded-[32px] bg-white/90 p-6 shadow-xl ring-1 ring-amber-100 backdrop-blur">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-600">Total Senbei</p>
                <p className="text-4xl font-black text-amber-950 md:text-5xl">
                  {loading ? '...' : formatValue(displayCount)}
                </p>
              </div>
              <div className="text-right text-sm text-amber-700">
                <p>Per Tap: {formatValue(perClick)}</p>
                <p>Per Second: {formatValue(perSecond)}</p>
              </div>
            </div>

            <div className="mt-6 flex flex-col items-center gap-3">
              <button
                className="group relative flex h-56 w-56 items-center justify-center rounded-full border-8 border-amber-200 bg-gradient-to-b from-orange-200 to-amber-300 shadow-2xl transition-transform duration-75 active:scale-95"
                onClick={() => click()}
                disabled={loading}
              >
                <span className="sr-only">Toast more senbei</span>
                <img
                  src="/senbei.png"
                  alt="Senbei rice cracker"
                  className="pointer-events-none h-40 w-40 select-none object-contain drop-shadow-[0_12px_25px_rgba(247,132,64,0.55)]"
                />
                <span className="absolute -bottom-6 rounded-full bg-amber-900 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-50 shadow-md">
                  Tap!
                </span>
              </button>
              <p className="text-sm text-amber-700">タップしておせんべいを焼こう</p>
            </div>

            <div className="mt-8 grid gap-4 rounded-2xl bg-amber-50/80 p-4 text-sm text-amber-900 md:grid-cols-2">
              <div>
                <p className="font-semibold text-amber-700">手焼きチャージ</p>
                <p className="text-2xl font-bold">{formatValue(perClick)} / tap</p>
                <p className="text-xs text-amber-600">アップグレードで増加</p>
              </div>
              <div>
                <p className="font-semibold text-amber-700">屋台の売上</p>
                <p className="text-2xl font-bold">{formatValue(perSecond)} / sec</p>
                <p className="text-xs text-amber-600">アプリを離れても蓄積</p>
              </div>
            </div>
          </section>

          <section className="flex h-full flex-col gap-3 rounded-[32px] bg-white/80 p-5 shadow-lg ring-1 ring-amber-100">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-amber-900">Upgrades</h2>
              <span className="text-xs uppercase tracking-[0.2em] text-amber-500">Invest</span>
            </div>
            <div className="flex max-h-[520px] flex-col gap-3 overflow-y-auto pr-1">
              {upgradeCards.map((upgrade) => (
                <article
                  key={upgrade.id}
                  className="rounded-2xl border border-amber-100 bg-gradient-to-br from-white to-amber-50/80 p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-amber-950">{upgrade.name}</h3>
                      <p className="text-sm text-amber-700">{upgrade.description}</p>
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-500">
                      Lv. {upgrade.owned}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 text-sm text-amber-800">
                    <p>Cost: {formatValue(upgrade.cost)}</p>
                    <p>
                      {upgrade.perClickBonus
                        ? `+${upgrade.perClickBonus} / tap`
                        : `+${upgrade.perSecondBonus} / sec`}
                    </p>
                  </div>
                  <button
                    className="mt-3 w-full rounded-xl bg-amber-900 py-2 text-sm font-semibold uppercase tracking-[0.2em] text-amber-50 transition disabled:translate-y-0 disabled:bg-amber-200"
                    disabled={!upgrade.canAfford || pendingUpgrade === upgrade.id}
                    onClick={() => buyUpgrade(upgrade.id)}
                  >
                    {pendingUpgrade === upgrade.id ? 'Purchasing...' : upgrade.canAfford ? 'Purchase' : 'Need more senbei'}
                  </button>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};
