type Point = { x: number; z: number };
type Block = Point & { w: number; d: number };
export function obstacles(stops: (Point & { kind: string })[]): Block[] {
  const displays = stops
    .filter((s) => s.kind !== "door")
    .map((s) => ({
      ...s,
      w: s.kind === "desk" ? 2.06 : 1.05,
      d: s.kind === "desk" ? 1 : 1.05,
    }));
  return [
    ...displays,
    ...[-1, 1].map((side) => ({ x: side * 6.34, z: 0, w: 0.82, d: 1.64 })),
  ];
}
export function free(p: Point, blocks: Block[]) {
  return (
    Math.abs(p.x) <= 6.45 &&
    p.z >= -5.1 &&
    p.z <= 5.1 &&
    !blocks.some((b) => Math.abs(b.x - p.x) < b.w && Math.abs(b.z - p.z) < b.d)
  );
}
// A tiny visibility graph routes taps around the plinths. Boxes include avatar clearance.
export function route(from: Point, to: Point, blocks: Block[]): Point[] {
  if (!free(to, blocks)) return [];
  const corners = blocks
    .flatMap((b) =>
      [-1, 1].flatMap((dx) =>
        [-1, 1].map((dz) => ({
          x: b.x + dx * (b.w + 0.08),
          z: b.z + dz * (b.d + 0.08),
        })),
      ),
    )
    .filter((p) => free(p, blocks));
  const nodes = [from, to, ...corners];
  const cost = nodes.map((_, i) => (i ? Infinity : 0));
  const prev: number[] = [];
  const seen = new Set<number>();
  while (true) {
    let i = -1;
    for (let k = 0; k < nodes.length; k++)
      if (!seen.has(k) && cost[k] < (cost[i] ?? Infinity)) i = k;
    if (i < 0) return [];
    if (i === 1) break;
    seen.add(i);
    const a = nodes[i];
    nodes.forEach((b, j) => {
      if (seen.has(j)) return;
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      if (cost[j] <= cost[i] + length) return;
      const n = Math.ceil(length / 0.04);
      for (let k = 1; k < n; k++)
        if (
          !free(
            { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n },
            blocks,
          )
        )
          return;
      cost[j] = cost[i] + length;
      prev[j] = i;
    });
  }
  const result = [];
  for (let i = 1; i; i = prev[i]) result.unshift(nodes[i]);
  return result;
}
