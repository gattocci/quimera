/**
 * DuetHead: Renders a single vocalist's 3D animated avatar head
 * driven by live physical telemetry frames from `TeleTrack`.
 */
import { useRef } from "react";
import { AnatomyView3D, type HeadFeed } from "../AnatomyView3D.tsx";
import { Screen } from "../Screen.tsx";
import type { Transport } from "../../../show/transport.ts";
import { getModel } from "../../useModel.ts";
import { VoiceModel } from "../../analysis.ts";
import { bodyLabel } from "../../body.ts";
import type { ViewFlags } from "../../render/anatomy.ts";
import { mouthWords } from "../../mouthWords.ts";
import { V } from "../../colors.ts";
import { wordAt } from "../../../show/words.ts";
import type { OverlayFn } from "../AnatomyView.tsx";
import type { LoadedVoice, ShowFile } from "../../../show/types.ts";

const VIEW: ViewFlags = {
  pressure: true,
  particles: true,
  grid: false,
  calipers: false,
};

export function DuetHead(props: {
  voice: LoadedVoice;
  show: ShowFile;
  transport: Transport;
  facing: 1 | -1;
}) {
  const { voice, show, transport, facing } = props;
  const { track, words, name, style } = voice;
  const feedRef = useRef<HeadFeed | null>(null);
  const overlayRef = useRef<OverlayFn | undefined>(undefined);

  // Mouth overlay: renders currently vocalized words / syllables
  if (words && !overlayRef.current) {
    overlayRef.current = mouthWords(
      () => {
        const w = wordAt(words, transport.time());
        return w ? { key: w.key, text: w.text.replace(/_/g, " ") } : null;
      },
      V.green,
      facing
    );
  }

  // 3D feed initialization: links telemetry stream to Three.js vertex shaders
  if (!feedRef.current) {
    const model = getModel(track.body, track.sampleRate);
    const beatStep = (t: number) => {
      if (!show.bpm) return -1;
      const s = Math.floor(((t - (show.downbeat ?? 0)) * show.bpm * 4) / 60);
      return s < 0 ? -1 : s % 16;
    };

    feedRef.current = {
      model,
      view: VIEW,
      maxDpr: 1.5,
      facing,
      style,
      frame: () => {
        const t = transport.time();
        const i = track.indexAt(t);
        const msg = track.message(i, beatStep(t));
        if (!transport.isPlaying) {
          return {
            tele: null,
            artic: VoiceModel.articFromArray(msg.t.artic),
            epoch: transport.epoch,
          };
        }
        return {
          tele: msg,
          artic: VoiceModel.articFromArray(msg.t.artic),
          epoch: transport.epoch,
        };
      },
    };
  }

  return (
    <Screen
      className="duet-head"
      focus
      title={name}
      sub={bodyLabel(track.body)}
      label={`${name} voice, ${bodyLabel(track.body)}, in 3D`}
    >
      <AnatomyView3D
        feed={feedRef.current}
        readouts={false}
        overlay={overlayRef.current}
      />
    </Screen>
  );
}
