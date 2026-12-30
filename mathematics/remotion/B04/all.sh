#!/bin/sh
set -eu
: "${OUT:?Set OUT}" "${IN:?Set IN}"
export OPENBLAS_NUM_THREADS=1
for n in 16 17 18 19 20; do
  node render.mjs "$n"
  python3 -B verify.py "$n"
done
