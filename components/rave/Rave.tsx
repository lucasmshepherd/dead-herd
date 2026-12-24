import { useEffect, useRef, useState } from "react";
import { formatTime, type usePlayer } from "../../hooks/usePlayer";
import { tracks } from "../../data/tracks";
import { Icon } from "../Icon";
import type { Cue } from "./score";
import { guests, lineup } from "./cast";
import { recording, stageTrack } from "./recording";
import "./rave.css";

const views = [
  "Director",
  "Floor",
  "Vocals",
  "Guitar",
  "Bass",
  "Pads",
  "Drums + keys",
  "Crowd",
  "Guests",
];
type Player = ReturnType<typeof usePlayer>;
export default function Rave({
  player,
  exit,
}: {
  player: Player;
  exit: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    upload = useRef<HTMLInputElement>(null);
  const controls = useRef({
    view: 0,
    song: "",
    guest: 0,
    quiet: false,
    frames: [] as Cue[],
    reset: 0,
  });
  const [view, setView] = useState(0),
    [quiet, setQuiet] = useState(false);
  const [guest, setGuest] = useState(0);
  const [loading, setLoading] = useState(true),
    [status, setStatus] = useState(""),
    [failure, setFailure] = useState(""),
    [hidden, setHidden] = useState(false);
  const {
    index,
    file,
    playing,
    position,
    duration,
    seek,
    toggle,
    skip,
    error,
  } = player;
  const audio = player.audioProps.ref;
  const track = tracks[index];
  const song = file ? "" : (track?.id ?? "");
  const featured = guests[lineup(song).order[guest]];
  function choose(i: number) {
    if (i === 8) {
      const index = view === 8 ? (guest + 1) % guests.length : 0;
      controls.current.guest = index;
      setGuest(index);
    }
    controls.current.view = i;
    controls.current.reset++;
    setView(i);
  }
  function soften(enabled: boolean) {
    controls.current.quiet = enabled;
    setQuiet(enabled);
  }
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      soften(true);
      choose(1);
    }
    let cancelled = false,
      dispose: (() => void) | undefined;
    import("./concert")
      .then(({ concert }) => {
        if (cancelled) return;
        dispose = concert(
          canvas.current!,
          audio.current!,
          controls.current,
          () => setLoading(false),
        );
      })
      .catch((e) => {
        console.error(e);
        setFailure(
          "Unable to start 3D. Check WebGL 2 and hardware acceleration.",
        );
      });
    return () => {
      cancelled = true;
      dispose?.();
      el.close();
    };
  }, [audio]);

  useEffect(() => {
    const ctrl = controls.current;
    ctrl.frames = [];
    ctrl.song = song;
    ctrl.guest = 0;
    setGuest(0);
    const abort = new AbortController();
    let worker: Worker | undefined;
    async function prepare() {
      if (!file) {
        setStatus("Loading performance…");
        try {
          const response = await fetch(`/audio/${track.id}.cues`, {
            signal: abort.signal,
          });
          if (response.ok) {
            const bytes = await response.arrayBuffer();
            if (abort.signal.aborted) return;
            ctrl.frames = recording(bytes, track.seconds, track.id);
            setStatus("");
            return;
          }
        } catch {
          if (abort.signal.aborted) return;
        }
      }
      setStatus("Listening to track…");
      const bytes = file
        ? await file.arrayBuffer()
        : await (
            await fetch(track.audio, { signal: abort.signal })
          ).arrayBuffer();
      if (abort.signal.aborted) return;
      // Analyse a downsampled copy only. No filters or routing on the player.
      const context = new OfflineAudioContext(2, 1, 22050);
      const decoded = await context.decodeAudioData(bytes);
      if (abort.signal.aborted) return;
      const left = decoded.getChannelData(0).slice();
      const right =
        decoded.numberOfChannels > 1
          ? decoded.getChannelData(1).slice()
          : undefined;
      worker = new Worker(new URL("./analyze.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.onmessage = (e: MessageEvent<Cue[]>) => {
        if (abort.signal.aborted) return;
        // Keep register-based handoffs for duets and local uploads.
        if (!file && track.vocals !== "duet")
          for (const cue of e.data) {
            const voice = Math.max(cue.seven, cue.bassist);
            cue.seven = track.vocals === "bassist" ? 0 : voice;
            cue.bassist = track.vocals === "bassist" ? voice : 0;
          }
        ctrl.frames = file ? e.data : stageTrack(e.data, track.id);
        setStatus("");
        worker?.terminate();
      };
      worker.onerror = () => setStatus("Audio analysis unavailable");
      worker.postMessage(
        { left, right, rate: decoded.sampleRate },
        right ? [left.buffer, right.buffer] : [left.buffer],
      );
    }
    prepare().catch(() => {
      if (!abort.signal.aborted) setStatus("Audio analysis unavailable");
    });
    return () => {
      abort.abort();
      worker?.terminate();
    };
  }, [track, file, controls, song]);
  const title = file?.name.replace(/\.[^.]+$/, "") ?? track?.title;
  return (
    <dialog
      ref={dialog}
      className={"rave" + (hidden ? " minimal" : "")}
      aria-label="Dead Herd 3D rave"
      onCancel={(e) => {
        e.preventDefault();
        exit();
      }}
      onKeyDown={(e) => {
        if (e.key >= "1" && e.key <= "9") choose(Number(e.key) - 1);
        if (e.key.toLowerCase() === "h") setHidden((h) => !h);
        if (
          e.code === "Space" &&
          (e.target as HTMLElement).tagName !== "BUTTON"
        ) {
          e.preventDefault();
          toggle(index);
        }
      }}
    >
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="Interactive concert. Tap to start a crowd wave, drag to look around, scroll or pinch to zoom, use WASD to move. Number keys switch cameras."
      />
      <div className="rave-head">
        <img src="/images/wordmark.webp" alt="Dead Herd" />
        <span className="rave-label">3D Rave</span>
        <input
          hidden
          type="file"
          accept="audio/*"
          ref={upload}
          onChange={(e) => {
            const selected = e.target.files?.[0];
            if (selected) player.openFile(selected);
            e.target.value = "";
          }}
        />
        <button
          onClick={() => upload.current?.click()}
          aria-label="Open local audio"
          title="Play an audio file from this device"
        >
          <svg className="icon" viewBox="0 0 24 24">
            <path d="M4 15v5h16v-5M12 15V3m-5 5 5-5 5 5" />
          </svg>
          <span>Open audio</span>
        </button>
        <button
          aria-label="Reduce lighting and motion"
          title="Reduce lighting and motion"
          aria-pressed={quiet}
          onClick={() => soften(!quiet)}
        >
          <svg className="icon" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1" />
          </svg>
        </button>
        <button
          aria-label="Fullscreen"
          title="Fullscreen"
          onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen();
            else
              void dialog.current
                ?.requestFullscreen?.()
                .catch(() => setStatus("Fullscreen unavailable"));
          }}
        >
          <svg className="icon" viewBox="0 0 24 24">
            <path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6" />
          </svg>
        </button>
        <button aria-label="Leave rave" title="Leave rave" onClick={exit}>
          <Icon name="close" />
        </button>
      </div>
      <button
        className="hide-ui"
        aria-label={hidden ? "Show controls" : "Hide controls"}
        title="Toggle controls (H)"
        onClick={() => setHidden((h) => !h)}
      >
        <svg className="icon" viewBox="0 0 24 24">
          <path d="M1 12Q12-4 23 12Q12 28 1 12Z" />
          <circle cx="12" cy="12" r="3" />
          {hidden && <path d="M3 3l18 18" />}
        </svg>
      </button>
      {(failure || loading || error) && (
        <div className="rave-message" role="status">
          {error || failure || "Building the stage…"}
        </div>
      )}
      <div className="rave-foot">
        <div className="rave-views" role="group" aria-label="Camera">
          {views.map((name, i) => (
            <button
              key={name}
              aria-pressed={view === i}
              title={i === 8 ? "Press again for the next guest" : name}
              onClick={() => {
                choose(i);
                canvas.current?.focus();
              }}
            >
              <small>0{i + 1}</small>
              {name}
            </button>
          ))}
        </div>
        <div className="rave-player">
          {track && <img src={track.cover} alt="" />}
          {view === 8 && (
            <div className="guest-name" aria-live="polite">
              <strong>{featured.name}</strong> {featured.instrument}
            </div>
          )}
          <div className="rave-title">
            <strong>{title}</strong>
            <small>{status || "Dead Herd"}</small>
          </div>
          <div className="rave-transport">
            <button aria-label="Previous track" onClick={() => skip(-1)}>
              <Icon name="next" />
            </button>
            <button
              className="rave-play"
              aria-label={playing ? "Pause" : "Play"}
              onClick={() => toggle(index)}
            >
              <Icon name={playing ? "pause" : "play"} />
            </button>
            <button aria-label="Next track" onClick={() => skip(1)}>
              <Icon name="next" />
            </button>
          </div>
          <label>
            <time>{formatTime(position)}</time>
            <input
              aria-label="Concert timeline"
              type="range"
              min="0"
              step=".1"
              max={duration}
              value={position}
              onChange={(e) => seek(Number(e.target.value))}
              style={{
                background: `linear-gradient(to right,var(--accent) ${(position / (duration || 1)) * 100}%,#ffffff4a 0)`,
              }}
            />
            <time>{formatTime(duration)}</time>
          </label>
          <small className="rave-help">
            Drag to look · Scroll to zoom
            <br />
            WASD to move · Tap for a wave
          </small>
        </div>
      </div>
    </dialog>
  );
}
