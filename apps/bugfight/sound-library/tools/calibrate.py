# Usage: python3 calibrate.py <avg file> [names...]
# Sets the volumes of `takes("file", [...], gap), // -NN` and `oneTake("file", v, gap), // -NN` lines in sounds.ts so
# that each candidate reaches -NN LUFS. The avg file (from measure-avg.sh) has lines "<name>-<candidate> <lufs>".
import os, re, sys
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "src", "content", "sounds.ts")
avg = dict(l.split() for l in open(sys.argv[1]) if l.strip())
only = set(sys.argv[2:])
s = open(P).read()
def fmt(x): return ("%.2g" % x) if x < 1 else ("%.3g" % x)
def sub(m):
    name, file, vols, gap, target = m.group(1), m.group(2), m.group(3), m.group(4), float(m.group(5))
    if only and name not in only: return m.group(0)
    old = [float(v) for v in vols.split(",")]
    new = []
    for key, v in zip("abcd", old):
        meas = avg.get(f"{name}-{key}")
        new.append(v if meas is None else v * 10 ** ((target - float(meas)) / 20))
    return m.group(0).replace(f"[{vols}]", "[" + ", ".join(fmt(v) for v in new) + "]")
s = re.sub(r'  (\w+): takes\("([\w-]+)", \[([0-9., ]+)\], ([0-9.]+)\), // (-[0-9.]+)', sub, s)
def sub_one(m):
    name, file, vol, gap, target = m.group(1), m.group(2), float(m.group(3)), m.group(4), float(m.group(5))
    if only and name not in only: return m.group(0)
    meas = avg.get(f"{name}-a")
    if meas is None: return m.group(0)
    new = vol * 10 ** ((target - float(meas)) / 20)
    return f'  {name}: oneTake("{file}", {fmt(new)}, {gap}), // {m.group(5)}'
s = re.sub(r'  (\w+): oneTake\("([\w-]+)", ([0-9.]+), ([0-9.]+)\), // (-[0-9.]+)', sub_one, s)
open(P, "w").write(s)
