// Optional one-time cleanup for a v5.50 installation. Never run by the server.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const {createHash} = require("node:crypto");
const root = fs.realpathSync(path.join(__dirname, ".."));
const originals = [
  ["src/maps/oceanliner/OceanlinerMap.js", "29d9e9ba0dc8a1e42ba95b25742bd21ffde85547980948d4a4091d184590072e"],
  ["Assets/Maps/feedworks_tdm_v8.glb", "95bb4978cff52242be90ba1b16f81d4c67b57b878a60d4aa1197ed76d6000d2a"]
];
for (const [relative, expected] of originals) {
  const file = path.join(root, relative);
  if (!fs.existsSync(file)) continue;
  if (fs.realpathSync(file) !== file || !fs.lstatSync(file).isFile() ||
      createHash("sha256").update(fs.readFileSync(file)).digest("hex") !== expected) {
    console.warn("Dilewati karena file ini berbeda dari aset bawaan v5.50",relative);
    continue;
  }
  fs.unlinkSync(file);
  console.log("Aset lama dihapus",relative);
}
