import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { tracks } from "../data/tracks";

const intervalMs = 7000;
type Props = {
  current: number;
  playing: boolean;
  dialogOpen: boolean;
  toggle: (index: number) => void;
  lyrics: (index: number) => void;
};

export default function Featured({
  current,
  playing,
  dialogOpen,
  toggle,
  lyrics,
}: Props) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [focused, setFocused] = useState(false);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const active = current === index && playing;
  const rotating = !paused && !hold && !hidden && !focused && !dialogOpen;

  useEffect(() => {
    if (current >= 0 && current < tracks.length) setIndex(current);
  }, [current]);

  useEffect(() => {
    const visibility = () => setHidden(document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const preference = () => setPaused(!!motion?.matches);
    preference();
    motion?.addEventListener("change", preference);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      motion?.removeEventListener("change", preference);
    };
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timeout = setTimeout(
      () => setIndex((i) => (i + 1) % tracks.length),
      intervalMs,
    );
    return () => clearTimeout(timeout);
  }, [index, rotating]);

  function move(step: number) {
    setIndex((i) => (i + step + tracks.length) % tracks.length);
  }

  return (
    <section
      className="hero"
      aria-label="Featured singles"
      aria-roledescription="carousel"
      onFocus={(event) =>
        setFocused(
          event.target.matches(":focus-visible") &&
            !event.target.closest(".rotation"),
        )
      }
      onBlur={() => setFocused(false)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowRight" ? 1 : -1);
        }
      }}
      onTouchStart={(event) => {
        if (
          event.touches.length !== 1 ||
          (event.target as Element).closest("button")
        ) {
          gesture.current = null;
          return;
        }
        const point = event.touches[0];
        gesture.current = { x: point.clientX, y: point.clientY };
        setHold(true);
      }}
      onTouchCancel={() => {
        gesture.current = null;
        setHold(false);
      }}
      onTouchEnd={(event) => {
        setHold(false);
        const start = gesture.current;
        gesture.current = null;
        if (!start) return;
        const point = event.changedTouches[0];
        const dx = point.clientX - start.x;
        if (
          Math.abs(dx) > 45 &&
          Math.abs(dx) > Math.abs(point.clientY - start.y) * 1.5
        )
          move(dx < 0 ? 1 : -1);
      }}
    >
      <div className="portrait" aria-hidden="true">
        {tracks.map((track, i) => (
          <img
            key={track.id}
            data-track={track.id}
            data-active={index === i}
            src={track.background}
            alt=""
            fetchPriority={i === 0 ? "high" : "low"}
          />
        ))}
      </div>
      <div className="wrap">
        <div className="feature">
          <div className="eyebrow">
            <span className="meter" aria-hidden="true">
              {Array.from({ length: 7 }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            Featured single
          </div>
          <h1
            aria-label={tracks[index].title}
            aria-live={rotating ? "off" : "polite"}
          >
            {tracks.map((track, i) => (
              <img
                className="headline"
                key={track.id}
                src={track.headline}
                data-active={index === i}
                alt={track.title}
                aria-hidden={index !== i}
                fetchPriority={i === 0 ? "high" : "low"}
              />
            ))}
          </h1>
          <svg
            className="swipe"
            aria-hidden="true"
            viewBox="0 0 400 34"
            preserveAspectRatio="none"
          >
            <path
              fill="currentColor"
              d="M1 20L24 16 9 14 89 11 81 9 205 6 360 1 317 5 398 4 382 8 397 10 341 12 374 13 287 14 309 16 169 19 233 20 86 24 104 26 15 30 26 26 0 26 31 21ZM37 32L134 26 224 23 175 26ZM306 18L365 15 399 15Z"
            />
          </svg>
          <div
            className="actions"
            onMouseEnter={() => setHold(true)}
            onMouseLeave={() => setHold(false)}
          >
            <button
              className="primary"
              id="featured"
              onClick={() => toggle(index)}
            >
              <Icon name={active ? "pause" : "play"} />
              <span>{active ? "Pause" : "Play single"}</span>
            </button>
            <button className="outline" onClick={() => lyrics(index)}>
              <Icon name="text" />
              Lyrics
            </button>
          </div>
          <div
            className="slide-controls"
            role="group"
            aria-label="Choose a featured single"
          >
            {tracks.map((track, i) => (
              <button
                key={track.id}
                className="pick"
                aria-label={"Show " + track.title}
                title={track.title}
                aria-pressed={index === i}
                onClick={() => setIndex(i)}
              />
            ))}
            <button
              className="rotation"
              aria-label={
                paused ? "Start slide rotation" : "Pause slide rotation"
              }
              title={paused ? "Start slide rotation" : "Pause slide rotation"}
              onClick={() => setPaused((value) => !value)}
            >
              <Icon name={paused ? "play" : "pause"} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
