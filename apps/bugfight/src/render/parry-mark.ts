import { AdditiveBlending, Mesh, ShaderMaterial, type PlaneGeometry } from "three";

/**
 * The mark of a boss that throws each shot back: the parry of the wasp queen, and the bottle cap and the spinning shell of the
 * Master Builder. It is cold white light, not pink: it does not hurt, but the player must hold his fire. It looks the same for
 * each boss (the user, 2026-12-24).
 */

const PLANE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Two crossed strokes and a thin ring of cold light. `flash` is the time since the last hit that came back. */
const PARRY_FRAGMENT = /* glsl */ `
  uniform float set;
  uniform float flash;
  uniform float time;
  varying vec2 vUv;
  float line(vec2 p, vec2 way, float length_, float thick) {
    float along = dot(p, way);
    float across = abs(dot(p, vec2(-way.y, way.x)));
    float width = thick * max(1.0 - abs(along) / length_, 0.0);
    return 1.0 - smoothstep(width * 0.4, width + 0.012, across);
  }
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float far = length(p);
    float cross_ = max(line(p, normalize(vec2(0.8, 0.6)), 0.95 * set, 0.07), line(p, normalize(vec2(-0.8, 0.6)), 0.95 * set, 0.07));
    float ring = (1.0 - smoothstep(0.0, 0.03, abs(far - 0.82))) * (0.55 + 0.45 * sin(atan(p.y, p.x) * 6.0 + time * 7.0));
    float disc = (1.0 - smoothstep(0.2, 0.85, far)) * 0.08;
    float halo = (1.0 - smoothstep(0.0, 0.25, abs(far - 0.82))) * 0.28;
    float shine = cross_ + ring * 0.8 + disc + halo + flash * (0.5 * cross_ + 0.7 * ring + (1.0 - smoothstep(0.0, 0.5, far)) * 0.15);
    vec3 cold = mix(vec3(0.5, 0.75, 1.0), vec3(1.0), clamp(cross_ + flash, 0.0, 1.0));
    // The boss stays visible behind it: the hits that come back must not become a white ball.
    gl_FragColor = vec4(cold * min(shine, 1.3) * set * 0.85, 1.0);
    #include <colorspace_fragment>
  }
`;

const PARRY_SIZE = 250;

/** The mark on a plane of the size 1. `look.set`: how much of it shows, `look.flash`: 1 at a shot that comes back, then less. */
export function createParryMark(plane: PlaneGeometry) {
  const look = { set: { value: 0 }, flash: { value: 0 }, time: { value: 0 } };
  const material = new ShaderMaterial({
    vertexShader: PLANE_VERTEX,
    fragmentShader: PARRY_FRAGMENT,
    uniforms: look,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const mesh = new Mesh(plane, material);
  mesh.scale.setScalar(PARRY_SIZE);
  // Over the boss: the player must see it at once.
  mesh.position.z = 120;
  return { mesh, look, material };
}
