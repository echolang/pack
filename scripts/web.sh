#!/usr/bin/env bash
#
# Builds the web UI (web/) and writes src/Web/Assets.eco, which embeds it; build pack after.

set -euo pipefail
cd "$(dirname "$0")/../web"
[ -d node_modules ] || npm ci --no-audit --no-fund
npm run build
