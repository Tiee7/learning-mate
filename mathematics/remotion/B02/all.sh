#!/bin/sh
set -eu
: "${OUT:?Set OUT}" "${IN:?Set IN}"
export OPENBLAS_NUM_THREADS=1
for n in 6 7 8 9 10; do
  node render.mjs "$n"
  python3 -B verify.py "$n"
done
