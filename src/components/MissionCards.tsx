'use client';

import type { ReactNode } from 'react';
import { MISSION } from '../game/mission.ts';
import type { MissionResult } from '../game/mission.ts';
import { HomeLink } from './hud/HomeLink.tsx';

// The cards that open and close a round. The farm waits while one is showing.
function Card({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/45 p-3 short:p-1.5">
      <div role="dialog" aria-modal="true" aria-label={label} className="hud-panel my-auto flex w-full max-w-md flex-col gap-3 p-4 text-center short:max-w-xl short:gap-1.5 short:p-3">
        {children}
      </div>
    </div>
  );
}

export function Title() {
  return (
    <h1 className="flex flex-col items-center leading-tight">
      <span className="text-[11px] font-semibold tracking-[0.4em] text-label">AEVORIA</span>
      <span className="text-xl font-bold tracking-wide text-trim">SPACE STATION FARMING</span>
    </h1>
  );
}

function Stars({ count }: { count: number }) {
  return (
    <div className="text-3xl tracking-widest text-trim-glow" aria-label={`${count} of 3 stars`}>
      {'★'.repeat(count)}
      <span className="text-label/50">{'★'.repeat(3 - count)}</span>
    </div>
  );
}

const mainButton = 'min-h-10 cursor-pointer rounded border border-trim-glow bg-trim px-5 py-2 font-semibold text-[#161109] hover:brightness-110';

export function BriefingCard({ best, onStart, onTutorial }: { best: MissionResult | null; onStart: () => void; onTutorial: () => void }) {
  return (
    <Card label="Your mission">
      <Title />
      <p className="font-semibold">Your mission: grow fresh food for the station&apos;s crew.</p>
      <p className="text-sm">
        Harvest <b>lettuce</b>, <b>radish</b> and <b>tomato</b>, and <b>{MISSION.foodKg} kg</b> of food in all.
      </p>
      <ul className="list-disc space-y-1 pl-5 text-left text-[13px] text-label short:space-y-0.5">
        <li>Your first lettuce is growing. The button over each slot says what it needs: <b>+</b> sows, then <b>Water</b>, <b>Feed</b> and <b>Harvest</b>.</li>
        <li><b>+</b> sows the crop picked under &quot;+ sows&quot;: plant radish and tomato early, tomatoes take longest.</li>
        <li>No sun up here: the LEDs do the growing. Turn <b>LED brightness</b> up to 70% to grow faster.</li>
        <li>Watch for <b>Water</b>: thirsty plants die. Speed up with <b>16x</b> while all is well.</li>
        <li>Drag to look around; tap a plant to see how it is doing.</li>
      </ul>
      <p className="text-[13px]">
        A ★ each for finishing, losing no plants, and finishing by day {MISSION.starDay}.
        {best && <><br /><span className="text-label">Your best: {'★'.repeat(best.stars)} on day {best.days}</span></>}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className={mainButton} onClick={onStart} autoFocus>Start growing</button>
        <button type="button" className="hud-btn min-h-10 px-4" onClick={onTutorial}>How to play</button>
      </div>
      <HomeLink className="self-center" />
    </Card>
  );
}

export function WinCard({ result, best, onPlayAgain, onKeepGrowing }: {
  result: MissionResult;
  best: MissionResult | null;
  onPlayAgain: () => void;
  onKeepGrowing: () => void;
}) {
  // the stored best is this very round (a tie with an older one is not a new best)
  const record = best !== null && best.days === result.days && best.stars === result.stars && best.foodKg === result.foodKg;
  return (
    <Card label="Mission complete">
      <h1 className="text-xl font-bold tracking-wide text-trim">MISSION COMPLETE</h1>
      <p>The station&apos;s crew has fresh food.</p>
      <Stars count={result.stars} />
      <p className="text-sm">
        Done on day {result.days} · {result.foodKg.toFixed(2)} kg of food · {result.plantsLost === 1 ? '1 plant' : `${result.plantsLost} plants`} lost
      </p>
      <p className="text-[13px] text-label">
        {record ? 'A new best!' : best ? `Your best: ${'★'.repeat(best.stars)} on day ${best.days}` : ''}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className={mainButton} onClick={onPlayAgain} autoFocus>Play again</button>
        <button type="button" className="hud-btn min-h-10 px-4" onClick={onKeepGrowing}>Keep growing</button>
      </div>
      <HomeLink className="self-center" />
    </Card>
  );
}
