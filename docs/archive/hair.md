# Archivado: pelo (`layers.hair`) — FRACASO

Este aspecto se archiva **documentado como un fracaso**, no como un éxito. Se conserva el código
para no perder el trabajo, pero **no se renderiza, no se puede elegir y no se reactiva**.

## Qué se intentó

Capa `hair` (`Character.layers.hair`, tipo `HairLayer`, `variant` `short`/`long`) sobre la malla
que `wearHead()` añade al rig, **sin tocar la cabeza**, mismo lenguaje de luz, **sin malla, sin
visemas**. Selector `Pelo: ninguno / corto / largo`, panel «Pelo · ajustes», persistencia en
`layers.hair`, `HAIR_TUNING_RANGES`, diagnóstico `all/guides/daughters/contorno`, store
`hairTuning`. La intención declarada era trazos finos que no tapan cara, mandíbula, labios ni
tracto vocal, baratos por personaje.

## Qué se logró técnicamente (pero no convenció)

Modelo **guías + hijas**: 30–70 guías según `density` (70 con `guideCount` 70 y densidad 1)
definen caída/onda; 600–3000 hijas con raíz repartida por quads del cuero cabelludo heredan forma
de 3 guías más cercanas (pesos por distancia inversa) + onda, largo, brillo. `clump` 0,3–0,6;
`spread` 0,6–1,8 cm con mínimo 0,6 medido con hash espacial; si no caben, se entregan menos
hijas antes que acercarlas. Un solo `LineSegments`/personaje, buffers reservados 70+3000;
`density`/`guideCount`/diagnóstico solo cambian alphas/`drawRange`. 8 puntos/hebra reconstruidos
por frame desde vértices skinneados + rotación de `head`; ondas 0,5–1,5 cm; ±12 % largo; fade a 0
en último 20 %; colisión con torso/cuello/brazos en guías vía delta + cuaternión inverso;
`frontLimit(y)` + `backBias` prohíben trazos por delante de cara/mandíbula/cuello. Raíces de la
malla (`y` 78..94, `|atan2(z,x-5,4)| ≥ 0,75`, `frontLimit`, tono atenuado scalp); raíces reposo
validadas con los 3 presets (211/228/187 vértices scalp, 182/198/159 quads; 885/941/836 hijas con
densidad 0,5; 0 NaN, 0 cruces). Mezcla aditiva, alpha hebra 0,14, degradado `#cdb98a`→`#fff0c8`
±35 % seed, contorno 18 pts Catmull-Rom `#f3e2b8` 0,7, núcleo `uBodyAlpha` 0,03, color base
`#e6cf9a`, `mulberry32(seed + 7*hash(id) + 17)`. Ajustes default (`HAIR_TUNING_DEFAULTS`):
densidad 0,5; largo 0,5; sweep 0; strandAlpha 0,14; contourAlpha 0,7; bodyAlpha 0,03; sway 1;
spread 1; clump 0,5; guideCount 70.

Coste medido (sintético, sin GPU, Bun 1.2.16, rig `female`, 20×100 frames, mediana; repo
`docs/architecture.md` §"Coste medido del pelo" en el snapshot previo): creación ~0,5 s/personaje;
**3,8 ms/frame** densidad 0; **5,7 ms** 0,5; **5,6 ms** 1; ~7,6–11,4 ms/frame con 2 personajes.
El modelo anterior (40–90 mechones × 8–40 hebras, 0,38–0,87 ms) **"se veía como bloques
opacos"** — de ahí el cambio a guías+hijas.

## Por qué se declara FRACASO

Según el propio proyecto y la decisión del usuario:

- **No se probó visualmente en navegador ni con voz**; no se puede afirmar que no titile a cámara
  por defecto. (`fwidth` 1 px; alternativa prevista `LineSegments2` / quads orientados a cámara
  1–1,5 px, no implementada.)
- **Riesgo de penetración** en gestos extremos (hombros/cuello) pese a colisión, no verificado.
- **No se garantiza lip-sync despejado en movimiento**; la cabeza manda, pero no se probó.
- **No se aplicó prepass de profundidad opcional para el pelo.**
- **Coste alto**: 3,8–5,7 ms/frame/personaje solo CPU, buffers grandes, complejidad de
  guías+hijas, recursos por frame; y el modelo previo se veía como bloques opacos.
- **La cabeza anatómica de CHIMERA ya se ve mejor sin pelo.** La decisión final: **archivar**.

Comentario: Prácticamente imposible de modelar, parches sin cabello arriba. Una imagen muy bizarra, la verdad. Totalmente pochisimo, así que estoy investigando todos los 149 forks que hay actualmente 04 dec 2026 para encontrar el cabello perfecto.

## Decisión

Se **archiva**: no se renderiza, no se puede elegir, se quita `layers.hair`, `HairLayer`,
`HAIR_VARIANTS`, `hairTuning`, `HAIR_TUNING_RANGES`, `updateHair`/`tuneHair`/`tuneHairColor`/
`resetHairStyle`/`cycleHairDebug`, `HairDebugView`. `validateScene` **ignora y elimina**
`layers.hair`. Código conservado en `archive/layers/hair.ts`, `archive/layers/hairTuning.ts`,
`archive/layers/common.ts`, snapshots `archive/layers/SceneApp.before-archive.snapshot.tsx` /
`archive/layers/scene.before-archive.snapshot.ts`. No se toca `chimera/`.

## Cómo volver (con cautela, sabiendo que fue fracaso)

Reañadir `layers.hair` + validación, remontar `createHairLayer`, `p.hair.update`, `syncLayers`,
store `hairTuning`, diagnóstico; revertir el commit de archivado. Antes, **probar en navegador con
voz y gestos**, medir coste y verificar 0 cruces/fantasmas; no dar por bueno sin evidencia.
Confirmar `bun run build`. No se toca `chimera/`.
