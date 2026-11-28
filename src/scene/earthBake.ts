import * as THREE from 'three';

// The Earth's map, drawn once by the graphics chip (it would take the processor seconds on a phone): an equirectangular picture of
// 3D noise, so there is no seam and no pinched pole. The desktop game's deep and mid blues and cloud white, with a little muted land.
// The values are written as sRGB; the globe's shader converts them (SpaceView.tsx).

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.11, 0.23, 0.37));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }

  float fbm(vec3 p, int octaves) {
    float sum = 0.0;
    float amplitude = 0.5;
    for (int o = 0; o < 6; o++) {
      if (o >= octaves) break;
      sum += amplitude * noise(p);
      p *= 2.03;
      amplitude *= 0.5;
    }
    return sum / (1.0 - amplitude * 2.0);
  }

  vec3 rgb(int r, int g, int b) { return vec3(r, g, b) / 255.0; }

  void main() {
    float lon = vUv.x * 6.28318530718;
    float lat = (vUv.y - 0.5) * 3.14159265359;
    vec3 p = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));

    vec3 color = mix(rgb(14, 58, 122), rgb(31, 111, 184), smoothstep(0.35, 0.65, fbm(p * 3.0 + vec3(7, 0, 0), 4)));

    float land = fbm(p * 2.2 + vec3(31, 5, 0), 6);
    vec3 ground = mix(rgb(47, 93, 67), rgb(138, 123, 85), smoothstep(0.4, 0.62, fbm(p * 7.0 + vec3(0, 19, 0), 4)));
    color = mix(color, ground, smoothstep(0.56, 0.585, land));

    // clouds: noise bent by more noise, stretched into bands along the latitudes
    float wx = fbm(p * 2.0 + vec3(53, 0, 0), 4) - 0.5;
    float wz = fbm(p * 2.0 + vec3(0, 71, 0), 4) - 0.5;
    float clouds = fbm(vec3((p.x + wx * 1.4) * 3.2, (p.y + wx * 0.5) * 6.4 + 97.0, (p.z + wz * 1.4) * 3.2), 6);
    color = mix(color, rgb(232, 242, 255), smoothstep(0.5, 0.72, clouds) * 0.95);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function makeEarthTarget(width = 1536, height = 768): THREE.WebGLRenderTarget {
  const target = new THREE.WebGLRenderTarget(width, height, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping,
  });
  target.texture.anisotropy = 8;
  return target;
}

export function bakeEarth(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget): void {
  const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, depthTest: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(scene, new THREE.Camera());
  renderer.setRenderTarget(previous);
  quad.geometry.dispose();
  material.dispose();
}
