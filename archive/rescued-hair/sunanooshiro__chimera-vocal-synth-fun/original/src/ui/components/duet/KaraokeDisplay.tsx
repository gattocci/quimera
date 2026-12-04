/**
 * KaraokeDisplay: Real-time, word-level synchronized karaoke teleprompter.
 * Supports auto-centering scroll, word-by-word highlights, and click-to-seek.
 */
import { useEffect, useRef, useState } from "react";
import { Screen } from "../Screen.tsx";
import type { Transport } from "../../../show/transport.ts";
import type { KaraokeData } from "../../../show/types.ts";

const clock = (t: number) =>
  `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

export function KaraokeDisplay(props: {
  karaoke: KaraokeData;
  transport: Transport;
}) {
  const { karaoke, transport } = props;
  const listRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLDivElement | null>(null);
  const [curTime, setCurTime] = useState(transport.time());

  useEffect(() => {
    let animId: number;
    const update = () => {
      setCurTime(transport.time());
      if (transport.isPlaying) {
        animId = requestAnimationFrame(update);
      }
    };
    update();
    const off = transport.subscribe(update);
    const interval = setInterval(() => {
      if (transport.isPlaying) update();
    }, 100);
    return () => {
      off();
      clearInterval(interval);
      cancelAnimationFrame(animId);
    };
  }, [transport]);

  // Active line detection: 0.3s lead to 0.4s lag
  const activeIndex = karaoke.lines.findIndex(
    (l) => curTime >= l.start - 0.3 && curTime <= l.end + 0.4
  );
  const activeLine = activeIndex >= 0 ? karaoke.lines[activeIndex] : null;

  // Auto-scroll so active line is centered smoothly in container
  useEffect(() => {
    if (activeLineRef.current && listRef.current) {
      const lineEl = activeLineRef.current;
      const listEl = listRef.current;
      const lineRect = lineEl.getBoundingClientRect();
      const listRect = listEl.getBoundingClientRect();
      const relativeTop = lineRect.top - listRect.top + listEl.scrollTop;
      const targetScroll = relativeTop - (listEl.clientHeight - lineRect.height) / 2;
      listEl.scrollTo({
        top: Math.max(0, targetScroll),
        behavior: "smooth",
      });
    }
  }, [activeIndex]);

  return (
    <Screen
      className="duet-karaoke"
      focus
      title="Караоке"
      sub={activeLine?.section ?? "Текст"}
      label="Синхронний текст пісні з підсвіткою"
    >
      <div className="karaoke-list" ref={listRef}>
        {karaoke.lines.map((line, idx) => {
          const isLineActive = activeIndex === idx;
          const isLinePast = curTime > line.end + 0.4;
          const lineWords =
            line.words && line.words.length > 0
              ? line.words
              : (line.text ?? "")
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((w, wIdx, arr) => {
                    const dur = (line.end - line.start) / Math.max(1, arr.length);
                    return {
                      text: w,
                      start: line.start + wIdx * dur,
                      end: line.start + (wIdx + 1) * dur,
                    };
                  });

          return (
            <div
              key={line.id ?? idx}
              ref={isLineActive ? activeLineRef : null}
              className={`karaoke-line ${isLineActive ? "active" : ""} ${isLinePast ? "past" : ""}`}
              onClick={() => transport.seek(line.start)}
            >
              <span className="karaoke-line-time">{clock(line.start)}</span>
              <div className="karaoke-words">
                {lineWords.map((w, wIdx) => {
                  const isWordActive =
                    isLineActive &&
                    curTime >= w.start - 0.05 &&
                    curTime < w.end + 0.05;
                  const isWordPast = curTime >= w.end;
                  const cleanText = w.text.replace(/_/g, " ");

                  return (
                    <span
                      key={wIdx}
                      className={`karaoke-word ${isWordActive ? "active" : ""} ${isWordPast ? "past" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        transport.seek(w.start);
                      }}
                      title={`${cleanText} (${w.start.toFixed(2)}s)`}
                    >
                      {cleanText}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Screen>
  );
}
