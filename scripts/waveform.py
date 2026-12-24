"""Print player metadata from one master, e.g. python scripts/waveform.py move."""
import argparse
import json
from pathlib import Path

import miniaudio
import numpy as np


def waveform(song):
    path = Path("public/audio") / (song + ".mp3")
    decoded = miniaudio.decode_file(str(path), nchannels=1, sample_rate=22050,
                                    output_format=miniaudio.SampleFormat.FLOAT32)
    samples = np.asarray(decoded.samples)
    rms = np.array([np.sqrt(np.mean(block ** 2)) for block in np.array_split(samples, 180)])
    # Compress the dynamic range so quiet passages remain visible.
    heights = np.rint(97 * (rms / max(rms.max(), 1e-8)) ** .65)
    return {"seconds": len(samples) / decoded.sample_rate, "wave": heights.astype(int).tolist()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("song")
    print(json.dumps(waveform(parser.parse_args().song)))
