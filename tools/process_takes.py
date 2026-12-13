#!/usr/bin/env python3
"""Turn recording takes into one clean MP3 per word.

Usage:
    python3 tools/process_takes.py path/to/takes [--only 3,5] [--out audio/words] [--dry-run]

The folder must hold one audio file per take (any format ffmpeg reads). Files are
sorted in natural order ("New Recording", "New Recording 2", ... or take1, take2, ...),
so the first file is take 1. Each take is split on silence and must contain exactly
the words listed for it in tools/takes.json, or nothing is written for that take.

Processing per word: 80 Hz high-pass, light noise reduction (afftdn), trim to the
spoken word with short pads and fades, loudness to -18 LUFS, 80 kbps mono MP3.

Needs ffmpeg on the PATH and numpy.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100
AUDIO_EXT = {'.m4a', '.mp3', '.wav', '.aac', '.caf', '.flac', '.ogg', '.aiff', '.aif', '.qta', '.mp4'}


def natural_key(name):
    base = os.path.splitext(name)[0]
    nums = re.findall(r'\d+', base)
    # "New Recording" (no number) is take 1; "New Recording 2" is take 2
    return (int(nums[-1]) if nums else 1, base)


def load(path):
    """Decode to mono float32 at SR, with rumble and light noise removed."""
    cmd = ['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR),
           '-af', 'highpass=f=80,afftdn=nr=10:nf=-60', '-f', 'f32le', '-']
    raw = subprocess.run(cmd, check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def find_words(x, expected):
    """Return (start, end) sample ranges of the spoken words, found by RMS energy."""
    hop = int(SR * 0.01)                      # 10 ms frames
    n = len(x) // hop
    frames = x[:n * hop].reshape(n, hop)
    db = 20 * np.log10(np.sqrt((frames ** 2).mean(axis=1)) + 1e-9)
    floor = np.percentile(db, 10)
    peak = np.percentile(db, 99)
    # Try thresholds from strict to loose. At each one, find the sound regions, then
    # close the smallest gaps until the count matches. Accept the first result where
    # every remaining gap is a real pause (300 ms+) and no word runs over 1.3 s.
    for frac in (0.35, 0.3, 0.4, 0.25, 0.45, 0.2, 0.5, 0.15):
        on = db > floor + (peak - floor) * frac
        segs, i = [], 0
        while i < n:
            if on[i]:
                j = i
                while j < n and on[j]:
                    j += 1
                segs.append([i, j])
                i = j
            else:
                i += 1
        segs = [s for s in segs if s[1] - s[0] >= 6]      # drop clicks under 60 ms
        if len(segs) < expected:
            continue
        while len(segs) > expected:
            k = min(range(len(segs) - 1), key=lambda m: segs[m + 1][0] - segs[m][1])
            segs[k][1] = segs[k + 1][1]
            del segs[k + 1]
        gaps = [segs[m + 1][0] - segs[m][1] for m in range(len(segs) - 1)]
        if (gaps and min(gaps) < 30) or max(b - a for a, b in segs) > 130:
            continue
        # widen each word to keep soft sounds (an "s" at the start, a fading "n" or a
        # final "t" release) until the sound is within 10 dB of the room noise, but
        # never more than 250 ms before or 400 ms after the detected word
        low = floor + 10
        out = []
        for k, (a, b) in enumerate(segs):
            lo = max(segs[k - 1][1] if k else 0, a - 25)
            hi = min(segs[k + 1][0] if k + 1 < len(segs) else n, b + 40)
            while a > lo and db[a - 1] > low:
                a -= 1
            while b < hi and db[b] > low:
                b += 1
            a = max(lo, a - 3)        # 30 ms lead-in
            b = min(hi, b + 6)        # 60 ms tail for the fade
            out.append((a * hop, b * hop))
        return out
    return None


def write_word(seg, path):
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
           '-af', 'afade=t=in:d=0.02,areverse,afade=t=in:d=0.06,areverse,'
                  'loudnorm=I=-18:TP=-1.5:LRA=11,aresample=' + str(SR),
           '-ac', '1', '-b:a', '80k', path]
    subprocess.run(cmd, input=seg.astype(np.float32).tobytes(), check=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('folder')
    ap.add_argument('--only', help='comma-separated take numbers to process, e.g. 3,5')
    ap.add_argument('--out', default=os.path.join(ROOT, 'audio', 'words'))
    ap.add_argument('--dry-run', action='store_true', help='check word counts without writing files')
    args = ap.parse_args()

    takes = json.load(open(os.path.join(ROOT, 'tools', 'takes.json'), encoding='utf-8'))['takes']
    files = sorted((f for f in os.listdir(args.folder)
                    if os.path.splitext(f)[1].lower() in AUDIO_EXT and not f.startswith('.')),
                   key=natural_key)
    only = {int(t) for t in args.only.split(',')} if args.only else None
    if only is None and len(files) != len(takes):
        sys.exit(f'Found {len(files)} audio files but takes.json lists {len(takes)} takes.')
    numbers = sorted(only) if only else range(1, len(takes) + 1)
    if only and len(files) != len(numbers):
        sys.exit(f'--only names {len(numbers)} takes but the folder has {len(files)} audio files.')

    os.makedirs(args.out, exist_ok=True)
    failed = 0
    for num, name in zip(numbers, files):
        words = takes[num - 1]
        x = load(os.path.join(args.folder, name))
        segs = find_words(x, len(words))
        if segs is None:
            print(f'take {num} ({name}): could not find exactly {len(words)} words; skipped')
            failed += 1
            continue
        print(f'take {num} ({name}): ' + ' '.join(f'{w}({(b - a) / SR:.2f}s)' for w, (a, b) in zip(words, segs)))
        if not args.dry_run:
            for w, (a, b) in zip(words, segs):
                write_word(x[a:b], os.path.join(args.out, w + '.mp3'))
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
