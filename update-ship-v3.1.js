"use strict";
const fs = require("fs");

let html = fs.readFileSync("AnimalStrike.html", "utf8");
fs.writeFileSync("AnimalStrike.html.v3.bak", html);

function replaceBlock(src, label, re, repl) {
  if (!re.test(src)) throw new Error("Blok tidak ditemukan: " + label);
  console.log("  ✔", label);
  return src.replace(re, repl);
}

// 1. Perbaiki collideActor: abaikan dorongan horizontal dak langit-langit (bx[6]) + toleransi jatuh & step-up halus
html = replaceBlock(
  html,
  "Perbaikan collideActor (anti-nyangkut kardus & tangga)",
  /if \(ib && W\.cellBoxes\) \{[\s\S]*?continue;\s*\}/,
  `if (ib && W.cellBoxes) {
                const boxes = W.cellBoxes[i];
                if (boxes) {
                  const mx = cx * CS + CS / 2, mz = cz * CS + CS / 2, top = feet + (a.crouch ? 1.4 : 1.85);
                  const tol = Math.max(0.14, a.vy < 0 ? -a.vy * STEP + 0.14 : 0.14);
                  const stUp = Math.max(STEP_UP, 0.62);
                  for (const bx of boxes) {
                    if (bx[6] && bx[2] >= feet + 0.45) continue;
                    if (bx[3] > feet + tol && bx[2] < top && !(bx[4] && bx[3] <= feet + stUp && a.vy <= 4.0))
                      pushOutRect(a, mx - bx[0], mx + bx[0], mz - bx[1], mz + bx[1], r);
                  }
                }
                continue;
              }`,
);

// 2. Perbaiki groundAt: samakan step-up (0.62 m) dan toleransi mendarat (0.12 m)
html = replaceBlock(
  html,
  "Perbaikan groundAt (pendaratan kardus & transisi tangga mulus)",
  /(?:const stUp = Math\.max\(STEP_UP,\s*[0-9.]+\);\s*)?const allow = Math\.max\(bx\[4\] && a\.vy <= [0-9.]+ \? (?:STEP_UP|stUp) : [0-9.]+, a\.vy < 0 \? -a\.vy \* STEP \+ [0-9.]+ : 0\);/,
  `const stUp = Math.max(STEP_UP, 0.62);
                  const allow = Math.max(bx[4] && a.vy <= 4.0 ? stUp : 0.12, a.vy < 0 ? -a.vy * STEP + 0.12 : 0);`,
);

// 3. Perbaiki ceilAt: jangan anggap anak tangga/properti rendah di kaki sebagai langit-langit
html = replaceBlock(
  html,
  "Perbaikan ceilAt (headroom tangga & properti)",
  /if \(bx\[2\] >= a\.y \+ 0\.[36] && bx\[2\] < c\) c = bx\[2\];/,
  "if (bx[2] >= a.y + 0.6 && bx[2] < c) c = bx[2];",
);

// 4. Pastikan semua respawn memakai p[2] (Lantai 1 = 3.2 m, Lantai 2 = 6.4 m)
let spFixed = 0;
html = html.replace(
  /(\b(?:const|let)\s+(\w+)\s*=\s*spawnPoint\([^)]*\);[\s\S]{0,220}?(?:\.y\s*=\s*|y:\s*))0\b/g,
  (m, pre, v) => {
    spFixed++;
    return `${pre}(${v}[2] || 0)`;
  },
);
console.log(`  ✔ Cek respawn L1/L2 (${spFixed} titik baru disesuaikan)`);

fs.writeFileSync("AnimalStrike.html", html);
console.log("\n✅ Cargo Vessel v3.1 berhasil diperbarui! Restart server: node server.js");
