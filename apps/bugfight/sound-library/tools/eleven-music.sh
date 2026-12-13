#!/bin/zsh
# Usage: eleven-music.sh <out.mp3> <prompt>
# Asks ElevenLabs Music for one piece of 60 s. Music uses the same credits as the sounds (about 830 a piece): check what is left before a
# big round. Run at most two at the same time. The key is in ~/.config/elevenlabs/api-key: read only here, at run time.
body=$(python3 -c 'import json,sys; print(json.dumps({"prompt":sys.argv[1],"music_length_ms":60000}))' "$2")
code=$(curl -s -o $1 -w "%{http_code}" -X POST "https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128" -H "xi-api-key: $(cat ~/.config/elevenlabs/api-key)" -H "Content-Type: application/json" -d "$body" --max-time 600)
[[ $code == 200 ]] && echo "made $1" || { echo "FAILED $1 $code $(head -c 200 $1)"; rm -f $1; }
