// The shaders of the stage and of the song of the Diva (`diva-marks-view.ts`). All positions are in field units.

/** A blossom: the painted picture, a little darker when it sinks. `vLook.x`: how far it sinks. */
export const BLOSSOM_FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  varying vec2 vUv;
  varying vec4 vLook;
  void main() {
    vec4 color = texture2D(map, vUv);
    color.rgb *= 0.86 - 0.1 * vLook.x;
    if (color.a < 0.01) discard;
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

/**
 * A petal of the front row. `vLook`: the light (1: the gap of the next ring is here), its own tint, how green it is (the
 * closed bud), its alpha. The light runs from its base to its tip.
 */
export const PETAL_FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  void main() {
    vec4 color = texture2D(map, vUv);
    if (color.a < 0.02) discard;
    color.rgb *= 0.6 + 0.2 * vLook.y;
    float grey = dot(color.rgb, vec3(0.3, 0.6, 0.1));
    color.rgb *= vec3(1.0, 0.93, 0.62);
    color.rgb = mix(color.rgb, vec3(0.5, 0.78, 0.26) * grey * 1.25, vLook.z * (1.0 - 0.45 * vUv.x));
    float run = 0.75 + 0.25 * sin(vUv.x * 9.0 - time * 14.0);
    vec3 lit = mix(vec3(1.0, 0.86, 0.6), vec3(1.0, 0.97, 0.88), vUv.x) * (0.62 + 0.8 * grey);
    color.rgb = mix(color.rgb, lit * run, vLook.x * (0.35 + 0.65 * smoothstep(0.0, 0.5, vUv.x)));
    color.a *= vLook.w;
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

/** The way into the gap: a soft beam from the tip of the lit petal to the outside. `vLook.x`: how clear it is. */
export const BEAM_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  void main() {
    float across = abs(vUv.y - 0.5) * 2.0;
    float wide = 0.4 + 0.6 * vUv.x;
    float body = 1.0 - smoothstep(0.0, wide, across);
    body *= body * (3.0 - 2.0 * body);
    float dash = 0.72 + 0.28 * sin(vUv.x * 15.0 - time * 9.0);
    float alpha = body * dash * (1.0 - smoothstep(0.35, 1.0, vUv.x)) * smoothstep(0.0, 0.16, vUv.x) * vLook.x;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vec3(1.0, 0.74, 0.32), alpha * 0.5);
    #include <colorspace_fragment>
  }
`;

/**
 * A ring of sound. The strip runs round once: `position.x` is the part of the turn, `position.y` goes from the inner edge
 * (-1) to the outer one (1). `place`: the middle, the radius, half of its width. `turn`: its kind (0 aria, 1 echo, 2 chorus)
 * plus 10 for a hole at the right and 20 for a hole at the left. `look`: the angles and the half widths of its two gaps.
 */
export const DIVA_RING_VERTEX = /* glsl */ `
  attribute vec4 place;
  attribute float turn;
  attribute vec4 look;
  varying vec2 vAt;
  varying vec4 vLook;
  varying float vRadius;
  varying float vKind;
  varying float vHoles;
  void main() {
    float angle = position.x * 6.2831853;
    vHoles = floor(turn / 10.0);
    vKind = turn - vHoles * 10.0;
    float far = place.z + position.y * place.w;
    vAt = vec2(angle, position.y);
    vLook = look;
    vRadius = place.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place.xy + far * vec2(cos(angle), sin(angle)), 0.0, 1.0);
  }
`;

export const ringFragment = (holeAt: number, holeHalf: number, echoHalf: number) => /* glsl */ `
  uniform float time;
  varying vec2 vAt;
  varying vec4 vLook;
  varying float vRadius;
  varying float vKind;
  varying float vHoles;
  float offFrom(float angle, float middle) {
    float off = angle - middle;
    return abs(atan(sin(off), cos(off)));
  }
  void main() {
    float echo = step(0.5, vKind) * step(vKind, 1.5);
    float choir = step(1.5, vKind);
    // The way along the ring to the nearest gap, in field units: less than 0 is in a gap.
    float way = 1000.0;
    if (vLook.y > 0.0) way = min(way, (offFrom(vAt.x, vLook.x) - vLook.y) * vRadius);
    if (vLook.w > 0.0) way = min(way, (offFrom(vAt.x, vLook.z) - vLook.w) * vRadius);
    float hole = mix(${holeHalf.toFixed(3)}, ${echoHalf.toFixed(3)}, echo);
    if (mod(vHoles, 2.0) > 0.5) way = min(way, (offFrom(vAt.x, -1.5708 + ${holeAt.toFixed(3)}) - hole) * vRadius);
    if (vHoles > 1.5) way = min(way, (offFrom(vAt.x, -1.5708 - ${holeAt.toFixed(3)}) - hole) * vRadius);
    float solid = smoothstep(-2.0, 5.0, way);
    // A soft front, and behind it a broad tail that ends in scallops, as the hem of a dress. An echo flies inwards: its
    // front is inside.
    float at = vAt.y * mix(1.0, -1.0, echo);
    float behind = max(-at, 0.0);
    float lobe = abs(sin(vAt.x * mix(16.0, 7.0, choir) + time * 1.6));
    float hem = 0.5 + 0.42 * sqrt(lobe);
    float front = 1.0 - smoothstep(0.02, 0.24, abs(at));
    float tail = step(at, 0.0) * (1.0 - smoothstep(hem - 0.3, hem, behind));
    // A fold where two scallops meet, and one paler wave that follows the front.
    float fold = 0.62 + 0.38 * smoothstep(0.0, 0.5, lobe);
    float second = 1.0 - smoothstep(0.0, 0.11, abs(behind - 0.36));
    vec3 pink = vec3(1.0, 0.07, 0.27);
    vec3 violet = vec3(0.5, 0.13, 0.95);
    vec3 tone = mix(pink, violet, echo);
    vec3 pale = mix(vec3(1.0, 0.6, 0.72), vec3(0.8, 0.62, 1.0), echo);
    vec3 color = mix(tone, pale, max(front * front * 0.9, second * 0.22));
    float alpha = max(front * 0.96, tail * fold * (0.5 - 0.3 * behind + 0.18 * second));
    // The ends of the ring curl up: two pearls show the way through.
    float pearl = 1.0 - smoothstep(8.0, 12.5, length(vec2(way - 5.0, vAt.y * 42.0)));
    pearl *= 1.0 - choir;
    color = mix(color, vec3(1.0, 0.84, 0.86), pearl);
    alpha = max(alpha * solid, pearl);
    // The ring of an old shell fades at its end.
    alpha *= mix(1.0, vLook.x, choir);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * The high note over the whole field. `middle`: the Diva. `shade`: the angle and the half angle of the shelter, and its
 * distance. `note`: her breath (0 to 1), the radius of the wall of sound (0: not yet), and how clear all is.
 */
export const NOTE_VERTEX = /* glsl */ `
  varying vec2 vPlace;
  void main() {
    vPlace = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
export const NOTE_FRAGMENT = /* glsl */ `
  uniform float time;
  uniform vec2 middle;
  uniform vec3 shade;
  uniform vec3 note;
  varying vec2 vPlace;
  void main() {
    vec2 at = vPlace - middle;
    float far = length(at);
    float off = atan(at.y, at.x) - shade.x;
    off = abs(atan(sin(off), cos(off)));
    // Less than 0: in the shadow of the petal.
    float side = (off - shade.y) * far;
    float behind = far - shade.z;
    float open = 1.0 - (1.0 - smoothstep(-4.0, 6.0, side)) * smoothstep(-12.0, 6.0, behind);
    vec3 pink = vec3(1.0, 0.14, 0.42);
    // The warning: a thin veil with rays that run to her while she breathes in.
    float rays = 0.5 + 0.5 * sin(atan(at.y, at.x) * 54.0);
    float inward = 0.5 + 0.5 * sin(far * 0.045 + time * 13.0);
    float veil = note.x * (0.05 + 0.1 * note.x + 0.09 * rays * inward);
    vec3 color = pink * 0.9;
    float alpha = veil;
    // The edge of the shelter: a soft warm line on both sides.
    float edge = (1.0 - smoothstep(1.0, 5.0, abs(side))) * smoothstep(-10.0, 20.0, behind) * (1.0 - smoothstep(420.0, 760.0, far));
    if (note.y > 0.0) {
      // The wall of sound: close waves up to its front.
      float inside = 1.0 - smoothstep(note.y - 6.0, note.y, far);
      float waves = pow(0.5 + 0.5 * sin(far * 0.11 - time * 46.0), 2.0);
      float front = 1.0 - smoothstep(0.0, 26.0, abs(far - note.y));
      color = mix(pink, vec3(1.0, 0.7, 0.8), 0.35 * waves + 0.5 * front);
      alpha = max(inside * (0.2 + 0.2 * waves), front * 0.7);
    }
    alpha *= open;
    color = mix(color, vec3(1.0, 0.94, 0.8), edge);
    alpha = max(alpha, edge * 0.55 * note.x) * note.z;
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/** The dust that her breath draws in: soft dots. `vLook.x`: how clear it is, `vLook.y`: warm (1) or petal gold (0). */
export const MOTE_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec4 vLook;
  void main() {
    float far = length(vUv - 0.5) * 2.0;
    float alpha = (1.0 - smoothstep(0.35, 1.0, far)) * vLook.x;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(vec3(0.72, 0.52, 0.2), vec3(0.95, 0.88, 0.7), vLook.y), alpha);
    #include <colorspace_fragment>
  }
`;

/** The lane of a dive. `uv.x`: along it, `uv.y`: across. `lane`: her aim (0 to 1), 1 when it is fixed, how clear it is. */
export const LANE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
export const LANE_FRAGMENT = /* glsl */ `
  uniform float time;
  uniform vec3 lane;
  varying vec2 vUv;
  void main() {
    float across = abs(vUv.y - 0.5) * 2.0;
    float reach = step(vUv.x, lane.x * 1.5);
    float rim = 1.0 - smoothstep(0.03, 0.09, abs(across - 0.93));
    float inside = 1.0 - smoothstep(0.9, 0.96, across);
    // Notes of her song run along the lane: slanted bars.
    float bars = smoothstep(0.62, 0.7, fract(vUv.x * 13.0 - across * 0.6 - time * 2.6));
    float pulse = 0.5 + 0.5 * sin(time * 34.0);
    vec3 pink = vec3(1.0, 0.14, 0.42);
    float alpha = inside * (0.12 + 0.14 * bars + 0.16 * lane.y * pulse) + rim * (0.45 + 0.4 * lane.y);
    alpha *= reach * lane.z * smoothstep(0.0, 0.05, vUv.x);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(pink, vec3(1.3, 1.0, 1.1), rim * lane.y * 0.7), alpha);
    #include <colorspace_fragment>
  }
`;
