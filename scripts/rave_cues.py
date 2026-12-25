"""Bake the stereo masters into seekable 50 Hz performance cues.

Run from the project root with Python, numpy, scipy, miniaudio and onnxruntime.
Supply local model files under .audio-review, excluded from the site:
ht.onnx = StemSplitio/htdemucs-6s-onnx / htdemucs_6s.onnx
tags.onnx = arnoldatse/volutora-sound-models / efficientat-mn04-3s.onnx
Use --reuse only when the masters and model files haven't changed.
"""
import argparse
import csv
from pathlib import Path

import miniaudio
import numpy as np
import onnxruntime as ort
from scipy.io import wavfile
from scipy.ndimage import gaussian_filter1d, median_filter, maximum_filter1d
from scipy.signal import butter, sosfilt, find_peaks, resample_poly

CACHE = Path(".audio-review")
AUDIO = Path("public/audio")
FPS = 50
HOP = 441
# Seconds on the media clock. Laughter takes priority over both vocalists.
SHOW = {
    "bite": ("seven", 41.8, 301.7, [(39.55, 41.7), (287.04, 288.8),
        (303.6, 304.08), (307.94, 308.68)]),
    "floor": ("seven", 10.1, 315.1, [(102.04, 105.05), (207.96, 208.46)]),
    "louder": ("bassist", 25, 292, []),
    "drop": ("seven", 20.2, 327.9, [(357.52, 359.3)]),
    "move": ("seven", 22.9, 325.7, [(19.76, 21.96), (328.38, 329.28), (333.58, 335.68)]),
    "break": ("seven", 18, 249, []),
    "cheese": ("seven", 12.4, 258.8, []),
    "ride": ("seven", 17.8, 232, []),
    "mama": ("seven", 7.04, 211.88, []),
    "broke": ("seven", 15, 175, []),
    "hush": ("seven", 8.72, 183.66, [(82.56, 84.32)]),
    "low": ("seven", 12.2, 310.8, []),
    "snake": ("seven", 16, 353.5, []),
    "deep": ("seven", 14.5, 259.4, []),
    "hotbox": ("seven", 13.7, 261.4, []),
}

# Live mic windows in seconds, reviewed against the isolated voices. The
# remaining pitched chops, echoes and recorded announcements go to keys.
# Within each window the stem envelope still controls every syllable/rest.
SEVEN = {
    # Keep Seven on the counts, verses, whispers and screams. The
    # pitched stutters between choruses are triggered from the keys.
    "bite": [(12.54, 14.36), (19.12, 20.88), (25.42, 27.04), (38.24, 39.56),
             (53.54, 80.14), (81.68, 93.2),
             (98.02, 99.44), (101.92, 102.56), (105, 105.72), (107.92, 108.5),
             (111.34, 112.16), (117.86, 118.88),
             (124.26, 161.58), (163.12, 165.34), (170.62, 171.48), (177.22, 190.56),
             (199.06, 213.88), (214.08, 233.38), (235.42, 237), (242.34, 243.5),
             (248.16, 275.36), (276.88, 280.64), (282.42, 286.2),
             (294, 294.98), (300.26, 301.4),
             (305.2, 306.2), (310.5, 310.96)],
    "floor": [(12.66, 14.88), (19.38, 21.6), (51.4, 76.36),
              (78.62, 94.95), (95.58, 96.14), (97.94, 98.64), (101.3, 102.04),
              (107.24, 108.94), (114.18, 115.84), (121.36, 146.92), (149.1, 165.6),
              (178.4, 179.26), (192.46, 207.06), (208, 210.62), (211.8, 213.64),
              (216.56, 218.12), (224.22, 225.14), (228.46, 230.38), (232.72, 233.82), (234.68, 235.82),
              # The extra "one" between counts is a sampled repeat.
              (241.94, 242.26), (242.84, 243.18), (243.68, 244.04),
              (245.4, 245.74), (246.28, 246.64), (247.16, 247.5),
              (248.88, 249.22), (249.84, 250.4), (250.64, 251.12),
              (252.38, 252.78), (253.2, 253.72), (254.14, 254.6), (260.84, 261.64), (268.4, 269.94), (274.92, 297.62),
              (302.8, 304.8), (310.86, 312.16), (317.36, 318.98)],
    "snake": [(31, 42), (52.38, 54.42), (61.78, 86.24), (88.02, 91.98),
              (92.36, 106.8), (107.08, 121.08), (165.08, 183.46), (187.2, 203.02),
              (203.48, 216.34), (247.44, 253.02), (254.9, 260.4), (265.46, 267.78),
              (269.58, 275.18), (318.48, 320.22), (321.7, 342.22),
              (343.22, 347.96), (349.94, 353.78)],
    "deep": [(29.72, 56.38), (58.54, 63.66), (65.2, 66.32), (67.06, 70.76),
             (72.78, 77.48), (129.94, 142.9), (144.98, 146.12), (146.86, 150.2),
             (152.58, 158.74), (174.26, 185.18), (217.68, 218.46), (219, 220.16),
             (224.32, 225.38), (226.16, 227.18), (237.34, 241.26), (242.6, 247.32)],
    "hotbox": [(41.16, 67.04), (71.02, 72.68), (74.38, 75.66), (77.4, 82.94),
               (84.7, 86.62), (91.22, 93.6), (123.76, 135.18),
               (139.06, 140.8), (142.48, 143.78), (145.48, 150.38),
               (151.16, 152.26), (154.64, 156.26), (158.08, 159.52), (161.54, 163.06),
               (165, 166.22), (168.38, 169.84), (171.86, 173.06),
               (206.98, 208.64), (210.26, 211.9), (213.7, 215.38), (217.04, 218.7),
               (238.38, 242.32), (261.06, 262.6)],
    "low": [(18.06, 20.72), (38.42, 42.18), (45.34, 49.28),
            (51.28, 70.14), (70.7, 84.92), (88.46, 90.6), (91.02, 98.12),
            (142.5, 144.1), (145.28, 147.4), (148.58, 163), (166.32, 176.3),
            (188.46, 189.78), (191.72, 193.22), (194.94, 196.46), (198.12, 199.38),
            (252.88, 256.94), (259.54, 263.38), (265.94, 272.66), (278, 285.5),
            (291.62, 298.46), (302.56, 307.8), (318.08, 321.44)],
    "break": [(18, 20.7), (21.64, 24.74), (29.8, 38.18), (67.74, 79.36),
              (80.66, 82), (88.86, 90.4), (97.28, 108.68), (142.44, 157.14),
              (157.74, 161.4), (164.6, 167.2), (172.06, 190.62),
              (221.56, 228), (228.86, 231), (254.24, 255.36)],
    "cheese": [(12.36, 55.42), (57.24, 71.88), (72.8, 75.86), (84.46, 87.44),
               (87.86, 109.56), (110.42, 147.24), (148.4, 151.46),
               (160.06, 162.62), (163.26, 210.14), (212.44, 220.54),
               (224.18, 232.26), (238.46, 245.54), (250.8, 256.88)],
    "ride": [(15.86, 17.64), (45.8, 74.44), (76.16, 77.94), (79.96, 87.12),
             (140.36, 144.86), (146.58, 148.36), (150.68, 168.72),
             (170.8, 172.14), (177.92, 179.24), (192.04, 195.1), (205.78, 208.1),
             (212.86, 215.2), (219.84, 222.36), (227, 228.1), (229.22, 231.18)],
    # Two hummed phrases, then chopped samples until the first verse.
    "mama": [(7.78, 10.3), (11.1, 13.72), (42.32, 96.08),
             (105.1, 109.06), (118.42, 121), (134.16, 145.86),
             (146.78, 173.56), (182.84, 186.9), (187.96, 188.98),
             (190.26, 191.26), (193.32, 195.26), (195.62, 197.62)],
    "broke": [(10.7, 11.38), (18.08, 19.1), (34.58, 60.92), (61.96, 89.96),
              (117.96, 133.88), (135.26, 161.68), (173.12, 174.62)],
    # Leave the scratched intro, repeated syllables and looped bridge on keys.
    # The laugh ends in a sustained scream before the clean guitar break.
    "hush": [(13.78, 14.68), (16.22, 17.1), (18.68, 19.76),
             (24.18, 24.74), (29.02, 29.52), (31.46, 31.96), (33.86, 34.36),
             (36.26, 36.82), (37.5, 53.38), (57.7, 68.12),
             (70.06, 70.54), (72.48, 72.96), (74.9, 75.36), (76.72, 77.7),
             (81.56, 82.56), (84.32, 87.36), (91.16, 107.04),
             (109.26, 118.36), (123.02, 126.04), (134.72, 135.7),
             (144.36, 145.38), (145.86, 146.28), (146.82, 148.26),
             (148.26, 148.74), (149.22, 150.62), (150.68, 151.14),
             (151.64, 161.68), (161.98, 164.86)],
}
BASSIST = {
    # Leave gaps for the lead guitar, the heartbeat and the end of each
    # "turn it up" instead of tracking the distorted tail as another line.
    "louder": [(9.64, 12.88), (22.38, 24.18), (35.88, 58.72),
               (71.64, 74.04), (77.72, 81.5), (83.94, 92.78),
               (103.42, 117.14), (119.24, 120.16), (121.62, 122.14), (124.3, 125.72),
               (127.06, 128.86), (130.12, 131.82), (133.36, 134.88),
               (136.96, 137.9), (139.96, 140.94), (142.94, 143.94),
               (144.78, 154.26), (156.78, 165.3), (183.16, 210.46),
               (216.92, 219.56), (221.46, 222.46), (223.2, 227.2), (227.72, 228.72),
               (229.34, 230.44), (230.78, 233.16), (233.68, 238.2),
               (241.36, 269.78), (272.3, 274.38), (278, 279.86),
               (284, 288.88), (291.46, 293.22)],
    "snake": [(150, 165.08), (183.46, 187.2), (253.02, 254.9),
              (260.4, 262.54), (267.78, 269.58), (275.18, 277.3)],
    "deep": [(79.74, 80.64), (81.62, 84.94), (87.04, 92.12),
             (94.24, 95.04), (96.2, 99.64), (101.66, 106.44),
             (106.48, 106.92), (107.1, 107.58), (108.56, 129.94),
             (185.18, 188.94), (215.74, 217.68)],
    "hotbox": [(68.34, 71.02), (72.68, 74.38), (75.66, 77.4), (82.94, 84.7),
               (89.24, 91.22), (109.02, 109.62), (110.34, 123.76),
               (137.28, 139.06), (140.8, 142.48), (143.78, 145.48),
               (174.86, 179.44), (205, 206.98), (208.64, 210.26),
               (211.9, 213.7), (215.38, 217.04)],
    # Knox's pickups and verse, then Rivet's two isolated growls.
    "low": [(127.38, 127.8), (128.22, 128.68), (129.04, 142.5),
            (199.38, 201.44), (212.06, 214.16)],
    "break": [(51.74, 52.8), (79.36, 80.66), (108.68, 112.84),
              (115.46, 116.7), (119.34, 120.64), (123, 124.18),
              (127.44, 141.4), (170.66, 172.06), (190.62, 191.86),
              (194.28, 195.7), (197.98, 199.16), (201.74, 203),
              (228, 228.86), (235.52, 236.54)],
    "ride": [(10.06, 12.12), (29.88, 31.76), (44.08, 45.8), (74.44, 76.16),
             (77.94, 79.96), (87.12, 89.94), (93.76, 95.7), (100.86, 102.4),
             (107.92, 109.5), (114.9, 140.36), (144.86, 146.58), (148.36, 150.68),
             (168.72, 170.8), (183.62, 187.4), (198.24, 200.12), (231.36, 232.08)],
    # Four calls cross the sampled hook and the lead. The repeated
    # "every beam" is an echo, so leave it on keys between rap phrases.
    "mama": [(117.94, 118.34), (118.8, 119.18), (119.64, 120.02),
             (120.42, 120.84), (121, 129.34), (130.12, 134.16),
             (145.86, 146.78)],
    "broke": [(60.92, 61.96), (103.7, 117.96)],
}

# Restrict the headset to layered passages. Growls and distortion can
# otherwise look like an independent second harmonic series.
HARMONIES = {
    "bite": [(80.54, 93.2), (154.6, 165.34), (249, 275.36)],
    "floor": [(78.62, 94.95), (149.1, 165.6), (193.7, 206.6), (275.16, 287.6)],
    "louder": [(51.4, 58.72), (187, 199.6), (242, 263)],
    "drop": [(78, 85), (130, 136), (174, 180.96), (204, 215), (223, 232), (290, 298)],
    "move": [(125, 130), (169.8, 175.6), (218, 240), (252, 263)],
    "snake": [(76, 85.26), (89, 91.9), (180, 183.46), (325.86, 329.64)],
    "deep": [(58.54, 63.66), (72.78, 77.48), (152.58, 158.74), (237.34, 240)],
    "hotbox": [(81.54, 82.9), (210.46, 211.9)],
    "low": [(77, 83.64), (91.5, 98.12), (156.44, 162.9), (168.78, 176.3)],
    "break": [(97.28, 108.68), (172.06, 190.62)],
    "cheese": [(57.24, 69.94), (132, 145.3), (197.8, 210), (226, 232)],
    "ride": [(72, 87.12), (143, 158), (192.04, 195.1), (205.78, 215.2)],
    "mama": [(68.46, 90.94), (146.78, 169.4)],
    "broke": [(63, 84.86), (135.3, 156.92)],
    "hush": [(43.64, 44.28), (45.14, 45.68), (48.6, 53.38),
             (64.3, 65.36), (102.12, 107.04), (110.5, 113.8), (158.4, 161.66)],
}


def model(name):
    options = ort.SessionOptions()
    options.intra_op_num_threads = 6
    return ort.InferenceSession(str(CACHE / name), options)


def separate(song):
    mix = miniaudio.decode_file(str(AUDIO / (song + ".mp3")),
        output_format=miniaudio.SampleFormat.FLOAT32, nchannels=2, sample_rate=44100)
    audio = np.array(mix.samples).reshape(-1, 2).T
    size = audio.shape[1]
    scale = audio.mean(axis=0).std()
    # Discard the edge context on either end of each 7.8 second window.
    window, margin = 343980, 17640
    step = window - 2 * margin
    audio = np.pad(audio / scale, ((0, 0), (margin, window)), mode="reflect")
    stems = np.zeros((6, (size + 1) // 2), np.float32)
    net = model("ht.onnx")
    for start in range(0, size, step):
        block = audio[None, :, start:start + window]
        y = net.run(None, {"mix": block})[0][0].mean(axis=1) * scale
        dest = stems[:, start // 2:(start + step) // 2]
        dest[:] = y[:, margin:margin + 2 * dest.shape[1]].reshape(6, -1, 2).mean(axis=2)
    np.save(CACHE / song, stems)
    net = model("tags.onnx")
    for role, audio in [("d", stems[0]), ("g", stems[4]), ("o", stems[2] + stems[5])]:
        y = np.pad(resample_poly(audio, 640, 441), 48000)
        x = np.lib.stride_tricks.sliding_window_view(y, 96000)[::32000].copy()
        x /= np.maximum(.05, np.max(abs(x), axis=1, keepdims=True))
        tags = np.concatenate([net.run(None, {"waveform": x[i:i+12]})[0]
                               for i in range(0, len(x), 12)])
        np.save(CACHE / (song + role), tags)


def norm(x, floor, percentile=96):
    return np.clip((x-floor) / max(floor, np.percentile(x, percentile)-floor), 0, 1)


def level(y):
    return np.sqrt((y.reshape(-1, HOP)**2).mean(axis=1))


def spectrum(y):
    win = np.lib.stride_tricks.sliding_window_view(np.pad(y, 1024), 2048)[::HOP][:-1]
    return np.abs(np.fft.rfft(win * np.hanning(2048).astype('f')))


def attacks(spec, active, gap):
    flux = np.maximum(0, np.diff(spec, axis=0, prepend=spec[:1])).sum(axis=1)
    onset = norm(flux, max(0.08, np.percentile(flux, 99) * .105), 99.5) * active
    peaks = find_peaks(onset, distance=gap, prominence=.105)[0]
    result = np.zeros(len(spec))
    result[peaks] = .45 + .55 * onset[peaks]
    return result


def pitched(y, low, high, active):
    spec = spectrum(y)[:, low:high]
    pitch = np.log(1 + spec.argmax(axis=1) / low) / np.log(high / low)
    valid = np.flatnonzero(active)
    if len(valid):
        pitch = np.interp(np.arange(len(y)//HOP), valid, pitch[valid])
    else:
        pitch[:] = .5
    return median_filter(pitch, size=7), attacks(spec, active, 6)


def intervals(timeline, *sections):
    mask = np.zeros(len(timeline), dtype=bool)
    for start, end in sections:
        mask |= (timeline >= start) & (timeline < end)
    return mask


def backing_vocal(spec, voice, low_register):
    # Require two sustained harmonic series in the isolated vocal stem.
    # Discard partials explained by the strongest voice before scoring
    # a second singer. Loudness alone would double every belted solo.
    first = 7 if low_register else 9
    bins = np.arange(first, 47)[:, None] * np.arange(1, 6)
    band = spec[:, :240]
    peaks = maximum_filter1d(band, 3, axis=1)[:, bins]
    # A wide noisy consonant can excite every bin at once.
    peaks = np.maximum(0, peaks - 1.6 * band.mean(axis=1)[:,None,None])
    strength = np.sqrt(peaks[:, :, 0] * peaks[:, :, 1]) + peaks[:, :, 2:].mean(axis=2)
    root = strength.argmax(axis=1) + first
    residual = abs(bins - np.rint(bins / root[:, None, None]) * root[:, None, None]) > 3
    independent = peaks * residual
    separate = (residual[:, :, :2].all(axis=2) & residual[:, :, 2:].any(axis=2))
    score = np.sqrt(independent[:,:,0] * independent[:,:,1]) + independent[:,:,2:].mean(axis=2)
    ratio = (score * separate).max(axis=1) / (strength.max(axis=1) + .001)
    threshold = .66 if low_register else .52
    layer = gaussian_filter1d(((ratio > threshold) & (voice > .18)).astype(float), 8)
    return voice * np.clip((layer - .32) * 5, 0, 1)


def loop_mask(spec, hits):
    # Repeated attacks with the same spectrum and spacing form a keyboard
    # phrase. Compare 3 adjacent occurrences, allowing 40 ms of timing jitter.
    events = np.flatnonzero(hits)
    shape = np.add.reduceat(spec[events], np.arange(0, spec.shape[1], 8), axis=1)
    shape /= np.linalg.norm(shape, axis=1, keepdims=True) + .001
    mask = np.zeros(len(hits), dtype=bool)
    for j, t in enumerate(events):
        for i in range(j - 1, -1, -1):
            gap = t - events[i]
            if gap > 2 * FPS:
                break
            k = np.searchsorted(events, t + gap - 2)
            if k >= len(events) or abs(events[k] - t - gap) > 2:
                continue
            if min(shape[i] @ shape[j], shape[j] @ shape[k]) > .84:
                mask[events[i]:events[k] + 10] = True
    return mask


def move_voices(timeline, vocal):
    # Keep the whispered exchanges. Hand the sampled vowel runs, repeated
    # echoes and the synth that follows the held "day" to the keyboard.
    backing = intervals(timeline, (0, 9.2), (10.18, 13.75), (15.36, 17.2),
        (23, 25.35), (29.95, 34.92), (67.65, 70.02), (70.52, 73.26),
        (73.76, 75.83), (77, 79.08), (94.92, 96.34), (98.79, 104.85),
        (105.98, 111.32), (161.68, 163.03), (164.5, 166.54), (167.74, 169.78),
        (191.52, 192.42), (204.36, 205.27), (240.64, 243), (266.38, 274.68),
        (276.34, 277.87), (280.56, 285.86), (325.65, 326.44), (328.04, 331.69),
        (332.48, 335.92))
    backing |= intervals(timeline, (96.34, 98.79))
    vocal[backing] = 0
    # Seven leads. The bassist answers the live calls.
    replies = intervals(timeline, (79.76, 82.17),
        (176.98, 178.55), (180.23, 181.8), (183.46, 185.18), (186.63, 188.06),
        (249.26, 250.82))
    for start in [70.02, 73.26, 76.5, 83, 89.48, 105.58, 164, 167.24,
                  170.48, 173.72, 193.05, 199.53]:
        replies |= (timeline >= start) & (timeline < start + .5)
    for i in range(3):
        start = 244.42 + i * 1.62
        replies |= (timeline >= start) & (timeline < start + 1.10)
    for i in range(4):
        start = 292.31 + i * 1.62
        replies |= (timeline >= start) & (timeline < start + .79)
    return vocal * ~replies, vocal * replies


def midrange(song, count):
    """RMS excursion envelope from the master, one value per 20 ms frame."""
    mix = miniaudio.decode_file(str(AUDIO / (song + ".mp3")), nchannels=1,
        output_format=miniaudio.SampleFormat.FLOAT32, sample_rate=22050)
    band = butter(3, [250, 2400], btype="bandpass", fs=22050, output="sos")
    samples = sosfilt(band, np.asarray(mix.samples))[:count * HOP]
    rms = level(np.pad(samples, (0, count * HOP - len(samples))))
    return norm(rms, .002, 98)


def bake(song, rows, export_stems=False):
    vocalist, intro, outro, laughs = SHOW[song]
    stems = np.load(CACHE / (song + ".npy"))
    if export_stems:
        # Keep the unpadded analysis sources outside the public music player.
        folder = Path("stems") / song
        folder.mkdir(exist_ok=True, parents=True)
        names = ("drums", "bass", "other", "vocals", "guitar", "piano")
        for name, source in zip(names, stems):
            wavfile.write(folder / (name + ".wav"), 22050, source)
    stems = np.pad(stems, ((0, 0), (0, -stems.shape[1] % HOP)))
    drums, bass, other, voice, guitar, piano = stems
    timeline = np.arange(stems.shape[1] // HOP) / FPS

    def tags(role):
        scores = np.load(CACHE / (song + role + ".npy"))
        return lambda *ids: np.interp(timeline, np.arange(len(scores)), scores[:, ids].max(axis=1))

    # AudioSet instrument evidence from each isolated source. Gate it with
    # short-window signal levels so a three-second tag never fills a rest.
    d, g, o = tags("d"), tags("g"), tags("o")
    def part(y, floor, mask=True):
        x = gaussian_filter1d(level(y), 2)
        return norm(x, floor) * mask * (maximum_filter1d(x, 7) > floor * 1.5)

    low = part(bass, .009)
    lead = part(guitar, .006, g(140, 141, 143) > .053)
    # Demucs groups synthesizers with other instruments, not just piano.
    synth = piano + other
    keys = part(synth, .004, (o(152, 153, 154, 155, 156, 157, 158, 159) > .062) | (level(piano) > .005))
    if song == "break":
        # The stuttered vowel under the lullaby and the last music box
        # bleed into guitar. The chimes are played by the keyboard.
        lead *= intervals(timeline, (3.88, 18.8), (37.8, 221.5), (231, 251.78))
        bells = intervals(timeline, (11.36, 18.44), (150, 157.7), (221.56, 229),
                          (251.6, 254.2))
        keys[bells] = part(synth, .001)[bells]
    if song == "cheese":
        lead *= intervals(timeline, (5.9, 9), (35, 41), (55.74, 69.94),
                          (75.2, 107.5), (132.3, 145.2), (151.2, 161),
                          (186.5, 195.1), (197.8, 238), (258.9, 264.2))
        bells = intervals(timeline, (0, 5.9), (9, 12.36), (163, 175),
                          (238, 249), (264.2, 267.6))
        keys[bells] = part(synth, .001)[bells]
    if song == "ride":
        # The bowed intro and coda share the guitar stem with the riff.
        strings = intervals(timeline, (0, 4.4), (7.28, 10.12), (215.6, 229.1))
        lead[strings] = 0
        synth = synth + guitar * np.repeat(strings, HOP)
        keys[strings] = part(synth, .002)[strings]
    if song == "mama":
        # Separate the strums from brass swells and the clock ticks
        # during the opening and the spoken exchange.
        lead *= intervals(timeline, (104.92, 109), (118.36, 121.64),
                          (161.4, 163.6), (182.86, 185.92))
        brass = intervals(timeline, (0, 14.26), (82.86, 87.58), (208.8, 210.1))
        ticks = intervals(timeline, (0, 5.78), (186.58, 198.9))
        synth = synth + guitar * np.repeat(brass, HOP) + drums * np.repeat(ticks, HOP)
        bells = brass | ticks
        keys[bells] = part(synth, .001)[bells]
    # Only reassign a source where listening confirms the instrument.
    # A long bent guitar note often lands in the vocal or synth channel.
    if song == "bite":
        bells = intervals(timeline, (0, 37.56), (306.24, 310.4))
        lead = part(guitar, .006, intervals(timeline, (47.5, 52), (154.5, 165.24),
                                            (233.56, 235.6), (248.18, 275.24)))
        synth += guitar * np.repeat(bells, HOP)
        keys[bells] = part(synth, .001)[bells]
    if song == "floor":
        lead = part(guitar, .006, intervals(timeline, (77, 78.4), (137, 147.18),
                                            (151.54, 165.36), (165.5, 178.56),
                                            (235.18, 258.26), (297.6, 302.86)))
        # The opening riff and the post-chorus pitched hook are loops.
        hook = intervals(timeline, (0, 38.18), (99, 109), (179.22, 193.24),
                         (218.66, 224.16), (305, 314.8))
        synth += guitar * np.repeat(hook, HOP)
        keys[hook] = part(synth, .002)[hook]
    if song == "louder":
        lead = part(guitar, .006, intervals(timeline, (6.22, 58.84), (74.22, 90.6),
                    (105, 116.96), (125.78, 133.36), (144.2, 165.14), (183, 210.34),
                    (216.88, 238.2), (241, 265.52), (281.52, 295.84)))
    if song == "snake":
        # The highest bends bleed into vocals during each long solo.
        solo = intervals(timeline, (146.9, 149.96), (237.9, 247.44), (293.94, 318.46))
        guitar = guitar + voice * np.repeat(solo, HOP)
        lead = part(guitar, .005, intervals(timeline, (0, 31), (41.88, 49.74),
                    (57.12, 61.92), (85.94, 88.9), (96, 120.84), (121.56, 165.08),
                    (180.92, 203.44), (207.48, 247.86), (262.48, 318.64),
                    (320.04, 335.98), (344.2, 350), (353.7, 361.4)))
    if song == "deep":
        bends = intervals(timeline, (0, 7), (231, 237.44))
        guitar = guitar + (other + voice) * np.repeat(bends, HOP)
        lead = part(guitar, .005, intervals(timeline, (0, 28.08), (56.04, 58.56),
                    (63.32, 67.18), (70.62, 73.06), (76.56, 106.64), (143.12, 147),
                    (150.36, 152.86), (156.26, 160.2), (187.84, 217.6),
                    (222.94, 237.44), (238, 242.8), (252, 254), (258.16, 260.8)))
        bells = timeline >= 260.82
        keys[bells] = part(synth, .001)[bells]
    if song == "hotbox":
        lead = part(guitar, .006, intervals(timeline, (0, 10.98), (18.58, 21.38),
                    (25.54, 28), (32.48, 36.76), (38.5, 41.36), (69.16, 110.98), (134.3, 150.3), (169.64, 172.44), (178.38, 233.54),
                    (243.96, 245.1), (258.8, 259.7)))
        bells = intervals(timeline, (10.94, 13.64), (150.8, 165.08), (233.5, 237.9),
                          (247.86, 258.8), (261, 267.14))
        keys[bells] = part(synth, .001)[bells]
    if song == "low":
        # Follow the wah bends and solos through dips in the guitar tag.
        riffs = intervals(timeline, (.12, 16.08), (27.5, 39.18), (69.84, 71.94),
                          (76.34, 130.34), (156.42, 266.08), (285.52, 315))
        lead = part(guitar, .006, riffs)
        # Separation puts the sustained vowel above the closing riff
        # in guitar. Track its 740 Hz harmonic only during those two holds.
        holds = intervals(timeline, (291.9, 297.44), (304.86, 307.8))
        overtone = sosfilt(butter(4, (720, 765), 'bandpass', fs=22050, output='sos'), guitar)
        voice = voice + overtone * np.repeat(holds, HOP)
    if song == "hush":
        # The distorted riff drops below the guitar tag threshold on the
        # first downbeat. Follow the isolated guitar through the full riff.
        riff = intervals(timeline, (19.64, 36.18), (58.4, 91.32),
                         (116.32, 136.2), (145.36, 151.86), (164.58, 188.8))
        lead[riff] = part(guitar, .006)[riff]
        lead[intervals(timeline, (2.62, 4.28), (7.44, 8.68), (136.26, 145.32))] = 0
    if song == "broke":
        # Brass stabs behind the verse leak into guitar.
        lead *= intervals(timeline, (0, 6.18), (154.7, 161.64))
        brass = intervals(timeline, (6.18, 8.48), (114.5, 118.4), (183.1, 189))
        synth = synth + guitar * np.repeat(brass, HOP)
        keys[brass] = part(synth, .002)[brass]
    if song == "move":
        # Audible distorted chords and strums, excluding the pitched
        # "name" echo and the gated synth that bleed into the guitar stem.
        lead *= intervals(timeline, (7, 9.3), (51, 63.6), (67.65, 70.06),
                          (84.3, 94.4), (108.8, 112), (226.32, 231))
        bells = intervals(timeline, (.18, 5.28), (10.55, 13.85), (125.25, 135.5),
                          (273.15, 279.55), (299, 325.6), (329.28, 333.58))
        keys[bells] = part(synth, .002)[bells]
        # The sparse chimes under "When I was little" are far quieter
        # than the drops. Normalize those notes within the verse.
        verse = intervals(timeline, (205.25, 218.6))
        keys[verse] = norm(gaussian_filter1d(level(synth)[verse], 2), .0001)
        keys[timeline >= 333.58] = 0
    if song == "drop":
        # Bells, strings and the pitched vocal loop leak into the guitar
        # source. Keep the strummed sections and cue the opening bell on keys.
        lead *= ((timeline >= 174.3) & (timeline < 183)) | ((timeline >= 216.9) & (timeline < 222.5))
        bells = (timeline >= 14.1) & (timeline < 19.3)
        keys[bells] = part(synth + guitar, .003)[bells]
        synth = synth + guitar * np.repeat(bells, HOP)
    low_note, pluck = pitched(bass, 3, 17, low > .04)
    note, pick = pitched(guitar, 8, 92, lead > .04)
    texture = spectrum(other)[:, 12:600]
    fx = attacks(texture, level(other) > .004, 7)
    loops = loop_mask(texture, fx)
    keys = np.maximum(keys, part(other, .003, loops))
    del texture
    percussion = spectrum(drums)
    active = maximum_filter1d(level(drums), 5) > .008
    kick = attacks(percussion[:, 2:14], active, 5)
    snare = attacks(percussion[:, 16:300], active, 4)
    hat = attacks(percussion[:, 440:], active, 5)
    # A bright snare or distorted kick isn't a cymbal. Require both a
    # cymbal/hi-hat tag and sustained treble after a distinct attack.
    treble = percussion[:, 600:].sum(axis=1)
    tail = np.roll(treble, -3)
    tail[-3:] = 0
    cymbal = ((d(171, 172) > .065) & (tail > np.maximum(25, .24 * treble))
              & (treble > .45 * percussion[:, 16:300].sum(axis=1)))
    hat[~cymbal | (maximum_filter1d(snare, 5) > 0)] = 0
    hits = kick + snare + hat > 0
    if song == "break":
        hits &= ~intervals(timeline, (18.94, 37.2), (150, 157.7), (251.6, 256.8))
    if song == "hush":
        # Turntable scratches before the drum entrance and the exposed
        # clean guitar breaks should not move the kit.
        hits &= ~intervals(timeline, (0, 9.86), (87.34, 92.12), (183.8, 188.74))
        for t in (2.62, 7.46, 13.26, 36.86):
            fx[round(t * FPS)] = 1
    if song == "mama":
        hits &= ~ticks
    if song == "cheese":
        # Camera shutters between the counts and the title are one-shots.
        hits &= ~intervals(timeline, (69.92, 74.82), (109.52, 110.42),
                           (145.38, 151.14), (238.8, 249), (251.1, 258.84), (264.2, 267.6))
        for t in (4.08, 71.96, 109.8, 147.62, 248.84):
            fx[round(t * FPS)] = 1
    if song == "move":
        # Don't play the closing music box, breaths or laughs as drum hits.
        hits &= ~intervals(timeline, (9.2, 15.6), (17.25, 29.34), (205.3, 218.6),
                           (263.64, 266.32), (325.58, 336))
        for t in [7.08, 10.75, 22.96, 25.36, 29.93, 32.96, 67.68, 70.54,
                  73.8, 77.04, 94.94, 98.82, 105.98, 161.7, 164.53, 167.8,
                  204.38, 240.64, 243, 266.4, 280.58, 286]:
            fx[round(t * FPS)] = 1
        fx[timeline >= 325.6] = 0
    if song == "drop":
        # Exclude whispers and choir tails.
        hits &= (timeline >= 5.8) & ((timeline < 328) | (timeline >= 340.9))
    if song == "bite":
        hits &= ~intervals(timeline, (0, 12.32), (199, 214), (303.44, 313.08))
    if song == "floor":
        hits &= ~intervals(timeline, (165.54, 168.88), (207.22, 233.02), (317.34, 319.08))
    if song == "louder":
        # Opening rumble and the heartbeat under the whispered dialogue.
        hits &= ~intervals(timeline, (0, 12.84), (117, 124.32))
    if song == "snake":
        hits &= ~intervals(timeline, (93.22, 96.02), (203.48, 207.42),
                           (252.96, 254.92), (260.36, 262.5), (335.96, 353.7))
    if song == "deep":
        hits &= ~intervals(timeline, (185.18, 188.26), (260.84, 267.2))
    if song == "hotbox":
        hits &= ~intervals(timeline, (174.42, 178.34), (259.6, 269.2))
        fx[round(13.68 * FPS)] = 1
    kick[~hits] = snare[~hits] = hat[~hits] = 0
    # The low band can peak a frame later than the crack of the same
    # drum. Seat both contacts on the frame nearest the sharp attack.
    pairs = np.flatnonzero((snare[:-1] > 0) & (kick[1:] > 0))
    if len(pairs):
        offsets = np.arange(HOP * 2)
        edges = np.abs(np.diff(drums, prepend=drums[0]))
        peak = edges[pairs[:, None] * HOP + offsets].argmax(axis=1)
        contact = pairs + (peak > HOP // 2)
        kick[contact], snare[contact] = kick[pairs + 1], snare[pairs]
        kick[pairs[contact == pairs] + 1] = 0
        snare[pairs[contact != pairs]] = 0
    sub = maximum_filter1d(percussion[:, 2:9].sum(axis=1), 5)
    electronic = (d(163) > .10) & (d(163) > 1.5 * d(162))
    pads = (kick > 0) & ((sub > np.percentile(sub, 92)) | (electronic & (kick > .72)))
    regular = (snare > 0) | (hat > 0) | ((kick > 0) & ~pads)
    laugh = np.zeros(len(timeline))
    for start, end in laughs:
        laugh[(timeline >= start) & (timeline < end)] = 1
    vocal = norm(gaussian_filter1d(level(voice), 1), .005, 90) * (1 - laugh)
    untreated = vocal.copy()
    if song == "bite":
        # The last whispered words sit far below the sung phrases.
        whisper = intervals(timeline, (310.5, 310.96))
        vocal[whisper] = norm(gaussian_filter1d(level(voice)[whisper], 1), .001)
        untreated[whisper] = vocal[whisper]
        for t in [1.1, 7.1, 14.6, 27.5, 35.4, 42.1]:
            fx[round(t*FPS)] = 1
    if song == "drop":
        # The choir and chopped vowel hooks are backing samples. Keep the
        # spoken intro, lead scat, calls between drops and the final whisper.
        for start, end in [(0, 1.64), (3.12, 12.16), (14.1, 18.6), (20.1, 27.74),
                           (85.35, 87.1), (88.22, 90.42), (94.3, 96.96),
                           (97.48, 106.6), (109.95, 112.58), (113.86, 115.78),
                           (117.06, 118.98), (120.28, 122.82), (188.08, 196.98),
                           (197.52, 200.16), (200.72, 203.36), (301.4, 307.02),
                           (308.3, 313.78), (347, 350.58), (356.98, timeline[-1]+1)]:
            vocal[(timeline >= start) & (timeline < end)] = 0
        # The second and third shouts are buried in the synth source.
        # Reuse the first call's envelope at the repeated sample offsets.
        call = vocal[round(96.96*FPS):round(97.46*FPS)]
        for time in (100.16, 103.36):
            start = round(time*FPS)
            vocal[start:start+len(call)] = call
        for t in [5.82, 20.32, 21.1, 26.95, 33.4, 94.4, 110, 113.9, 117.1,
                  120.35, 188.1, 191.0, 197.55, 301.42, 307.95, 315, 327.94]:
            fx[round(t*FPS)] = 1
        fx[timeline >= 355] = 0
    voice_spec = spectrum(voice)
    mid = voice_spec[:, 15:100].sum(axis=1)
    rounded = mid / (mid + voice_spec[:, 100:408].sum(axis=1) + .01)
    energy = norm(gaussian_filter1d(level(stems.sum(axis=0)), 3), .006)
    brightness = norm(percussion[:, 300:].sum(axis=1), 1)
    bookend = np.clip(np.maximum(intro-timeline, timeline-outro)/2 + .5, 0, 1)
    blackout = np.clip(1-np.minimum(timeline, timeline[-1]-timeline)/3, 0, 1)
    if song == "mama":
        # Keep the final downbeat visible, then fade with its decay.
        blackout = np.clip(1-np.minimum(timeline/3, (timeline[-1]-timeline)/1.6), 0, 1)
    if song in ("drop", "move"):
        # Let the screen finish laughing before the final fade.
        blackout = np.clip(1-np.minimum(timeline/1.4, (timeline[-1]-timeline)/.44), 0, 1)
    # Layout is shared with components/rave/recording.ts. Each frame is
    # quantized to one byte per channel. No audio or models go in the file.
    muted = np.zeros_like(vocal)
    female, male = (vocal, muted) if vocalist == "seven" else (muted, vocal)
    if song == "move":
        female, male = move_voices(timeline, vocal)
    if song in SEVEN or song in BASSIST:
        female = vocal * intervals(timeline, *SEVEN.get(song, []))
        male = vocal * intervals(timeline, *BASSIST.get(song, []))
        vocal = np.maximum(female, male)
    # Previously excluded risers, processed replies and sampled choirs
    # have their own note envelope, independent of the live microphones.
    samples = np.maximum(0, untreated - vocal)
    if song == "louder":
        # Keep the drum roll, guitar wash and fading breaths off the keys.
        samples *= intervals(timeline, (0, 9.6), (24.18, 35.88), (58.72, 71.64),
                             (92.78, 103.42), (165.3, 183.16), (210.46, 216.92),
                             (269.78, 272.3), (274.38, 278), (279.86, 284))
    if song == "floor":
        # Leave the exposed bass break alone. The voice source still
        # contains the release of the previous shout under the riff.
        samples[intervals(timeline, (165.54, 178.4), (207, 218.66))] = 0
    if song == "snake":
        samples *= intervals(timeline, (54.42, 61.78), (121.08, 121.56), (320.22, 321.7))
    if song == "deep":
        samples *= intervals(timeline, (28, 29.72), (80.64, 81.62), (95.04, 96.2),
                             (158.74, 174.26), (188.94, 189.48), (247.32, 260.82))
        keys[bends] = 0
    if song == "hotbox":
        # The same filtered vocal loop opens and closes the recording.
        samples *= intervals(timeline, (13.92, 18.84), (20.84, 25.7), (27.72, 32.64),
                             (34.72, 39.66), (93.6, 96.4), (135.18, 137.28), (245.34, 256.48))
    if song == "low":
        # Only the delayed verse endings and chopped "ground" are played
        # back. Keep distorted guitar bleed between growls off the keys.
        samples *= intervals(timeline, (42.18, 45.24), (49.28, 51.22), (176.3, 188.46))
    keys = np.maximum(keys, samples)
    synth += voice * np.repeat(samples > .04, HOP)
    key_note, _ = pitched(synth, 11, 113, keys > .04)
    fx[loops | (maximum_filter1d(keys, 13) > .04) | (laugh > 0)] = 0
    backing = backing_vocal(voice_spec, vocal, vocalist == "bassist")
    if song in HARMONIES:
        backing *= intervals(timeline, *HARMONIES[song])
    channels = [energy, brightness, kick, snare, hat, pads, regular, fx, keys, key_note,
                low, low_note, pluck, lead, note, pick, female, male, rounded, laugh, bookend, blackout, backing,
                midrange(song, len(timeline))]
    data = np.rint(np.column_stack(channels)*255).astype("uint8")
    (AUDIO / (song+".cues")).write_bytes(b"DH03" + data.tobytes())
    for role, values in [("Electronic drums", pads), ("Electronic effects", fx),
                         ("Drum kit", regular), ("Keyboard", keys), ("Female vocals", female),
                         ("Male vocals", male), ("Backing vocals", backing), ("Bass guitar", low), ("Guitar", lead),
                         ("Laughter", laugh), ("Intro or outro", bookend)]:
        indices = np.flatnonzero(values > .04)
        gaps = np.diff(indices) > (1 if role == "Laughter" else FPS)
        if role.endswith("vocals"):
            # Never join two vocal phrases across a laugh, even a short one.
            gaps |= np.diff(np.cumsum(laugh)[indices]) > 0
        for run in np.split(indices, np.where(gaps)[0]+1):
            if len(run):
                rows.append([song, role, run[0]/FPS, (run[-1]+1)/FPS])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--song", choices=SHOW, help="Update only this single")
    parser.add_argument("--reuse", action="store_true", help="Use cached sources and tags")
    parser.add_argument("--export-stems", action="store_true", help="Save the six analysis sources as WAVs")
    args = parser.parse_args()
    path = Path("data/rave-parts.csv")
    rows = []
    if args.song and path.exists():
        with path.open(newline="") as f:
            rows = [row for row in list(csv.reader(f))[1:] if row[0] != args.song]
    for song in ([args.song] if args.song else SHOW):
        if not args.reuse:
            separate(song)
        bake(song, rows, args.export_stems)
    with path.open("w", newline="") as f:
        log = csv.writer(f)
        log.writerow(["track", "part", "start_seconds", "end_seconds"])
        # A single-song bake must preserve the release order.
        order = {name: i for i, name in enumerate(SHOW)}
        log.writerows(sorted(rows, key=lambda row: order[row[0]]))
