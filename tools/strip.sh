#!/bin/bash
# strip.sh DIR OUT FROM TO STEP COLS WIDTH : tile frames FROM..TO (frame numbers) every STEP
d=$(mktemp -d); i=0; for ((f=$3; f<=$4; f+=$5)); do s=$1/$(printf %05d $f).jpg; [ -f $s ] && cp $s $d/$(printf %04d $i).jpg && i=$((i+1)); done
r=$(( (i+$6-1)/$6 )); ffmpeg -y -v error -i $d/%04d.jpg -vf "scale=$7:-2,tile=$6x$r:padding=3" -frames:v 1 -q:v 3 $2
