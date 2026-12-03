#!/bin/zsh
# Usage: normalize.sh <in.mp3> <out.mp3>: mono, no silence at the edges, −18 LUFS max momentary, peak at most −1 dBFS.
in=$1; out=$2; tmp=$(mktemp -d)
peak() { ffmpeg -i $1 -af astats=measure_overall=Peak_level -f null - 2>&1 | grep "Peak level" | tail -1 | awk '{print $NF}'; }
lufs() { ffmpeg -hide_banner -nostats -v verbose -i $1 -af "apad=pad_dur=0.5,ebur128" -f null - 2>&1 | grep -oE " M: *-?[0-9.]+" | awk '{print $2}' | sort -g | tail -1; }
ffmpeg -v error -y -i $in -ac 1 -ar 44100 -c:a pcm_f32le $tmp/a.wav
p=$(peak $tmp/a.wav)
ffmpeg -v error -y -i $tmp/a.wav -c:a pcm_f32le -af "volume=$(echo "-1 - ($p)" | bc)dB,silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-60dB,afade=t=in:d=0.01,areverse,afade=t=in:d=0.002" $tmp/b.wav
m=$(lufs $tmp/b.wav)
ffmpeg -v error -y -i $tmp/b.wav -c:a pcm_f32le -af "volume=$(echo "-18 - ($m)" | bc)dB,alimiter=limit=0.89:attack=1:release=50:level=disabled:latency=1" $tmp/c.wav
ffmpeg -v error -y -i $tmp/c.wav -map_metadata -1 -c:a libmp3lame -b:a 96k $out
echo "$(basename $out .mp3) $(ffprobe -v error -show_entries format=duration -of csv=p=0 $out) $(lufs $out)"
rm -rf $tmp
