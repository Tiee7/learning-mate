#!/bin/sh
set -eu
: "${OUT:?Set OUT}" "${IN:?Set IN}"
export OPENBLAS_NUM_THREADS=1
for n in 11 12 13 14 15; do
  node render.mjs "$n"
  python3 -B verify.py "$n"
done
