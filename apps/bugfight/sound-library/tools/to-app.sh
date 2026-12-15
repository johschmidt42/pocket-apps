#!/bin/zsh
# Usage: to-app.sh <file in the library>...
# Puts a file of the library into the game: src/sounds/<name>.ogg, as Opus. Opus is about half as large as the MP3 at the
# same quality, and each file in src/sounds/ goes into the app file. Music (loop-music*) gets 40 kbit/s, the rest 48 kbit/s.
set -eu
command -v ffmpeg > /dev/null || { echo "ffmpeg is missing: add its folder (for example /opt/homebrew/bin) to PATH"; exit 1; }
APP=${0:A:h:h:h}
for f in "$@"; do
  n=$(basename $f .mp3)
  [[ $n == loop-music* ]] && rate=40k || rate=48k
  ffmpeg -v error -y -i $f -ac 1 -map_metadata -1 -c:a libopus -b:a $rate $APP/src/sounds/$n.ogg
done
