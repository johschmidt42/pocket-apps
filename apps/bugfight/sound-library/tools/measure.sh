#!/bin/zsh
# Prints the max momentary loudness (LUFS) of each WAV in a folder.
for f in $1/*.wav; do m=$(ffmpeg -hide_banner -nostats -v verbose -i $f -af "apad=pad_dur=0.5,ebur128" -f null - 2>&1 | grep -oE " M: *-?[0-9.]+" | awk '{print $2}' | sort -g | tail -1); echo "$(basename $f .wav) $m"; done
