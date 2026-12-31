/**
 * Normalize and validate CONVEX_DEPLOY_KEY without ever logging the secret.
 * Convex CLI 1.52 rejects keys that lack `|` or that are preview keys.
 */

const ZERO_WIDTH_RE = /[\u200B\u200C\u200D\u2060\uFEFF]/g;
const EDGE_WHITESPACE_RE = /^[\s\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]+|[\s\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]+$/g;
const DEPLOYMENT_KEY_RE = /^(prod|dev):[a-z0-9-]+\|.+/;
const PROJECT_KEY_RE = /^project:[a-z0-9:-]+\|.+/;
const SAFE_PREFIX_RE = /^(prod|dev|preview|project):[a-z0-9:-]+$/;
const PERCENT_ENCODED_PIPE_RE = /%7[Cc]/g;

/**
 * @param {string} value
 */
function stripEdgeWhitespace(value) {
  return value.replace(EDGE_WHITESPACE_RE, "");
}

/**
 * @param {string} value
 */
function stripWrappingQuotes(value) {
  if (value.length < 2) return { value, stripped: false };
  const first = value[0];
  const last = value[value.length - 1];
  if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
    return { value: value.slice(1, -1), stripped: true };
  }
  return { value, stripped: false };
}

/**
 * @param {string | undefined} raw
 */
export function normalizeConvexDeployKey(raw) {
  const original = raw ?? "";
  let value = original.replace(ZERO_WIDTH_RE, "");
  const strippedWhitespace = value !== stripEdgeWhitespace(value) || /[\r\n]/.test(original);
  value = stripEdgeWhitespace(value);

  let strippedKeyPrefix = false;
  if (value.startsWith("CONVEX_DEPLOY_KEY=")) {
    value = value.slice("CONVEX_DEPLOY_KEY=".length);
    strippedKeyPrefix = true;
    value = stripEdgeWhitespace(value);
  }

  const quoted = stripWrappingQuotes(value);
  value = stripEdgeWhitespace(quoted.value);

  if (value.startsWith("CONVEX_DEPLOY_KEY=")) {
    value = stripEdgeWhitespace(value.slice("CONVEX_DEPLOY_KEY=".length));
    strippedKeyPrefix = true;
    const requoted = stripWrappingQuotes(value);
    value = stripEdgeWhitespace(requoted.value);
    quoted.stripped = quoted.stripped || requoted.stripped;
  }

  // Vercel can inject `|` as `%7C`. Decode only that sequence, and only when
  // the cleaned value has no pipe, so a secret that happens to contain `%7C`
  // or other percent-escapes is left alone.
  let decodedPercentPipe = false;
  if (!value.includes("|") && /%7[Cc]/.test(value)) {
    value = value.replace(PERCENT_ENCODED_PIPE_RE, "|");
    decodedPercentPipe = true;
  }

  return {
    key: value,
    strippedWhitespace: strippedWhitespace || original.replace(ZERO_WIDTH_RE, "") !== original,
    strippedQuotes: quoted.stripped,
    strippedKeyPrefix,
    decodedPercentPipe,
  };
}

/**
 * @param {string} key
 */
export function isValidConvexDeployKey(key) {
  return DEPLOYMENT_KEY_RE.test(key) || PROJECT_KEY_RE.test(key);
}

/**
 * @param {string} char
 */
function charClass(char) {
  if (!char) return "none";
  if (/[A-Za-z]/.test(char)) return "letter";
  if (/[0-9]/.test(char)) return "digit";
  return "symbol";
}

/**
 * Safe diagnostics only. Never includes the key or anything after `|`.
 *
 * @param {string | undefined} raw
 */
export function safeConvexDeployKeyDiagnostics(raw) {
  const normalized = normalizeConvexDeployKey(raw);
  const key = normalized.key;
  const pipeCount = [...key].filter((char) => char === "|").length;
  const pipeIndex = key.indexOf("|");
  const prefix = pipeIndex === -1 ? key : key.slice(0, pipeIndex);
  const safePrefix = SAFE_PREFIX_RE.test(prefix) ? prefix : null;

  return {
    length: key.length,
    containsPipe: pipeCount > 0,
    pipeCount,
    prefix: safePrefix,
    strippedWhitespace: normalized.strippedWhitespace,
    strippedQuotes: normalized.strippedQuotes,
    strippedKeyPrefix: normalized.strippedKeyPrefix,
    decodedPercentPipe: normalized.decodedPercentPipe,
    firstCharClass: charClass(key[0] ?? ""),
    lastCharClass: charClass(key[key.length - 1] ?? ""),
  };
}

/**
 * @param {string | undefined} raw
 */
export function formatSafeConvexDeployKeyDiagnostics(raw) {
  const info = safeConvexDeployKeyDiagnostics(raw);
  return [
    "CONVEX_DEPLOY_KEY is set but is not a usable Convex deploy key.",
    `length=${info.length}`,
    `containsPipe=${info.containsPipe}`,
    `pipeCount=${info.pipeCount}`,
    `prefix=${info.prefix ?? "(redacted)"}`,
    `strippedWhitespace=${info.strippedWhitespace}`,
    `strippedQuotes=${info.strippedQuotes}`,
    `strippedKeyPrefix=${info.strippedKeyPrefix}`,
    `decodedPercentPipe=${info.decodedPercentPipe}`,
    `firstCharClass=${info.firstCharClass}`,
    `lastCharClass=${info.lastCharClass}`,
    "Expected prod:<deployment>|…, dev:<deployment>|…, or project:<team>:<project>|….",
  ].join("\n");
}

/**
 * @param {string | undefined} raw
 */
export function prepareConvexDeployKey(raw) {
  const normalized = normalizeConvexDeployKey(raw);
  if (!normalized.key) {
    return { ok: false, missing: true, key: "", diagnostics: "" };
  }
  if (!isValidConvexDeployKey(normalized.key)) {
    return {
      ok: false,
      missing: false,
      key: "",
      diagnostics: formatSafeConvexDeployKeyDiagnostics(raw),
    };
  }
  return { ok: true, missing: false, key: normalized.key, diagnostics: "" };
}
