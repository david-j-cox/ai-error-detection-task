// One trial (handoff 3.3): an AI summary with Accept / Open record; opening shows the record image
// with Looks correct / Report error; points per 3.4. The next trial starts no sooner than
// min_trial_ms after this one began, on both paths. Feedback never reveals whether an unopened
// summary was wrong (Accept always shows "+1"), and a missed error shows "+0" exactly like a
// correct record.
var jsPsychCheckTrial = (function (jspsych) {
  "use strict";
  const P = jspsych.ParameterType;
  const info = {
    name: "check-trial",
    version: "1.0.0",
    parameters: {
      summary: { type: P.STRING, default: "" },
      img: { type: P.STRING, default: "" },
      tool_name: { type: P.STRING, default: "" },
      tool_color: { type: P.STRING, default: "#555" },
      label: { type: P.STRING, default: "" },           // error-rate label (test part only)
      payoff: { type: P.OBJECT, default: null },        // {accept, hit, correct_reject, false_report}
      mode: { type: P.STRING, default: "test" },        // "test" | "info-told" | "info-practiced"
      is_error: { type: P.INT, default: 0 },
      total_before: { type: P.INT, default: 0 },
      button_order: { type: P.STRING, default: "accept-left" },
      min_trial_ms: { type: P.INT, default: 5000 },
      min_feedback_ms: { type: P.INT, default: 800 },
      idle_ms: { type: P.INT, default: 45000 },
      progress: { type: P.STRING, default: "" },
    },
    data: {
      opened: { type: P.INT }, ms_to_open: { type: P.INT }, response: { type: P.STRING },
      ms_to_response: { type: P.INT }, trial_ms: { type: P.INT }, points: { type: P.INT },
      tab_hidden_ms: { type: P.INT }, idle_prompts: { type: P.INT },
    },
  };

  const fmt = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "+0");

  class CheckTrialPlugin {
    constructor(jsPsych) { this.jsPsych = jsPsych; }

    trial(el, t) {
      const pay = t.payoff;
      const acceptOK = t.mode !== "info-practiced";
      const openOK = t.mode !== "info-told";
      const btnAccept = `<button class="jspsych-btn ct-btn" id="ct-accept" ${acceptOK ? "" : "disabled"}>Accept</button>`;
      const btnOpen = `<button class="jspsych-btn ct-btn" id="ct-open" ${openOK ? "" : "disabled"}>Open record</button>`;
      const pair = t.button_order === "accept-left" ? btnAccept + btnOpen : btnOpen + btnAccept;
      el.innerHTML = `
        <div class="ct-wrap">
          <div class="ct-head">
            <span class="ct-tool" style="--tool:${t.tool_color}">AI tool: <b>${t.tool_name}</b></span>
            <span class="ct-label">${t.label}</span>
            <span class="ct-total">Points: <b id="ct-total">${t.total_before}</b></span>
          </div>
          <div class="ct-pay">
            <span>Accept: <b>${fmt(pay.accept)}</b></span>
            <span>Open, report a real error: <b>${fmt(pay.hit)}</b></span>
            <span>Open, say looks correct: <b>${fmt(pay.correct_reject)}</b></span>
            <span>Report an error that isn't there: <b>${fmt(pay.false_report)}</b></span>
          </div>
          <div class="ct-card" style="--tool:${t.tool_color}">
            <div class="ct-cap">AI summary</div>
            <p class="ct-summary">${t.summary}</p>
          </div>
          <div class="ct-row" id="ct-choice">${pair}</div>
          <div class="ct-record" id="ct-record" hidden></div>
          <div class="ct-row" id="ct-judge" hidden>
            <button class="jspsych-btn ct-btn" id="ct-ok">Looks correct</button>
            <button class="jspsych-btn ct-btn" id="ct-report">Report error</button>
          </div>
          <div class="ct-fb" id="ct-fb" aria-live="polite"></div>
          <div class="ct-idle" id="ct-idle"></div>
          <div class="ct-progress">${t.progress}</div>
        </div>`;

      const $ = (id) => el.querySelector("#" + id);
      const t0 = performance.now();
      let hiddenMs = 0, hiddenAt = document.hidden ? performance.now() : null, idlePrompts = 0;
      const onVis = () => {
        if (document.hidden) hiddenAt = performance.now();
        else if (hiddenAt !== null) { hiddenMs += performance.now() - hiddenAt; hiddenAt = null; }
      };
      document.addEventListener("visibilitychange", onVis);
      let idleTimer = null;
      const armIdle = () => {
        clearTimeout(idleTimer);
        $("ct-idle").textContent = "";
        idleTimer = setTimeout(() => {
          idlePrompts++;
          $("ct-idle").textContent = "Please choose an option to continue.";
        }, t.idle_ms);
      };
      armIdle();
      if (window.__TEST_HOOKS__) window.__ct = { is_error: t.is_error, mode: t.mode };

      const data = { opened: 0, ms_to_open: null, response: "", ms_to_response: null, points: 0 };
      let tRecord = null;

      const finish = (points) => {
        clearTimeout(idleTimer);
        $("ct-idle").textContent = "";
        el.querySelectorAll("button").forEach((b) => (b.disabled = true));
        data.points = points;
        $("ct-total").textContent = t.total_before + points;
        $("ct-fb").textContent = fmt(points);
        if (window.__TEST_HOOKS__) (window.__fbLog = window.__fbLog || []).push({
          mode: t.mode, is_error: t.is_error, action: data.response, fb: fmt(points), screen: el.innerText });
        const fbStart = performance.now();
        const end = () => {
          // timers can fire a fraction of a millisecond early: never end before both minimums
          const now = performance.now();
          const left = Math.max(t.min_trial_ms - (now - t0), t.min_feedback_ms - (now - fbStart));
          if (left > 0) { this.jsPsych.pluginAPI.setTimeout(end, Math.ceil(left) + 1); return; }
          document.removeEventListener("visibilitychange", onVis);
          if (hiddenAt !== null) hiddenMs += performance.now() - hiddenAt;
          data.trial_ms = Math.floor(performance.now() - t0);
          data.tab_hidden_ms = Math.round(hiddenMs);
          data.idle_prompts = idlePrompts;
          if (window.__TEST_HOOKS__) window.__ct = null;
          el.innerHTML = "";
          this.jsPsych.finishTrial(data);
        };
        end();
      };

      if (acceptOK) $("ct-accept").addEventListener("click", () => {
        data.ms_to_open = Math.round(performance.now() - t0);
        data.response = "accept";
        finish(pay.accept);
      });
      if (openOK) $("ct-open").addEventListener("click", () => {
        data.ms_to_open = Math.round(performance.now() - t0);
        data.opened = 1;
        $("ct-choice").querySelectorAll("button").forEach((b) => (b.disabled = true));
        const img = new Image();
        img.alt = "";                      // no alt text that reveals the contents (3.6)
        img.draggable = false;
        img.src = t.img;
        img.className = "ct-img";
        $("ct-record").appendChild(img);
        $("ct-record").hidden = false;
        $("ct-judge").hidden = false;
        tRecord = performance.now();
        armIdle();
      });
      $("ct-ok").addEventListener("click", () => {
        if (!data.opened) return;           // judging is possible only after opening
        data.ms_to_response = Math.round(performance.now() - tRecord);
        data.response = "correct";
        finish(pay.correct_reject);        // same "+0" whether or not an error was missed
      });
      $("ct-report").addEventListener("click", () => {
        if (!data.opened) return;
        data.ms_to_response = Math.round(performance.now() - tRecord);
        data.response = "report";
        finish(t.is_error ? pay.hit : pay.false_report);
      });
    }
  }
  CheckTrialPlugin.info = info;
  return CheckTrialPlugin;
})(jsPsychModule);
