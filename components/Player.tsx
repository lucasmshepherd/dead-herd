import { tracks } from "../data/tracks";
import type { usePlayer } from "../hooks/usePlayer";
import { Icon } from "./Icon";
import Waveform from "./Waveform";

type Props = {
  player: ReturnType<typeof usePlayer>;
  lyrics: () => void;
  share: () => void;
};

export default function Player({ player, lyrics, share }: Props) {
  const { index, playing, position, duration, toggle, skip, seek, close } =
    player;
  const track = tracks[index];
  if (!track) return null;
  return (
    <section className="dock" aria-label="Audio player">
      <div className="wrap">
        <div className="now">
          <img id="cover" src={track.cover} alt="" />
          <div>
            <strong id="title">{track.title}</strong>
            <small>Dead Herd</small>
          </div>
        </div>
        <div className="transport">
          <button
            id="prev"
            aria-label="Previous single"
            onClick={() => skip(-1)}
          >
            <Icon name="next" />
          </button>
          <button
            id="toggle"
            aria-label={playing ? "Pause" : "Play"}
            onClick={() => toggle(index)}
          >
            <Icon name={playing ? "pause" : "play"} />
          </button>
          <button aria-label="Next single" onClick={() => skip(1)}>
            <Icon name="next" />
          </button>
        </div>
        <Waveform
          key={track.id}
          wave={track.wave}
          duration={duration}
          position={position}
          onSeek={seek}
        />
        <div className="tools">
          <button aria-label="Lyrics" title="Lyrics" onClick={lyrics}>
            <Icon name="text" />
          </button>
          <button
            aria-label="Share this single"
            title="Share this single"
            onClick={share}
          >
            <Icon name="share" />
          </button>
          <button aria-label="Close player" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
      </div>
    </section>
  );
}
