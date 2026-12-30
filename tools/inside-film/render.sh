#!/bin/bash
# usage: render.sh NAME CLIP FRAMES SPP SIZE BIN   -> out/NAME/fNNN.jpg (denoised, q98 4:4:4)
: "${F:?set F to your working folder}"; . $F/env.sh
n=$1; clip=$2; count=$3; spp=$4; size=$5; bin=${6:-$F/bs/target/inside}
mkdir -p $F/out/$n $F/raw/$n; cd $F/bs
step=6
for ((a=0;a<count;a+=step)); do
  l=""; for ((i=a;i<a+step&&i<count;i++)); do [ -f $F/out/$n/$(printf f%03d $i).jpg ] || l="$l,f$i"; done
  [ -z "$l" ] && continue
  nice -n 15 taskset -c 2,3 $bin --set clip=$clip --set spp=$spp --set size=$size --stills $F/raw/$n --at ${l:1} --json >> $F/out/$n.log 2>&1 || { echo FAIL $a >> $F/out/$n.log; exit 1; }
  nice -n 15 taskset -c 2,3 python3 $F/dnseq.py $F/raw/$n $F/out/$n || exit 1
done
echo DONE >> $F/out/$n.log
