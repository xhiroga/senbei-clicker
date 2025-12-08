import '../index.css';

import { navigateTo } from '@devvit/web/client';
import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useMemo } from 'react';
import { createRoot } from 'react-dom/client';

const featureList = [
  'ワンタップで香ばしいおせんべいを焼成',
  '放置で溜まる屋台ボーナス',
  '竹うちわや山車などの和風アップグレード',
];

export const Splash = () => {
  const greeting = useMemo(() => {
    if (context.username) {
      return `${context.username} さん、準備はいい？`;
    }
    return 'プレイヤーさん、準備はいい？';
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col bg-gradient-to-b from-amber-100 via-orange-50 to-amber-200 text-amber-950">
      <div className="absolute inset-x-0 top-6 flex justify-center text-xs uppercase tracking-[0.3em] text-amber-500">
        Senbei Clicker
      </div>
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-10 px-4 py-10 text-center">
        <div className="flex flex-col items-center gap-4">
          <p className="text-sm font-semibold uppercase tracking-[0.4em] text-amber-600">Reddit Arcade</p>
          <h1 className="text-4xl font-black leading-tight text-amber-950 md:text-5xl">Senbei Clicker へようこそ</h1>
          <p className="text-base text-amber-800">{greeting}</p>
          <p className="max-w-2xl text-sm text-amber-700">
            指でタップするたびに香り高い煎餅が焼き上がり、屋台が活気づきます。アップグレードを揃えて subreddit をもちもち繁盛させましょう！
          </p>
        </div>

        <div className="flex flex-col items-center gap-6 md:flex-row md:items-end md:gap-10">
          <button
            type="button"
            className="rounded-[36px] border border-amber-200 bg-white/80 p-6 shadow-2xl transition hover:-translate-y-1 hover:shadow-[0_24px_45px_rgba(247,132,64,0.35)]"
            onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
          >
            <img
              src="/senbei.png"
              alt="Senbei"
              className="mx-auto h-40 w-40 drop-shadow-[0_18px_35px_rgba(247,132,64,0.45)]"
            />
            <p className="mt-4 text-sm font-semibold text-amber-800">タップしてすぐにゲームを開く</p>
          </button>

          <ul className="flex-1 space-y-3 text-left text-sm text-amber-900">
            {featureList.map((feature) => (
              <li key={feature} className="flex items-start gap-3 rounded-2xl bg-white/70 p-3 shadow-sm">
                <span className="mt-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-900 text-xs font-bold text-amber-50">
                  ★
                </span>
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <button
          className="mt-4 inline-flex items-center justify-center rounded-full bg-amber-900 px-8 py-3 text-sm font-semibold uppercase tracking-[0.3em] text-amber-50 shadow-xl transition duration-150 hover:-translate-y-1 hover:bg-amber-950"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
        >
          プレイ開始
        </button>

        <p className="text-xs text-amber-700">
          既に Senbei Clicker を遊んだことがありますか？{' '}
          <button
            className="font-semibold underline"
            onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
          >
            直接ゲームへ
          </button>
        </p>
      </div>

      <footer className="flex flex-wrap items-center justify-center gap-3 px-4 pb-4 text-[0.75rem] text-amber-700">
        <button className="underline-offset-4 hover:underline" onClick={() => navigateTo('https://developers.reddit.com/docs')}>
          Devvit Docs
        </button>
        <span>·</span>
        <button className="underline-offset-4 hover:underline" onClick={() => navigateTo('https://www.reddit.com/r/Devvit')}>
          r/Devvit
        </button>
        <span>·</span>
        <button className="underline-offset-4 hover:underline" onClick={() => navigateTo('https://discord.com/invite/R7yu2wh9Qz')}>
          Discord
        </button>
      </footer>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
