// Data saving (handoff 3.7). Trial rows are sent every SAVE_EVERY_N_TRIALS trials (1 = trial by
// trial), so a dropout still leaves data. Each upload is a separate small CSV file because
// DataPipe cannot append to or overwrite a file; scripts/merge_raw.py assembles trials.csv and
// participants.csv. Prolific IDs go only into separate ids_*.csv files, never into trial or
// participant files.
//   mode "datapipe": DataPipe -> private OSF component (production)
//   mode "local":    dev_server.py writes into task/data/raw/ (git-ignored)
//   mode "none":     preview; nothing leaves the browser
(function (root) {
  // DataPipe's default validation requires a trial_type column in every CSV
  const TRIAL_COLS = ["trial_type", "participant", "info", "order", "phase", "rate", "part", "trial", "item_id", "k",
    "opened", "ms_to_open", "response", "ms_to_response", "trial_ms", "points", "tab_hidden_ms", "idle_prompts"];
  const PART_COLS = ["trial_type", "participant", "info", "order", "seed", "button_order", "training_score",
    "comprehension_attempts", "training_attempts", "estimate_1", "estimate_2", "estimate_3", "estimate_4", "strategy_text",
    "ai_use", "points", "bonus", "start", "end", "browser", "screen_size", "completed", "screened_out",
    "version", "stage"];
  const ID_COLS = ["trial_type", "participant", "PROLIFIC_PID", "STUDY_ID", "SESSION_ID", "bonus", "stage"];

  const esc = (v) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const toCsv = (cols, rows) => [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n") + "\n";

  class Saver {
    constructor(C, mode) {
      this.C = C; this.mode = mode; this.buf = []; this.seq = 0; this.pending = [];
      this.sent = [];                        // filenames sent, for tests
    }
    async post(filename, data, keepalive = false) {
      if (this.mode === "none") return true;
      const url = this.mode === "datapipe" ? this.C.DATAPIPE_URL : this.C.LOCAL_URL;
      const body = JSON.stringify({ experimentID: this.C.DATAPIPE_EXPERIMENT_ID, filename, data });
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "*/*" }, body, keepalive });
          if (r.ok) { this.sent.push(filename); return true; }       // 201 stored, 202 queued
          // a retry after a lost response: the file was stored the first time
          if (attempt > 0 && (r.status === 400 || r.status === 409)) {
            const j = await r.json().catch(() => ({}));
            if (r.status === 409 || j.error === "FILE_EXISTS") { this.sent.push(filename); return true; }
          }
        } catch (e) { /* retry */ }
        await new Promise((res) => setTimeout(res, 500 * (attempt + 1)));
      }
      return false;
    }
    addTrial(row, pcode) {
      this.buf.push(row);
      if (this.buf.length >= this.C.SAVE_EVERY_N_TRIALS) return this.flush(pcode);
    }
    flush(pcode, keepalive = false) {
      if (!this.buf.length) return;
      const rows = this.buf; this.buf = [];
      const name = `trials_${pcode}_${String(++this.seq).padStart(4, "0")}.csv`;
      const p = this.post(name, toCsv(TRIAL_COLS, rows.map((r) => ({ trial_type: "check-trial", ...r }))), true);   // keepalive: survives the tab closing
      this.pending.push(p);
      return p;
    }
    participant(row, stage) {
      return this.post(`participant_${row.participant}_${stage}.csv`, toCsv(PART_COLS, [{ trial_type: "participant", ...row, stage }]));
    }
    ids(row, stage) {
      return this.post(`ids_${row.participant}_${stage}.csv`, toCsv(ID_COLS, [{ trial_type: "ids", ...row, stage }]));
    }
    async condition() {
      if (this.mode === "datapipe") {
        const r = await fetch(this.C.DATAPIPE_CONDITION_URL, {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "*/*" },
          body: JSON.stringify({ experimentID: this.C.DATAPIPE_EXPERIMENT_ID }),
        });
        const j = await r.json();
        if (typeof j.condition !== "number") throw new Error("no condition from DataPipe");
        return j.condition;
      }
      if (this.mode === "local") {
        const r = await fetch(this.C.LOCAL_CONDITION_URL);
        return (await r.json()).condition;
      }
      return Math.floor(Math.random() * this.C.CELLS.length);
    }
    async drain() { await Promise.all(this.pending); }
  }
  root.Saver = Saver;
  root.SAVE_COLUMNS = { TRIAL_COLS, PART_COLS, ID_COLS };
})(window);
