# Archivado: ropa (`layers.outfit`)

## Qué era

Capa `outfit` sobre el cuerpo base (`Character.layers.outfit`, tipo `OutfitLayer`), dibujada sobre
la **misma malla del rig** que sigue `body.turn` y los gestos sin buffers propios; recorte medido
en coordenadas de reposo (`aRest`). Única `variant: "tee-pants"` (remera de manga corta + pantalón
largo). Selector en UI `Ropa: ninguna / remera + pantalón`, panel plegable «Vidrio · ajustes»,
persistencia en `layers.outfit`, validación en `validateScene`, `OUTFIT_TUNING_RANGES`.

### Estilo logrado (documentado)

Mismo lenguaje de luz que cuerpo y cabeza: líneas finas translúcidas de grosor constante en
píxeles (`fwidth`), **vidrio tenue**, sin plástico. Porque un relleno translúcido sobre negro se
leía como gris plano, el vidrio gana profundidad con un **revés `BackSide` transparente**, sin
`depthWrite`, `renderOrder` -8, solo silueta/bordes/curvas/costuras (`uBackAlpha` 0,25 + susurro
de relleno 0,05), un **prepass** (`colorWrite:false`, `depthWrite:true`, `polygonOffset` 1/1,
`renderOrder` -7, `transparent:true` a propósito porque Three.js dibuja primero opaco y luego
transparente) que oculta el cuerpo, y el **vidrio visible `FrontSide`** (sin `depthWrite`,
`depthFunc: LessEqual`, `renderOrder` 1). Mate opaco opcional `material: "solid"` (`renderOrder`
-5). Conversión a sRGB manual (`layerEncode`). `detail` (0..1) controla curvas, costuras y
pliegues; `seed` fija su fase; `uClothMask` atenúa el cuerpo bajo la tela para no duplicar líneas.

**Ajustes (defaults, `OUTFIT_TUNING_DEFAULTS`):** `fill` 0,10; `edgeGain` 1,6; `lineAlpha` 0,35;
`backAlpha` 0,25; `offset` 1,1 cm; `uSolid` 0; `uEdgeAlpha` 0,85; `uOffset` 1,1; `detail` 0,5;
remera `#aeb9c3`; pantalón `#66737f`; bordes `#d0d8df`; halo azul 30 % del azul de línea; bordes
horizontales solo de prenda (cuello, puños, dobladillos, tobillo), curvas con sección, nunca
rectas; `CLOTH_REGION_GLSL` con `CLOTH_NECK_Y=61`, `CLOTH_HIP_Y=14`, `CLOTH_WAIST_Y=34`,
`CLOTH_ANKLE_Y=-68`, `CLOTH_SLEEVE_Z=30`, `CLOTH_TORSO_Z=17`, `CLOTH_FEATHER=1.6`; entre
`y=14..34` remera/pantalón se solapan y se descartan pases visibles del pantalón donde la remera
cubre (su prepass sigue); cobertura ampliada solo en la capa; guard de cuello `62..65`; recorte
anclado a `aRest` (`x` delantero, `y` vertical, `z` lateral); cintura sin anillo; puño anillo
cerrado `|z|=30`.

## Decisión

Se **archiva**: no se renderiza, no se puede elegir, se quita `layers.outfit`, `OutfitLayer`,
`OUTFIT_VARIANTS`, `outfitTuning`, `OUTFIT_TUNING_RANGES`, `updateOutfit`/`tuneOutfit`/
`resetCloth`, `uClothMask`. `validateScene` **ignora y elimina** `layers.outfit`. Código conservado
en `archive/layers/outfit.ts`, `archive/layers/outfitTuning.ts`, `archive/layers/common.ts`,
snapshots `archive/layers/SceneApp.before-archive.snapshot.tsx` /
`archive/layers/scene.before-archive.snapshot.ts`, y `archive/body-style-vocal/` para el cuerpo.

## Cómo volver

Reañadir `layers.outfit` + validación, remontar `createOutfitLayer`, `syncLayers`, `uClothMask`,
el store `outfitTuning`, y restaurar el control; revertir el commit de archivado. No se toca
`chimera/`. Confirmar `bun run build`.
