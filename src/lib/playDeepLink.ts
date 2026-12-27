const GAME_QUERY_KEYS = ["date", "mode", "pack", "replay", "challenge", "specimen", "pin"] as const;

export type PlaySearchParams = {
  mode?: string;
  date?: string;
  pack?: string;
  replay?: string;
  challenge?: string;
  specimen?: string;
  pin?: string;
};

export function isPlayGameDeepLink(params: PlaySearchParams | URLSearchParams): boolean {
  if (params instanceof URLSearchParams) {
    return GAME_QUERY_KEYS.some((key) => {
      const value = params.get(key);
      return Boolean(value && value.trim());
    });
  }
  return GAME_QUERY_KEYS.some((key) => {
    const value = params[key];
    return Boolean(value && value.trim());
  });
}

export function playDailyHref(query?: string | URLSearchParams | PlaySearchParams): string {
  if (!query) return "/play/daily";
  const params =
    typeof query === "string"
      ? new URLSearchParams(query.startsWith("?") ? query.slice(1) : query)
      : query instanceof URLSearchParams
        ? query
        : playSearchParamsToUrl(query);
  const encoded = params.toString();
  return encoded ? `/play/daily?${encoded}` : "/play/daily";
}

function playSearchParamsToUrl(params: PlaySearchParams): URLSearchParams {
  const next = new URLSearchParams();
  for (const key of GAME_QUERY_KEYS) {
    const value = params[key];
    if (value) next.set(key, value);
  }
  return next;
}
