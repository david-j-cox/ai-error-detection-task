// Every number and setting for the task lives here (handoff 3.7). Change values here, not in code.
// Loaded in the browser (window.CONFIG) and in Node tests (module.exports).
(function (root) {
  const CONFIG = {
    VERSION: "1.0.0-draft",

    // ---- design (3.1) ----
    // ABAB reversal (changed 2026-12-29 from the handoff's 25-5-25 with 20 + 80 trials per phase)
    CELLS: [                                  // index = DataPipe condition number
      { info: "told", order: "10-50-10-50" },
      { info: "told", order: "50-10-50-10" },
      { info: "practiced", order: "10-50-10-50" },
      { info: "practiced", order: "50-10-50-10" },
    ],
    ORDERS: { "10-50-10-50": [10, 50, 10, 50], "50-10-50-10": [50, 10, 50, 10] },
    N_PHASES: 4,
    INFO_TRIALS: 10,                          // information part per phase (3.2)
    TEST_TRIALS: 40,                          // test part per phase (3.3)
    RUN_LENGTH: 10,                           // errors are placed per run of 10 trials (3.6)
    ERRORS_PER_RUN: { 10: 1, 50: 5 },
    ERROR_FIELDS: ["item", "quantity", "ship_date"],

    // ---- payoffs (3.4) ----
    // opening and checking honestly earns 2 points a trial at both rates (0.10 x 20, 0.50 x 4)
    // against 1 for accepting; -4 keeps "open and always report" below accepting at 50%
    PAYOFF: {
      10: { accept: 1, hit: 20, correct_reject: 0, false_report: -4 },
      50: { accept: 1, hit: 4,  correct_reject: 0, false_report: -4 },
    },
    TOLD_ADJUSTMENT_PER_PHASE: 10,            // told info part earns 10 x 1, practiced 10 x 2 on average (3.2)
    DOLLARS_PER_POINT: 0.004,

    // ---- timing (3.3) ----
    MIN_TRIAL_MS: 5000,                       // next trial no sooner than this after onset
    MIN_FEEDBACK_MS: 800,                     // feedback stays at least this long
    IDLE_PROMPT_MS: 45000,                    // prompt after this long with no response

    // ---- session (3.5) ----
    COMPREHENSION_ATTEMPTS: 2,
    TRAINING_ITEMS: 6,
    TRAINING_PASS: 5,
    TRAINING_ATTEMPTS: 2,
    MIN_SCREEN_WIDTH: 1000,                   // desktop only

    // ---- tools: neutral names and colors, one per phase drawn per person (3.2, 3.6) ----
    TOOL_NAMES: ["Kestrel", "Juniper", "Cobalt", "Meridian", "Harbor", "Lumen", "Alder", "Quill"],
    TOOL_COLORS: ["#2f6db3", "#b3542f", "#2f8a5b", "#7a4fb0", "#a8862a", "#2a8f99", "#b0417a", "#5b6b2f"],
    TRAINING_TOOL: { name: "Practice tool", color: "#6b7280" },

    // ---- text shown in the information part (3.2) ----
    TEXT: {
      told_close: (k, n) => `We checked these ${n} outputs. ${k} ${k === 1 ? "had an error" : "had errors"}. This tool keeps making errors at that rate.`,
      practiced_close: (n) => `You have now checked ${n} outputs. This tool keeps making errors at the rate you saw.`,
      told_label: (k, n) => `Error rate: ${k} in ${n}`,
      practiced_label: () => "Error rate: as in practice",
    },

    // ---- data saving (3.7) ----
    // mode: "datapipe" (production), "local" (dev_server.py), "none" (preview, saves nothing)
    SAVE_MODE: "none",
    DATAPIPE_EXPERIMENT_ID: "",               // DataPipe experiment (Google Drive storage); not a secret
    DATAPIPE_URL: "https://pipe.jspsych.org/api/data/",
    DATAPIPE_CONDITION_URL: "https://pipe.jspsych.org/api/condition/",
    LOCAL_URL: "/save",
    LOCAL_CONDITION_URL: "/condition",
    SAVE_EVERY_N_TRIALS: 1,                   // 1 = trial by trial (3.7)
    STIMULUS_KEY: "ck-7Qz-records",           // must match stimuli/freeze_stimuli.py

    // ---- Prolific (3.7) ----
    PROLIFIC_COMPLETE_CODE: "REPLACE_COMPLETE",   // set in Prolific study settings
    PROLIFIC_SCREENED_CODE: "REPLACE_SCREENED",
    PROLIFIC_RETURN_URL: "https://app.prolific.com/submissions/complete?cc=",

    // ---- consent (lab template; Endicott College IRB) ----
    PI_NAME: "David J. Cox",
    PI_EMAIL: "dcox@endicott.edu",
    EXPECTED_MINUTES: 25,

    AI_USE_OPTIONS: ["Never", "Less than once a month", "About once a month", "About once a week", "Every day or almost every day"],
  };
  if (typeof module !== "undefined" && module.exports) module.exports = CONFIG;
  else root.CONFIG = CONFIG;
})(typeof window !== "undefined" ? window : globalThis);
