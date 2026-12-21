#!/bin/bash
# Run the automated test suite:  ./test.sh
cd "$(dirname "$0")/backend" && exec .venv/bin/python -m pytest -q "$@"
