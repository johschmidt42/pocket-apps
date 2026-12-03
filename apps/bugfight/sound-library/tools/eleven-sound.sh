#!/bin/zsh
# Usage: eleven-sound.sh <raw dir> <name> <seconds> <take> <style> <loop 0|1> <prompt>
# Asks ElevenLabs Sound Effects for one take and writes <raw dir>/<name>-<take>.mp3. The style adds the same words to
# each prompt of its kind. The key is in ~/.config/elevenlabs/api-key: read only here, at run time.
case $5 in
  play) suffix="whimsical hand-made cartoon video game sound effect, organic and playful, clean, no background noise";;
  boss) suffix="cartoon video game boss sound effect, big and menacing, clean, no background noise";;
  loop) suffix="cartoon video game sound effect, soft and organic, clean, no background noise, seamless loop";;
  ui) suffix="soft playful user interface sound for a cartoon video game menu, short, clean, no background noise";;
  jingle) suffix="short video game victory jingle, clean, no background noise";;
  ambience) suffix="calm natural ambience, quiet background sound, no music, no voices, seamless loop";;
  epic) suffix="epic cinematic video game sound effect, huge and powerful, clean, no background noise";;
  *) echo "unknown style $5"; exit 1;;
esac
body=$(python3 -c 'import json,sys; print(json.dumps({"text":sys.argv[1],"duration_seconds":float(sys.argv[2]),"prompt_influence":0.6,"loop":sys.argv[3]=="1"}))' "$7, $suffix" "$3" "$6")
out=$1/$2-$4.mp3
for try in 1 2 3; do
  code=$(curl -s -o $out -w "%{http_code}" -X POST "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128" -H "xi-api-key: $(cat ~/.config/elevenlabs/api-key)" -H "Content-Type: application/json" -d "$body")
  [[ $code == 200 ]] && break
  sleep 5
done
[[ $code == 200 ]] || { echo "FAILED $2-$4 $code $(head -c 200 $out)"; rm -f $out; }
