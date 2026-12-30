"""Generate the demo narration from script.md.

Reads the quoted narration (lines starting with "> ") under each "## N. Title" heading, speaks
each scene with a Microsoft neural voice through edge-tts, and joins the scenes with short pauses.

    pip install edge-tts      # ffmpeg must be on PATH
    python make_audio.py            # or: --keep, to only make the scenes that are missing

Output: audio/NN-<scene>.mp3 for each scene (with word timings in NN-<scene>.words.json), audio/quietcircle-narration.mp3 for the whole video,
and audio/timings.txt with each scene's start time and length.
"""

import asyncio
import re
import subprocess
import sys
from pathlib import Path

import edge_tts

VOICE = "en-US-AndrewNeural"  # male; Microsoft describes it as warm, confident, authentic
RATE = "-4%"  # a touch slower than default, for clarity
PAUSE_SECONDS = 0.9  # silence between scenes in the full narration

HERE = Path(__file__).parent
OUT = HERE / "audio"

# Spoken forms for words a speech engine tends to get wrong. Applied to the audio only.
PRONUNCIATIONS = {
    "dUSD": "D-U-S-D",
    "ERC-7984": "E-R-C seventy-nine eighty-four",
    "FHEVM": "F-H-E-V-M",
    "BNB": "B-N-B",
    "API": "A-P-I",
    "ajo": "ah-jaw",
    "esusu": "eh-soo-soo",
    "tandas": "tahn-dahs",
}


def scenes():
    text = (HERE / "script.md").read_text(encoding="utf-8")
    for match in re.finditer(r"^## (\d+)\. (.+?)\n(.*?)(?=^## |\Z)", text, re.S | re.M):
        number, title, body = match.groups()
        lines = [line[2:].strip() for line in body.splitlines() if line.startswith("> ")]
        # "Demo: paying in and paying out" -> "paying-in-and-paying-out"
        short = title.split(": ", 1)[1] if title.startswith("Demo: ") else title.split(":")[0]
        slug = re.sub(r"[^a-z0-9]+", "-", short.lower()).strip("-")[:32].strip("-")
        yield f"{int(number):02d}-{slug}", " ".join(lines)


def spoken(text):
    for word, sound in PRONUNCIATIONS.items():
        text = re.sub(rf"\b{re.escape(word)}\b", sound, text)
    return text


def duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(out.stdout)


async def speak(name, text, limit):
    path = OUT / f"{name}.mp3"
    if "--keep" in sys.argv and path.exists():
        return path
    raw = path.with_name(f"_{name}.raw.mp3")
    async with limit:
        for attempt in range(1, 7):  # the speech service can time out on a slow connection
            try:
                # Word timestamps (audio/NN-scene.words.json) let the video time animations to words.
                await edge_tts.Communicate(
                    spoken(text), VOICE, rate=RATE, boundary="WordBoundary", receive_timeout=25
                ).save(str(raw), str(path.with_suffix(".words.json")))
                break
            except Exception as error:
                if attempt == 6:
                    raise
                print(f"{name}: attempt {attempt} failed ({type(error).__name__}), retrying")
                await asyncio.sleep(2 * attempt)
    # Level each scene to the standard loudness for online video, like the full narration.
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
         "-ar", "24000", "-ac", "1", "-b:a", "128k", str(path)],
        check=True,
    )
    raw.unlink()
    print(f"{name}: done")
    return path


async def main():
    OUT.mkdir(exist_ok=True)
    limit = asyncio.Semaphore(3)
    files = await asyncio.gather(*(speak(name, text, limit) for name, text in scenes()))

    # Join the scenes with a short silence between them, as one clean mp3.
    silence = OUT / "_pause.mp3"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
         "-t", str(PAUSE_SECONDS), "-q:a", "4", str(silence)],
        check=True,
    )
    listing = OUT / "_list.txt"
    parts = []
    for i, f in enumerate(files):
        parts.append(f"file '{f.name}'")
        if i < len(files) - 1:
            parts.append(f"file '{silence.name}'")
    listing.write_text("\n".join(parts) + "\n", encoding="utf-8")
    full = OUT / "quietcircle-narration.mp3"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing),
         "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",  # standard loudness for online video
         "-ar", "24000", "-ac", "1", "-b:a", "128k", str(full)],
        check=True,
    )
    silence.unlink()
    listing.unlink()

    rows, start = [], 0.0
    for f in files:
        length = duration(f)
        rows.append(f"{f.stem:<28} starts {int(start // 60)}:{start % 60:04.1f}   length {length:5.1f}s")
        start += length + PAUSE_SECONDS
    rows.append(f"{'TOTAL':<28} {duration(full):.1f}s")
    (OUT / "timings.txt").write_text("\n".join(rows) + "\n", encoding="utf-8")
    print("\n".join(rows))


if __name__ == "__main__":
    asyncio.run(main())
