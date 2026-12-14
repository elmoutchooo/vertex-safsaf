import type { MeshStandardMaterial, Texture } from "three";

type Finish = "stone" | "wood" | "plaster" | "water";

// World-space detail works on merged architectural meshes without UV seams.
// Fade fine detail below a pixel to keep distant views stable on mobile.
export function architecturalFinish(material: MeshStandardMaterial, kind: Finish, texture?: Texture | null) {
  material.customProgramCacheKey = () => `altarys-finish-4-${kind}-${Boolean(texture)}`;
  material.onBeforeCompile = shader => {
    if (texture) shader.uniforms.finishMap = { value: texture };
    shader.vertexShader = `varying vec3 vFinishPosition;\n${shader.vertexShader}`.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      vec4 finishPosition = vec4(transformed, 1.0);
      #ifdef USE_BATCHING
        finishPosition = batchingMatrix * finishPosition;
      #endif
      #ifdef USE_INSTANCING
        finishPosition = instanceMatrix * finishPosition;
      #endif
      vFinishPosition = (modelMatrix * finishPosition).xyz;`,
    );
    const detail = kind === "water" ? `
      float finishWave = sin(p.x * 4.3 + p.z * 2.7 + sin(p.z * 1.9)) * .6
        + sin(p.z * 6.1 - p.x * 3.2 + sin(p.x * .8)) * .4;
      diffuseColor.rgb *= 0.99 + 0.01 * finishWave * detailFade;
      float finishHeight = finishWave * 0.0025 * detailFade;
    ` : kind === "wood" ? `
      float grain = sin(uv.x * 80.0 + sin(uv.y * 3.0) * 3.0);
      diffuseColor.rgb *= 0.94 + 0.06 * grain * detailFade;
    ` : kind === "stone" ? `
      vec2 tile = uv / vec2(1.2, 0.6);
      vec2 edge = min(fract(tile), 1.0 - fract(tile));
      vec2 aa = max(fwidth(tile), vec2(0.001));
      vec2 joint = 1.0 - smoothstep(vec2(0.003), vec2(0.003) + aa, edge);
      float jointFade = 1.0 - smoothstep(0.025, 0.12, max(aa.x, aa.y));
      float vein = sin(uv.x * 21.0 + sin(uv.y * 2.0) * 2.0);
      diffuseColor.rgb *= 0.97 + 0.025 * vein * detailFade;
      diffuseColor.rgb *= 1.0 - 0.13 * max(joint.x, joint.y) * jointFade;
    ` : `
      float grain = finishNoise(p * 74.0);
      float mineral = finishNoise(p * 2.8) * .6 + finishNoise(p * 9.0) * .4;
      diffuseColor.rgb *= .965 + .055 * mineral + (grain - .5) * .035 * detailFade;
      float finishHeight = grain * .0012 * detailFade;
    `;
    const mappedDetail = texture ? `
      vec2 finishScale = ${kind === "wood" ? "vec2(1.2, 2.4)" : "vec2(1.8)"};
      vec3 finishWeights = pow(surfaceAxis, vec3(6.0));
      finishWeights /= max(dot(finishWeights, vec3(1.0)), .0001);
      vec3 finishTexel = texture2D(finishMap, p.zy / finishScale).rgb * finishWeights.x
        + texture2D(finishMap, p.xz / finishScale).rgb * finishWeights.y
        + texture2D(finishMap, p.xy / finishScale).rgb * finishWeights.z;
      diffuseColor.rgb *= clamp(finishTexel / ${kind === "wood" ? "vec3(0.29, 0.162, 0.07)" : "vec3(0.62, 0.51, 0.36)"}, vec3(0.65), vec3(1.3));
      float finishHeight = dot(finishTexel, vec3(.2126,.7152,.0722)) * .004 * detailFade;
    ` : "";
    shader.fragmentShader = `
      float finishHash(vec3 p) {
        p = fract(p * .1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float finishNoise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(mix(finishHash(i), finishHash(i+vec3(1,0,0)), f.x),
          mix(finishHash(i+vec3(0,1,0)), finishHash(i+vec3(1,1,0)), f.x), f.y),
          mix(mix(finishHash(i+vec3(0,0,1)), finishHash(i+vec3(1,0,1)), f.x),
          mix(finishHash(i+vec3(0,1,1)), finishHash(i+vec3(1,1,1)), f.x), f.y), f.z);
      }
      varying vec3 vFinishPosition;\n${texture ? "uniform sampler2D finishMap;" : ""}\n${shader.fragmentShader}`.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      vec3 p = vFinishPosition;
      vec3 surfaceAxis = abs(normalize(cross(dFdx(p), dFdy(p))));
      vec2 uv = surfaceAxis.y > 0.65 ? p.xz : (surfaceAxis.x > surfaceAxis.z ? p.zy : p.xy);
      float footprint = max(length(dFdx(uv)), length(dFdy(uv)));
      float detailFade = 1.0 - smoothstep(0.015, 0.13, footprint);
      ${detail}
      ${mappedDetail}`,
    );
    if (texture) {
      // Grain changes reflections as well as colour, without making stone glossy.
      shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        float finishLuma = dot(finishTexel, vec3(.2126, .7152, .0722));
        roughnessFactor = clamp(roughnessFactor + (finishLuma - .4) * .16 * detailFade, .38, .96);
      `);
    }
    if (kind === "water" || kind === "plaster" || texture) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        vec3 dx = dFdx(-vViewPosition);
        vec3 dy = dFdy(-vViewPosition);
        vec3 rx = cross(dy, normal);
        vec3 ry = cross(normal, dx);
        float determinant = dot(dx, rx);
        if (abs(determinant) > 0.00000001) {
          normal = normalize(abs(determinant) * normal - sign(determinant) *
            (dFdx(finishHeight) * rx + dFdy(finishHeight) * ry));
        }
      `);
    }
  };
  material.needsUpdate = true;
  return material;
}

// Fresnel transparency: clear face-on, more reflective at grazing angles.
// Uses the existing glazing geometry and sky environment on every elevation.
export function architecturalGlass(material: MeshStandardMaterial) {
  material.customProgramCacheKey = () => "altarys-glass-fresnel-1";
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float glassFacing = abs(dot(normalize(normal), normalize(vViewPosition)));
      float glassEdge = pow(1.0 - clamp(glassFacing, 0.0, 1.0), 4.0);
      diffuseColor.a = mix(diffuseColor.a, max(diffuseColor.a, .78), glassEdge);
      #include <opaque_fragment>
    `);
  };
  material.needsUpdate = true;
  return material;
}
