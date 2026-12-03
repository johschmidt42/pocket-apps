# Usage: python3 make-loop.py <in.mp3> <out.mp3> [--start S] [--end S] [--fade S] [--length S] [--bitrate K]
# Makes a seamless loop: cuts `start` seconds at the start and `end` seconds at the end (weak edges, or the intro and
# the ending of a piece of music), crossfades the end into the start over `fade` seconds (equal power), and adds a
# margin of MARGIN seconds of the loop before and after it. The game loops from MARGIN to MARGIN + length (see `LOOP`
# and `MUSIC` in src/content/sounds.ts). Without `--length`, the loop takes all that is left. It prints the length.
import argparse, array, math, subprocess
RATE, MARGIN = 44100, 0.2
parser = argparse.ArgumentParser()
parser.add_argument("input")
parser.add_argument("output")
parser.add_argument("--start", type=float, default=0.15)
parser.add_argument("--end", type=float, default=0.15)
parser.add_argument("--fade", type=float, default=0.3)
parser.add_argument("--length", type=float, default=1.5)
parser.add_argument("--bitrate", default="96k")
args = parser.parse_args()
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", args.input, "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"], capture_output=True, check=True).stdout
x = array.array("f"); x.frombytes(raw)
x = x[int(args.start * RATE):len(x) - int(args.end * RATE)]
f, m = int(args.fade * RATE), int(MARGIN * RATE)
n = min(int(args.length * RATE), len(x) - f) if args.length > 0 else len(x) - f
x = x[:n + f]
out = array.array("f", x[:n])
for i in range(f):
    a = math.pi / 2 * i / f
    out[i] = x[i] * math.sin(a) + x[n + i] * math.cos(a)
file = out[n - m:] + out + out[:m]
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", args.bitrate, args.output], input=file.tobytes(), check=True)
print(f"{n / RATE:.3f}")
