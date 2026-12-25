#!/bin/bash
# Renders the film on an Apple silicon Mac that has nothing installed. usage: bash render-on-mac.sh [samples per frame, default 16]
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  V=v22.24.0; D="$PWD/.node/node-$V-darwin-arm64"
  if [ ! -x "$D/bin/node" ]; then echo "Getting Node.js, into this folder only"; mkdir -p .node; curl -fL "https://nodejs.org/dist/$V/node-$V-darwin-arm64.tar.gz" | tar xz -C .node; fi
  export PATH="$D/bin:$PATH"
fi
npm ci --no-audit --no-fund
mkdir -p out
P='{"samples":'${1:-16}',"captions":true,"audio":true}'
npx remotion still src/index.ts Film out/test.png --frame=1500 --props="$P" --timeout=600000
echo "Test picture saved as out/test.png. Now the whole film."
caffeinate -i npx remotion render src/index.ts Film out/how-a-gpu-is-built.mp4 --codec h264 --color-space bt709 --crf 16 --props="$P" --timeout=600000
echo "Done: $PWD/out/how-a-gpu-is-built.mp4"
open out
