#!/bin/bash
# ./run.sh "<names>" [script.py] [log name]   Renders into renders/ (or $RBOUT). Prints only errors.
cd "$(dirname "$0")"; export RBOUT=${RBOUT:-$PWD/renders}; mkdir -p "$RBOUT"; log="$RBOUT/${3:-log}.log"
W="$1" "${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b -P "${2:-icons.py}" > "$log" 2>&1; grep -E "Error|\.py\"|Insufficient Memory" "$log" | head -20
