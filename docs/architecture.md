# Arquitectura y alcance

## Intención

Quimera es una escena de personajes construida alrededor de CHIMERA, no un sintetizador nuevo.
CHIMERA conserva íntegra la voz y la cabeza que representa físicamente su producción:

- pronunciación, front ends de idioma, prosodia y planificación;
- estado articulatorio, geometría del tracto y telemetría;
- síntesis de audio y sincronización del movimiento de labios;
- la cabeza 3D de CHIMERA, con su lengua, dientes, labios, mandíbula y tracto.

Quimera los consume. No deriva, sustituye ni modifica esos elementos para ajustarlos a cuerpos o
escenas. La cabeza puede servir de ancla visual para cuerpos diferentes; cada nuevo diseño de
cuerpo/ropa/estilo vive fuera del submódulo. Solo en el futuro se podría proponer a upstream una
API reutilizable para la cabeza, preservando la misma anatomía y su lectura de articuladores.

## Lo que añade este repo

- una puesta en escena con uno o más personajes;
- el body rig de CHIMERA (`src/rig/`) que **monta** la cabeza (`wearHead()`); Quimera lo monta, no
  lo reimplementa; el cuerpo **no se dibuja** (`bodyStyle`/ropa/pelo archivados, ver
  [`docs/archive/`](./archive/));
- acciones corporales sencillas: respirar, cambiar el peso, mirar al interlocutor, asentir, hacer
  un gesto, entrar o salir;
- texto asignado a personajes y eventos de escena sincronizados con la voz (`src/scene.ts`);
- assets con licencias y atribuciones mantenidas por el proyecto compañero.

La expresión debe venir sobre todo de la escena: turnos, pausas, miradas, composición, música y
gestos discretos. No hace falta un esqueleto facial complejo para cada personaje. En NPCs de fondo
se puede simplificar el cuerpo y espaciar sus reacciones, pero el personaje que habla usa la cabeza
completa de CHIMERA.

## Estado actual (estudio de escenas, cuerpos y diálogo)

El prototipo incluye:

- **Estética actual** (`src/SceneApp.tsx`, `src/RigScene.tsx`): **solo la cabeza anatómica de
  CHIMERA**. El estilo de cabeza se elige entre **todos** los `HEAD_LOOKS` disponibles
  (`HEAD_LOOK_NAMES`): `classic`, `skinned`, `vocal`, `outside`. El aprobado por defecto es
  `vocal` (corte nítido, pocos elementos brillantes, mucho negro; lip-sync desde los articuladores
  del motor, no visemas). La piel de la cabeza vive en la misma malla sobre el cuello (`y≈67 cm`).
  El rig de cuerpo sigue montado porque `wearHead()` lo exige, pero `view.group.visible=false`.
  **`bodyStyle`, ropa y pelo fueron ARCHIVADOS** (no se renderizan ni se pueden elegir): ver
  [`docs/archive/`](./archive/) y `archive/`.
- **Cuerpo de voz** (`Character.body`, NO estilo visual): preset de CHIMERA `male`/`female`/`child`
  (`BodyPreset`, `BodyName`, `PRESETS`, `VoiceModel`, `defaultF0`, tono, tracto). **Sigue vigente.**
  No confundir con `bodyStyle` archivado.
- **Estudio Creativo integrado** (`src/SceneApp.tsx`):
  - *Editor de personajes*: nombre, cuerpo de voz (`female`, `male`, `child`), tono base $f_0$,
    dialecto, posición X, color de acento. **Sin ropa, sin pelo, sin estilo de cuerpo.** Selector
    de **estilo de cabeza** con todos los `HEAD_LOOKS`.
  - *Editor de guiones y sentimientos*: agregar, editar, reordenar y eliminar líneas y pausas;
    actitudes por réplica (*curioso, enfático, pensativo, acuerdo, atento, relajado, gesticulando*).
- **Atmósferas escénicas**: *Vacío*, *Rejilla*, *Foco*.
- **Cámara interactiva** (`OrbitControls`): rotación 360°, zoom, recentrado.
- **Dialectos y síntesis**: español (neutro, rioplatense, castellano) + inglés + turco (+ CHIMERA).
- **Formato y serialización**: JSON estándar; `validateScene` **ignora y elimina** `bodyStyle`,
  `stageBodyStyle`, `layers` legacy.

## Archivado (no se renderiza ni se puede elegir)

Funcionalidades retiradas, conservadas con documentación y código en `archive/` + `docs/archive/`:

- **Cuerpo / `bodyStyle`** (`vocal`, `head-only`, `anatomic`, `ethereal`, `mesh`): archivado. El
  estilo `vocal`, sin embargo, **sí fue bien conseguido** y se documenta para recrearlo. Ver
  [`docs/archive/body-style.md`](./archive/body-style.md). (`body` de voz NO se archiva.)
- **Ropa** (`layers.outfit`, remera + pantalón vidrio, `outfit.ts` + `outfitTuning.ts`): archivada
  y documentada. Ver [`docs/archive/outfit.md`](./archive/outfit.md).
- **Pelo** (`layers.hair`, guías + hijas, `hair.ts` + `hairTuning.ts`): archivado y documentado
  **como un fracaso**. Ver [`docs/archive/hair.md`](./archive/hair.md).

El código fuente no se borra (`archive/`); no se modifica `chimera/`. Cabeza manda: nada tapa la
cara ni la boca; el lip-sync es resultado de los articuladores de CHIMERA. Ver
[`docs/archive/README.md`](./archive/README.md).


## Dependencia fijada

`chimera/` es el fork de CHIMERA incorporado como Git submodule. El padre guarda un gitlink a un
SHA específico; dos clones del mismo commit de Quimera obtienen la misma versión de CHIMERA. El pin
actual (`332c3f7a2f680f43ab4441bfcad4bea504ca4a8f`, PR #81 head, nueva build sobre
`upstream/main` `bd269c5`; PR #81 aún no integrado en `main`) incluye el soporte de español con
dialectos (seseo, rioplatense, castellano) y la API de body rig (`src/rig/`), además de
`HEAD_LOOKS`. Al actualizar, confirma primero que español y la API
de la cabeza siguen presentes. No apuntes a `main` como dependencia sin fijar un commit y revisar el
cambio. La inicialización, actualización normal, prueba de PR y resolución de conflictos están en
[`../AGENTS.md`](../AGENTS.md).

El submódulo permite consumir hoy el código de UI que aún no se publica como biblioteca. La
integración usa módulos internos de CHIMERA, así que puede requerir ajustes cuando cambie upstream.
Ese acoplamiento está aceptado para el prototipo y debe quedar detrás de la capa de escena de
Quimera. No proliferar imports del submódulo por todos los componentes; el punto de entrada del rig
es `src/RigScene.tsx` y el de la escena es `src/scene.ts`.

## Reloj y movimiento

El motor conoce articuladores durante la voz. La cabeza de CHIMERA representa ese estado a su ritmo
de render. El cuerpo no necesita reproducir todos esos valores: respira suavemente mientras habla,
realiza un asentimiento en una marca de tiempo o dirige la mirada cuando cambia el turno.

Las órdenes de cuerpo deben estar en tiempo de escena o relativas a una línea: por ejemplo,
`personaje-2 mira-a personaje-1 al empezar la frase` o `personaje-1 asiente 0,4 s después`. No
calcular la duración de la voz a partir del número de caracteres. Para una reproducción exacta, usar
los tiempos de la voz/planner o el reloj de reproducción de CHIMERA.

Mantener los tipos de CHIMERA detrás de un adaptador cuando se pueda. Así se evita que el esquema de
escena quede atado a detalles de telemetría que solo necesita la cabeza.

## Opciones siguientes

1. Añadir un segundo personaje a la escena y coordinar los turnos de habla.
2. Añadir acciones de personaje con marca de tiempo: `nod`, `look-at`, `enter`, `exit`.
3. Permitir cargar una `Scene` externa (JSON) desde el panel de controles.
4. Añadir modelos GLB/animaciones de Blender solo si el body rig de CHIMERA no basta;
   comprobar la licencia de cada modelo, textura, ropa y clip.
5. Medir coste con varios personajes antes de plantear muchas voces simultáneas; una cabeza 3D por
   voz también consume contextos WebGL y telemetría.
6. Si el uso real demuestra acoplamiento excesivo, proponer upstream una extracción del componente
   de cabeza sin cambiar su anatomía vocal. La extracción no debe mover escenas, cuerpos o ropa a
   CHIMERA.

## Una escena no altera el habla

Los idiomas y el texto siguen entrando a CHIMERA por su API existente. El código de escena elige
qué personaje habla y cuándo; no sustituye ni transforma la transcripción fonética. El lip-sync de
la cabeza continúa siendo el resultado de los articuladores de CHIMERA, no una animación calculada
por Quimera.

## Referencias

- [CHIMERA upstream](https://github.com/jamesondh/chimera-vocal-synth): motor, cabeza y evolución
  del contrato público.
- [PR #81](https://github.com/jamesondh/chimera-vocal-synth/pull/81): Spanish front end (pin actual
  de Quimera: `332c3f7a2f680f43ab4441bfcad4bea504ca4a8f`, nueva build).
- [Moppet Choir](https://github.com/jessenaiman/moppets): ejemplo de proyecto compañero que fija
  CHIMERA como submódulo y agrega sus propios personajes, escena y clips de gesto.
- [Cargo: dependencias Git fijadas](https://doc.rust-lang.org/cargo/reference/specifying-dependencies.html):
  referencia si una parte Rust necesita usar el crate del motor directamente.
- [Git: submódulos](https://git-scm.com/book/en/v2/Git-Tools-Submodules): inicialización y modelo de
  versión fijada por commit.
- [Three.js GLTFLoader](https://threejs.org/docs/#examples/en/loaders/GLTFLoader) y
  [Blender glTF](https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html):
  opciones futuras para cuerpos modelados adicionales, no requisito para el hito actual.
