#!/usr/bin/env bash
# Install Chromium and its OS packages for CI.
# Apt archives are cached under ~/.cache/playwright-apt. Apt runs as root, so
# the cache directory has to be handed back to the runner user before
# actions/cache tries to tar it.
set -euo pipefail

chromium_launches() {
  node --input-type=module -e "
    import { chromium } from 'playwright';
    const browser = await chromium.launch({
      headless: true,
      args: ['--disable-dev-shm-usage'],
    });
    await browser.close();
  "
}

if [ "${PLAYWRIGHT_BROWSER_CACHE_HIT:-false}" = "true" ] && chromium_launches; then
  echo "Playwright Chromium cache hit; browser launched without reinstalling OS packages."
  exit 0
fi

apt_cache="${HOME}/.cache/playwright-apt"
mkdir -p "${apt_cache}/partial"
sudo chown -R "$(id -u):$(id -g)" "${apt_cache}"
chmod -R u+rwX "${apt_cache}"
printf 'Dir::Cache::archives "%s";\nAPT::Sandbox::User "root";\n' "${apt_cache}" \
  | sudo tee /etc/apt/apt.conf.d/99playwright-cache >/dev/null

if [ "${PLAYWRIGHT_BROWSER_CACHE_HIT:-false}" = "true" ]; then
  npx playwright install-deps chromium
  npx playwright install chromium
else
  npx playwright install --with-deps chromium
fi

sudo chown -R "$(id -u):$(id -g)" "${apt_cache}"
rm -rf "${apt_cache}/partial" "${apt_cache}/lock"
