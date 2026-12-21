#!/usr/bin/env bash
# The repository script of a Claude Code cloud session (L-393). Idempotent and safe locally: it installs only what is missing and changes nothing else.
# A SessionStart hook runs it in single-repository sessions (.claude/settings.json); in a project thread or a multi-repository session no hook runs,
# so the entry's start check calls it by hand (AGENTS.md). It exits non-zero and lists what failed.
#
# The ENVIRONMENT setup script is the user's to paste (it runs as root, within five minutes, with no variables, before the repository is known to be cloned).
# Its whole text, independent of the repository; the version is playwright-core's in package-lock.json (`check` holds the two equal):
#
#   #!/bin/bash
#   set -x
#   apt-get update -qq || true
#   npx -y playwright@1.65.1 install-deps chromium firefox webkit || true
#
# The network the environment needs (the default "Limited" list holds none of the Playwright hosts; choose Full, or a custom list naming them):
#   registry.npmjs.org                       npm ci, and npx for the line above
#   cdn.playwright.dev                       the Firefox and WebKit downloads (playwright-core reads this host first)
#   playwright.download.prss.microsoft.com   its fallback host for the same files
#   cdn.jsdelivr.net                         the icon files ui-icon loads at run time (D21), which the browser tests fetch
#   apt's mirrors                            the engines' system libraries (install-deps)
#
# Not here: artifact pages, and the user's v<version> tag (the proxy refuses a tag push); both stay on the desktop (.claude/CONTEXT.md).
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1
log() { echo "[cloud-setup] $*"; }
FAILED=()
fail() { log "WARNING: $*"; FAILED+=("$*"); }

# Node: package.json's engines.node, for example ">=22.18".
if command -v node >/dev/null; then
  node -e "
    const need = (require('./package.json').engines?.node ?? '').match(/(\d+)\.(\d+)/);
    const have = process.versions.node.split('.').map(Number);
    if (need && (have[0] < +need[1] || (have[0] === +need[1] && have[1] < +need[2]))) { console.error('node ' + process.versions.node + ' is older than ' + need[0]); process.exit(1); }
  " || fail "Node is older than package.json's engines.node; use Node 22.18 or later (the cloud image's default is 22; choose a newer one in the environment)"
else
  fail "node is not installed; use an environment with Node 22.18 or later"
fi

# Dependencies, only where missing.
if [ ! -d node_modules ]; then
  log "npm ci"
  npm ci --silent || fail "npm ci failed (is registry.npmjs.org in the environment's network access?)"
fi

# Each engine, probed by launching it: a folder that exists may be the wrong build.
if [ -d node_modules/playwright ]; then
  launches() { node -e "require('playwright')['$1'].launch().then((b) => b.close())" >/dev/null 2>&1; }
  for engine in chromium firefox webkit; do
    launches "$engine" && continue
    log "playwright install $engine"
    if [ "$(id -u)" -eq 0 ]; then npx playwright install --with-deps "$engine" || true; else npx playwright install "$engine" || true; fi
    launches "$engine" || fail "$engine cannot launch; allow cdn.playwright.dev and playwright.download.prss.microsoft.com in the environment's network access, and run the environment script's install-deps (apt's mirrors) for its system libraries"
  done
else
  fail "node_modules/playwright is missing, so no engine was probed"
fi

if [ ${#FAILED[@]} -gt 0 ]; then
  log "FAILED (${#FAILED[@]}):"; printf '  - %s\n' "${FAILED[@]}"; exit 1
fi
log "done"
