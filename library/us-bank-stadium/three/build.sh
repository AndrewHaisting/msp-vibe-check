#!/bin/sh
set -eu
cd "$(dirname "$0")"
node source/build.mjs
