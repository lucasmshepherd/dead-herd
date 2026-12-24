import { useCallback, useEffect, useRef, useState } from "react";
import { tracks } from "../data/tracks";

export function formatTime(seconds: number) {
  return (
    Math.floor(seconds / 60) +
    ":" +
    String(Math.floor(seconds % 60)).padStart(2, "0")
  );
}

function writeHash(id: string) {
  const path = location.pathname + location.search;
  history.replaceState(history.state, "", id ? path + "#" + id : path);
}

export function usePlayer() {
  const audio = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const queue = useRef(false);
  const pending = useRef<number | null>(null);
  const local = useRef<string | null>(null);
  const download = useRef<AbortController | null>(null);

  const resetSeek = useCallback(() => {
    download.current?.abort();
    download.current = null;
    if (local.current) URL.revokeObjectURL(local.current);
    local.current = null;
    pending.current = null;
  }, []);

  useEffect(() => resetSeek, [resetSeek]);

  const select = useCallback(
    (i: number, recording?: File) => {
      const el = audio.current!;
      el.pause();
      resetSeek();
      setPlaying(false);
      setError("");
      setIndex(i);
      setFile(recording ?? null);
      setPosition(0);
      if (recording) {
        local.current = URL.createObjectURL(recording);
        el.src = local.current;
        setDuration(0);
        return;
      }
      if (i < 0) {
        el.removeAttribute("src");
        el.load();
        document.title = "Dead Herd — Singles";
        return;
      }
      const track = tracks[i];
      el.preload = "metadata";
      el.src = track.audio;
      setDuration(track.seconds);
      document.title = track.title + " — Dead Herd";
    },
    [resetSeek],
  );

  // Direct links select the track without autoplaying on a new visit.
  useEffect(() => {
    function readHash() {
      const i = tracks.findIndex((t) => location.hash === "#" + t.id);
      if (i < 0) return;
      queue.current = false;
      select(i);
      document
        .getElementById("single-" + tracks[i].id)
        ?.scrollIntoView?.({ block: "center" });
    }
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, [select]);

  function play() {
    const el = audio.current!;
    setError("");
    if (el.ended) el.currentTime = 0;
    el.play().catch((reason: unknown) => {
      if (reason instanceof DOMException && reason.name === "AbortError")
        return;
      setError("Playback failed. Press play to retry.");
    });
  }

  function start(i: number, playQueue = false) {
    queue.current = playQueue;
    select(i);
    writeHash(tracks[i].id);
    play();
  }

  function toggle(i: number) {
    if (index !== i) return start(i);
    writeHash(tracks[i]?.id ?? "");
    if (audio.current!.paused) play();
    else audio.current!.pause();
  }

  function close() {
    queue.current = false;
    select(-1);
    if (tracks.some((t) => location.hash === "#" + t.id)) writeHash("");
  }

  // A host without HTTP range support may not seek beyond buffered audio.
  // Fetch only the current file, only on demand, and release it on track change.
  async function useLocalCopy() {
    if (download.current || local.current) return;
    const job = new AbortController();
    download.current = job;
    try {
      const response = await fetch(tracks[index].audio, { signal: job.signal });
      if (!response.ok) throw new Error("Audio unavailable");
      const blob = await response.blob();
      if (job.signal.aborted) return;
      const el = audio.current!;
      const resume = !el.paused;
      local.current = URL.createObjectURL(blob);
      el.src = local.current;
      el.preload = "auto";
      el.load();
      if (resume) play();
    } catch {
      if (!job.signal.aborted) {
        pending.current = null;
        setPosition(audio.current!.currentTime);
        setError("Unable to seek. Please try again.");
      }
    } finally {
      if (download.current === job) download.current = null;
    }
  }

  function seek(seconds: number) {
    const el = audio.current!;
    const length =
      Number.isFinite(el.duration) && el.duration > 0 ? el.duration : duration;
    const target = Math.max(0, Math.min(seconds, length));
    pending.current = target;
    setPosition(target);
    if (download.current) return;
    if (el.readyState === 0) {
      el.preload = "auto";
      return;
    }
    const ranges = el.seekable;
    const inRange = Array.from({ length: ranges.length }, (_, i) => i).some(
      (i) => ranges.start(i) <= target && ranges.end(i) + 0.01 >= target,
    );
    if (target > 0 && !local.current && !inRange) {
      void useLocalCopy();
      return;
    }
    el.currentTime = target;
    if (!el.seeking) finishSeek();
  }

  function finishSeek() {
    if (pending.current === null || download.current) return;
    const actual = audio.current!.currentTime;
    if (!local.current && Math.abs(actual - pending.current) > 1) {
      void useLocalCopy();
      return;
    }
    pending.current = null;
    setPosition(actual);
  }

  const audioProps = {
    ref: audio,
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onTimeUpdate: () => {
      if (pending.current === null) setPosition(audio.current!.currentTime);
    },
    onLoadedMetadata: () => {
      const length = audio.current!.duration;
      if (Number.isFinite(length) && length > 0) setDuration(length);
      if (pending.current !== null) seek(pending.current);
    },
    onSeeked: finishSeek,
    onEnded: () => {
      if (queue.current && index + 1 < tracks.length) start(index + 1, true);
      else {
        queue.current = false;
        setPlaying(false);
      }
    },
    onError: () => {
      if (audio.current?.hasAttribute("src"))
        setError("Unable to load this recording.");
    },
  };

  return {
    file,
    openFile: (recording: File) => {
      queue.current = false;
      select(tracks.length, recording);
      writeHash("");
      play();
    },
    audioProps,
    index,
    playing,
    position,
    duration,
    error,
    seek,
    close,
    toggle,
    playAll: () => start(0, true),
    skip: (step: number) =>
      start(((file && step > 0 ? -1 : index) + step + tracks.length) % tracks.length, queue.current),
  };
}
