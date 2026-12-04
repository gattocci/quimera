/**
 * DuetStage: Multi-singer 3D concert stage layout.
 * Hosts synchronized 3D heads facing each other and optional karaoke prompter.
 */
import { DuetHead } from "./DuetHead.tsx";
import { KaraokeDisplay } from "./KaraokeDisplay.tsx";
import type { Transport } from "../../../show/transport.ts";
import type { KaraokeData, LoadedVoice, ShowFile } from "../../../show/types.ts";

export function DuetStage(props: {
  voices: LoadedVoice[];
  show: ShowFile;
  transport: Transport;
  karaoke: KaraokeData | null;
  showKaraoke: boolean;
}) {
  const { voices, show, transport, karaoke, showKaraoke } = props;
  const numColumns = voices.length + (karaoke && showKaraoke ? 1 : 0);

  return (
    <main
      className="duet-heads"
      style={{ "--voices": numColumns } as React.CSSProperties}
    >
      {voices.map((v, i) => (
        <DuetHead
          key={v.name}
          voice={v}
          show={show}
          transport={transport}
          facing={voices.length > 1 && i >= Math.ceil(voices.length / 2) ? -1 : 1}
        />
      ))}
      {karaoke && showKaraoke && (
        <KaraokeDisplay karaoke={karaoke} transport={transport} />
      )}
    </main>
  );
}
