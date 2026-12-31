#!/bin/bash
# enc.sh NAME SRCDIR EXT : SRCDIR/fNNN.EXT -> final/NAME.mp4 (<= 900 KB) and final/NAME.jpg (<= 60 KB)
: "${F:?set F to your working folder}"; n=$1; src=$2; e=$3; mkdir -p $F/final
for crf in ${4:-18 20 22 23 24 25 26 27 28 29 30 31 32}; do
  nice -n 15 taskset -c 2,3 ffmpeg -y -v error -framerate 30 -i $src/f%03d.$e -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset veryslow -crf $crf -profile:v high -pix_fmt yuv420p \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -x264-params "aq-mode=3:aq-strength=1.0:deblock=0,0" -g 60 -threads 2 -an -movflags +faststart $F/final/$n.mp4 || exit 1
  s=$(stat -c %s $F/final/$n.mp4); echo "$n crf $crf $s"; [ $s -le 900000 ] && break
done
for q in 90 86 82 78 74 70 64 58 50; do
  python3 - $src/f000.$e $F/final/$n.jpg $q <<'P'
import sys; from PIL import Image
Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=int(sys.argv[3]),optimize=True,progressive=True)
P
  s=$(stat -c %s $F/final/$n.jpg); [ $s -le 60000 ] && { echo "poster q$q $s"; break; }
done
