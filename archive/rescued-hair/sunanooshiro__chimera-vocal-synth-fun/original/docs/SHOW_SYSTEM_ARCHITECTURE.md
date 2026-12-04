# Документація Архітектури Системи Шоу та Дуетів (Duet Show System)

Цей документ описує повну архітектуру відтворення пісень, синхронізації аудіо з 3D-аватарами та караоке у проєкті **CHIMERA**.

---

## 1. Концепція Шоу (Show Concept)

Шоу в Chimera (`?show=<id>`) — це пререндерена поліфонічна композиція для одного, двох або більше вокалістів. Кожен вокаліст має свій тривимірний анатомічний аватар (3D Head), який рухається та артикулює губами, щелепою, язиком і гортанню **абсолютно синхронно** з фізико-акустичною моделлю звуку.

У браузері **не відбувається синтезу на льоту** — сторінка дуету відтворює зведений аудіотрек (`mix.wav`) та транслює записані бінарні кадри телеметрії артикуляторів (`.tele`) через WebAudio `Transport`.

---

## 2. Структура Каталогу Шоу (`public/shows/<id>/`)

Кожне шоу розташоване у власному підкаталозі (наприклад, `public/shows/kurgan-krik-dushi/`):

```
public/shows/kurgan-krik-dushi/
├── show.json             # Метадані шоу, список вокалістів, посилання на аудіо та караоке
├── mix.wav               # Фінальний стереомікс пісні (мінус + вокали)
├── minus.wav             # Оригінальний інструментал (мінусовка)
├── karaoke.json          # Синхронізований текст пісні з поскладовими таймкодами
│
├── katya.wav             # Спеціальний вокальний стем Каті Павленко (Go_A)
├── katya.tele            # Бінарна телеметрія артикуляторів Каті (100 Гц)
├── katya.json            # Оцінка нот та фонем для рушія Chimera
│
├── lead.wav              # Вокальний стем Жені Володченка (Курган)
├── lead.tele             # Телеметрія Жені
├── lead.json             # Партитура Жені
│
├── amil.wav / amil.tele  # Стем та телеметрія Аміля
└── ramil.wav / ramil.tele# Стем та телеметрія Раміля
```

---

## 3. Специфікація `show.json`

Файл конфігурації шоу, який парситься застосунком (`src/show/types.ts`):

```json
{
  "title": "Курган & Agregat feat. Go_A — Крик душі",
  "audio": "mix.wav",
  "bpm": 87.50,
  "downbeat": 26.30,
  "karaoke": "karaoke.json",
  "voices": [
    {
      "name": "Женя Володченко (Курган)",
      "tele": "lead.tele",
      "melody": "lead.json",
      "style": "zhenya"
    },
    {
      "name": "Катя Павленко (Go_A)",
      "tele": "katya.tele",
      "melody": "katya.json",
      "style": "katya"
    }
  ],
  "stages": [
    {
      "name": "Intro",
      "start": 0.00,
      "end": 26.30,
      "voices": ["Катя Павленко"],
      "badge": "✨ Катя Павленко (Go_A) — Інтро"
    },
    {
      "name": "Verse 1",
      "start": 50.85,
      "end": 94.50,
      "voices": ["Женя Володченко"],
      "badge": "🎙️ Женя Володченко (Курган) — Куплет 1"
    }
  ]
}
```

### Поля `show.json`:
- `title` (*string*): Назва шоу для верхнього тулбару.
- `audio` (*string*): Відносний шлях до міксованого аудіофайлу (`mix.wav`).
- `bpm` (*number*, опціонально): Темп пісні для природного кивання голів у такт.
- `downbeat` (*number*, опціонально): Час (у секундах) першої сильної долі такту.
- `karaoke` (*string*, опціонально): Файл караоке-розмітки (`karaoke.json`).
- `voices` (*VoiceDef[]*): Список доріжок вокалістів:
  - `name`: Відображуване ім'я виконавця над 3D-головою.
  - `tele`: Файл бінарної телеметрії (`.tele`).
  - `melody`: Опціональний JSON-файл партитури для виведення слів біля рота (`mouthWords`).
  - `style`: Стиль обличчя (`"katya"` | `"zhenya"` | `"amil"` | `"ramil"` | `"kuzma"` | `"default"`).
- `stages` (*StageRule[]*, опціонально): Декларативні правила перемикання сцени режисером (Solo / Duo / Quartet).

---

## 4. Специфікація `karaoke.json`

Файл караоке забезпечує прецизійне підсвічування кожного окремого слова у часі:

```json
{
  "title": "Курган & Agregat feat. Go_A — Крик душі",
  "bpm": 87.50,
  "lines": [
    {
      "id": 1,
      "section": "Інтро — Катя",
      "start": 1.40,
      "end": 6.20,
      "words": [
        { "text": "Із", "start": 1.40, "end": 1.80 },
        { "text": "запуканої", "start": 1.80, "end": 2.50 },
        { "text": "общаги", "start": 2.50, "end": 3.40 },
        { "text": "в прєкрасноє", "start": 3.60, "end": 4.80 },
        { "text": "лєто.", "start": 4.80, "end": 6.20 }
      ]
    }
  ]
}
```

---

## 5. Архітектура Фронтенду (`src/ui/components/`)

Сторінка декомпозована на незалежні ізольовані модулі:

```mermaid
graph TD
    DuetPage["DuetPage (src/ui/components/DuetPage.tsx)"]
    Transport["WebAudio Transport (src/show/transport.ts)"]
    StageDirector["Stage Director (src/ui/components/duet/stageDirector.ts)"]
    DuetStage["DuetStage (src/ui/components/duet/DuetStage.tsx)"]
    DuetHead["DuetHead (src/ui/components/duet/DuetHead.tsx)"]
    Karaoke["KaraokeDisplay (src/ui/components/duet/KaraokeDisplay.tsx)"]
    Controls["DuetControls (src/ui/components/duet/DuetControls.tsx)"]
    Anatomy3D["AnatomyView3D (Three.js Renderer)"]

    DuetPage --> Transport
    DuetPage --> StageDirector
    DuetPage --> DuetStage
    DuetPage --> Controls

    DuetStage --> DuetHead
    DuetStage --> Karaoke

    DuetHead --> Anatomy3D
```

### Опис компонентів:
1. **`DuetPage.tsx`**: Головний оркестратор. Завантажує ресурси, керує підпискою на таймер `Transport`, перемикає режими перегляду (`"auto"` сцена vs `"all"` всі голови).
2. **`stageDirector.ts`**: Інтелектуальний режисер сцени. Визначає, кого показувати в поточний момент часу на основі правил `show.stages` або активності солістів.
3. **`DuetStage.tsx`**: Контейнер сцени. Динамічно налаштовує сітку (`--voices`), розраховує ракурси голів (голови дивляться назустріч одна одній).
4. **`DuetHead.tsx`**: Один виконавець. Підключає `TeleTrack` до шейдерів `AnatomyView3D`, синхронізує бульбашки зі словами біля рота (`mouthWords`).
5. **`KaraokeDisplay.tsx`**: Телесуфлер караоке. Плавне автоцентрування рядка, що звучить зараз, поскладове/послівне заповнення кольором, клік на будь-яке слово для миттєвого перемотування аудіо (`transport.seek(word.start)`).
6. **`DuetControls.tsx`**: Нижня панель керування. Кнопка Play/Pause/Again, цифровий таймкод (поточний/загальний), повзунок скрубера з CSS-змінною `--pos` прогресу.
