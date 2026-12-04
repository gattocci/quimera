# CHIMERA CLI Reference Manual

`chimera` is the command-line interface for headless rendering, acoustic diagnostics, calibration, and speech verification built directly on the Rust physical-modeling engine.

```bash
cargo run --release -p chimera-cli -- <command> [args] [--float]
# or via compiled binary:
chimera <command> [args] [--float]
```

All commands output audio at **48,000 Hz**. By default, WAV outputs are 16-bit PCM; pass `--float` for 32-bit floating-point WAV files.

---

## 1. Subcommands Overview

| Subcommand | Description | Example |
|---|---|---|
| `render notes` | Synthesizes a vocal score from a melody JSON file | `chimera render notes melody.json out/lead female --tele voice.tele` |
| `render text` | Synthesizes English or Ukrainian text through G2P | `chimera render text out/spoken "Привіт, як справи?" female` |
| `render speech` | Synthesizes explicit IPA segments | `chimera render speech out/ipa "h ɛ l ˈ oʊ"` |
| `render song` | Renders built-in demo songs | `chimera render song out/songs male` |
| `render beatbox` | Synthesizes beatbox patterns through the physical vocal tract | `chimera render beatbox out/bb "Boots and cats" male 120 4` |
| `render creature` | Synthesizes non-human creature vocal tracts | `chimera render creature songbird out/creature` |
| `render vowels` | Formant measurement step for all calibrated vowels | `chimera render vowels female out/vowels` |
| `phonetics` | Inspects G2P transcription, syllabification, and IPA breakdown | `chimera phonetics "До-ма так о-ху-єн-но" female` |
| `diagnose` | Runs acoustic diagnostics (formants, nasality, bandwidths) | `chimera diagnose out/diag` |
| `compare csd` | Acoustic distance benchmark against real CSD recordings | `chimera compare csd csd/ out/scores --body female` |
| `compare tsp` | Phone-by-phone benchmark against 23 real speakers | `chimera compare tsp tsp/ out/tsp --jobs 8` |
| `calibrate vowels` | Nelder–Mead optimization of vocal tract postures | `chimera calibrate vowels female --out vowels.json` |
| `calibrate consonants` | Optimizes consonant target postures | `chimera calibrate consonants` |

---

## 2. Command Details

### 2.1 `render notes`

Synthesizes a musical vocal melody file into audio, with optional synchronized facial articulation frames and binary 3D telemetry.

```bash
chimera render notes <in.json> <out> [male|female|child] [--artic tracks.json] [--tele voice.tele]
```

#### Arguments & Flags:
- `<in.json>`: Path to the melody JSON score (see schema below).
- `<out>`: Output WAV stem name (e.g. `out/lead` writes `out/lead.wav`).
- `[male|female|child]`: Vocal tract body model preset. If omitted, `chimera` resolves the `"body"` field specified inside `in.json` (defaults to `"male"` if unspecified).
- `--artic <tracks.json>`: Writes 100 Hz articulator trajectories over time for animating 2D/3D faces in exact sync.
- `--tele <voice.tele>`: Writes 100 Hz binary telemetry frames capturing airway cross-sections, pressures, flows, glottal volume velocity, and RMS levels.

#### Melody JSON Schema (`in.json`):
```json
{
  "bpm": 87.5,
  "t0": 0.3,
  "vibrato": 35.0,
  "body": "female",
  "notes": [
    [57.0, 1.0, 10.5, -1.5, 54.0],
    [60.0, 0.5, 9.0],
    [0.0, 0.5]
  ],
  "lyrics": "До-ма так о-ху-єн-но нам"
}
```

- **`bpm`** *(number, required)*: Tempo in beats per minute.
- **`t0`** *(number, optional, default: 0.3)*: Start time offset in seconds.
- **`vibrato`** *(number, optional, default: 35.0)*: Vibrato depth in cents on sustained notes.
- **`body`** *(string or object, optional)*: `"male"` (17.5 cm tract), `"female"` (14.5 cm tract), `"child"`, or `{"female": 0.5, "child": 0.0}`.
- **`source`** *(object, optional)*: Custom vocal fold parameters (`f0`, `voiced`, `pressure`, `tension`, `brightness`).
- **`notes`** *(array of arrays, required)*:
  - Format: `[midi, beats, pressure?, scoop?, midi_end?]`
  - `midi <= 0.0` represents a musical rest (splits phrases, allocates breath).
  - `pressure`: subglottal lung pressure in hPa (default: 9.0).
  - `scoop`: attack pitch scoop in semitones (e.g. -2.0 scoops from 2 semitones below).
  - `midi_end`: end pitch for portamento or phrase-final pitch falls.
- **`syllables`** *(array of objects or strings, optional)*: Explicit syllable overrides:
  ```json
  "syllables": [
    { "text": "До", "wordEnd": false },
    { "text": "ма", "wordEnd": true, "pressure": 12.0 }
  ]
  ```
- **`lyrics`** *(string, optional)*: Lyrics string with hyphens marking syllable divisions (`"До-ма так о-ху-єн-но нам"`). Supports Ukrainian Cyrillic and English.

---

### 2.2 `render text`

Converts plain text into synthesized speech using G2P and the phrase planner:
```bash
chimera render text out/spoken "Hello world." male
chimera render text out/ukr "Привіт, як справи?" female
```
- Automatically detects Ukrainian Cyrillic characters and routes through `UkrainianG2P`.
- Respects punctuation (`?` triggers question intonation rise, `,` and `.` introduce proportional breath pauses).

---

### 2.3 `render speech`

Direct phonetic synthesis from explicit IPA tokens:
```bash
chimera render speech out/ipa "m ɑ l ɑ b lʲ ɑ tʲ" male
```

---

### 2.4 `render beatbox`

Renders acoustic drum machine hits and sequencers powered by the physical vocal tract:
```bash
chimera render beatbox out/beatbox "Boots and cats" male 120 4
```

---

### 2.5 `phonetics`

Instant ground-truth inspection tool for developers and acoustic engineers. Inspects G2P transcription, SSP sonority syllabification, melismas, word boundaries, and IPA phoneme targets without rendering audio:

```bash
chimera phonetics "До-ма так о-ху-єн-но нам" female
chimera phonetics "Can you hear me now?" male
```

Outputs:
- Detected language (Ukrainian Cyrillic vs English).
- Phrase boundaries, prosodic intonation, and calculated pause durations.
- Word-by-word IPA transliteration.
- Singing syllable decomposition with explicit `[onset]`, `[nucleus]`, `[coda]`, `[wordEnd]`, and `[melisma ~]` annotations.

---

## 3. Telemetry File Format (`.tele`)

The binary `.tele` file written by `--tele` replays physical vocal simulations in the Three.js 3D avatar at 100 Hz.

### Header (48 bytes, little-endian):
```
Offset | Type     | Field
0      | 4 × u8   | Magic: b"CHTL"
4      | u32      | Version (1)
8      | u32      | Sample rate (48000)
12     | u32      | Hop size in samples (480 -> 100 Hz)
16     | u32      | Total number of frames
20     | u32      | Frame length (number of f32s per frame)
24     | u32      | Number of articulators (17)
28     | u32      | Number of pharynx sections (n_ph)
32     | u32      | Number of oral sections (n_or)
36     | u32      | Scope point count (32)
40     | f32      | Body female weight (0.0 .. 1.0)
44     | f32      | Body child weight (0.0 .. 1.0)
```

### Per-Frame Data (`frame_len` × 4 bytes):
Each frame contains sequential `f32` floats:
1. Scalar telemetry: `ph_len`, `or_len`, `velum_port`, `f0`, `voicing`, `p_lung`, `out_rms`, `noise_level`, `noise_node`, `gate`, `clock`.
2. Articulators (17 values): `jaw`, `tbX`, `tbY`, `ttX`, `ttY`, `ttCurl`, `root`, `lipAp`, `lipProt`, `lipWidth`, `labiodental`, `velum`, `larynx`, `epilarynx`, `ventricular`, `lateral`, `dorsum`.
3. Airway area cross-sections: `ph_areas` ($n_{\text{ph}}$) and `or_areas` ($n_{\text{or}}$).
4. Airway internal RMS pressure and volume flow ($n_{\text{ph}} + n_{\text{or}}$).
5. Glottal cycle waveform samples: `glottal_area` (32 samples) and `glottal_flow` (32 samples).
