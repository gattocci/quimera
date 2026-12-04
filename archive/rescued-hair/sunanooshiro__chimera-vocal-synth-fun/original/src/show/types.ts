/**
 * Show system types: multi-voice audio playback, synchronized telemetry,
 * 3D stage staging rules, and real-time karaoke metadata.
 */
import type { TeleTrack } from "./tele.ts";
import type { SungWords } from "./words.ts";

export type SingerStyle =
  | "default"
  | "kuzma"
  | "kurgan"
  | "zhenya"
  | "katya"
  | "amil"
  | "ramil";

export interface VoiceDef {
  name: string;
  tele: string;
  melody?: string;
  style?: SingerStyle;
  audio?: string;
}

export interface StageRule {
  name: string;
  start: number;
  end: number;
  voices: string[];
  badge: string;
}

export interface ShowFile {
  title: string;
  audio: string;
  backing?: string;
  bpm?: number;
  downbeat?: number;
  spell?: Record<string, string>;
  voices: VoiceDef[];
  karaoke?: string;
  stages?: StageRule[];
}

export interface KaraokeWord {
  text: string;
  start: number;
  end: number;
}

export interface KaraokeLine {
  id?: number;
  section: string;
  text?: string;
  start: number;
  end: number;
  words?: KaraokeWord[];
}

export interface KaraokeData {
  title: string;
  bpm: number;
  lines: KaraokeLine[];
}

export interface LoadedVoice {
  name: string;
  track: TeleTrack;
  words: SungWords | null;
  style: SingerStyle;
}

export interface LoadedShow {
  show: ShowFile;
  voices: LoadedVoice[];
  karaoke: KaraokeData | null;
}
