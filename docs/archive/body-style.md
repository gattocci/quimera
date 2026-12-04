# Archivado: cuerpo visual / `bodyStyle`

## Qué era

`bodyStyle` era la **presentación visual del cuerpo** en escena (NO el preset de voz):

```ts
type BodyStyle = "vocal" | "head-only" | "anatomic" | "ethereal" | "mesh";
```

- **`vocal`** (aprobado por defecto): cuerpo base *fantasma* en el azul de CHIMERA. Silueta fina
  sin relleno + **línea media del torso** (eje z lateral del rig en reposo, acotada por la
  profundidad x) con **acento rosa/rojo en el pecho** + pocas **curvas verticales de contorno**
  (perpendiculares a x y z) ancladas a coordenadas de reposo para que no se deslicen con los
  gestos. Sin malla, sin anillos horizontales, sin relleno. Cortado en `y ≈ 64..70 cm` para que
  la cara y el lip-sync queden limpios; piel facial sobre la misma malla por encima de
  `y ≈ 67 cm`. Líneas medidas en **píxeles de pantalla** (`fwidth`) para grosor fino con cualquier
  zoom. Cara trasera muy tenue (`uBack`) para profundidad.
- **`head-only`**: sin cuerpo, solo la cabeza anatómica.
- **`anatomic` / `ethereal` / `mesh`**: legacy; `validateScene()` los normalizaba a `vocal`.

## Lo que NO es

`Character.body` (`BodyPreset`, `BodyName = "male" | "female" | "child"`) es el **preset de
VOZ / rig de CHIMERA** (`PRESETS`, `VoiceModel`, `speakText(body…)`, `defaultF0`, tono, tracto
vocal). **No se archiva ni se quita.** "body" archivado aquí = **`bodyStyle`**, nunca
`body: "male" | "female" | "child"`.

## Decisión

`bodyStyle`, `stageBodyStyle` y los campos `@deprecated` se **archivan**: no se renderizan, no se
ofrecen en la UI, no se pueden elegir, `BodyStyle` se elimina del esquema. `scene.ts`
(`validateScene`) acepta JSON antiguo pero **ignora y elimina** `bodyStyle`, `stageBodyStyle` y
`layers`. El rig de cuerpo sigue montado internamente porque `wearHead()` lo exige, pero
`view.group.visible = false`: **solo se dibuja la cabeza anatómica de CHIMERA**.

A cambio, **la cabeza expone todos sus estilos**: `HEAD_LOOKS` (`classic`, `skinned`, `vocal`,
`outside`); ver `src/RigScene.tsx` (`HEAD_LOOK_NAMES`).

## El estilo SÍ fue bien conseguido — documentación para recrearlo

Aunque se archiva, el `bodyStyle: "vocal"` estuvo bien resuelto. Para volver a este mismo cuerpo,
recrear con estos parámetros (extraídos de la implementación archivada):

### Capa base

- Base `RigView` sobre el body rig de CHIMERA (`body.rig.bin`, presets `male`/`female`/`child`);
  `renderer.outputColorSpace = LinearSRGBColorSpace`. `view.group.visible = true`, `showBones=false`.
- Conversión **sRGB manual** en el shader (`mix(c*12.92, 1.055*pow(c,1/2.4)-0.055, step(0.0031308,c))`).
- Cortes medidos sobre **`aRest`** (posición de reposo del rig, orden de esquinas `[0,1,2,0,2,3]`
  sobre `rig.quads`), no sobre `position`. Ejes: `x` delantero-posterior, `y` vertical, `z` lateral;
  línea media `z = 0`; torso `|x| < uTorsoDepth`; `aRest` se añade como `BufferAttribute`.

### Uniforms (`createVocalBodyMaterial`, `uBack` 0 frontal / 1 trasera)

```
uLine      = (0.06, 0.36, 0.68)   // azul de línea CHIMERA_LOOK
uEdge      = (0.03, 0.20, 0.45)   // borde
uWarm      = (0.90, 0.22, 0.34)   // acento rosa/rojo en el pecho
uAlpha     = 0.70
uFadeBottom= -90 ; uFadeTop = -45   // desvanecer pies
uHeadCutBottom = 64 ; uHeadCutTop = 70   // corte de cabeza
uStepX     = 18 ; uStepZ = 26       // cm entre cortes perpendiculares a x / z
uPx        = 1.4                    // grosor de línea en píxeles
uTorsoDepth= 13                     // semiprofundidad del torso; fuera se apaga la línea media
uClothMask = 0                      // (solo existía para la ropa, también archivada)
```
- `transparent: true`, `depthWrite:false`, `side: FrontSide` (frontal) / `BackSide` (trasera),
  cara trasera `*0.35`. `discard` si `alpha < 0.008`.
- `frontMesh = view.group.children[1]`, `backMesh = view.group.children[0]`.
- `uClothMask` bajaba el alpha bajo la prenda (`outfitCoverage`); con la ropa archivada va a 0.

### Estructura del shader

- Silueta: `outline = 1 - smoothstep(0.07,0.24,facing)`, `halo = pow(1-facing,2.6)`.
- Línea media `z=0` con `wMid`, acotada `1 - smoothstep(uTorsoDepth-2, uTorsoDepth, |x|)`.
- Cortes verticales `slice(c,step)` con AA por `fwidth`, `notMid` para no duplicar la línea media.
- Acento pecho `chest = smoothstep(18,38,y)*(1-smoothstep(48,64,y))`, `midColor=mix(uLine,uWarm,chest)`.
- `a = max(max(wMid,wCut), wOut)`; `alpha = uAlpha*fade*headCut*a*bare*(uBack>0.5?0.35:1)`.
- `fade = smoothstep(uFadeBottom,uFadeTop,y)`; `headCut = 1 - smoothstep(uHeadCutBottom,uHeadCutTop,y)`.

## Código fuente archivado (snapshot)

- `archive/body-style-vocal/RigScene.vocal-body.snapshot.tsx` — `RigScene.tsx` completo **antes**
  de archivar, con `VOCAL_VERT`, `VOCAL_FRAG`, `createVocalBodyMaterial`, `addRestAttribute`,
  `applyBodyStyle`, `syncLayers`, `syncLayerVisibility`, `bodyStyle`, `uClothMask`.
- `archive/body-style-vocal/scene.before-archive.snapshot.ts` — `scene.ts` antes, con `BodyStyle`,
  `BODY_STYLES`, `LEGACY_BODY_STYLES`, `normalizeBodyStyle`, `bodyStyle`, `stageBodyStyle`.
- La ropa que iba encima está archivada aparte: ver [`outfit.md`](./outfit.md) y `archive/layers/`.
- `CLOTH_REGION_GLSL`, `outfitCoverage`, `CLOTH_*`, `uClothMask` (en `archive/layers/common.ts`).

## Cómo volver (si alguna vez se quisiera)

1. `git checkout` de los snapshots de `archive/body-style-vocal/` (o revertir el commit de archivado).
2. Reañadir `bodyStyle`/`stageBodyStyle` a `scene.ts` + `validateScene`, `BodyStyle`.
3. Reañadir `applyBodyStyle`, `VOCAL_VERT`/`VOCAL_FRAG`, `createVocalBodyMaterial`, `addRestAttribute`,
   `CLOTH_REGION_GLSL`, `uClothMask`, y poner `view.group.visible = true`.
4. Reañadir el control en `SceneApp`. Confirmar que la cabeza y el lip-sync no se tapan y que el
   build (`bun run build`) pasa. No se toca `chimera/`.
