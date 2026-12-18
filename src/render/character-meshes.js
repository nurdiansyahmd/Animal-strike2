// Animal Strike 5.23. Shared profiles for the arena, roster and weapon editor.
// Normalized to a unit diameter, local +Y points at the tip.
function characterMeshes523(T) {
  const shape = (cols, rows, power, section, p = power) => {
    const pos = [],
      index = [],
      pow = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
    for (let j = 0; j <= rows; j++) {
      const f = j / rows,
        theta = (f - 0.5) * Math.PI;
      const y = pow(Math.sin(theta), p),
        r = j === 0 || j === rows ? 0 : Math.pow(Math.cos(theta), p);
      const [cy, rx, rz, dz] = section(y, r, f);
      const n = j && j < rows ? cols : 1;
      for (let k = 0; k < n; k++) {
        const a = (k * 2 * Math.PI) / cols;
        pos.push(0.5 * rx * pow(Math.sin(a), power), 0.5 * cy, 0.5 * (rz * pow(Math.cos(a), power) + dz));
      }
    }
    const at = (row, k) =>
      row === 0 ? 0 : row === rows ? 1 + cols * (rows - 1) : 1 + (row - 1) * cols + (k % cols);
    for (let j = 0; j < rows; j++)
      for (let k = 0; k < cols; k++) {
        const a = at(j, k),
          b = at(j, k + 1),
          c = at(j + 1, k),
          d = at(j + 1, k + 1);
        if (j) index.push(a, b, c);
        if (j < rows - 1) index.push(b, d, c);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  };
  const round = (y, r) => [y, r, r, 0];
  return {
    orb: shape(14, 8, 1, round),
    dot: shape(10, 5, 1, round),
    shell: shape(22, 12, 0.79, (y, r) => [y, r * (1 - y * 0.09), r, 0.043 * y], 0.78),
    pad: shape(14, 7, 0.41, round, 0.39),
    limb: shape(
      14,
      7,
      0.88,
      (y, r) => [y, r * (0.94 + y * 0.18), r * (0.96 + y * 0.15), 0.065 * (1 - y * y)],
      0.59,
    ),
    blade: shape(10, 6, 0.84, (y, r, f) => {
      const w = Math.pow(1 - f, 0.76) * 1.32 * Math.min(1, f * 7);
      return [2 * f - 1, w, w * 0.89, 0.43 * f * f - 0.1];
    }),
    tusk: shape(8, 4, 1, (y, r, f) => [
      2 * f - 1,
      f ? 1.32 * (1 - f) : 0,
      f ? 1.32 * (1 - f) : 0,
      0.58 * f * f - 0.08,
    ]),
    snug: shape(8, 4, 0.45, round, 0.45),
  };
}
