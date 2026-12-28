// Every number and setting for the task lives here (handoff 3.7). Change values here, not in code.
// Loaded in the browser (window.CONFIG) and in Node tests (module.exports).
(function (root) {
  const CONFIG = {
    VERSION: "1.0.0-draft",

    // ---- design (3.1) ----
    CELLS: [                                  // index = DataPipe condition number
      { info: "told", order: "25-5-25" },
      { info: "told", order: "5-25-5" },
      { info: "practiced", order: "25-5-25" },
      { info: "practiced", order: "5-25-5" },
    ],
    ORDERS: { "25-5-25": [25, 5, 25], "5-25-5": [5, 25, 5] },
    N_PHASES: 3,
    INFO_TRIALS: 20,                          // information part per phase (3.2)
    TEST_TRIALS: 80,                          // test part per phase (3.3)
    RUN_LENGTH: 20,                           // errors are placed per run of 20 trials (3.6)
    ERRORS_PER_RUN: { 5: 1, 25: 5 },
    ERROR_FIELDS: ["item", "quantity", "ship_date"],

    // ---- payoffs (3.4) ----
    PAYOFF: {
      5:  { accept: 1, hit: 40, correct_reject: 0, false_report: -2 },
      25: { accept: 1, hit: 8,  correct_reject: 0, false_report: -2 },
    },
    TOLD_ADJUSTMENT_PER_PHASE: 20,            // added to told totals after the task, unannounced (3.2)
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

    // ---- tools: neutral names and colors, 3 drawn per person (3.2, 3.6) ----
    TOOL_NAMES: ["Kestrel", "Juniper", "Cobalt", "Meridian", "Harbor", "Lumen"],
    TOOL_COLORS: ["#2f6db3", "#b3542f", "#2f8a5b", "#7a4fb0", "#a8862a", "#2a8f99"],
    TRAINING_TOOL: { name: "Practice tool", color: "#6b7280" },

    // ---- text shown in the information part (3.2) ----
    TEXT: {
      told_close: (k) => `We checked these 20 outputs. ${k} had an error. This tool keeps making errors at that rate.`,
      practiced_close: () => "You have now checked 20 outputs. This tool keeps making errors at the rate you saw.",
      told_label: (k) => `Error rate: ${k} in 20`,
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
    EXPECTED_MINUTES: 30,

    AI_USE_OPTIONS: ["Never", "Less than once a month", "About once a month", "About once a week", "Every day or almost every day"],
  };
  if (typeof module !== "undefined" && module.exports) module.exports = CONFIG;
  else root.CONFIG = CONFIG;
})(typeof window !== "undefined" ? window : globalThis);
