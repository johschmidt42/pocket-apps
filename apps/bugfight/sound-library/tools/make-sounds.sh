#!/bin/zsh
# Usage: make-sounds.sh <prompts.tsv>
# TSV columns (tab-separated): name, takes, seconds, style, loop (0|1), prompt.
# Styles: play, boss, loop, ui, jingle, epic, ambience (see eleven-sound.sh).
# Makes the takes that are not in the library yet, normalizes them into the library and copies them to src/sounds/.
# The plan allows two requests at the same time: more give the error 429 "concurrent_limit_exceeded".
set -u
# Without ffmpeg, the takes cost credits and are lost: the raw folder goes at the end. Stop before the first request.
for tool in ffmpeg ffprobe bc; do
  command -v $tool > /dev/null || { echo "$tool is missing: add its folder (for example /opt/homebrew/bin) to PATH"; exit 1; }
done
TOOLS=${0:A:h}
LIBRARY=${TOOLS:h}
APP=${LIBRARY:h}
RAW=$(mktemp -d)
while IFS=$'\t' read name n sec style loop prompt; do
  [[ -z $name || $name == \#* ]] && continue
  for t in $(seq 1 $n); do
    [[ -f $LIBRARY/$name-$t.mp3 ]] && continue
    printf '%s\0%s\0%s\0%s\0%s\0%s\0%s\0' "$RAW" "$name" "$sec" "$t" "$style" "$loop" "$prompt"
  done
done < $1 | xargs -0 -n7 -P2 $TOOLS/eleven-sound.sh
for f in $RAW/*.mp3(N); do
  n=$(basename $f .mp3)
  if grep -q "^${n%-*}	[0-9]*	[0-9.]*	[a-z]*	1	" $1; then
    # A loop keeps its level over the whole take: no cut, only a quieter or louder copy (−24 LUFS max momentary).
    m=$(ffmpeg -hide_banner -nostats -v verbose -i $f -af ebur128 -f null - 2>&1 | grep -oE " M: *-?[0-9.]+" | awk '{print $2}' | sort -g | tail -1)
    ffmpeg -v error -y -i $f -ac 1 -af "volume=$(echo "-24 - ($m)" | bc)dB" -map_metadata -1 -c:a libmp3lame -b:a 96k $LIBRARY/$n.mp3
  else
    $TOOLS/normalize.sh $f $LIBRARY/$n.mp3 > /dev/null
  fi
  cp $LIBRARY/$n.mp3 $APP/src/sounds/
  echo "made $n"
done
rm -rf $RAW
