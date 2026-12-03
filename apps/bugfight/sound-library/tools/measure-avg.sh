#!/bin/zsh
# Usage: measure-avg.sh <name regexp> <avg out file>
# Renders each matching candidate 4 times (render-sounds.mjs) and writes "<name>-<candidate> <average max momentary LUFS>".
# The regexp matches "<name>-<candidate>", for example '^(waspsAngry|beetleRecoil)-'.
TOOLS=${0:A:h}
dir=$(mktemp -d)
node $TOOLS/render-sounds.mjs $dir multi "$1" > /dev/null || exit 1
zsh $TOOLS/measure.sh $dir | awk '{n=split($1,p,"-"); k=p[1]"-"p[2]; e[k]+=10^($2/10); c[k]++} END {for (k in e) printf "%s %.1f\n", k, 10*log(e[k]/c[k])/log(10)}' | sort > $2
rm -rf $dir
