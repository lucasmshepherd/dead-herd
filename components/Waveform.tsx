import { useRef, useState, type PointerEvent } from "react";
import { formatTime } from "../hooks/usePlayer";

type Props = {
  wave: number[];
  position: number;
  duration: number;
  onSeek: (value: number) => void;
};

export default function Waveform({ wave, position, duration, onSeek }: Props) {
  const [preview, setPreview] = useState<number | null>(null);
  const pointer = useRef<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const time = preview ?? position;

  function timeAt(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    return (
      duration *
      Math.min(1, Math.max(0, (event.clientX - left) / Math.max(width, 1)))
    );
  }
  function cancel(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerId !== pointer.current) return;
    pointer.current = null;
    setPreview(null);
  }

  return (
    <div className="seek">
      <time id="elapsed">{formatTime(time)}</time>
      <div
        className="timeline"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.preventDefault();
          input.current?.blur();
          event.currentTarget.setPointerCapture(event.pointerId);
          pointer.current = event.pointerId;
          setPreview(timeAt(event));
        }}
        onPointerMove={(event) => {
          if (event.pointerId === pointer.current) setPreview(timeAt(event));
        }}
        onPointerUp={(event) => {
          if (event.pointerId !== pointer.current) return;
          cancel(event);
          onSeek(timeAt(event));
        }}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
      >
        <div id="wave" aria-hidden="true">
          {wave.map((height, i) => (
            <i
              key={i}
              style={{ height: height + "%" }}
              className={i * duration < time * wave.length ? "past" : undefined}
            />
          ))}
        </div>
        <input
          ref={input}
          type="range"
          min="0"
          max={duration}
          step="0.1"
          value={time}
          aria-label="Seek in song"
          aria-valuetext={formatTime(time) + " of " + formatTime(duration)}
          onChange={(event) => onSeek(event.currentTarget.valueAsNumber)}
        />
      </div>
      <time id="duration">{formatTime(duration)}</time>
    </div>
  );
}
