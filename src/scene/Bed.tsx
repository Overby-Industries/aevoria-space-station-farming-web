'use client';

import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import * as THREE from 'three';
import type { FarmGame, SlotView } from '../game/farmGame.ts';
import { slotKey } from '../game/slotAnchors.ts';
import type { SlotAnchors } from '../game/slotAnchors.ts';
import { Box } from './Box.tsx';
import { AMBER, STEEL } from './HabModule.tsx';
import { bedPosition, LIGHT_HEIGHT, ROOM_TOP, SLOT_OFFSETS, slotPosition } from './layout.ts';
import { Model, useModel } from './Model.tsx';
import { plantGeometry, plantMaterial } from './plants/plantGeometry.ts';

const CLICK_SLOP = 6; // pixels a pointer may move and still count as a click rather than a drag

function Plant({ game, view, anchors }: { game: FarmGame; view: SlotView; anchors: SlotAnchors }) {
  const plant = view.plant;
  // rebuilt only when the plant's look changes (view.visualKey), as in the desktop game
  const geometry = useMemo(() => {
    if (!plant) return null;
    return plantGeometry(
      { species: plant.species, progress: plant.progress, stage: plant.stage, health: plant.health, seed: plant.visualSeed },
      game.speciesOf(plant.species),
    );
  }, [game, view.visualKey]);

  useEffect(() => {
    // the slot's button floats above the plant, so it needs the plant's height
    anchors.plantHeights.set(slotKey(view.bed, view.slot), Math.max(0, geometry?.boundingBox?.max.y ?? 0));
    return () => geometry?.dispose();
  }, [geometry, anchors, view.bed, view.slot]);

  return geometry ? <mesh geometry={geometry} material={plantMaterial} castShadow receiveShadow /> : null;
}

// The beam from the lamp to the soil as a faint warm haze, so it is easy to see when the lamps are on and how bright: from the bar's
// light panel (just under it) down to the bed, widening, and fading on the way.
function beamGeometry(): THREE.BufferGeometry {
  const top = { y: -0.055, x: 0.58, z: 0.04 };
  const bottom = { y: -(LIGHT_HEIGHT - 0.17), x: 0.62, z: 0.3 };
  const corners = (r: { y: number; x: number; z: number }) => [[-r.x, r.y, -r.z], [r.x, r.y, -r.z], [r.x, r.y, r.z], [-r.x, r.y, r.z]];
  const upper = corners(top);
  const lower = corners(bottom);
  const positions: number[] = [];
  const fade: number[] = [];
  const across: number[] = []; // 0 and 1 at a side's two edges, so the beam can soften there
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    for (const [point, f, u] of [[upper[i], 1, 0], [lower[i], 0, 0], [lower[j], 0, 1], [upper[i], 1, 0], [lower[j], 0, 1], [upper[j], 1, 1]] as const) {
      positions.push(...point);
      fade.push(f);
      across.push(u);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('fade', new THREE.Float32BufferAttribute(fade, 1));
  geometry.setAttribute('across', new THREE.Float32BufferAttribute(across, 1));
  return geometry;
}

function beamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { strength: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float fade;
      attribute float across;
      varying float vFade;
      varying float vAcross;
      void main() {
        vFade = fade;
        vAcross = across;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float strength;
      varying float vFade;
      varying float vAcross;
      void main() {
        float sides = smoothstep(0.0, 0.3, vAcross) * smoothstep(0.0, 0.3, 1.0 - vAcross);
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.66), strength * pow(vFade, 2.0) * sides);
        #include <colorspace_fragment>
      }
    `,
  });
}

// The LED bar above a bed, its two hanger wires and the warm white light it gives when the lamps are on, brighter with the slider.
function GrowLight({ game, bed, position }: { game: FarmGame; bed: number; position: [number, number, number] }) {
  const beam = useMemo(() => ({ geometry: beamGeometry(), material: beamMaterial() }), []);
  useEffect(() => () => {
    beam.geometry.dispose();
    beam.material.dispose();
  }, [beam]);
  const object = useModel('models/grow_light.glb');
  const light = useRef<THREE.PointLight>(null);
  const led = useMemo(() => {
    let found: THREE.MeshStandardMaterial | null = null;
    object.traverse((node) => {
      if (node instanceof THREE.Mesh && (node.material as THREE.Material).name === 'LED_Emissive') {
        found = (node.material as THREE.MeshStandardMaterial).clone();
        node.material = found;
        node.castShadow = false;
      }
    });
    return found as THREE.MeshStandardMaterial | null;
  }, [object]);

  useFrame(() => {
    const level = game.getSnapshot().beds[bed]?.lightLevel ?? 0;
    const on = game.lightsOn();
    if (led) led.emissiveIntensity = on ? 2.5 * (0.35 + 0.65 * level) : 0;
    // the room light stays on, so the lamps are made stronger than the desktop's to show on the bed
    if (light.current) light.current.intensity = on ? 1.7 * level * Math.PI * 1.8 : 0;
    beam.material.uniforms.strength.value = on ? 0.16 * level : 0;
  });

  const [x, y, z] = position;
  const wireFrom = y + 0.12;
  return (
    <>
      <primitive object={object} position={position} />
      {/* never in the way of a click on a slot */}
      <mesh geometry={beam.geometry} material={beam.material} position={position} renderOrder={3} raycast={() => null} />
      <pointLight ref={light} color="#ffe6c2" position={[x, y - 0.15, z]} distance={2.8} decay={1} />
      {[-0.4, 0.4].map((dx) => (
        <Box key={dx} position={[x + dx, (wireFrom + ROOM_TOP) / 2, z]} size={[0.012, ROOM_TOP - wireFrom, 0.012]} color={STEEL} roughness={0.35} metalness={0.9} />
      ))}
    </>
  );
}

function Slot({ game, view, selected, anchors }: { game: FarmGame; view: SlotView; selected: boolean; anchors: SlotAnchors }) {
  const pick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > CLICK_SLOP) return; // the pointer was turning the view
    event.stopPropagation();
    game.select({ bed: view.bed, slot: view.slot });
  };

  return (
    <>
      <Plant game={game} view={view} anchors={anchors} />
      {/* an unseen box over the slot, to click on */}
      <mesh position={[0, 0.2, 0]} onClick={pick}>
        <boxGeometry args={[0.26, 0.4, 0.25]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {selected && (
        <mesh position={[0, 0.006, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.064, 0.006, 8, 40]} />
          <meshStandardMaterial color={AMBER} emissive={AMBER} emissiveIntensity={2.5} />
        </mesh>
      )}
    </>
  );
}

export function Bed({ game, bed, anchors }: { game: FarmGame; bed: number; anchors: SlotAnchors }) {
  const snapshot = useSyncExternalStore(game.subscribe, game.getSnapshot, game.getSnapshot);
  const position = bedPosition(bed, snapshot.beds.length) as [number, number, number];
  return (
    <>
      <Model url="models/planter_tray.glb" position={position} />
      <GrowLight game={game} bed={bed} position={[position[0], position[1] + LIGHT_HEIGHT, position[2]]} />
      {SLOT_OFFSETS.map((_, slot) => {
        const view = snapshot.slots.find((s) => s.bed === bed && s.slot === slot)!;
        const selected = snapshot.selected?.bed === bed && snapshot.selected.slot === slot;
        return (
          <group key={slot} position={slotPosition(position, slot) as [number, number, number]}>
            <Slot game={game} view={view} selected={selected} anchors={anchors} />
          </group>
        );
      })}
    </>
  );
}
