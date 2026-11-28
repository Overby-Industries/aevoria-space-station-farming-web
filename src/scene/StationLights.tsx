'use client';

import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// The station's steady room light, after the desktop game's (godot/scripts/greenhouse.gd, _build_environment): warm white overhead and
// graphite underfoot, which is also what the metal reflects; a key light from above that casts the shadows; a lamp in the ceiling.
// The LEDs over the bed switch on and off with the station's clock (Bed.tsx); the room stays lit.

const REFLECTION = {
  vertexShader: /* glsl */ `
    varying vec3 vDirection;
    void main() {
      vDirection = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vDirection;
    void main() {
      float y = normalize(vDirection).y;
      vec3 sky = mix(vec3(0.36, 0.33, 0.30), vec3(0.78, 0.73, 0.66), smoothstep(0.0, 0.9, y));
      vec3 ground = mix(vec3(0.07, 0.07, 0.075), vec3(0.015, 0.015, 0.018), smoothstep(0.0, 0.6, -y));
      gl_FragColor = vec4(y >= 0.0 ? sky : ground, 1.0);
    }
  `,
};

export function StationLights({ shadowMapSize }: { shadowMapSize: number }) {
  const { gl, scene } = useThree();
  const key = useRef<THREE.DirectionalLight>(null);

  // reflections for the metal, drawn once into an environment map (the room itself never shows it)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new THREE.Scene();
    const material = new THREE.ShaderMaterial({ ...REFLECTION, side: THREE.BackSide });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), material);
    room.add(ball);
    const target = pmrem.fromScene(room);
    scene.environment = target.texture;
    scene.environmentIntensity = 1.1;
    pmrem.dispose();
    ball.geometry.dispose();
    material.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);

  // the key light aims at the benches (its target is not in the scene, so its position is applied by hand)
  useEffect(() => {
    key.current?.target.position.set(0, 0.8, 0);
    key.current?.target.updateMatrixWorld();
  }, []);

  return (
    <>
      <ambientLight color="#d6d2cc" intensity={0.75} />
      {/* the desktop's light turned -58 degrees down and 20 round: from above, in front and a little to the right */}
      <directionalLight
        ref={key}
        color="#fff0d6"
        intensity={2.2}
        position={[1.45, 7.6, 4.0]}
        castShadow
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-left={-3.8}
        shadow-camera-right={3.8}
        shadow-camera-top={3.8}
        shadow-camera-bottom={-3.8}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <pointLight color="#fff0dc" position={[0, 3, -0.3]} intensity={3.2} distance={10} decay={1} />
    </>
  );
}
