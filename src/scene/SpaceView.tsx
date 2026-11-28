'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { bakeEarth, makeEarthTarget } from './earthBake.ts';
import { EARTH_POS, EARTH_RADIUS } from './layout.ts';
import { mulberry32 } from './textures.ts';

const STARS = 260;
const SPIN = 0.008; // radians a second: slow enough to be calm, fast enough to be seen over a round

// The Earth lights itself: day side toward the station's sun, a bluer, brighter edge where the air is seen edge-on.
function earthMaterial(map: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, sun: { value: new THREE.Vector3(0.35, 0.8, 0.5).normalize() } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal2;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vNormal2 = normalize(mat3(modelMatrix) * normal);
        vView = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform vec3 sun;
      varying vec2 vUv;
      varying vec3 vNormal2;
      varying vec3 vView;
      void main() {
        vec3 n = normalize(vNormal2);
        vec3 color = pow(texture2D(map, vUv).rgb, vec3(2.2)) * (0.45 + 0.65 * max(dot(n, sun), 0.0));
        float edge = pow(1.0 - clamp(dot(n, normalize(vView)), 0.0, 1.0), 2.6);
        color = mix(color, vec3(0.28, 0.55, 1.0), clamp(edge * 1.1, 0.0, 0.9));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

// the thin glow of the atmosphere just beyond the globe's edge
function haloMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vNormal2;
      varying vec3 vView;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vNormal2 = normalize(mat3(modelMatrix) * normal);
        vView = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormal2;
      varying vec3 vView;
      void main() {
        // seen from inside: strongest against the globe's edge, fading outward
        float facing = clamp(-dot(normalize(vNormal2), normalize(vView)), 0.0, 1.0);
        float glow = pow(facing / 0.25, 2.0);
        gl_FragColor = vec4(0.25, 0.55, 1.0, clamp(glow, 0.0, 1.0) * 0.8);
        #include <colorspace_fragment>
      }
    `,
  });
}

function starPositions(): Float32Array {
  const random = mulberry32(5);
  const between = (a: number, b: number) => a + (b - a) * random();
  const positions = new Float32Array(STARS * 3);
  for (let i = 0; i < STARS; i++) positions.set([between(-30, 30), between(-6, 18), between(-48, -20)], i * 3);
  return positions;
}

export function SpaceView() {
  const gl = useThree((state) => state.gl);
  const globe = useRef<THREE.Mesh>(null);
  const earth = useMemo(() => {
    const map = makeEarthTarget();
    return { map, material: earthMaterial(map.texture), halo: haloMaterial(), stars: starPositions() };
  }, []);
  useLayoutEffect(() => bakeEarth(gl, earth.map), [gl, earth]);
  useEffect(() => () => {
    earth.map.dispose();
    earth.material.dispose();
    earth.halo.dispose();
  }, [earth]);

  useFrame((_, delta) => {
    if (globe.current) globe.current.rotation.y += Math.min(delta, 0.1) * SPIN;
  });

  return (
    <>
      <mesh ref={globe} position={EARTH_POS as [number, number, number]} material={earth.material} rotation={[0.3, 1.9, 0.12]}>
        <sphereGeometry args={[EARTH_RADIUS, 96, 64]} />
      </mesh>
      <mesh position={EARTH_POS as [number, number, number]} material={earth.halo}>
        <sphereGeometry args={[EARTH_RADIUS * 1.03, 96, 64]} />
      </mesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[earth.stars, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#f4f6ff" size={0.11} sizeAttenuation toneMapped={false} />
      </points>
    </>
  );
}
