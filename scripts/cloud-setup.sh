#!/bin/bash
# The setup script of the Claude Code on the web environment (L-390): it runs as root before a session starts, and its result is cached when it
# exits 0 within about five minutes. Paste its path as the environment's setup script, or its body.
#
# The network the environment needs (the default "Limited" list does not hold the Playwright and jsDelivr hosts; choose Full, or a custom list naming them):
#   registry.npmjs.org                       npm ci
#   cdn.playwright.dev                       the Firefox and WebKit downloads (playwright-core reads this host first)
#   playwright.download.prss.microsoft.com   its fallback host for the same files
#   cdn.jsdelivr.net                         the icon files ui-icon loads at run time (D21), which the browser tests fetch
# apt's mirrors are needed too: --with-deps installs the engines' system libraries.
#
# Not here: artifact pages, and the user's v<version> tag (the proxy refuses a tag push); both stay on the desktop (.claude/CLAUDE.md).
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci
npx playwright install --with-deps chromium firefox webkit
