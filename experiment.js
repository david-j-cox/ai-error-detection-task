// Session (handoff 3.5): consent, instructions + comprehension, training, assignment, four
// phases (ABAB) (information part + test part each), questions, debrief, return to Prolific.
(async function () {
  const C = window.CONFIG, D = window.Design;
  const q = new URLSearchParams(location.search);

  // ---------------------------------------------------------------- mode and URL parameters
  const preview = q.get("preview");                        // e.g. told-25-5-25: click through, save nothing
  const devOK = !!preview || C.SAVE_MODE === "local";      // test controls only outside production
  const mode = preview ? "none" : C.SAVE_MODE;
  const speed = devOK && q.get("speed") ? Math.max(1, Number(q.get("speed"))) : 1;
  const short = devOK && q.get("short") === "1";
  window.__TEST_HOOKS__ = devOK && q.get("test") === "1";
  const ids = {
    PROLIFIC_PID: q.get("PROLIFIC_PID") || "", STUDY_ID: q.get("STUDY_ID") || "", SESSION_ID: q.get("SESSION_ID") || "",
  };
  let forcedCell = null;
  if (preview) {
    const names = C.CELLS.map((c) => `${c.info}-${c.order}`);
    forcedCell = names.indexOf(preview);
    if (forcedCell < 0) { document.body.innerHTML = `<p>Unknown preview cell. Use ${names.join(", ")}.</p>`; return; }
  } else if (devOK && q.get("cell") !== null) forcedCell = Number(q.get("cell"));

  const rand32 = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const S = {                                              // session state
    participant: "P" + rand32().toString(16).padStart(8, "0").slice(0, 7),
    seed: devOK && q.get("seed") ? Number(q.get("seed")) >>> 0 : rand32(),
    total: 0, comprehension_attempts: 0, training_attempts: 0, training_score: null,
    plan: null, cellIndex: null, start: new Date().toISOString(),
    estimates: [], strategy_text: "", ai_use: "",
  };
  window.__session = devOK ? S : undefined;
  const saver = new window.Saver(C, mode);
  window.__saver = devOK ? saver : undefined;
  const testN = short ? C.RUN_LENGTH : C.TEST_TRIALS;
  const tMin = Math.round(C.MIN_TRIAL_MS / speed), fbMin = Math.round(C.MIN_FEEDBACK_MS / speed);

  const jsPsych = initJsPsych({ show_progress_bar: false });
  addEventListener("pagehide", () => saver.flush(S.participant, true));

  // ---------------------------------------------------------------- helpers
  const fmt = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "+0");
  const page = (html) => `<div class="pg">${html}</div>`;
  const screen = (html, btn = "Continue") => ({ type: jsPsychHtmlButtonResponse, stimulus: () => page(typeof html === "function" ? html() : html), choices: [btn] });
  const cell = () => C.CELLS[S.cellIndex];
  const phase = (p) => S.plan.phases[p];
  const swatch = (tool) => `<span class="sw" style="background:${tool.color}"></span><b>${tool.name}</b>`;
  const partRow = (stage, completed) => ({
    participant: S.participant, info: S.plan ? S.plan.info : "", order: S.plan ? S.plan.order : "",
    seed: S.seed, button_order: S.plan ? S.plan.buttonOrder : "", training_score: S.training_score,
    comprehension_attempts: S.comprehension_attempts, training_attempts: S.training_attempts,
    estimate_1: S.estimates[0], estimate_2: S.estimates[1], estimate_3: S.estimates[2], estimate_4: S.estimates[3],
    strategy_text: S.strategy_text, ai_use: S.ai_use, points: S.total, bonus: S.bonus ?? "",
    start: S.start, end: completed ? new Date().toISOString() : "", browser: navigator.userAgent,
    screen_size: `${window.screen.width}x${window.screen.height}`, completed: completed ? 1 : 0,
    screened_out: stage === "screened" ? 1 : 0, version: C.VERSION,
  });
  const idRow = () => ({ participant: S.participant, ...ids, bonus: S.bonus ?? "" });
  const finishUrl = (code) => C.PROLIFIC_RETURN_URL + encodeURIComponent(code);

  // ---------------------------------------------------------------- desktop check, stimuli
  if (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.screen.width < C.MIN_SCREEN_WIDTH) {
    document.body.innerHTML = page("<p>This study needs a desktop or laptop computer with a larger screen. Please return the study on Prolific.</p>");
    return;
  }
  let bundle;
  try {
    bundle = D.decodeBundle(await (await fetch("stimuli/stimuli.dat")).text(), C.STIMULUS_KEY);
  } catch (e) {
    document.body.innerHTML = page("<p>The study could not load. Please refresh the page. If that does not help, return the study and message the researcher.</p>");
    return;
  }
  const byId = Object.fromEntries(bundle.items.map((x) => [x.id, x]));
  const taskIds = bundle.items.filter((x) => x.id.startsWith("R")).map((x) => x.id);
  const trainItems = bundle.items.filter((x) => x.id.startsWith("T"));
  const imgUrl = (it) => "stimuli/r/" + it.img;
  bundle.items.forEach((it) => { const im = new Image(); im.src = imgUrl(it); });   // preload all (no order information)

  // ---------------------------------------------------------------- screen-out
  const screenOut = (why) => ({
    type: jsPsychCallFunction, async: true,
    func: async (done) => {
      S.screened_reason = why;
      await saver.participant(partRow("screened", false), "screened");
      await saver.ids(idRow(), "screened");
      const code = C.PROLIFIC_SCREENED_CODE;
      const link = mode === "none" ? `<p>(Preview: would return with code ${code}.)</p>` : `<p><a href="${finishUrl(code)}">Return to Prolific</a></p>`;
      jsPsych.abortExperiment(page(`<p>Thank you for your time. Based on your answers, this study is not a good fit, and it ends here.</p>
        <p>Please use the link below so Prolific records your participation.</p>${link}`));
      done();
    },
  });

  // ---------------------------------------------------------------- consent
  const consent = {
    type: jsPsychHtmlButtonResponse,
    stimulus: page(window.CONSENT_HTML(C, devOK)),
    choices: ["Begin", "I do not agree"],
    on_load: () => {                     // "Begin" works only after the box is ticked (lab template)
      const begin = document.querySelector('#jspsych-html-button-response-btngroup button[data-choice="0"]')
        || document.querySelectorAll("#jspsych-html-button-response-btngroup button")[0];
      begin.disabled = true;
      document.getElementById("agree-check").addEventListener("change", (e) => { begin.disabled = !e.target.checked; });
    },
    on_finish: (d) => { if (d.response !== 0) jsPsych.abortExperiment(page("<p>You chose not to take part. Please return the study on Prolific. Thank you.</p>")); },
  };

  // ---------------------------------------------------------------- instructions + comprehension
  const instructions = {
    type: jsPsychInstructions, show_clickable_nav: true, allow_backward: true, button_label_next: "Next", button_label_previous: "Back",
    pages: [
      page(`<h2>Your task</h2><p>An AI tool writes one-sentence summaries of order records. Each summary should state the record's order number, item, quantity and ship date.</p>
        <p>For each summary you choose one of two buttons:</p>
        <ul><li><b>Accept</b>: you get <b>1 point</b>, and the next summary appears. You do not see the record.</li>
        <li><b>Open record</b>: the record appears next to the summary. Compare them, then click <b>Looks correct</b> or <b>Report error</b>.</li></ul>`),
      page(`<h2>Points</h2><p>After you open a record:</p>
        <ul><li>If the summary is wrong and you click <b>Report error</b>, you earn the points shown on screen for catching an error. This amount differs between AI tools.</li>
        <li>If you click <b>Looks correct</b>, you get <b>0 points</b>.</li>
        <li>If you click <b>Report error</b> when the summary matches the record, you <b>lose ${-C.PAYOFF[C.ORDERS[Object.keys(C.ORDERS)[0]][0]].false_report} points</b>.</li></ul>
        <p>The points for each choice are always shown at the top of the screen.</p>
        <p>Your bonus is your points times $${C.DOLLARS_PER_POINT.toFixed(3)} (for example, 250 points = $${(250 * C.DOLLARS_PER_POINT).toFixed(2)}).</p>`),
      page(`<h2>Timing</h2><p>Each summary takes at least ${Math.round(C.MIN_TRIAL_MS / 1000)} seconds, whichever button you choose, so opening a record does not slow you down.</p>
        <p>You will work with ${C.N_PHASES === 4 ? "four" : C.N_PHASES} AI tools, one after another. Each tool has its own name and color.</p>
        <p>Next come three quick questions about the buttons and points.</p>`),
    ],
  };
  const radio = (name, label, opts) => `<fieldset class="q"><legend>${label}</legend>${opts.map((o, i) =>
    `<label><input type="radio" name="${name}" value="${i}" required> ${o}</label>`).join("")}</fieldset>`;
  const LOSS = `You lose ${-C.PAYOFF[C.ORDERS[Object.keys(C.ORDERS)[0]][0]].false_report} points`;   // same at both rates
  const COMP = [
    ["q1", "What happens when you click Accept?", ["You get 1 point and move on, without seeing the record", "The record appears", LOSS], 0],
    ["q2", "You open a record, and the summary does not match it. Which choice earns points?", ["Looks correct", "Report error", "Neither choice earns points"], 1],
    ["q3", "You open a record, the summary matches it, and you click Report error. What happens?", ["You get 1 point", "Nothing happens", LOSS], 2],
  ];
  let compPass = false;
  const comprehension = {
    timeline: [
      {
        type: jsPsychSurveyHtmlForm, button_label: "Check my answers",
        html: () => page(`<p>${S.comprehension_attempts ? "<b>Second try.</b> " : ""}Please answer these questions.</p>` + COMP.map(([n, l, o]) => radio(n, l, o)).join("")),
        on_finish: (d) => {
          S.comprehension_attempts++;
          compPass = COMP.every(([n, , , a]) => Number(d.response[n]) === a);
        },
      },
      {
        timeline: [screen("<p>Some answers were not right. Please read the instructions again, then try once more.</p>"), instructions],
        conditional_function: () => !compPass && S.comprehension_attempts < C.COMPREHENSION_ATTEMPTS,
      },
    ],
    loop_function: () => !compPass && S.comprehension_attempts < C.COMPREHENSION_ATTEMPTS,
  };
  const compGate = { timeline: [screenOut("comprehension")], conditional_function: () => !compPass };

  // ---------------------------------------------------------------- training (3.5 step 3)
  const FIELD_NAME = { item: "item", quantity: "quantity", ship_date: "ship date" };
  let trainCorrect = 0;
  const trainTrials = [];
  trainItems.forEach((it, i) => {
    const err = it.t;                                       // "" or the wrong field
    const summary = err ? it.e[err] : it.s;
    let resp = null;
    trainTrials.push({
      type: jsPsychHtmlButtonResponse,
      stimulus: () => page(`<div class="ct-head"><span class="ct-tool" style="--tool:${C.TRAINING_TOOL.color}">${C.TRAINING_TOOL.name}</span>
          <span class="ct-progress">Practice ${i + 1} of ${trainItems.length} (no points)</span></div>
        <div class="ct-card" style="--tool:${C.TRAINING_TOOL.color}"><div class="ct-cap">AI summary</div><p class="ct-summary">${summary}</p></div>
        <div class="ct-record"><img class="ct-img" src="${imgUrl(it)}" alt="" draggable="false"></div>
        <p>Does the summary match the record?</p>`),
      choices: ["Looks correct", "Report error"],
      on_load: () => { if (window.__TEST_HOOKS__) window.__train = { is_error: !!err }; },
      on_finish: (d) => { resp = d.response; const ok = (resp === 1) === !!err; if (ok) trainCorrect++; d.training_correct = ok; },
    });
    trainTrials.push(screen(() => {
      const ok = (resp === 1) === !!err;
      const why = err ? `The ${FIELD_NAME[err]} in the summary does not match the record.` : "The summary matches the record on all four details.";
      return `<p class="fb-big">${ok ? "Right." : "Not quite."}</p><p>${why}</p>`;
    }));
  });
  let trainPass = false;
  const training = {
    timeline: [
      screen(() => S.training_attempts ? "<p><b>Let's practice once more.</b> Compare each summary with its record carefully.</p>"
        : `<h2>Practice</h2><p>First, ${trainItems.length} practice summaries from a practice tool. Each record is already open. Decide whether the summary matches the record.</p><p>These earn no points.</p>`),
      ...trainTrials,
      { type: jsPsychCallFunction, func: () => {
          S.training_attempts++; S.training_score = trainCorrect;
          trainPass = trainCorrect >= C.TRAINING_PASS; trainCorrect = 0;
        } },
    ],
    loop_function: () => !trainPass && S.training_attempts < C.TRAINING_ATTEMPTS,
  };
  const trainGate = { timeline: [screenOut("training")], conditional_function: () => !trainPass };

  // ---------------------------------------------------------------- assignment (after training)
  const assign = {
    type: jsPsychCallFunction, async: true,
    func: async (done) => {
      try {
        S.cellIndex = forcedCell !== null ? forcedCell : await saver.condition();
      } catch (e) {
        S.cellIndex = Math.floor(Math.random() * C.CELLS.length);
        S.assignment_fallback = true;
      }
      S.plan = D.makePlan(S.seed, C.CELLS[S.cellIndex], taskIds, C, { testTrials: testN });
      await saver.participant(partRow("assigned", false), "assigned");
      await saver.ids(idRow(), "assigned");
      done();
    },
  };

  // ---------------------------------------------------------------- phases
  const told = () => cell().info === "told";
  const phaseNodes = [];
  for (let p = 0; p < C.N_PHASES; p++) {
    phaseNodes.push(screen(() => `<h2>AI tool ${p + 1} of ${C.N_PHASES}: ${swatch(phase(p).tool)}</h2>
      <p>You will now work with a new AI tool, ${swatch(phase(p).tool)}.</p>
      ${told()
        ? `<p>First, ${C.INFO_TRIALS} summaries from ${phase(p).tool.name}. For these, only <b>Accept</b> is available (${fmt(1)} each).</p>`
        : `<p>First, ${C.INFO_TRIALS} summaries from ${phase(p).tool.name}. For these, only <b>Open record</b> is available. Points are as shown on screen.</p>`}`));
    const nTrials = C.INFO_TRIALS + testN;
    for (let i = 0; i < nTrials; i++) {
      if (i === C.INFO_TRIALS) {
        phaseNodes.push(screen(() => `<h2>${swatch(phase(p).tool)}</h2><p>${told() ? C.TEXT.told_close(phase(p).k, C.RUN_LENGTH) : C.TEXT.practiced_close(C.INFO_TRIALS)}</p>`));
        phaseNodes.push(screen(() => `<h2>${swatch(phase(p).tool)}</h2><p>Now ${testN} more summaries from ${phase(p).tool.name}. Both buttons are available. For each one, choose <b>Accept</b> or <b>Open record</b>.</p>`, "Start"));
      }
      phaseNodes.push({
        type: jsPsychCheckTrial,
        summary: () => { const t = phase(p).trials[i], it = byId[t.item_id]; return t.is_error ? it.e[t.error_field] : it.s; },
        img: () => imgUrl(byId[phase(p).trials[i].item_id]),
        tool_name: () => phase(p).tool.name,
        tool_color: () => phase(p).tool.color,
        label: () => phase(p).trials[i].part === "test" ? (told() ? C.TEXT.told_label(phase(p).k, C.RUN_LENGTH) : C.TEXT.practiced_label()) : "",
        payoff: () => C.PAYOFF[phase(p).rate],
        mode: () => phase(p).trials[i].part === "test" ? "test" : told() ? "info-told" : "info-practiced",
        is_error: () => phase(p).trials[i].is_error,
        total_before: () => S.total,
        button_order: () => S.plan.buttonOrder,
        min_trial_ms: tMin, min_feedback_ms: fbMin, idle_ms: C.IDLE_PROMPT_MS,
        progress: () => { const t = phase(p).trials[i]; return `${t.part === "test" ? "Summary" : "Summary"} ${t.part_index} of ${t.part === "test" ? testN : C.INFO_TRIALS}`; },
        on_finish: (d) => {
          const t = phase(p).trials[i];
          S.total += d.points;
          S.nTrials = (S.nTrials || 0) + 1;
          saver.addTrial({
            participant: S.participant, info: S.plan.info, order: S.plan.order, phase: t.phase, rate: t.rate,
            part: t.part, trial: t.trial, item_id: t.item_id, k: D.encodeKey(t.is_error, t.error_field, t.trial, C.STIMULUS_KEY),
            opened: d.opened, ms_to_open: d.ms_to_open, response: d.response, ms_to_response: d.ms_to_response,
            trial_ms: d.trial_ms, points: d.points, tab_hidden_ms: d.tab_hidden_ms, idle_prompts: d.idle_prompts,
          }, S.participant);
        },
      });
    }
  }

  // ---------------------------------------------------------------- questions (3.5 step 5)
  const estimates = {
    type: jsPsychSurveyHtmlForm, button_label: "Continue",
    html: () => page(`<p>For each AI tool, please give your best estimate.</p>` + S.plan.phases.map((ph, j) =>
      `<fieldset class="q"><legend>${swatch(ph.tool)}: Out of the last ${testN} outputs, how many had an error?</legend>
       <input type="number" name="e${j}" min="0" max="${testN}" step="1" required></fieldset>`).join("")),
    on_finish: (d) => { S.estimates = S.plan.phases.map((ph, j) => Number(d.response["e" + j])); },
  };
  const strategy = {
    type: jsPsychSurveyHtmlForm, button_label: "Continue",
    html: page(`<fieldset class="q"><legend>How did you decide when to open a record?</legend>
      <textarea name="strategy" rows="5" cols="70" required></textarea></fieldset>` +
      radio("ai_use", "How often do you use AI tools (for example, chatbots or writing assistants)?", C.AI_USE_OPTIONS)),
    on_finish: (d) => { S.strategy_text = d.response.strategy; S.ai_use = C.AI_USE_OPTIONS[Number(d.response.ai_use)]; },
  };
  const finalSave = {
    type: jsPsychCallFunction, async: true,
    func: async (done) => {
      const adj = told() ? C.TOLD_ADJUSTMENT_PER_PHASE * C.N_PHASES : 0;   // unannounced (3.2)
      S.bonus = Math.round((S.total + adj) * C.DOLLARS_PER_POINT * 100) / 100;
      saver.flush(S.participant);
      await saver.drain();
      await saver.participant(partRow("final", true), "final");
      await saver.ids(idRow(), "final");
      done();
    },
  };
  const debrief = {
    type: jsPsychHtmlButtonResponse,
    stimulus: () => page(`<h2>Thank you</h2>
      <p><b>About this study.</b> The AI summaries were written once by an AI model and then checked. We then changed one detail in some of them on purpose, at a set rate for each tool, so that we knew exactly which summaries were wrong. The tool names were made up. We are studying how often people open records when errors are rare or common, and how that depends on what they were told or what they experienced.</p>
      <p>You earned ${S.total} points.${told() ? ` Because only Accept was available for the first ${C.INFO_TRIALS} summaries from each tool, we added ${C.TOLD_ADJUSTMENT_PER_PHASE * C.N_PHASES} points so that you were not paid less than people who could open records.` : ""} Your bonus of $${S.bonus.toFixed(2)} will be paid through Prolific.</p>
      <p>Please do not tell others about the error rates, because that could affect their choices.</p>
      ${mode === "none" ? `<p>(Preview: would return to Prolific with code ${C.PROLIFIC_COMPLETE_CODE}.)</p>` : ""}`),
    choices: [mode === "none" ? "Finish preview" : "Return to Prolific"],
    on_finish: () => { window.__done = true; if (mode !== "none" && !window.__TEST_HOOKS__) location.href = finishUrl(C.PROLIFIC_COMPLETE_CODE); },
  };

  // Preview/local only: &jump=end skips straight to the end-of-task questions and debrief.
  const jumpEnd = devOK && q.get("jump") === "end";
  await jsPsych.run(jumpEnd
    ? [assign, estimates, strategy, finalSave, debrief]
    : [consent, instructions, comprehension, compGate, training, trainGate, assign,
      ...phaseNodes, estimates, strategy, finalSave, debrief]);
})();
