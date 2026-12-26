#!/bin/zsh
# PNG paintings to web sizes
cd "${0:h}/.."; O=build/a/img; enc() { cwebp -quiet -q $4 -resize ${=3} $1 -o $2; }
for n in lit dark dawn; do enc art/city-$n.png $O/city-$n.webp "1774 887" 86 & done
for n in dana-dark marisol-dark marisol-lit walter-dark walter-lit june-dark grace-dark bram-dark tag-dark sal cole; do enc art/$n.png $O/$n.webp "768 512" 80 & done
for n in june grace bram; do enc art/$n.png $O/$n-lit.webp "768 512" 80 & done
enc art/desk.png $O/desk.webp "1672 0" 82 & wait
ls -la $O | awk '{print $5,$9}'; du -sh $O
