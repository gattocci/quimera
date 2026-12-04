# Ukrainian Phonetics & G2P Engine in CHIMERA

This document provides a comprehensive engineering specification of the Ukrainian Phonetic Model and Grapheme-to-Phoneme (G2P) engine implemented in the Rust core ([`crates/chimera/src/phonetics/ukrainian.rs`](file:///Users/suna_no_oshiro/Documents/fun-gpt/chimera-vocal-synth-fun/crates/chimera/src/phonetics/ukrainian.rs)).

---

## 1. Acoustic Phonetics Overview

Ukrainian is an East Slavic language characterized by six phonemic vowels, phonemic palatalization (consonant softening), consonant gemination (lengthening), and distinct fricative/affricate inventories. Unlike Russian, Ukrainian:
1. **Does not reduce unstressed vowels:** /о/ remains [ɔ] and does not reduce to [a] or [ə]; /а/ remains [ɑ].
2. **Does not devoice word-final voiced consonants:** /дуб/ is pronounced [dub], not [dup]; /хліб/ is [xlʲib], not [xlʲip].
3. **Features a voiced glottal/pharyngeal fricative /г/ [ɦ]:** distinct from the voiceless velar fricative /х/ [x] and the rare velar plosive /ґ/ [ɡ].
4. **Vocalizes /в/ to the bilabial approximant [w]:** before consonants and at syllable/word codas (e.g. /вовк/ [vɔwk]).

---

## 2. Vowel System & Vocal Tract Configurations

Ukrainian features six pure vowel qualities without diphthongization in monophthongs:

| Orthography | IPA | Name | Tongue Body X ($tb_x$) | Tongue Body Y ($tb_y$) | Lip Aperture ($lip_{ap}$) | Lip Protrusion ($lip_{prot}$) | Jaw ($jaw$) |
|---|---|---|---|---|---|---|---|
| **а** | `ɑ` | Open back unrounded | -0.20 | -0.65 | 0.85 | 0.00 | 0.80 |
| **е** | `ɛ` | Open-mid front unrounded | 0.40 | 0.15 | 0.60 | 0.00 | 0.45 |
| **и** | `ɪ` | Near-close near-front unrounded | 0.25 | 0.45 | 0.45 | 0.00 | 0.30 |
| **і** | `i` | Close front unrounded | 0.65 | 0.75 | 0.35 | 0.00 | 0.15 |
| **о** | `ɔ` | Open-mid back rounded | -0.45 | 0.10 | 0.40 | 0.55 | 0.50 |
| **у** | `u` | Close back rounded | -0.60 | 0.60 | 0.20 | 0.80 | 0.20 |

### Jotation & Softening Vowels:
The letters `я`, `ю`, `є`, `ї` represent combinations of jotation or palatalization:
- **At word onset, after vowels, or after apostrophe (`'` / `’`):**
  - `я` $\to$ `[j, ɑ]`
  - `ю` $\to$ `[j, u]`
  - `є` $\to$ `[j, ɛ]`
  - `ї` $\to$ `[j, i]` (always jotated in Ukrainian)
- **After dental consonants (`д, т, з, с, ц, дз, л, н, р`):**
  - Palatalizes the preceding consonant (e.g. `дя` $\to$ `[dʲ, ɑ]`, `лю` $\to$ `[lʲ, u]`).

---

## 3. Consonant Inventory & Articulatory Rules

### 3.1 Dental Palatalization (М'якшення)
The following consonants undergo phonemic palatalization before `ь`, `і`, `я`, `ю`, `є`:
- Plosives: /т/ $\to$ `[tʲ]`, /д/ $\to$ `[dʲ]`
- Fricatives: /с/ $\to$ `[sʲ]`, /з/ $\to$ `[zʲ]`
- Affricates: /ц/ $\to$ `[tsʲ]`, /дз/ $\to$ `[dzʲ]`
- Sonorants: /н/ $\to$ `[nʲ]`, /л/ $\to$ `[lʲ]`, /р/ $\to$ `[rʲ]`

Labials (`б, п, в, м, ф`) and velars/glottals (`г, ґ, к, х`) are semi-palatalized or retain hardness with an apostrophe (e.g. /м'ясо/ $\to$ `[m, j, ɑ, s, ɔ]`).

### 3.2 Gemination / Lengthening (Подовження)
Doubled consonants resulting from historical assimilation before `я, ю, є, і` in neuter nouns and instrumental case are rendered as lengthened segments:
- `лл` $\to$ `[lʲː]` (e.g. *знаряддя*, *гілля*)
- `нн` $\to$ `[nʲː]` (e.g. *знання*, *бажання*)
- `тт` $\to$ `[tʲː]` (e.g. *життя*, *сміття*)
- `чч` $\to$ `[tʃː]` (e.g. *обличчя*)
- `шш` $\to$ `[ʃː]` (e.g. *бездоріжжя*)

### 3.3 Affricates
Ukrainian digraphs `дж` and `дз` function as single phonemes (unless spanning a prefix-root boundary):
- `дж` $\to$ `[d͡ʒ]` (voiced postalveolar affricate)
- `дз` $\to$ `[d͡z]` (voiced alveolar affricate)

---

## 4. Vocal Syllabification for Singing

In music and singing synthesis, syllables follow the **Sonority Sequencing Principle (SSP)** with a bias toward **open syllables** to sustain vowel phonation:

$$\text{Sonority Hierarchy: } \text{Vowels} > \text{Glides } [j, w] > \text{Liquids } [r, l] > \text{Nasals } [m, n] > \text{Fricatives} > \text{Stops}$$

### Syllable Boundaries:
1. **Intervocalic single consonant:** Always attaches to the onset of the following syllable:
   - `ко-ня` $\to$ `[k, ɔ] - [nʲ, ɑ]`
   - `до-ма` $\to$ `[d, ɔ] - [m, ɑ]`
2. **Consonant clusters:**
   - If the first consonant is a sonorant (`р, л, м, н, й, в`) and followed by an obstruent, the split occurs after the sonorant:
     - `кар-та` $\to$ `[k, ɑ, r] - [t, ɑ]`
   - If the cluster consists of obstruents of rising sonority (e.g. stop + liquid, fricative + stop), the cluster stays together in the onset:
     - `се-стра` $\to$ `[s, ɛ] - [s, t, r, ɑ]`
     - `хлоп-ці` $\to$ `[x, l, ɔ, p] - [tsʲ, i]`

### Function `ukrainian_lyrics_to_syllables`:
Handles hyphenated lyric strings, melisma markers (`~`), and punctuation:
```rust
let syls = ukrainian_lyrics_to_syllables("До-ма так о-ху-єн-но нам ~");
```
- Hyphens (`-`) mark explicit musical note assignments.
- `~` indicates a vowel continuation (melisma) onto the next musical note without re-attacking consonants or glottal stops.
- Punctuation (`!`, `?`, `,`, `.`) sets `phrase_end = true`, generating natural breath pauses and falling/rising pitch contours.

---

## 5. Expressive Singing Controls (`SungNote`)

The physical modeling engine allows fine-grained control over acoustic and physiological parameters on a per-syllable level:

```rust
pub struct SungNote {
    pub midi: f64,                       // Pitch in semitones (e.g. 60.0 = C4, 440 Hz = 69.0)
    pub beats: f64,                      // Duration in musical beats
    pub syl: Syllable,                   // Syllable with onset, nucleus, coda
    pub pressure: Option<f64>,           // Subglottal lung pressure (hPa / cmH2O)
    pub scoop: Option<f64>,              // Pitch scoop at attack (semitones, e.g. -2.0)
    pub midi_end: Option<f64>,           // Target pitch for portamento / phrase-final fall
    pub pitch_contour: Option<Vec<PitchPoint>>, // Micro-pitch points [(t, Hz)] across vowel
    pub drive: Option<f64>,              // Glottal abduction / vocal rasp (0.0 .. 1.0)
    pub vibrato: Option<f64>,            // Vibrato override (0.0 = straight folk white voice, 0.45 = opera)
}
```

### Acoustic Impact:
1. **`pressure` ($P_{\text{lung}}$):**
   - Soft/whispered: $5.0 - 7.5 \text{ hPa}$.
   - Normal speech/singing: $8.0 - 10.0 \text{ hPa}$.
   - Emphatic rap / rock accents: $12.0 - 16.0 \text{ hPa}$.
   - Directly drives the glottal volume velocity pulse, increasing harmonic richness and acoustic SPL.
2. **`scoop`:**
   - Simulates human attack vocalization where the vocal folds begin slightly looser and tighten to pitch over the first $30-80 \text{ ms}$.
3. **`midi_end` (Pitch Falls):**
   - Natural spoken phrases and hip-hop bars typically drop by $2-4$ semitones towards the end of a line.
4. **`drive` (Vocal Fry / Rasp):**
   - Modulates glottal abduction to inject controlled turbulent flow noise, creating authentic vocal raspiness.

---

## 6. How to Use in Rust & CLI

### CLI Render Notes:
```bash
chimera render notes score.json out/vocal male --tele vocal.tele --artic vocal_artic.json
```

### In Rust Code:
```rust
use chimera::phonetics::ukrainian::ukrainian_lyrics_to_syllables;
use chimera::phonetics::sing::{plan_song, SongOptions, SungNote};
use chimera::anatomy::human::BodyMix;

let syllables = ukrainian_lyrics_to_syllables("Крик ду-ші лу-на-є скрізь");
let notes: Vec<SungNote> = syllables.into_iter().map(|syl| {
    SungNote {
        midi: 57.0, // A3
        beats: 1.0,
        syl,
        pressure: Some(10.5),
        scoop: Some(-1.5),
        midi_end: None,
        pitch_contour: None,
        drive: Some(0.15),
    }
}).collect();

let plan = plan_song(&notes, &SongOptions {
    bpm: 87.5,
    t0: 0.2,
    vibrato: 30.0,
    body: BodyMix::FEMALE,
    ..Default::default()
});
```

---

## 7. Phrasing, Continuous Intonation & Lexical Word Stress

### 7.1 Word Stress Markers & Rules
Words can be accented explicitly or fallback to smart morphological rules:
1. **Explicit combining acute (`\u{0301}`) or acute (`´`):** `до́ма`, `охує́нно`.
2. **Capitalized vowel:** `дОма`, `крИк`, `охуЄнно` (widely used in quick text input).
3. **Trailing tick or '1':** `до'ма`, `охуе1нно`.
4. **IPA stress mark:** `ˈdɔmɑ`.
5. **Automatic Fallback:**
   - **Clitics:** Unstressed prepositions/particles (`в`, `на`, `до`, `з`, `і`, `як`, `що`, `не`) get `stress: Some(0)`.
   - **Monosyllabic content words:** (`дім`, `крик`, `так`, `день`) receive primary stress (`stress: Some(1)`).
   - **Disyllables & Polysyllables:** Default penultimate vowel stress (`stress: Some(1)`), with frequent vocabulary overrides (`пацани́`, `дівчи́на`, `краї́на`).
   - **Secondary Stress:** Long polysyllables (4+ syllables) receive secondary stress (`stress: Some(2)`) on the initial syllable.

### 7.2 Phrase Grouping Syntax & "На одному диханні"
1. **Bracketed Breath Groups `[ ... ]` or `( ... )`:**
   Wraps an entire clause or multi-word phrase into a single uninterrupted breath group. Internal punctuation (such as commas) does not cut breath or schedule exhale.
   ```text
   [Послухайте, хлопці, сталася хуйня!]
   ```
2. **Non-Terminal Continuation (Commas `,`, colons `:`, semicolons `;`):**
   Assigns `Intonation::Continuation`. Unlike terminal periods, continuation clauses:
   - Keep subglottal breath drive active (`Targets::BREATH 0.85`), bridging breath smoothly into the next clause.
   - Omit the vocal fold abduction exhale gesture (`EXHALE_LABEL`), keeping vocal folds adducted and vibrating.
   - Hold a melodic non-terminal pitch plateau (`f0 * 1.06`) instead of falling to a dead cadence (`f0 * 0.82`).
   - Short pause duration: $0.08 \text{ s}$ micro-pause.
3. **Expressive Exclamations (`!`):**
   Assigns `Intonation::Exclamation`, elevating breath pressure ($1.15 \times$) and sharpening the nuclear pitch crest ($+20\%$).
4. **Interrogative Rise (`?`):**
   Assigns `Intonation::Question`, driving a high rising terminal pitch inflection ($1.35 \times f_0$).
5. **Connected Sandhi (Cross-Word Coarticulation):**
   Within a breath phrase, words flow together without glottal stops, applying regressive voicing assimilation across word boundaries (e.g. *наш дід* $\to$ `[nɑʒ dʲid]`, *як же* $\to$ `[jɑɡ ʒɛ]`).

### 7.3 Inline Prosodic Markup & Micro-Dynamics

You can annotate individual words in speech or singing scripts with expressive modifiers:

| Markup | Meaning | Acoustic Implementation | Example |
|---|---|---|---|
| `!слово!` or `!слово` | **Emphatic Punch** | Subglottal lung pressure jumps to $13.8\text{ hPa}$, delivering explosive plosion and vocal intensity. | `!Слава! Україні!` |
| `~слово~` or `~слово` | **Breathy Murmur / Whisper** | Pressure reduced to $6.2\text{ hPa}$, abduction drive raised to $0.38$ for intimate, airy delivery. | `~тиша навколо~` |
| `слово^` or `слово↑` | **Rising Inflection** | Nuclear vowel pitch shifted $+18\%$, creating an inquisitive or expectant lift. | `Ти підеш^ чи ні?` |
| `слово\` or `слово↓` | **Falling Inflection** | Nuclear vowel pitch shifted $-20\%$, creating an assertive or solemn drop. | `Все скінчено\` |
| `слово+` / `слово++` | **Vowel Elongation** | Multiplies nuclear vowel duration by $1.6\times$ (or $2.2\times$), drawing out the sound. | `довго++` |
| `слово@<Hz>` | **Explicit Pitch (Hz)** | Direct F0 assignment in Hertz across the word's vowels. | `співай@220` |
| `слово@<Note>` | **Musical Note Pitch** | Resolves standard note name (e.g. `A3`, `C#4`, `Bb3`) to MIDI and exact frequency. | `сонце@G3 світить@B3` |

---

## 8. Artist Vocal Profiles (Katya Go_A & Kurgan Zhenya)

CHIMERA provides specialized tract and glottal source profiles configured for authentic Ukrainian vocal styles:

### 8.1 Katya Pavlenko (Go_A) — "White Voice" / Folk Open-Throat
- **CLI / Engine Presets:** `katya`, `katya_goa`, `white_voice`
- **Vocal Tract Configuration:**
  - Compact scale: $0.88$ (bright, fronted resonance).
  - Narrowed pharynx: $0.80$ (elevated formants $F_1, F_2$, projecting upper harmonics).
  - Raised larynx position.
- **Glottal Source Patch:**
  - High vocal fold tension: $0.65$.
  - Brightness spectral tilt: $+0.70$ (rich in high partials $2.5 - 4.5 \text{ kHz}$).
  - Vibrato: $0.0$ (straight-tone singing characteristic of traditional Slavic "білий голос").
  - Target pitch: $240 - 320 \text{ Hz}$ (approx. B3 – E4).

### 8.2 Zhenya Volodchenko (Kurgan & Agregat) — Chesty Rap / Gritty Flow
- **CLI / Engine Presets:** `kurgan`, `kurgan_zhenya`, `rap_male`
- **Vocal Tract Configuration:**
  - Wide pharyngeal cavity: $1.05$ (cavernous chest resonance).
  - Tract scale: $1.02$ (deep, heavy formant profile).
  - Neutral-to-lowered larynx.
- **Glottal Source Patch:**
  - Looser vocal fold tension: $0.48$.
  - Warm spectral brightness: $0.35$.
  - Subharmonic vocal fry: $0.28$.
  - Acoustic roughness / turbulence: $0.18$.
  - Straight pitch (no vibrato): $0.0$.
  - Target pitch: $95 - 115 \text{ Hz}$ (approx. F#2 – A2).


