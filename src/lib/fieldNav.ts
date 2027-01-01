export type FieldNavItemId =
  | "daily"
  | "birds"
  | "cousins"
  | "practice"
  | "connections"
  | "transect"
  | "deepTime"
  | "atlas"
  | "scan"
  | "groups"
  | "profile"
  | "rankings"
  | "home";

export function fieldNavItemIsActive(
  id: FieldNavItemId,
  pathname: string,
  searchParams: { get(name: string): string | null },
): boolean {
  const mode = searchParams.get("mode");
  const onDailyGame = pathname === "/play/daily" || (pathname === "/play" && Boolean(mode || searchParams.get("date") || searchParams.get("pack") || searchParams.get("specimen") || searchParams.get("challenge") || searchParams.get("replay")));
  const birdsMode = pathname === "/birds" || ((pathname === "/play" || pathname === "/play/daily") && mode === "birds");
  const endlessMode = (pathname === "/play" || pathname === "/play/daily") && mode === "endless";

  if (id === "daily") return onDailyGame && !birdsMode && !endlessMode;
  if (id === "birds") return birdsMode;
  if (id === "cousins") return pathname === "/cousins" || pathname.startsWith("/cousins/");
  if (id === "practice") return endlessMode;
  if (id === "connections") return pathname === "/connections" || pathname.startsWith("/connections/");
  if (id === "transect") return pathname === "/transect" || pathname.startsWith("/transect/");
  if (id === "deepTime") return pathname === "/deep-time" || pathname.startsWith("/deep-time/");
  if (id === "atlas") return pathname === "/atlas" || pathname.startsWith("/atlas/");
  if (id === "scan") return pathname === "/scan" || pathname.startsWith("/scan/");
  if (id === "groups") return pathname === "/groups" || pathname.startsWith("/groups/");
  if (id === "profile") return pathname === "/profile" || pathname.startsWith("/profile/");
  if (id === "rankings") return pathname === "/rankings" || pathname.startsWith("/rankings/");
  if (id === "home") return pathname === "/";
  return false;
}

export function discoveredCopy(discovered: number, total: number): string {
  if (discovered <= 0) return `0/${total} discovered · Start today's 5`;
  return `${discovered}/${total} discovered`;
}

export function atlasSubtitle(discovered: number, total: number): string {
  if (discovered <= 0) return "Ranges, realms, and life list";
  return `${discovered}/${total} discovered`;
}
