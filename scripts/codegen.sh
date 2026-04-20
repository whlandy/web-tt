#!/bin/bash
# scripts/codegen.sh — Playwright codegen wrapper for web-tt
#
# Usage:
#   ./scripts/codegen.sh                    # opens codegen UI
#   ./scripts/codegen.sh <url>              # opens codegen with target URL
#   ./scripts/codegen.sh <url> --output=./specs/generated.spec.ts
#
# Requirements:
#   - Node.js + npx
#   - @playwright/test installed (npm install in web-tt root)
#
# Example:
#   cd skills/web-tt
#   ./scripts/codegen.sh https://example.com --output=./specs/my-test.spec.ts

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WEBTT_DIR="$(dirname "$SCRIPT_DIR")"

# Default values
TARGET_URL="${1:-}"
OUTPUT_FILE=""
HEADLESS=""

# Parse arguments
shift || true
while [[ $# -gt 0 ]]; do
  case "$1" in
    --output=*)
      OUTPUT_FILE="${1#*=}"
      shift
      ;;
    --headless)
      HEADLESS="--headless"
      shift
      ;;
    *)
      echo "Unknown option: $1"
      echo "Usage: $0 [url] [--output=file.spec.ts] [--headless]"
      exit 1
      ;;
  esac
done

# Change to web-tt directory
cd "$WEBTT_DIR"

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
  echo "[codegen] Installing dependencies..."
  npm install
fi

# Build codegen command
CODECMD="npx playwright codegen"

if [ -n "$TARGET_URL" ]; then
  CODECMD="$CODECMD \"$TARGET_URL\""
fi

if [ -n "$OUTPUT_FILE" ]; then
  CODECMD="$CODECMD --target=typescript --output=\"$OUTPUT_FILE\""
fi

# Add headless if specified
if [ -n "$HEADLESS" ]; then
  CODECMD="$CODECMD $HEADLESS"
fi

echo "[codegen] Running: $CODECMD"
echo "[codegen] Target directory: $WEBTT_DIR"
echo "[codegen] Output file: ${OUTPUT_FILE:-interactive mode (no output file)}"
echo ""

eval "$CODECMD"

echo ""
echo "[codegen] Done."
if [ -n "$OUTPUT_FILE" ] && [ -f "$OUTPUT_FILE" ]; then
  echo "[codegen] Generated file: $OUTPUT_FILE"
fi
