import { BackSide, Color, ShaderMaterial } from "three";

/** The width of the outline in field units. */
const OUTLINE_WIDTH = 1.8;

let material: ShaderMaterial | undefined;

const VERTEX = `
  uniform float width;
  void main() {
    vec4 place = modelViewMatrix * vec4(position, 1.0);
    place.xyz += normalize(normalMatrix * normal) * width;
    gl_Position = projectionMatrix * place;
  }
`;

const COLOR = "#1a0d10";

/**
 * The dark outline of the cartoon look. All figures share it.
 * It draws a second copy of a shape, a little larger, and only the inner side of this copy.
 * So the copy shows only around the shape. The copy grows along the surface direction after the
 * shape has its final size. Thus the outline has the same width on a ball, an egg and a flat disc.
 */
export function outlineMaterial(): ShaderMaterial {
  material ??= new ShaderMaterial({
    side: BackSide,
    uniforms: { width: { value: OUTLINE_WIDTH }, color: { value: new Color(COLOR) } },
    vertexShader: VERTEX,
    fragmentShader: `
      uniform vec3 color;
      void main() {
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  return material;
}

/**
 * The outline of one figure that fades (`FigureView.fade`): its own copy of the outline, see-through by `opacity`.
 * The shared outline is always clear: a fading figure kept its dark lines.
 */
export function fadingOutlineMaterial(opacity: { value: number }): ShaderMaterial {
  return new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      width: { value: OUTLINE_WIDTH },
      color: { value: new Color(COLOR) },
      opacity,
    },
    vertexShader: VERTEX,
    fragmentShader: `
      uniform vec3 color;
      uniform float opacity;
      void main() {
        gl_FragColor = vec4(color, opacity);
      }
    `,
  });
}
