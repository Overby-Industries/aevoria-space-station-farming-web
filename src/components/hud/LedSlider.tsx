import type { FarmGame, Snapshot } from '../../game/farmGame.ts';
import { ledCap } from '../../game/station.ts';

// The LEDs do all the growing on the station: brighter grows faster and uses more power. Above the power budget the rules dim them.
export function LedSlider({ game, snapshot }: { game: FarmGame; snapshot: Snapshot }) {
  const level = snapshot.beds[0]?.lightLevel ?? 0;
  const cap = ledCap(snapshot.status.powerBudgetW, snapshot.beds.length);
  const percent = Math.round(level * 100);
  return (
    <label className="flex flex-col gap-0.5">
      <span className="flex justify-between gap-2 text-xs text-label">
        <span>LED brightness</span>
        <span className={level > cap + 0.001 ? 'text-trim-glow' : ''}>
          {percent}%{level > cap + 0.001 ? `, dimmed to ${Math.round(cap * 100)}% by the power budget` : ''}
        </span>
      </span>
      <input type="range" min={0} max={100} step={5} value={percent} aria-valuetext={`${percent}%`}
        onChange={(event) => game.setLedLevel(Number(event.target.value) / 100)} className="h-5 w-full cursor-pointer accent-trim" />
    </label>
  );
}
