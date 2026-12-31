import { describe, expect, it } from "vitest";
import {
  formatSafeConvexDeployKeyDiagnostics,
  isValidConvexDeployKey,
  normalizeConvexDeployKey,
  prepareConvexDeployKey,
  safeConvexDeployKeyDiagnostics,
} from "../../scripts/convex-deploy-key.mjs";

const SECRET = "super-secret-deploy-token-xyz";
const VALID = `prod:flexible-alligator-399|${SECRET}`;

describe("CONVEX_DEPLOY_KEY normalization", () => {
  it("trims whitespace, CR/LF, NBSP, and zero-width characters", () => {
    const raw = `\uFEFF\u200B \r\n\u00A0${VALID}\u00A0\n`;
    expect(normalizeConvexDeployKey(raw).key).toBe(VALID);
  });

  it("strips one pair of wrapping quotes", () => {
    expect(normalizeConvexDeployKey(`"${VALID}"`).key).toBe(VALID);
    expect(normalizeConvexDeployKey(`'${VALID}'`).key).toBe(VALID);
  });

  it("strips a pasted CONVEX_DEPLOY_KEY= line", () => {
    expect(normalizeConvexDeployKey(`CONVEX_DEPLOY_KEY=${VALID}`).key).toBe(VALID);
    expect(normalizeConvexDeployKey(`  CONVEX_DEPLOY_KEY="${VALID}"  `).key).toBe(VALID);
  });

  it("accepts prod, dev, and project keys after cleanup", () => {
    expect(isValidConvexDeployKey(VALID)).toBe(true);
    expect(isValidConvexDeployKey(`dev:happy-otter-123|${SECRET}`)).toBe(true);
    expect(isValidConvexDeployKey(`project:acme:biotap|${SECRET}`)).toBe(true);
    expect(prepareConvexDeployKey(`\n"${VALID}"\n`).ok).toBe(true);
  });
});

describe("CONVEX_DEPLOY_KEY safe diagnostics", () => {
  it("reports only non-secret facts for a malformed key", () => {
    const raw = `  "preview:acme:biotap|${SECRET}"  `;
    const diagnostics = formatSafeConvexDeployKeyDiagnostics(raw);
    const info = safeConvexDeployKeyDiagnostics(raw);

    expect(info.prefix).toBe("preview:acme:biotap");
    expect(info.containsPipe).toBe(true);
    expect(info.pipeCount).toBe(1);
    expect(info.strippedQuotes).toBe(true);
    expect(info.strippedWhitespace).toBe(true);
    expect(diagnostics).toContain("prefix=preview:acme:biotap");
    expect(diagnostics).not.toContain(SECRET);
    expect(diagnostics).not.toContain(VALID);
    expect(diagnostics).not.toContain(raw.trim());
  });

  it("redacts an unsafe prefix and never prints characters from the key", () => {
    const raw = `not-a-key-${SECRET}`;
    const diagnostics = formatSafeConvexDeployKeyDiagnostics(raw);
    expect(diagnostics).toContain("prefix=(redacted)");
    expect(diagnostics).toContain("containsPipe=false");
    expect(diagnostics).toContain("firstCharClass=letter");
    expect(diagnostics).not.toContain(SECRET);
    expect(diagnostics).not.toContain("not-a-key");
  });

  it("does not treat a preview key as valid for production deploys", () => {
    expect(prepareConvexDeployKey(`preview:acme:biotap|${SECRET}`).ok).toBe(false);
  });
});
