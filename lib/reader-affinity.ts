// Server-side candidate ranking only. Inputs must be authorized projections,
// never the private bookshelf. The server rechecks blocks on each action.
type Aim = "discuss" | "read_together" | "recommend";
type Reader = {
  id: string;
  discoverable: boolean;
  aims: readonly Aim[];
  // Canonical work IDs explicitly selected by the reader, across editions.
  works: readonly { id: string; intent: "favorite" | "reading" | "planned" }[];
  genres: readonly string[];
};
type Boundary = { blockedEitherWay: boolean; dismissed: boolean; eligible: boolean };

export function affinity(a: Reader, b: Reader, boundary: Boundary) {
  if (!a.id || !b.id || a.id === b.id || a.discoverable !== true || b.discoverable !== true ||
      boundary.eligible !== true || boundary.blockedEitherWay !== false || boundary.dismissed !== false) return null;
  const aims = [...new Set(a.aims.filter(x => b.aims.includes(x)))];
  if (!aims.length) return null;
  const matches = new Map<string, number>();
  for (const x of a.works) {
    if (!x.id.trim()) continue;
    for (const y of b.works) {
      if (x.id !== y.id) continue;
      const concurrent = x.intent === "reading" && y.intent === "reading";
      const planned = x.intent === "planned" && y.intent === "planned" && aims.includes("read_together");
      const favorite = x.intent === "favorite" && y.intent === "favorite";
      const weight = concurrent || planned ? 5 : favorite ? 4 : 2;
      matches.set(x.id, Math.max(weight, matches.get(x.id) ?? 0));
    }
  }
  const works = [...matches].sort(([a,x],[b,y]) => y-x || a.localeCompare(b)).slice(0,3);
  const genres = [...new Set(a.genres.filter(g => g.trim() && b.genres.includes(g)))].sort().slice(0,2);
  if (!works.length && genres.length < 2) return null;
  // Internal ordering only, never a compatibility percentage.
  return { score: works.reduce((sum,[,w]) => sum+w, genres.length),
    workIds: works.map(([id]) => id), genres, aims };
}
