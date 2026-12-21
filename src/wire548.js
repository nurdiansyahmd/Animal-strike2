// v5.48 WebSocket snapshot framing. Control messages and all events stay in the JSON envelope.
// Integer and fixed precision fields use unsigned varints. Non-numeric values keep JSON semantics.
const Wire548 = (() => {
  const MAX = 256 * 1024;
  let data, encoder, decoder, p;
  function encode(m) {
    const d = m.d,
      delta = !d.a,
      rows = delta ? d.ch : d.a;
    if (!Array.isArray(rows) || !rows.length || rows.length > 1024) return null;
    try {
      encoder ??= new TextEncoder();
      data ??= new Uint8Array(MAX);
      data[0] = 65;
      data[1] = 83;
      data[2] = 48;
      data[3] = delta ? 1 : 0;
      p = 4;
      const pack = { ...d };
      delete pack[delta ? "ch" : "a"];
      writeJSON({ ...m, d: pack });
      uint(rows.length);
      for (const row of rows) {
        if (!Array.isArray(row) || row.length > 160) return null;
        uint(row.length);
        for (const n of row) {
          if (typeof n === "number" && Number.isFinite(n)) {
            if (Number.isInteger(n) && n >= 0 && n < 120) {
              data[p++] = n;
              continue;
            }
            for (let k = 0; k < 3; k++) {
              const scale = k === 0 ? 1 : k === 1 ? 100 : 1000,
                v = Math.round(n * scale);
              if (Math.abs(v) <= 0x3fffffff && v / scale === n) {
                data[p++] = 120 + k;
                uint((v << 1) ^ (v >> 31));
                break;
              }
              if (k === 2) {
                data[p++] = 123;
                writeJSON(n);
              }
            }
          } else {
            data[p++] = 123;
            writeJSON(n);
          }
        }
        if (p > MAX) return null;
      }
      return data.slice(0, p);
    } catch {
      return null;
    }
  }
  function uint(n) {
    while (n > 127) {
      data[p++] = (n & 127) | 128;
      n >>>= 7;
    }
    data[p++] = n;
  }
  function writeJSON(value) {
    const str = JSON.stringify(value ?? null),
      bytes = encoder.encode(str);
    uint(bytes.length);
    data.set(bytes, p);
    p += bytes.length;
  }
  function decode(input) {
    if (typeof input === "string") return JSON.parse(input);
    const a = input instanceof Uint8Array ? input : new Uint8Array(input);
    if (a.length > MAX || a.length < 6 || a[0] !== 65 || a[1] !== 83 || a[2] !== 48 || a[3] > 1)
      throw Error("Invalid snapshot");
    let i = 4;
    function uint() {
      let n = 0;
      for (let b = 0; b <= 28 && i < a.length; b += 7) {
        const v = a[i++];
        if (b === 28 && v > 7) break;
        n |= (v & 127) << b;
        if (v < 128) return n;
      }
      throw Error("Invalid number");
    }
    decoder ??= new TextDecoder("utf-8", { fatal: true });
    function json() {
      const len = uint(),
        end = i + len;
      if (end > a.length) throw Error("Invalid length");
      const value = JSON.parse(decoder.decode(a.subarray(i, end)));
      i = end;
      return value;
    }
    const m = json(),
      rows = [],
      delta = a[3],
      count = uint();
    if (!count || count > 1024 || m?.d?.k !== "s" || !["relay", "msg"].includes(m.t) || "a" in m.d || "ch" in m.d)
      throw Error("Invalid packet");
    for (let j = 0; j < count; j++) {
      const len = uint();
      if (len > 160) throw Error("Invalid row");
      const row = [];
      for (let k = 0; k < len; k++) {
        const tag = a[i++];
        if (tag < 120) row.push(tag);
        else if (tag >= 120 && tag <= 122) {
          const n = uint();
          row.push(((n >>> 1) ^ -(n & 1)) / (tag === 120 ? 1 : tag === 121 ? 100 : 1000));
        } else if (tag === 123) row.push(json());
        else throw Error("Invalid tag");
      }
      rows.push(row);
    }
    if (i !== a.length) throw Error("Trailing bytes");
    m.d[delta ? "ch" : "a"] = rows;
    return m;
  }
  return { encode, decode };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Wire548;
