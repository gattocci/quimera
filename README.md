# Quimera

Experimento compañero para construir escenas y personajes alrededor de CHIMERA. CHIMERA conserva
el motor de voz y su cabeza completa, incluido el tracto vocal animado y el lip-sync. Este proyecto
añade el escenario, el body rig posable y la orquestación de escenas.

El prototipo actual incluye:
- **Estética actual**: **solo la cabeza anatómica limpia de CHIMERA**. El estilo de cabeza se elige
  entre **todos** los `HEAD_LOOKS` disponibles (`classic`, `skinned`, `vocal`, `outside`); el
  aprobado por defecto es `vocal` (lip-sync desde los articuladores del motor, no visemas). El
  **cuerpo visual / `bodyStyle`**, la **ropa** y el **pelo** fueron **ARCHIVADOS**: no se renderizan
  ni se pueden elegir. `body` (`male`/`female`/`child`) sigue siendo el **preset de voz/rig**, no
  estilo visual. Ver [`docs/archive/`](docs/archive/) y `archive/`.
- **Estudio Creativo interactivo**: creador de personajes (voz, tono f0, dialecto, posición X,
  color, **estilo de cabeza** con todos los `HEAD_LOOKS`) y editor de diálogo en tiempo real.
- **Sentimientos y posturas**: réplicas con intención corporal (*curioso, enfático, pensativo, acuerdo, atento, relajado, gesticulando*).
- **Cámara 3D libre**: órbita 360°, zoom hacia los órganos vocales y recentrado automático.
- **Atmósferas escénicas**: modos de iluminación (*Vacío, Rejilla, Foco cenital*).
- **Formato de escena serializable**: importación y exportación instantánea en JSON.
No cambia pronunciación, planificación, articulación ni síntesis.

## Empezar

Requisitos: Git con soporte para submódulos, Bun, Rust con `wasm32-unknown-unknown` y una ventana
con WebGL habilitado.

```sh
git clone --recurse-submodules <URL-DE-ESTE-REPO> quimera
cd quimera
bun install
bun run dev
```

Si ya clonaste el repo sin traer el submódulo:

```sh
git submodule update --init --recursive
```

Abre la URL que imprime Vite y pulsa **Hablar** (modo Libre) o **Reproducir escena** (modo Escena)
para iniciar el audio. El prototipo muestra la cabeza 3D original de CHIMERA con la cara limpia (sin cuerpo, sin ropa,
sin pelo; elige el estilo de cabeza entre todos los disponibles).

## Estructura

- `chimera/`: CHIMERA fork submodule, pinned at `332c3f7a2f680f43ab4441bfcad4bea504ca4a8f` (PR #81 head, new build); includes Spanish front end with Dialect support (seseo, rioplatense, castellano), body rig API and `HEAD_LOOKS`.
- `src/`: la escena y el cuerpo de Quimera.
- `docs/architecture.md`: límites del proyecto, decisiones y trabajo futuro.
- `docs/archive/` + `archive/`: funcionalidades archivadas (cuerpo/`bodyStyle`, ropa, pelo) con
  documentación, parámetros y código para recuperarlas.
- `AGENTS.md`: reglas para agentes que trabajen aquí y procedimiento completo para actualizar
  CHIMERA.

## Actualizar CHIMERA

No actualices el submódulo automáticamente al abrir o construir el proyecto. Revisa el cambio
primero y sigue [`AGENTS.md`](AGENTS.md), sección **Actualizar el submódulo CHIMERA**. El commit del
submódulo, registrado en el repositorio padre, es la versión con la que esta escena se desarrolló.

## Licencias

El código de CHIMERA mantiene su licencia MIT y sus avisos de terceros. Los modelos, texturas,
ropa, música y demás assets que se añadan a Quimera deben tener una licencia compatible documentada
junto al asset. No copiar aquí audio de terceros ni assets sin permiso.