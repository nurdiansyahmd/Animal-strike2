// A single implementation shared between the classic worker and the synchronous fallback.
// Typed working memory survives searches. Return only the final route, never scratch storage.
const Nav547 = (() => {
  let cost,
    parent,
    closed,
    ids,
    scores,
    size = 0,
    allocations = 0;
  function reserve(n) {
    if (cost && cost.length >= n) return;
    cost = new Float32Array(n);
    parent = new Int32Array(n);
    closed = new Uint8Array(n);
    ids = new Int32Array(n * 8 + 1);
    scores = new Float64Array(n * 8 + 1);
    allocations++;
  }
  function push(id, f) {
    let k = size++;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (scores[p] <= f) break;
      ids[k] = ids[p];
      scores[k] = scores[p];
      k = p;
    }
    ids[k] = id;
    scores[k] = f;
  }
  function pop() {
    const id = ids[0],
      last = ids[--size],
      score = scores[size];
    let k = 0;
    while (2 * k + 1 < size) {
      let j = 2 * k + 1;
      if (j + 1 < size && scores[j + 1] < scores[j]) j++;
      if (scores[j] >= score) break;
      ids[k] = ids[j];
      scores[k] = scores[j];
      k = j;
    }
    if (size) {
      ids[k] = last;
      scores[k] = score;
    }
    return id;
  }
  function route(walk, w, level, s, g) {
    if (!walk[s] || !walk[g]) return null;
    const n = walk.length,
      h = n / w,
      tx = g % w,
      tz = (g / w) | 0;
    reserve(n);
    size = 0;
    cost.fill(1e9, 0, n);
    parent.fill(-1, 0, n);
    closed.fill(0, 0, n);
    cost[s] = 0;
    push(s, 0);
    let left = 4000;
    while (size && left--) {
      const i = pop();
      if (i === g) break;
      if (closed[i]) continue;
      closed[i] = 1;
      const x = i % w,
        z = (i / w) | 0;
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            nz = z + dz;
          if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
          const j = nz * w + nx;
          if (!walk[j] || closed[j] || (level && Math.abs(level[i] - level[j]) >= 0.56)) continue;
          if (dx && dz) {
            const a = i + dx,
              b = i + dz * w;
            if (!walk[a] || !walk[b]) continue;
            if (
              level &&
              (Math.abs(level[a] - level[i]) >= 0.56 ||
                Math.abs(level[a] - level[j]) >= 0.56 ||
                Math.abs(level[b] - level[i]) >= 0.56 ||
                Math.abs(level[b] - level[j]) >= 0.56)
            )
              continue;
          }
          const next = cost[i] + (dx && dz ? 1.414 : 1);
          if (next < cost[j]) {
            cost[j] = next;
            parent[j] = i;
            const u = Math.abs(nx - tx),
              v = Math.abs(nz - tz);
            push(j, next + (u + v + (1.414 - 2) * Math.min(u, v)));
          }
        }
    }
    if (s !== g && parent[g] < 0) return null;
    const path = [];
    for (let j = g; j !== s; j = parent[j]) path.push(j);
    return path.reverse();
  }
  return { route, allocations: () => allocations };
})();
if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) {
  let map = null;
  self.onmessage = ({ data: m }) => {
    if (m.kind === "map") {
      map = m;
      return;
    }
    if (!map || m.version !== map.version) return;
    const path = Nav547.route(map.walk, map.w, map.level, m.s, m.g);
    self.postMessage({ id: m.id, version: m.version, path });
  };
}
