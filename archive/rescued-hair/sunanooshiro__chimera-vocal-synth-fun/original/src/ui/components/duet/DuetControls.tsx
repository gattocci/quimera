/**
 * DuetControls: Bottom transport control bar with Play/Pause/Replay,
 * timecode display, and progress scrubber.
 */
import type { Transport } from "../../../show/transport.ts";

const clock = (t: number) =>
  `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

export function DuetControls(props: {
  transport: Transport | null;
  playing: boolean;
  time: number;
  duration: number;
  disabled: boolean;
}) {
  const { transport, playing, time, duration, disabled } = props;

  const handlePlayToggle = () => {
    if (!transport) return;
    if (playing) {
      transport.pause();
    } else {
      transport.play();
    }
  };

  const isAtEnd = duration > 0 && time >= duration - 0.05;
  const buttonLabel = playing ? "Pause" : isAtEnd ? "Again" : "Play";
  const progressPercent = duration ? (100 * time) / duration : 0;

  return (
    <footer className="duet-bar">
      <button
        className="primary large"
        disabled={disabled}
        onClick={handlePlayToggle}
        aria-label={buttonLabel}
      >
        {buttonLabel}
      </button>
      <span className="duet-time">
        {clock(time)} / {clock(duration)}
      </span>
      <input
        type="range"
        aria-label="Position in the song"
        min={0}
        max={duration || 1}
        step={0.1}
        value={time}
        disabled={disabled}
        onChange={(e) => transport?.seek(Number(e.target.value))}
        style={{ "--pos": `${progressPercent}%` } as React.CSSProperties}
      />
    </footer>
  );
}
