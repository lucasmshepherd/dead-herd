"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { tracks, type Track } from "../data/tracks";
import { formatTime, usePlayer } from "../hooks/usePlayer";
import { Icon } from "./Icon";
import Featured from "./Featured";
import LabelLink from "./LabelLink";
import Player from "./Player";
import Rave from "./rave/Rave";

type Panel = { kind: string; title: string; body: ReactNode; url?: string };
const about: Panel = {
  kind: "About",
  title: "Dead Herd",
  body: (
    <>
      <p>
        Dead Herd is the sound of a civilization eating itself alive. A collision
        of industrial metal, filthy electronic bass, underground hip-hop, and the
        collective rage of a generation raised on propaganda and prescription
        happiness.
      </p>
      <p>
        We make music for the overworked, the overlooked, the overdosed, and the
        overexposed. For everyone who was told to keep their head down, stay in
        line, and be grateful for the fence.
      </p>
      <p>Part protest. Part party. Part psychological experiment.</p>
      <p>
        <strong>Turn it up. Scare the shepherd.</strong>
      </p>
      <p>
        Our label · <LabelLink />
      </p>
    </>
  ),
};

export default function MusicPage() {
  const player = usePlayer();
  const [rave, setRave] = useState(false);
  function enterRave() {
    if (!player.playing) player.toggle(Math.max(0,player.index));
    setRave(true);
  }
  const [panel, setPanel] = useState<Panel | null>(null);
  const [notice, setNotice] = useState("");
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timeout.current) clearTimeout(timeout.current);
    },
    [],
  );

  function lyrics(track: Track) {
    setPanel({ kind: "Lyrics", title: track.title, body: track.lyrics });
  }

  async function share(track?: Track) {
    const url = new URL(location.href);
    url.hash = track?.id ?? "";
    try {
      await navigator.clipboard.writeText(url.href);
      setNotice(track ? "Single link copied" : "Page link copied");
      if (timeout.current) clearTimeout(timeout.current);
      timeout.current = setTimeout(() => setNotice(""), 3500);
    } catch {
      setPanel({
        kind: "Share",
        title: track?.title ?? "Dead Herd",
        url: url.href,
        body: "Select and copy this link.",
      });
    }
  }

  const current = tracks[player.index];
  return (
    <>
      <header>
        <div className="wrap">
          <a className="brand" href="#top" aria-label="Dead Herd home">
            <img src="/images/wordmark.webp" alt="Dead Herd" />
          </a>
          <nav aria-label="Main">
            <button className="enter-rave" onClick={enterRave}>
              <svg className="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M2 10v4m5-9v14m5-17v20m5-15v10m5-8v6"/></svg>
              Enter rave
            </button>
            <a href="#singles">Singles</a>
            <button onClick={() => setPanel(about)}>About</button>
            <button
              id="sharePage"
              aria-label="Share Dead Herd"
              onClick={() => share()}
            >
              <Icon name="share" />
              <span>Share</span>
            </button>
          </nav>
        </div>
      </header>
      <main>
        <Featured
          playing={player.playing}
          current={player.index}
          dialogOpen={!!panel || rave}
          toggle={player.toggle}
          lyrics={(i) => lyrics(tracks[i])}
        />
        <section id="singles" className="wrap">
          <div className="section-head">
            <h2>
              <b aria-hidden="true" />
              Singles
            </h2>
            <div className="line" />
            <button id="all" onClick={player.playAll}>
              <Icon name="queue" />
              Play all
            </button>
          </div>
          <div className="covers">
            {tracks.map((track, i) => {
              const live = player.index === i && player.playing;
              return (
                <article
                  key={track.id}
                  id={"single-" + track.id}
                  className={live ? "live" : undefined}
                >
                  <a
                    href={"#" + track.id}
                    aria-label={(live ? "Pause " : "Play ") + track.title}
                    onClick={(e) => {
                      if (
                        e.metaKey ||
                        e.ctrlKey ||
                        e.shiftKey ||
                        e.altKey ||
                        e.button !== 0
                      )
                        return;
                      e.preventDefault();
                      player.toggle(i);
                    }}
                  >
                    <div className="art">
                      <img src={track.cover} alt={track.alt} />
                      <span>
                        <Icon name={live ? "pause" : "play"} />
                      </span>
                    </div>
                    <h3>{track.title}</h3>
                  </a>
                  <div className="meta">
                    <time>{formatTime(track.seconds)}</time>
                    <button
                      aria-label={"Lyrics for " + track.title}
                      onClick={() => lyrics(track)}
                    >
                      Lyrics
                    </button>
                    <button
                      title="Copy single link"
                      aria-label={"Copy link to " + track.title}
                      onClick={() => share(track)}
                    >
                      <Icon name="link" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
      <Player
        player={player}
        lyrics={() => lyrics(current)}
        share={() => share(current)}
      />
      <audio preload="none" {...player.audioProps} />
      {rave && <Rave player={player} exit={()=>{
        if(player.file) player.close();
        setRave(false)
      }}/>}
      {panel && <Details panel={panel} close={() => setPanel(null)} />}
      <p id="notice" role="status">
        {notice || player.error}
      </p>
    </>
  );
}

function Details({ panel, close }: { panel: Panel; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector("input")?.select();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="dialogTitle"
      onClose={close}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom
        )
          event.currentTarget.close();
      }}
    >
      <div className="modal-head">
        <span className="eyebrow">{panel.kind}</span>
        <button
          id="exit"
          aria-label="Close dialog"
          onClick={() => dialog.current?.close()}
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="content">
        <h2 id="dialogTitle">{panel.title}</h2>
        <div id="message">
          {panel.url && (
            <input
              aria-label="Link to copy"
              readOnly
              value={panel.url}
              onFocus={(e) => e.currentTarget.select()}
            />
          )}
          {panel.body}
        </div>
      </div>
    </dialog>
  );
}
