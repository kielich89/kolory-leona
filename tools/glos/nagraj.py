"""Nagrywa lektora: z listy zdań (tools/glos/zbierz.js) robi glos/lektor.bin (nagrania mp3 jedno za drugim)
i glos/spis.json ({zdanie: [początek, długość]}). Tylko dla rozwoju, gra tego nie ładuje.

  pip install piper-tts numpy        (potrzebny też ffmpeg)
  python3 tools/glos/nagraj.py zdania.json pl_PL-gosia-medium.onnx glos/

Głos: https://huggingface.co/rhasspy/piper-voices (pl/pl_PL/gosia/medium; pliki .onnx i .onnx.json).
Zdania, które już są w katalogu, zostają bez zmian; żeby nagrać wszystko innym głosem, usuń najpierw glos/.
Po nagraniu zwiększ GLOS_VERSION w js/app.js, żeby urządzenia pobrały nowy głos."""
import json, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from piper import PiperVoice, SynthesisConfig

VOICE = None


def start(model):
    global VOICE
    VOICE = PiperVoice.load(model)


def say(text, slow):
    """Jedna wypowiedź bez ciszy na początku i na końcu."""
    # samo słowo bez kropki czyta się jak urwane; po przecinku głos ma zostać zawieszony
    said = text if text[-1] in ".!?," else text.rstrip(":") + "."
    cfg = SynthesisConfig(length_scale=1.25 if slow else 1.1, noise_scale=0.5, noise_w_scale=0.5 if slow else 0.7)
    chunks = list(VOICE.synthesize(said, syn_config=cfg))
    rate = chunks[0].sample_rate
    a = np.concatenate([x for c in chunks for x in (c.audio_float_array, np.zeros(int(rate * 0.12), np.float32))])
    # zapas przed pierwszym głośnym dźwiękiem: ciche spółgłoski (k, h, sz) na początku słowa nie mogą zostać ucięte
    loud = np.flatnonzero(np.abs(a) > 0.02 * np.abs(a).max())
    return a[max(0, loud[0] - int(rate * 0.1)): loud[-1] + int(rate * 0.14)], rate


def voice(text):
    """Zdanie albo sylaby („ma... ma... mama!”) rozdzielone wyraźną przerwą. Sylaby i pojedyncze słowa idą wolniej."""
    if "..." not in text:
        return say(text, len(text) < 9)
    out = []
    for part in filter(None, (x.strip() for x in re.split(r"\.\.\.", text))):
        a, rate = say(part, True)
        out += [a, np.zeros(int(rate * 0.22), np.float32)]
    return np.concatenate(out[:-1]), rate


def record(item):
    key, text = item
    a, rate = voice(text)
    rms = np.sqrt(np.mean(a[np.abs(a) > 0.02] ** 2)) if np.any(np.abs(a) > 0.02) else 0.1
    a = a * min(0.14 / rms, 0.97 / np.abs(a).max())  # wszystkie zdania tak samo głośne
    fade = int(rate * 0.012)
    a[:fade] *= np.linspace(0, 1, fade)
    a[-fade:] *= np.linspace(1, 0, fade)
    pcm = (a * 32767).astype("<i2").tobytes()
    mp3 = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "s16le", "-ar", str(rate), "-ac", "1", "-i", "-", "-map_metadata", "-1",
                          "-c:a", "libmp3lame", "-b:a", "32k", "-write_xing", "0", "-id3v2_version", "0", "-f", "mp3", "-"], input=pcm, stdout=subprocess.PIPE, check=True).stdout
    return key, mp3


if __name__ == "__main__":
    src, model, out = sys.argv[1:4]
    items = sorted(json.loads(Path(src).read_text("utf8")).items())
    out = Path(out)
    out.mkdir(exist_ok=True)
    old, sound = {}, b""
    if (out / "spis.json").exists():
        old, sound = json.loads((out / "spis.json").read_text("utf8")), (out / "lektor.bin").read_bytes()
    todo = [x for x in items if x[0] not in old]
    index, at = {}, 0
    with ProcessPoolExecutor(max_workers=4, initializer=start, initargs=(model,)) as pool:
        new = dict(pool.map(record, todo, chunksize=16))
    with open(out / "lektor.bin", "wb") as pack:
        for key, _ in items:
            mp3 = new[key] if key in new else sound[old[key][0]: old[key][0] + old[key][1]]
            index[key] = [at, len(mp3)]
            pack.write(mp3)
            at += len(mp3)
    (out / "spis.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), "utf8")
    print(f"{len(index)} zdań (nowych {len(new)}), {at / 1e6:.1f} MB")
