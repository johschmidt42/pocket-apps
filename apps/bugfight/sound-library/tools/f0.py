# Usage: python3 f0.py <files...>  Prints the strongest periodicity between 30 and 800 Hz (autocorrelation).
import array, math, subprocess, sys
RATE = 8000
for path in sys.argv[1:]:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"], capture_output=True, check=True).stdout
    x = array.array("f"); x.frombytes(raw)
    x = x[int(0.3 * RATE):int(1.5 * RATE)]
    mean = sum(x) / len(x); x = [v - mean for v in x]
    energy = sum(v * v for v in x) or 1
    best, best_lag = -1, 0
    for lag in range(int(RATE / 800), int(RATE / 30)):
        r = sum(x[i] * x[i + lag] for i in range(0, len(x) - lag, 2)) * 2 / energy
        if r > best: best, best_lag = r, lag
    print(f"{path.split('/')[-1]:32s} {RATE / best_lag:6.0f} Hz  (strength {best:.2f})")
