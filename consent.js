// Informed consent in the lab's standard structure (INTRODUCTION, PARTICIPATION, RISKS, BENEFITS,
// ANONYMITY, CONTACT, IRB block, ELECTRONIC CONSENT), as in ui-ux-research/task-find and
// risk-skew-budget-operant. Endicott College IRB; PI David J. Cox.
// If the IRB-approved consent text differs, it is authoritative: paste it in here.
// The purpose statement does not mention planted errors or error rates (disclosed in the debrief).
window.CONSENT_HTML = (C, draftNote) => `
  <h1 style="text-align:center">Informed Consent</h1>
  ${draftNote ? `<p class="draft-note">Draft consent text: confirm against the IRB-approved version before launch. (Shown only in preview and local mode.)</p>` : ""}
  <div class="consent">
    <h3>Introduction</h3>
    <p>In this study you will see short summaries of order records written by AI tools. For each summary you
    choose whether to accept it or to open the original record and check it. The study takes about
    ${C.EXPECTED_MINUTES} minutes. The purpose of this research is to understand how people decide when to
    check the work of AI tools.</p>
    <h3>Participation</h3>
    <p>Taking part in this study is completely voluntary. You may stop your participation at any time by closing
    the window; there is no penalty for ending participation. There are no right or wrong answers. All answers
    remain completely anonymous. Participants from Prolific will receive incentives through the Prolific
    platform, including a cash performance bonus based on the points you earn during the task.</p>
    <h3>Risks</h3>
    <p>There are no foreseeable risks involved in participating in this study other than those minimal risks
    encountered in day-to-day life.</p>
    <h3>Benefits</h3>
    <p>There are no known direct benefits that you will receive for participating in this study. The benefit of
    this study is greater knowledge regarding how people decide when to check the work of AI tools.</p>
    <h3>Anonymity</h3>
    <p>Your name or identity will not be used in reports or presentations of the findings of this research.
    Information provided to the researchers will be kept anonymous. Your choices, response times and answers
    to a few questions are recorded; no personal information other than your Prolific ID is collected, and your
    Prolific ID is stored separately from your responses and used only to pay you. This research project has
    been approved by the Institutional Review Board at Endicott College.</p>
    <h3>Contact</h3>
    <p>For questions or concerns about the research, please contact ${C.PI_NAME} at Endicott College
    (${C.PI_EMAIL}).</p>
    <p>For concerns about your treatment as a research participant, please contact:<br>Institutional Review Board
    (IRB)<br>Endicott College<br>376 Hale Street<br>Beverly, MA 01915<br>irb@endicott.edu</p>
    <p>This research project has been reviewed by the Institutional Review Board at Endicott College in
    accordance with US Department of Health and Human Services Office of Human Research Protections
    45 CFR part 46.</p>
    <h3>Electronic Consent</h3>
    <p>Continuing indicates that you have read the above information, that you are voluntarily agreeing to
    participate, and that you are 18 years of age or older.</p>
  </div>
  <label class="agree"><input type="checkbox" id="agree-check"> <span>I have read and understood the information
  above and agree to participate in this study.</span></label>`;
