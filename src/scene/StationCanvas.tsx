'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useEffect } from 'react';
import * as THREE from 'three';
import type { FarmGame } from '../game/farmGame.ts';
import type { SlotAnchors } from '../game/slotAnchors.ts';
import { Bed } from './Bed.tsx';
import { CameraRig } from './CameraRig.tsx';
import { Furniture, HabRoom } from './HabModule.tsx';
import { SlotButtonPlacer } from './SlotButtonPlacer.tsx';
import { SpaceView } from './SpaceView.tsx';
import { StationLights } from './StationLights.tsx';

// Game time passes with the frames that are drawn. A gap of a second or more means the tab was hidden or stalled: that time does not
// count, so the farm pauses while out of sight.
function SimClock({ game }: { game: FarmGame }) {
  useFrame((_, delta) => {
    if (delta < 1) game.tick(delta);
  });
  return null;
}

// inside Suspense, so it appears only once the models around it have loaded
function SceneReady({ onReady }: { onReady?: () => unknown }) {
  useEffect(() => {
    onReady?.(); // not returned: React would take a returned promise for the effect's clean-up
  }, [onReady]);
  return null;
}

interface Props {
  game: FarmGame;
  anchors: SlotAnchors;
  compact: boolean;
  coach: boolean; // the tutorial's panel is open
  onReady?: () => unknown;
}

export default function StationCanvas({ game, anchors, compact, coach, onReady }: Props) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, compact ? 1.75 : 2]}
      camera={{ fov: 45, near: 0.05, far: 200 }}
      // Khronos neutral tone mapping keeps the greens green under the lamps, where the filmic default washed the leaves out
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05 }}
      onPointerMissed={() => game.select(null)}
      aria-label="A hydroponics bay on a space station with one growing bed, and the Earth outside the window"
    >
      <color attach="background" args={['#040405']} />
      <SimClock game={game} />
      <StationLights shadowMapSize={compact ? 1024 : 2048} />
      <CameraRig compact={compact} coach={coach} />
      <SpaceView />
      <Suspense fallback={null}>
        <HabRoom />
        <Furniture />
        {Array.from({ length: game.getSnapshot().beds.length }, (_, bed) => (
          <Bed key={bed} game={game} bed={bed} anchors={anchors} />
        ))}
        <SlotButtonPlacer game={game} anchors={anchors} />
        <SceneReady onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
