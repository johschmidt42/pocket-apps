# Usage: python3 make-loop.py <in.mp3> <out.mp3>
# Makes a seamless loop: cuts the weak edges, crossfades the end into the start (equal power), and adds a margin of the
# loop itself before and after it. The game loops from MARGIN to MARGIN + LENGTH (see `LOOP` in src/content/sounds.ts).
import array, math, subprocess, sys
RATE, EDGE, FADE, LENGTH, MARGIN = 44100, 0.15, 0.3, 1.5, 0.2
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"], capture_output=True, check=True).stdout
x = array.array("f"); x.frombytes(raw)
e, f, n, m = int(EDGE * RATE), int(FADE * RATE), int(LENGTH * RATE), int(MARGIN * RATE)
x = x[e:e + n + f]
assert len(x) == n + f, (len(x), n + f)
out = array.array("f", x[:n])
for i in range(f):
    a = math.pi / 2 * i / f
    out[i] = x[i] * math.sin(a) + x[n + i] * math.cos(a)
file = out[n - m:] + out + out[:m]
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "96k", sys.argv[2]], input=file.tobytes(), check=True)
