import { Title } from './MissionCards.tsx';

// The game's own loading screen (GamePix: "include a loading screen during the initial game load"). It stays until the 3D scene has
// drawn, and its bar follows the steps the GamePix SDK is told about: the page, the rules, the scene.
export function LoadingScreen({ percent }: { percent: number }) {
  return (
    <div role="status" className="absolute inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-[#040405] p-6 text-center">
      <Title />
      <div className="h-1.5 w-56 max-w-full overflow-hidden rounded-full bg-trim/25" aria-hidden="true">
        <div className="h-full rounded-full bg-trim transition-[width] duration-500" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-sm text-label">Building the station… {percent}%</p>
    </div>
  );
}
