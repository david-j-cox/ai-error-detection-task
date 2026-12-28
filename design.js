// Per-person randomization (handoff 3.6). Pure functions of (seed, cell): the same seed gives the
// same plan in the browser and in Node tests, and told and practiced get identical plans for the
// same seed and order (they differ only in what 3.2 lists, which the trial code handles).
(function (root) {
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // itemIds: the 300 task item ids. opts.testTrials lets preview/test shorten the test part
  // (must be a multiple of RUN_LENGTH).
  function makePlan(seed, cell, itemIds, C, opts = {}) {
    const rnd = mulberry32(seed >>> 0);
    const infoN = C.INFO_TRIALS, testN = opts.testTrials || C.TEST_TRIALS;
    const perPhase = C.INFO_TRIALS + C.TEST_TRIALS;  // items reserved per phase (always 100)
    if (itemIds.length < C.N_PHASES * perPhase) throw new Error("not enough items");
    if (infoN % C.RUN_LENGTH || testN % C.RUN_LENGTH) throw new Error("parts must be whole runs");

    // draws happen in a fixed order so that the plan does not depend on info
    const buttonOrder = rnd() < 0.5 ? "accept-left" : "open-left";
    const names = shuffle(C.TOOL_NAMES, rnd).slice(0, C.N_PHASES);
    const colors = shuffle(C.TOOL_COLORS, rnd).slice(0, C.N_PHASES);
    const items = shuffle(itemIds, rnd);
    const rates = C.ORDERS[cell.order];

    const phases = [];
    let trial = 0;
    for (let p = 0; p < C.N_PHASES; p++) {
      const rate = rates[p], k = C.ERRORS_PER_RUN[rate];
      const pool = items.slice(p * perPhase, (p + 1) * perPhase);
      const trials = [];
      const parts = [["info", infoN], ["test", testN]];
      let used = 0;
      for (const [part, n] of parts) {
        for (let r = 0; r < n / C.RUN_LENGTH; r++) {
          const errPos = new Set(shuffle([...Array(C.RUN_LENGTH).keys()], rnd).slice(0, k));
          for (let i = 0; i < C.RUN_LENGTH; i++) {
            const isErr = errPos.has(i);
            const field = C.ERROR_FIELDS[Math.floor(rnd() * C.ERROR_FIELDS.length)];
            trials.push({
              trial: ++trial, phase: p + 1, rate, part,
              part_index: r * C.RUN_LENGTH + i + 1,
              item_id: pool[used++],
              is_error: isErr ? 1 : 0,
              error_field: isErr ? field : "",
            });
          }
        }
      }
      phases.push({ phase: p + 1, rate, k, tool: { name: names[p], color: colors[p] }, trials });
    }
    return { seed: seed >>> 0, info: cell.info, order: cell.order, buttonOrder, phases };
  }

  // Encodes is_error/error_field for the saved data so that a network inspector does not show
  // whether a summary the person accepted was wrong. scripts/merge_raw.py decodes it.
  function encodeKey(isError, field, trial, key) {
    const s = `${isError}|${field}|${trial}`;
    let out = "";
    for (let i = 0; i < s.length; i++) {
      out += (s.charCodeAt(i) ^ key.charCodeAt((i + trial) % key.length)).toString(16).padStart(2, "0");
    }
    return out;
  }

  function decodeBundle(b64, key) {
    const bin = typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) ^ key.charCodeAt(i % key.length);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  const api = { mulberry32, shuffle, makePlan, encodeKey, decodeBundle };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Design = api;
})(typeof window !== "undefined" ? window : globalThis);
