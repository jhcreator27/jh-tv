#!/usr/bin/env bash
# Esegue la suite di smoke test. Eseguirla prima di ogni commit.
set -e
cd "$(dirname "$0")/.."
python3 tests/smoke.py
