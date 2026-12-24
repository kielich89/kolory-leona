"""Nagrywa lektora: z listy zdań (tools/glos/zbierz.js) robi w katalogu głosu lektor.bin (nagrania mp3 jedno za drugim)
i spis.json ({zdanie: [początek, długość]}). Tylko dla rozwoju, gra tego nie ładuje.

  pip install sherpa-onnx numpy        (potrzebny też ffmpeg)
  python3 tools/glos/nagraj.py zdania.json katalog-modelu/ glos/ola 1
  python3 tools/glos/nagraj.py zdania.json katalog-modelu/ glos/tomek 8

Model Supertonic 3 (paczka sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2):
https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models
Zdania, które już są w katalogu, zostają bez zmian; żeby nagrać wszystko innym głosem, usuń najpierw ten katalog.
Po nagraniu zwiększ GLOS_VERSION w js/app.js, żeby urządzenia pobrały nowy głos."""
import json, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import sherpa_onnx as so

TTS = SID = None
TEMPO = {1: 0.88, 8: 0.95}  # Ola mówi szybko, więc trochę zwalnia


def start(model, sid):
    global TTS, SID
    SID, d = sid, Path(model)
    files = {k: str(d / v) for k, v in dict(
        duration_predictor="duration_predictor.int8.onnx", text_encoder="text_encoder.int8.onnx", vector_estimator="vector_estimator.int8.onnx",
        vocoder="vocoder.int8.onnx", tts_json="tts.json", unicode_indexer="unicode_indexer.bin", voice_style="voice.bin").items()}
    TTS = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(**files), num_threads=1)))


def say(text):
    """Jedna wypowiedź bez ciszy na początku i na końcu. Sylaby i pojedyncze słowa idą wolniej."""
    g = so.GenerationConfig()
    g.sid, g.num_steps, g.speed, g.extra = SID, 10, TEMPO.get(SID, 0.95) * (0.9 if len(text) < 9 else 1), {"lang": "pl"}
    made = TTS.generate(text.rstrip(":"), g)
    a, rate = np.array(made.samples, np.float32), made.sample_rate
    # zapas przed pierwszym głośnym dźwiękiem: ciche spółgłoski (k, h, sz) na początku słowa nie mogą zostać ucięte
    loud = np.flatnonzero(np.abs(a) > 0.02 * np.abs(a).max())
    return a[max(0, loud[0] - int(rate * 0.1)): loud[-1] + int(rate * 0.14)], rate


def voice(text):
    """Zdanie albo sylaby („ma... ma... mama!”) rozdzielone wyraźną przerwą."""
    if "..." not in text:
        return say(text)
    out = []
    for part in filter(None, (x.strip() for x in re.split(r"\.\.\.", text))):
        a, rate = say(part)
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
    mp3 = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "s16le", "-ar", str(rate), "-ac", "1", "-i", "-", "-ar", "24000", "-map_metadata", "-1",
                          "-c:a", "libmp3lame", "-b:a", "40k", "-write_xing", "0", "-id3v2_version", "0", "-f", "mp3", "-"], input=pcm, stdout=subprocess.PIPE, check=True).stdout
    return key, mp3


if __name__ == "__main__":
    src, model, out, sid = *sys.argv[1:4], int(sys.argv[4])
    items = sorted(json.loads(Path(src).read_text("utf8")).items())
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    old, sound = {}, b""
    if (out / "spis.json").exists():
        old, sound = json.loads((out / "spis.json").read_text("utf8")), (out / "lektor.bin").read_bytes()
    todo = [x for x in items if x[0] not in old]
    index, at = {}, 0
    with ProcessPoolExecutor(max_workers=4, initializer=start, initargs=(model, sid)) as pool:
        new = dict(pool.map(record, todo, chunksize=8))
    with open(out / "lektor.bin", "wb") as pack:
        for key, _ in items:
            mp3 = new[key] if key in new else sound[old[key][0]: old[key][0] + old[key][1]]
            index[key] = [at, len(mp3)]
            pack.write(mp3)
            at += len(mp3)
    (out / "spis.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), "utf8")
    print(f"{len(index)} zdań (nowych {len(new)}), {at / 1e6:.1f} MB")
