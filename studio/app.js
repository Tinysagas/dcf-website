/* MMI & Candour MYO Studio — Zero-Code Question Tree & PDF Form Mapper */

const SPECIAL_TARGETS = [
  "",
  "selected_branches",
  "phase_3_end",
  "mode_2_silent",
  "complete",
];

const RESPONSE_TYPES = [
  { value: "button", label: "Multiple Choice (Single Button)" },
  { value: "multi_select", label: "Multi-Select (Abuse / Branch Selector)" },
  { value: "voice", label: "Voice (with Text Fallback)" },
  { value: "text", label: "Free Text" },
];

const SOURCE_TYPES = [
  { value: "question", label: "Question Answer" },
  { value: "extractionHint", label: "Extraction Hint" },
  { value: "profile", label: "Applicant Profile" },
  { value: "incidentMeta", label: "Incident Metadata" },
  { value: "static", label: "Static Text" },
];

const TRANSFORMS = [
  { value: "raw", label: "Raw Text" },
  { value: "checkboxTick", label: "Checkbox ([X] / [ ])" },
  { value: "yesNo", label: "Yes / No" },
  { value: "bulletList", label: "Bullet List" },
  { value: "joinComma", label: "Comma-Joined" },
  { value: "date", label: "Formatted Date" },
];

// Built-in starter templates so users can author Abuse or Candour modules immediately.
const TEMPLATES = {
  dv_abuse: {
    version: "2.0",
    locale: "en-AU",
    moduleMeta: {
      id: "mmi-dv-custom-vic",
      name: "MMI Domestic Violence — Custom Abuse Module (VIC FVIO1)",
      description: "Branching domestic violence module mapped to Victoria FVIO1.",
      product: "mmi",
      category: "abuse_module",
      jurisdiction: "AU-VIC",
      locale: "en-AU",
      status: "draft",
    },
    phases: {
      phase_0: {
        name: "Safety Check",
        checkpoint: false,
        questions: {
          "Q0.1": {
            text: "Are you somewhere safe right now?",
            textYouth: "Are you safe right now?",
            responseType: "button",
            options: [
              { value: "yes", label: "Yes, I'm safe", next: "Q1.1" },
              { value: "no", label: "No", next: "mode_2_silent" },
            ],
          },
        },
      },
      phase_1: {
        name: "What Happened",
        checkpoint: true,
        questions: {
          "Q1.1": {
            text: "Can you tell me what happened?",
            responseType: "voice",
            extractionHints: ["narrative"],
            next: "Q1.2",
          },
          "Q1.2": {
            text: "When did this happen?",
            responseType: "voice",
            extractionHints: ["date", "time"],
            next: "Q2.3",
          },
          "Q2.3": {
            text: "What best describes what happened?",
            responseType: "multi_select",
            minSelect: 1,
            options: [
              { value: "physical_violence", label: "Physical violence", branch: "phase_3_pv" },
              { value: "coercive_control", label: "Coercive control", branch: "phase_3_cc" },
              { value: "financial_abuse", label: "Financial abuse", branch: "phase_3_fa" },
            ],
            next: "selected_branches",
          },
        },
      },
      phase_3_pv: {
        name: "Physical Violence",
        checkpoint: false,
        questions: {
          "Q3.PV.1": {
            text: "Were you injured during this incident?",
            responseType: "button",
            options: [
              { value: "yes", label: "Yes", next: "Q3.PV.2" },
              { value: "no", label: "No", next: "phase_3_end" },
            ],
          },
          "Q3.PV.2": {
            text: "Did you receive medical attention?",
            responseType: "button",
            options: [
              { value: "yes", label: "Yes", next: "phase_3_end" },
              { value: "no", label: "No", next: "phase_3_end" },
            ],
          },
        },
      },
      phase_3_cc: {
        name: "Coercive Control",
        checkpoint: false,
        questions: {
          "Q3.CC.1": {
            text: "How did they try to control or isolate you?",
            responseType: "voice",
            extractionHints: ["pattern_of_control"],
            next: "phase_3_end",
          },
        },
      },
      phase_3_fa: {
        name: "Financial Abuse",
        checkpoint: false,
        questions: {
          "Q3.FA.1": {
            text: "Did they restrict your access to bank accounts, money, or work?",
            responseType: "button",
            options: [
              { value: "yes", label: "Yes", next: "phase_3_end" },
              { value: "no", label: "No", next: "phase_3_end" },
            ],
          },
        },
      },
      phase_4: {
        name: "Risk & Closing",
        checkpoint: true,
        questions: {
          "Q4.1": {
            text: "Are there any firearms or weapons in the home?",
            responseType: "button",
            options: [
              { value: "yes", label: "Yes", next: "Q4.2" },
              { value: "no", label: "No", next: "Q4.2" },
            ],
            triggers: {
              yes: {
                type: "high_risk_flag",
                message: "High risk indicator recorded (weapons present). If in immediate danger call 000.",
              },
            },
          },
          "Q4.2": {
            text: "Is there anything else you want recorded for your statement?",
            responseType: "text",
          },
        },
      },
    },
    pdfForms: [
      {
        formId: "vic-fvio1",
        formName: "Application for a Family Violence Intervention Order (FVIO1)",
        jurisdiction: "AU-VIC",
        renderMode: "both",
        sections: [
          {
            sectionNumber: "1",
            title: "Applicant & Incident Overview",
            fields: [
              {
                fieldId: "applicant_name",
                label: "Applicant Full Name",
                sourceType: "profile",
                sourceKey: "fullName",
                transform: "raw",
                acroFieldName: "FVIO1_ApplicantName",
                acroFieldType: "text",
              },
              {
                fieldId: "incident_narrative",
                label: "What happened (Applicant statement)",
                sourceType: "question",
                sourceQuestionId: "Q1.1",
                transform: "raw",
                acroFieldName: "FVIO1_IncidentDetails",
                acroFieldType: "multiline",
                required: true,
              },
              {
                fieldId: "incident_when",
                label: "Date & time of incident",
                sourceType: "question",
                sourceQuestionId: "Q1.2",
                transform: "raw",
                acroFieldName: "FVIO1_IncidentDate",
                acroFieldType: "text",
              },
            ],
          },
          {
            sectionNumber: "2",
            title: "Types of Family Violence & Risk Indicators",
            fields: [
              {
                fieldId: "chk_pv",
                label: "Physical violence occurred",
                sourceType: "question",
                sourceQuestionId: "Q2.3",
                matchOptionValue: "physical_violence",
                transform: "checkboxTick",
                acroFieldName: "FVIO1_ChkPhysical",
                acroFieldType: "checkbox",
              },
              {
                fieldId: "chk_cc",
                label: "Coercive / controlling behaviour occurred",
                sourceType: "question",
                sourceQuestionId: "Q2.3",
                matchOptionValue: "coercive_control",
                transform: "checkboxTick",
                acroFieldName: "FVIO1_ChkCoercive",
                acroFieldType: "checkbox",
              },
              {
                fieldId: "chk_fa",
                label: "Economic / financial abuse occurred",
                sourceType: "question",
                sourceQuestionId: "Q2.3",
                matchOptionValue: "financial_abuse",
                transform: "checkboxTick",
                acroFieldName: "FVIO1_ChkFinancial",
                acroFieldType: "checkbox",
              },
              {
                fieldId: "weapons_flag",
                label: "Firearms or weapons present",
                sourceType: "question",
                sourceQuestionId: "Q4.1",
                matchOptionValue: "yes",
                transform: "yesNo",
                acroFieldName: "FVIO1_WeaponsPresent",
                acroFieldType: "checkbox",
              },
            ],
          },
        ],
      },
    ],
  },

  candour_f72: {
    version: "2.0",
    locale: "en-AU",
    moduleMeta: {
      id: "candour-workplace-bullying-f72",
      name: "Candour — Workplace Bullying & Harassment (Fair Work F72)",
      description: "Contemporaneous workplace incident tree mapped to Fair Work Commission Form F72.",
      product: "candour",
      category: "workplace_bullying",
      jurisdiction: "AU-FED",
      locale: "en-AU",
      status: "draft",
    },
    phases: {
      phase_1: {
        name: "Incident Details",
        checkpoint: true,
        questions: {
          W1: {
            text: "Describe what occurred in the workplace.",
            responseType: "voice",
            extractionHints: ["narrative"],
            next: "W2",
          },
          W2: {
            text: "Who engaged in this behaviour (name & job title)?",
            responseType: "text",
            extractionHints: ["person_name"],
            next: "W3",
          },
          W3: {
            text: "Select all workplace conduct types that apply:",
            responseType: "multi_select",
            minSelect: 1,
            options: [
              { value: "repeated_bullying", label: "Repeated unreasonable behaviour", branch: "phase_3_bullying" },
              { value: "sexual_harassment", label: "Workplace sexual harassment", branch: "phase_3_harassment" },
              { value: "adverse_action", label: "Retaliation / adverse action", branch: "phase_3_retaliation" },
            ],
            next: "selected_branches",
          },
        },
      },
      phase_3_bullying: {
        name: "Bullying Pattern (F72 Q2.1)",
        checkpoint: false,
        questions: {
          W3_B1: {
            text: "Has this behaviour happened repeatedly and created a risk to health and safety?",
            responseType: "button",
            options: [
              { value: "yes", label: "Yes — repeated pattern", next: "phase_3_end" },
              { value: "no", label: "Single incident so far", next: "phase_3_end" },
            ],
          },
        },
      },
      phase_3_harassment: {
        name: "Sexual Harassment Details",
        checkpoint: false,
        questions: {
          W3_H1: {
            text: "Were there any witnesses or written messages (email/Slack/SMS)?",
            responseType: "text",
            next: "phase_3_end",
          },
        },
      },
      phase_3_retaliation: {
        name: "Adverse Action",
        checkpoint: false,
        questions: {
          W3_R1: {
            text: "Did this occur after you raised a complaint or exercised a workplace right?",
            responseType: "button",
            options: [
              { value: "yes", label: "Yes", next: "phase_3_end" },
              { value: "no", label: "No", next: "phase_3_end" },
            ],
          },
        },
      },
      phase_4: {
        name: "Internal Reporting",
        checkpoint: false,
        questions: {
          W4: {
            text: "Have you reported this to HR or management?",
            responseType: "button",
            options: [
              { value: "yes", label: "Yes — reported", next: "complete" },
              { value: "no", label: "Not yet", next: "complete" },
            ],
          },
        },
      },
    },
    pdfForms: [
      {
        formId: "fwc-f72",
        formName: "Fair Work Commission Form F72 — Application for an Order to Stop Bullying",
        jurisdiction: "AU-FED",
        renderMode: "both",
        sections: [
          {
            sectionNumber: "1",
            title: "Persons Named & Alleged Conduct",
            fields: [
              {
                fieldId: "named_person",
                label: "Person(s) alleged to have engaged in bullying",
                sourceType: "question",
                sourceQuestionId: "W2",
                transform: "raw",
                acroFieldName: "F72_NamedPerson",
                acroFieldType: "text",
              },
              {
                fieldId: "conduct_summary",
                label: "Description of unreasonable behaviour",
                sourceType: "question",
                sourceQuestionId: "W1",
                transform: "raw",
                acroFieldName: "F72_ConductSummary",
                acroFieldType: "multiline",
                required: true,
              },
              {
                fieldId: "repeated_chk",
                label: "Repeated unreasonable behaviour selected",
                sourceType: "question",
                sourceQuestionId: "W3",
                matchOptionValue: "repeated_bullying",
                transform: "checkboxTick",
                acroFieldName: "F72_ChkRepeated",
                acroFieldType: "checkbox",
              },
              {
                fieldId: "hr_reported",
                label: "Reported internally to HR / employer",
                sourceType: "question",
                sourceQuestionId: "W4",
                matchOptionValue: "yes",
                transform: "yesNo",
                acroFieldName: "F72_ReportedToHR",
                acroFieldType: "checkbox",
              },
            ],
          },
        ],
      },
    ],
  },

  elder_vcat: {
    version: "2.0",
    locale: "en-AU",
    moduleMeta: {
      id: "elder-financial-abuse-vcat",
      name: "Elder Financial Abuse (VIC VCAT Guardianship)",
      description: "Structured decision tree for elder financial abuse mapped to VCAT forms.",
      product: "mmi",
      category: "elder_abuse",
      jurisdiction: "AU-VIC",
      locale: "en-AU",
      status: "draft",
    },
    phases: {
      phase_1: {
        name: "Financial Harm",
        checkpoint: true,
        questions: {
          E1: {
            text: "What financial harm or pressure occurred?",
            responseType: "voice",
            next: "E2",
          },
          E2: {
            text: "Which concerns apply?",
            responseType: "multi_select",
            minSelect: 1,
            options: [
              { value: "bank_access", label: "Unauthorised bank withdrawals", branch: "phase_3_bank" },
              { value: "poa_misuse", label: "Power of Attorney misuse", branch: "phase_3_poa" },
            ],
            next: "selected_branches",
          },
        },
      },
      phase_3_bank: {
        name: "Bank Transfers",
        checkpoint: false,
        questions: {
          E3_B1: {
            text: "Approximate dollar amount and bank involved?",
            responseType: "text",
            next: "phase_3_end",
          },
        },
      },
      phase_3_poa: {
        name: "Power of Attorney",
        checkpoint: false,
        questions: {
          E3_P1: {
            text: "Is there a registered Enduring Power of Attorney?",
            responseType: "button",
            options: [
              { value: "yes", label: "Yes", next: "phase_3_end" },
              { value: "no", label: "No", next: "phase_3_end" },
            ],
          },
        },
      },
    },
    pdfForms: [
      {
        formId: "vic-vcat-g1",
        formName: "VCAT Guardianship & Administration Application",
        jurisdiction: "AU-VIC",
        renderMode: "both",
        sections: [
          {
            sectionNumber: "1",
            title: "Financial Abuse Summary",
            fields: [
              {
                fieldId: "harm",
                label: "Summary of financial harm",
                sourceType: "question",
                sourceQuestionId: "E1",
                transform: "raw",
                acroFieldName: "VCAT_HarmSummary",
                acroFieldType: "multiline",
              },
              {
                fieldId: "bank_chk",
                label: "Unauthorised withdrawals",
                sourceType: "question",
                sourceQuestionId: "E2",
                matchOptionValue: "bank_access",
                transform: "checkboxTick",
                acroFieldName: "VCAT_ChkBank",
                acroFieldType: "checkbox",
              },
              {
                fieldId: "amount",
                label: "Approximate amount",
                sourceType: "question",
                sourceQuestionId: "E3_B1",
                transform: "raw",
                acroFieldName: "VCAT_Amount",
                acroFieldType: "text",
              },
            ],
          },
        ],
      },
    ],
  },

  blank: {
    version: "2.0",
    locale: "en-AU",
    moduleMeta: {
      id: "custom-myo-module",
      name: "Untitled MYO Module",
      description: "",
      product: "custom",
      category: "custom",
      jurisdiction: "AU",
      locale: "en-AU",
      status: "draft",
    },
    phases: {
      phase_1: {
        name: "Opening Questions",
        checkpoint: true,
        questions: {
          Q1: {
            text: "What would you like to document?",
            responseType: "text",
          },
        },
      },
    },
    pdfForms: [],
  },
};

// --- App State ---
let state = {
  bundle: structuredClone(TEMPLATES.dv_abuse),
  activePhaseId: "phase_0",
  activePdfFormIdx: 0,
  uploadedAcroPdfBytes: null,
  uploadedAcroFields: [],
  sim: null,
};

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (el.style.display = "none"), 3200);
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function allQuestionIds() {
  const ids = [];
  for (const [pId, p] of Object.entries(state.bundle.phases || {})) {
    for (const qId of Object.keys(p.questions || {})) {
      ids.push({ qId, phaseId: pId, text: p.questions[qId].text || "" });
    }
  }
  return ids;
}

function allTargets() {
  const phases = Object.keys(state.bundle.phases || {});
  const qs = allQuestionIds().map((x) => x.qId);
  return [...SPECIAL_TARGETS, ...qs, ...phases];
}

function ensureMeta() {
  if (!state.bundle.moduleMeta) {
    state.bundle.moduleMeta = {
      id: "mmi-" + (state.bundle.locale || "en-AU").toLowerCase(),
      name: "MMI Question Tree (" + (state.bundle.locale || "en-AU") + ")",
      product: "mmi",
      category: "abuse_module",
      jurisdiction: (state.bundle.locale || "en-AU").includes("GB") ? "GB" : "AU",
      locale: state.bundle.locale || "en-AU",
      status: "draft",
    };
  }
  if (!Array.isArray(state.bundle.pdfForms)) state.bundle.pdfForms = [];
}

// --- Client-Side Validator (mirrors functions/myo_schema.js) ---
function validateBundle(bundle) {
  const errors = [];
  const warnings = [];
  const phases = bundle.phases || {};
  const phaseIds = Object.keys(phases);
  if (!phaseIds.length) {
    return { valid: false, errors: ["At least one phase is required."], warnings, stats: {} };
  }
  const qIds = new Set();
  const branchTargets = new Set();
  const referenced = new Set();
  let options = 0;

  for (const pId of phaseIds) {
    const qs = (phases[pId] && phases[pId].questions) || {};
    if (!Object.keys(qs).length) warnings.push(`Phase "${pId}" has no questions.`);
    for (const qId of Object.keys(qs)) {
      if (qIds.has(qId)) errors.push(`Duplicate question ID "${qId}".`);
      qIds.add(qId);
    }
  }

  const actions = bundle.actions || {};
  for (const pId of phaseIds) {
    const qs = (phases[pId] && phases[pId].questions) || {};
    for (const [qId, q] of Object.entries(qs)) {
      if (!q.text || !q.text.trim()) errors.push(`Question "${qId}" has empty text.`);
      const trigs = q.triggers || {};
      const check = (t, ctx) => {
        if (!t) return;
        referenced.add(t);
        if (SPECIAL_TARGETS.includes(t) || qIds.has(t) || phases[t] || trigs[t] || actions[t]) return;
        errors.push(`${ctx} points to unknown target "${t}".`);
      };
      check(q.next, `${qId}.next`);
      if (q.responseType === "button" || q.responseType === "multi_select") {
        if (!Array.isArray(q.options) || !q.options.length) {
          errors.push(`Question "${qId}" (${q.responseType}) needs at least one option.`);
        } else {
          for (const opt of q.options) {
            options++;
            check(opt.next, `${qId}[${opt.value}].next`);
            if (opt.branch) {
              branchTargets.add(opt.branch);
              if (!phases[opt.branch]) errors.push(`${qId}[${opt.value}].branch points to missing phase "${opt.branch}".`);
            }
          }
        }
      }
    }
  }

  for (const pId of phaseIds.slice(1)) {
    const qs = Object.keys((phases[pId] && phases[pId].questions) || {});
    if (pId.startsWith("phase_3_") && !branchTargets.has(pId) && !referenced.has(pId) && !qs.some((id) => referenced.has(id))) {
      warnings.push(`Abuse branch "${pId}" is not wired to any decision option yet.`);
    }
  }

  let mappedFields = 0;
  let acroFields = 0;
  for (const form of bundle.pdfForms || []) {
    if (!form.formId) errors.push("A PDF form is missing formId.");
    for (const sec of form.sections || []) {
      for (const f of sec.fields || []) {
        mappedFields++;
        if (f.acroFieldName) acroFields++;
        if ((f.sourceType || "question") === "question" && !qIds.has(f.sourceQuestionId)) {
          errors.push(`PDF "${form.formId}" field "${f.label}" references missing question "${f.sourceQuestionId}".`);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    stats: {
      phases: phaseIds.length,
      questions: qIds.size,
      options,
      branches: branchTargets.size,
      pdfForms: (bundle.pdfForms || []).length,
      mappedFields,
      acroFields,
    },
  };
}

// --- Rendering ---
function renderAll() {
  ensureMeta();
  const phaseIds = Object.keys(state.bundle.phases || {});
  if (!phaseIds.includes(state.activePhaseId)) state.activePhaseId = phaseIds[0] || "";

  // Meta bar
  const m = state.bundle.moduleMeta;
  document.getElementById("metaId").value = m.id || "";
  document.getElementById("metaName").value = m.name || "";
  document.getElementById("metaProduct").value = m.product || "mmi";
  document.getElementById("metaCategory").value = m.category || "";
  document.getElementById("metaJurisdiction").value = m.jurisdiction || "";
  document.getElementById("metaLocale").value = m.locale || state.bundle.locale || "en-AU";
  document.getElementById("metaStatus").value = m.status || "draft";

  renderValidationPill();
  renderPhaseList();
  renderActivePhase();
  renderFlowchartAndValidation();
  renderPdfTab();
  renderSimPdfSelect();
}

function renderValidationPill() {
  const v = validateBundle(state.bundle);
  const pill = document.getElementById("validationPill");
  if (!v.valid) {
    pill.className = "pill err";
    pill.textContent = `${v.errors.length} Error${v.errors.length === 1 ? "" : "s"}`;
  } else if (v.warnings.length) {
    pill.className = "pill warn";
    pill.textContent = `Valid (${v.warnings.length} warning${v.warnings.length === 1 ? "" : "s"})`;
  } else {
    pill.className = "pill ok";
    pill.textContent = `Valid • ${v.stats.questions}Q • ${v.stats.pdfForms} PDF`;
  }
}

function renderPhaseList() {
  const wrap = document.getElementById("phaseList");
  wrap.innerHTML = "";
  for (const [pId, p] of Object.entries(state.bundle.phases || {})) {
    const qCount = Object.keys(p.questions || {}).length;
    const isBranch = pId.startsWith("phase_3_");
    const div = document.createElement("div");
    div.className = "phase-item" + (pId === state.activePhaseId ? " active" : "");
    div.innerHTML = `
      <div>
        <div class="phase-title">${escapeHtml(p.name || pId)}</div>
        <div class="phase-sub mono">${escapeHtml(pId)} • ${qCount} question${qCount === 1 ? "" : "s"}</div>
      </div>
      <div style="display:flex; flex-direction:column; gap:3px; align-items:flex-end">
        ${isBranch ? '<span class="badge branch">Abuse Branch</span>' : ""}
        ${p.checkpoint ? '<span class="badge checkpoint">Checkpoint</span>' : ""}
      </div>
    `;
    div.onclick = () => {
      state.activePhaseId = pId;
      renderPhaseList();
      renderActivePhase();
    };
    wrap.appendChild(div);
  }
}

function buildTargetOptionsHtml(selectedVal) {
  return allTargets()
    .map((t) => {
      const label = t === "" ? "(Auto / next in phase)" : t;
      return `<option value="${escapeHtml(t)}" ${t === (selectedVal || "") ? "selected" : ""}>${escapeHtml(label)}</option>`;
    })
    .join("");
}

function buildBranchOptionsHtml(selectedVal) {
  const phases = Object.keys(state.bundle.phases || {});
  return ['<option value="">(None)</option>']
    .concat(
      phases.map(
        (p) => `<option value="${escapeHtml(p)}" ${p === (selectedVal || "") ? "selected" : ""}>${escapeHtml(p)}</option>`
      )
    )
    .join("");
}

function renderActivePhase() {
  const phase = (state.bundle.phases || {})[state.activePhaseId];
  const list = document.getElementById("questionList");
  if (!phase) {
    list.innerHTML = '<div class="card muted">Add a phase on the left to begin building your Question Tree.</div>';
    return;
  }

  document.getElementById("activePhaseHeading").textContent = `Phase: ${phase.name || state.activePhaseId}`;
  document.getElementById("phaseIdInput").value = state.activePhaseId;
  document.getElementById("phaseNameInput").value = phase.name || "";
  document.getElementById("phaseCheckpointInput").checked = Boolean(phase.checkpoint);

  list.innerHTML = "";
  const qs = phase.questions || {};
  for (const [qId, q] of Object.entries(qs)) {
    const card = document.createElement("div");
    card.className = "q-card";
    card.dataset.qid = qId;
    const isChoice = q.responseType === "button" || q.responseType === "multi_select";
    const hintsStr = Array.isArray(q.extractionHints) ? q.extractionHints.join(", ") : "";

    card.innerHTML = `
      <div class="card-header" style="margin-bottom:8px">
        <strong class="mono" style="color:#67e8d6">${escapeHtml(qId)}</strong>
        <div style="display:flex; gap:6px">
          <button class="small danger" data-act="del-q">Delete</button>
        </div>
      </div>

      <div class="q-grid">
        <div class="field-group">
          <label>Question ID</label>
          <input data-field="id" value="${escapeHtml(qId)}" class="mono" />
        </div>
        <div class="field-group">
          <label>Response Type</label>
          <select data-field="responseType">
            ${RESPONSE_TYPES.map(
              (rt) => `<option value="${rt.value}" ${q.responseType === rt.value ? "selected" : ""}>${rt.label}</option>`
            ).join("")}
          </select>
        </div>
        <div class="field-group">
          <label>Default Next Target</label>
          <select data-field="next">${buildTargetOptionsHtml(q.next)}</select>
        </div>
        <div class="field-group">
          <label>Extraction Hints (CSV)</label>
          <input data-field="extractionHints" value="${escapeHtml(hintsStr)}" placeholder="narrative, date" />
        </div>
      </div>

      <div class="q-grid-2">
        <div class="field-group">
          <label>Question Text (Adult)</label>
          <textarea data-field="text">${escapeHtml(q.text || "")}</textarea>
        </div>
        <div class="field-group">
          <label>Youth Variant Text (Optional)</label>
          <textarea data-field="textYouth" placeholder="Simpler wording for Youth Mode...">${escapeHtml(q.textYouth || "")}</textarea>
        </div>
      </div>

      ${
        isChoice
          ? `
        <div class="options-box">
          <div class="card-header" style="margin-bottom:8px">
            <span style="font-size:12.5px; font-weight:700">Decision Points / Multiple-Choice Options</span>
            <button class="small primary" data-act="add-opt">+ Add Option</button>
          </div>
          <div class="option-row muted" style="font-size:11px; margin-bottom:4px">
            <span>Value (key)</span>
            <span>Button Label</span>
            <span>Next Target</span>
            <span>Jump to Abuse Branch</span>
            <span></span>
          </div>
          <div class="opts-container"></div>
        </div>
      `
          : ""
      }
    `;

    // Wire inputs
    card.querySelector('[data-field="id"]').onchange = (e) => {
      const newId = e.target.value.trim();
      if (!newId || newId === qId || qs[newId]) return renderActivePhase();
      const rebuilt = {};
      for (const [k, v] of Object.entries(qs)) {
        rebuilt[k === qId ? newId : k] = v;
      }
      phase.questions = rebuilt;
      renderAll();
    };
    card.querySelector('[data-field="responseType"]').onchange = (e) => {
      q.responseType = e.target.value;
      if ((q.responseType === "button" || q.responseType === "multi_select") && (!q.options || !q.options.length)) {
        q.options = [
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
        ];
      }
      renderAll();
    };
    card.querySelector('[data-field="next"]').onchange = (e) => {
      if (e.target.value) q.next = e.target.value;
      else delete q.next;
      renderValidationPill();
      renderFlowchartAndValidation();
    };
    card.querySelector('[data-field="extractionHints"]').onchange = (e) => {
      const arr = e.target.value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (arr.length) q.extractionHints = arr;
      else delete q.extractionHints;
    };
    card.querySelector('[data-field="text"]').oninput = (e) => {
      q.text = e.target.value;
      renderValidationPill();
    };
    card.querySelector('[data-field="textYouth"]').oninput = (e) => {
      if (e.target.value.trim()) q.textYouth = e.target.value;
      else delete q.textYouth;
    };
    card.querySelector('[data-act="del-q"]').onclick = () => {
      delete phase.questions[qId];
      renderAll();
    };

    if (isChoice) {
      const optsContainer = card.querySelector(".opts-container");
      (q.options || []).forEach((opt, idx) => {
        const row = document.createElement("div");
        row.className = "option-row";
        row.innerHTML = `
          <input data-of="value" value="${escapeHtml(opt.value || "")}" class="mono" />
          <input data-of="label" value="${escapeHtml(opt.label || "")}" />
          <select data-of="next">${buildTargetOptionsHtml(opt.next)}</select>
          <select data-of="branch">${buildBranchOptionsHtml(opt.branch)}</select>
          <button class="small danger" data-act="del-opt">✕</button>
        `;
        row.querySelector('[data-of="value"]').onchange = (e) => {
          opt.value = e.target.value.trim();
          renderValidationPill();
        };
        row.querySelector('[data-of="label"]').oninput = (e) => (opt.label = e.target.value);
        row.querySelector('[data-of="next"]').onchange = (e) => {
          if (e.target.value) opt.next = e.target.value;
          else delete opt.next;
          renderValidationPill();
          renderFlowchartAndValidation();
        };
        row.querySelector('[data-of="branch"]').onchange = (e) => {
          if (e.target.value) opt.branch = e.target.value;
          else delete opt.branch;
          renderValidationPill();
          renderFlowchartAndValidation();
        };
        row.querySelector('[data-act="del-opt"]').onclick = () => {
          q.options.splice(idx, 1);
          renderAll();
        };
        optsContainer.appendChild(row);
      });
      card.querySelector('[data-act="add-opt"]').onclick = () => {
        q.options = q.options || [];
        q.options.push({ value: `opt_${q.options.length + 1}`, label: "New option" });
        renderAll();
      };
    }

    list.appendChild(card);
  }
}

// --- Tab 2: Flowchart & Validator ---
function renderFlowchartAndValidation() {
  const v = validateBundle(state.bundle);
  const sum = document.getElementById("validationSummary");
  let html = "";
  if (v.valid) {
    html += `<div class="pill ok" style="display:inline-block; margin-bottom:10px">All graph &amp; PDF references valid</div>`;
  } else {
    html += `<div class="pill err" style="display:inline-block; margin-bottom:10px">${v.errors.length} Error(s) found</div>`;
    html += `<ul style="padding-left:18px; color:#ff9c9c">${v.errors.map((e) => `<li>${escapeHtml(e)}</li>`).join("")}</ul>`;
  }
  if (v.warnings.length) {
    html += `<ul style="padding-left:18px; color:#ffd084">${v.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}</ul>`;
  }
  sum.innerHTML = html;

  const s = v.stats || {};
  document.getElementById("moduleStats").innerHTML = `
    <div>Phases: <strong>${s.phases || 0}</strong></div>
    <div>Questions: <strong>${s.questions || 0}</strong></div>
    <div>Decision Options: <strong>${s.options || 0}</strong></div>
    <div>Abuse Branches: <strong>${s.branches || 0}</strong></div>
    <div>Mapped PDF Forms: <strong>${s.pdfForms || 0}</strong> (${s.mappedFields || 0} fields, ${s.acroFields || 0} AcroForm bindings)</div>
  `;

  // Render clean SVG column flowchart
  const wrap = document.getElementById("flowchartWrap");
  const phases = Object.entries(state.bundle.phases || {});
  const colW = 240;
  const nodeH = 74;
  const gapY = 22;
  const padX = 24;
  const padY = 44;

  const positions = {};
  let maxRows = 1;
  phases.forEach(([pId, p], cIdx) => {
    const qs = Object.keys(p.questions || {});
    maxRows = Math.max(maxRows, qs.length);
    qs.forEach((qId, rIdx) => {
      positions[qId] = {
        x: padX + cIdx * (colW + 36),
        y: padY + rIdx * (nodeH + gapY),
        pId,
      };
    });
    if (qs.length) positions[pId] = positions[qs[0]];
  });

  const width = Math.max(820, padX * 2 + phases.length * (colW + 36));
  const height = Math.max(460, padY * 2 + maxRows * (nodeH + gapY) + 40);

  let edgesSvg = "";
  let nodesSvg = "";

  phases.forEach(([pId, p], cIdx) => {
    const x = padX + cIdx * (colW + 36);
    const isBranch = pId.startsWith("phase_3_");
    nodesSvg += `<text x="${x}" y="24" fill="${isBranch ? "#cbb6ff" : "#67e8d6"}" font-size="12" font-weight="700">${escapeHtml(
      p.name || pId
    )} (${escapeHtml(pId)})</text>`;

    for (const [qId, q] of Object.entries(p.questions || {})) {
      const pos = positions[qId];
      const drawEdge = (target, color, dashed) => {
        const dst = positions[target];
        if (!dst || dst === pos) return;
        const x1 = pos.x + colW;
        const y1 = pos.y + nodeH / 2;
        const x2 = dst.x;
        const y2 = dst.y + nodeH / 2;
        const cx = (x1 + x2) / 2;
        edgesSvg += `<path d="M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="1.6" ${
          dashed ? 'stroke-dasharray="5,4"' : ""
        } opacity="0.78" marker-end="url(#arrow)" />`;
      };
      if (q.next) drawEdge(q.next, "#4f8ef7", false);
      for (const opt of q.options || []) {
        if (opt.next) drawEdge(opt.next, "#2a9d8f", false);
        if (opt.branch) drawEdge(opt.branch, "#9b72f2", true);
      }

      const shortText = (q.text || "").slice(0, 48) + ((q.text || "").length > 48 ? "…" : "");
      nodesSvg += `
        <g class="flow-node" data-phase="${escapeHtml(pId)}" style="cursor:pointer">
          <rect x="${pos.x}" y="${pos.y}" width="${colW}" height="${nodeH}" rx="8" fill="#161d26" stroke="${
            q.responseType === "multi_select" ? "#9b72f2" : q.responseType === "button" ? "#2a9d8f" : "#3b4d63"
          }" stroke-width="1.5" />
          <text x="${pos.x + 10}" y="${pos.y + 20}" fill="#67e8d6" font-size="11.5" font-weight="700">${escapeHtml(qId)} • ${escapeHtml(
            q.responseType
          )}</text>
          <text x="${pos.x + 10}" y="${pos.y + 40}" fill="#e8eef5" font-size="11.5">${escapeHtml(shortText)}</text>
          <text x="${pos.x + 10}" y="${pos.y + 58}" fill="#8fa3b8" font-size="10">${
            q.options ? `${q.options.length} decision option(s)` : q.next ? `→ ${escapeHtml(q.next)}` : "End / Auto"
          }</text>
        </g>
      `;
    }
  });

  wrap.innerHTML = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#67e8d6" />
        </marker>
      </defs>
      ${edgesSvg}
      ${nodesSvg}
    </svg>
  `;
  wrap.querySelectorAll(".flow-node").forEach((g) => {
    g.onclick = () => {
      state.activePhaseId = g.dataset.phase;
      switchTab("builder");
      renderAll();
    };
  });
}

// --- Tab 3: PDF Form Mapper ---
function renderPdfTab() {
  const forms = state.bundle.pdfForms || [];
  const list = document.getElementById("pdfFormList");
  list.innerHTML = "";
  forms.forEach((f, idx) => {
    const div = document.createElement("div");
    div.className = "phase-item" + (idx === state.activePdfFormIdx ? " active" : "");
    const fieldCount = (f.sections || []).reduce((acc, s) => acc + (s.fields || []).length, 0);
    div.innerHTML = `
      <div>
        <div class="phase-title">${escapeHtml(f.formName || f.formId)}</div>
        <div class="phase-sub mono">${escapeHtml(f.formId)} • ${fieldCount} mapped field(s)</div>
      </div>
      <span class="badge">${escapeHtml(f.renderMode || "both")}</span>
    `;
    div.onclick = () => {
      state.activePdfFormIdx = idx;
      renderPdfTab();
    };
    list.appendChild(div);
  });

  // Render uploaded AcroForm field palette
  const palette = document.getElementById("acroFieldPalette");
  palette.innerHTML = "";
  state.uploadedAcroFields.forEach((af) => {
    const chip = document.createElement("span");
    chip.className = "acro-chip mono";
    chip.title = "Click to add a mapped field bound to this PDF AcroForm field";
    chip.textContent = `+ ${af.name} (${af.type})`;
    chip.onclick = () => {
      const form = forms[state.activePdfFormIdx];
      if (!form) return toast("Create or select a PDF form first.");
      if (!form.sections || !form.sections.length) {
        form.sections = [{ sectionNumber: "1", title: "Mapped Official Form Fields", fields: [] }];
      }
      const firstQ = allQuestionIds()[0]?.qId || "";
      form.sections[form.sections.length - 1].fields.push({
        fieldId: af.name.toLowerCase().replace(/[^a-z0-9_]+/g, "_"),
        label: af.name.replace(/[_-]+/g, " "),
        sourceType: "question",
        sourceQuestionId: firstQ,
        transform: af.type === "checkbox" ? "checkboxTick" : "raw",
        acroFieldName: af.name,
        acroFieldType: af.type,
      });
      renderAll();
      toast(`Bound AcroForm field "${af.name}"`);
    };
    palette.appendChild(chip);
  });

  const editorWrap = document.getElementById("pdfFormEditorWrap");
  const form = forms[state.activePdfFormIdx];
  if (!form) {
    editorWrap.innerHTML = `<div class="card muted">Click <strong>+ New Form</strong> on the left to map your Question Tree to a court/government PDF form (Declarative + AcroForm).</div>`;
    return;
  }

  const qOpts = allQuestionIds();
  editorWrap.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h2>PDF Form Configuration</h2>
        <div style="display:flex; gap:6px">
          <button id="addPdfSectionBtn" class="primary small">+ Add Section</button>
          <button id="delPdfFormBtn" class="danger small">Delete Form</button>
        </div>
      </div>
      <div class="q-grid">
        <div class="field-group">
          <label>Form ID</label>
          <input id="pfId" value="${escapeHtml(form.formId || "")}" class="mono" />
        </div>
        <div class="field-group">
          <label>Form Title</label>
          <input id="pfName" value="${escapeHtml(form.formName || "")}" />
        </div>
        <div class="field-group">
          <label>Jurisdiction</label>
          <input id="pfJurisdiction" value="${escapeHtml(form.jurisdiction || "")}" />
        </div>
        <div class="field-group">
          <label>Render Mode</label>
          <select id="pfRenderMode">
            <option value="both" ${form.renderMode === "both" ? "selected" : ""}>Declarative + AcroForm</option>
            <option value="declarative" ${form.renderMode === "declarative" ? "selected" : ""}>Declarative PDF Only</option>
            <option value="acroform" ${form.renderMode === "acroform" ? "selected" : ""}>AcroForm Overlay Only</option>
          </select>
        </div>
      </div>
    </div>
    <div id="pdfSectionsWrap"></div>
  `;

  document.getElementById("pfId").onchange = (e) => { form.formId = e.target.value.trim(); renderPdfTab(); };
  document.getElementById("pfName").oninput = (e) => { form.formName = e.target.value; };
  document.getElementById("pfJurisdiction").oninput = (e) => { form.jurisdiction = e.target.value; };
  document.getElementById("pfRenderMode").onchange = (e) => { form.renderMode = e.target.value; };
  document.getElementById("delPdfFormBtn").onclick = () => {
    forms.splice(state.activePdfFormIdx, 1);
    state.activePdfFormIdx = Math.max(0, state.activePdfFormIdx - 1);
    renderAll();
  };
  document.getElementById("addPdfSectionBtn").onclick = () => {
    form.sections = form.sections || [];
    form.sections.push({
      sectionNumber: String(form.sections.length + 1),
      title: `Section ${form.sections.length + 1}`,
      fields: [],
    });
    renderPdfTab();
  };

  const secWrap = document.getElementById("pdfSectionsWrap");
  (form.sections || []).forEach((sec, sIdx) => {
    const sCard = document.createElement("div");
    sCard.className = "card";
    sCard.innerHTML = `
      <div class="card-header">
        <div style="display:flex; gap:8px; flex:1">
          <input data-sf="num" value="${escapeHtml(sec.sectionNumber || String(sIdx + 1))}" style="width:60px" />
          <input data-sf="title" value="${escapeHtml(sec.title || "")}" placeholder="Section Title" />
        </div>
        <div style="display:flex; gap:6px; margin-left:8px">
          <button class="small primary" data-act="add-field">+ Map Field</button>
          <button class="small danger" data-act="del-sec">✕</button>
        </div>
      </div>
      <div class="field-row muted" style="font-size:11px">
        <span>Field Label</span>
        <span>Source</span>
        <span>Question / Key</span>
        <span>Match Option (Checkbox)</span>
        <span>Transform</span>
        <span>AcroForm Field Name</span>
        <span>Acro Type</span>
        <span></span>
      </div>
      <div class="fields-container"></div>
    `;
    sCard.querySelector('[data-sf="num"]').oninput = (e) => (sec.sectionNumber = e.target.value);
    sCard.querySelector('[data-sf="title"]').oninput = (e) => (sec.title = e.target.value);
    sCard.querySelector('[data-act="del-sec"]').onclick = () => {
      form.sections.splice(sIdx, 1);
      renderAll();
    };
    sCard.querySelector('[data-act="add-field"]').onclick = () => {
      sec.fields = sec.fields || [];
      sec.fields.push({
        fieldId: `field_${Date.now().toString(36).slice(-4)}`,
        label: "New Mapped Field",
        sourceType: "question",
        sourceQuestionId: qOpts[0]?.qId || "",
        transform: "raw",
        acroFieldName: "",
        acroFieldType: "text",
      });
      renderAll();
    };

    const fc = sCard.querySelector(".fields-container");
    (sec.fields || []).forEach((f, fIdx) => {
      const row = document.createElement("div");
      row.className = "field-row";
      const srcType = f.sourceType || "question";
      const sourcePicker =
        srcType === "question"
          ? `<select data-ff="sourceQuestionId">
              ${qOpts
                .map(
                  (x) =>
                    `<option value="${escapeHtml(x.qId)}" ${x.qId === f.sourceQuestionId ? "selected" : ""}>${escapeHtml(
                      x.qId
                    )}</option>`
                )
                .join("")}
            </select>`
          : `<input data-ff="sourceKey" value="${escapeHtml(f.sourceKey || f.defaultValue || "")}" placeholder="e.g. fullName" />`;

      row.innerHTML = `
        <input data-ff="label" value="${escapeHtml(f.label || "")}" />
        <select data-ff="sourceType">
          ${SOURCE_TYPES.map((st) => `<option value="${st.value}" ${srcType === st.value ? "selected" : ""}>${st.label}</option>`).join("")}
        </select>
        ${sourcePicker}
        <input data-ff="matchOptionValue" value="${escapeHtml(f.matchOptionValue || "")}" placeholder="optional value" class="mono" />
        <select data-ff="transform">
          ${TRANSFORMS.map((tr) => `<option value="${tr.value}" ${(f.transform || "raw") === tr.value ? "selected" : ""}>${tr.label}</option>`).join("")}
        </select>
        <input data-ff="acroFieldName" value="${escapeHtml(f.acroFieldName || "")}" placeholder="PDF field name" class="mono" />
        <select data-ff="acroFieldType">
          ${["text", "multiline", "checkbox", "radio"].map((at) => `<option value="${at}" ${(f.acroFieldType || "text") === at ? "selected" : ""}>${at}</option>`).join("")}
        </select>
        <button class="small danger" data-act="del-field">✕</button>
      `;

      row.querySelector('[data-ff="label"]').oninput = (e) => (f.label = e.target.value);
      row.querySelector('[data-ff="sourceType"]').onchange = (e) => {
        f.sourceType = e.target.value;
        renderAll();
      };
      const sq = row.querySelector('[data-ff="sourceQuestionId"]');
      if (sq) sq.onchange = (e) => { f.sourceQuestionId = e.target.value; renderValidationPill(); };
      const sk = row.querySelector('[data-ff="sourceKey"]');
      if (sk) sk.oninput = (e) => { f.sourceKey = e.target.value; };
      row.querySelector('[data-ff="matchOptionValue"]').oninput = (e) => {
        if (e.target.value.trim()) f.matchOptionValue = e.target.value.trim();
        else delete f.matchOptionValue;
      };
      row.querySelector('[data-ff="transform"]').onchange = (e) => (f.transform = e.target.value);
      row.querySelector('[data-ff="acroFieldName"]').oninput = (e) => (f.acroFieldName = e.target.value.trim());
      row.querySelector('[data-ff="acroFieldType"]').onchange = (e) => (f.acroFieldType = e.target.value);
      row.querySelector('[data-act="del-field"]').onclick = () => {
        sec.fields.splice(fIdx, 1);
        renderAll();
      };
      fc.appendChild(row);
    });

    secWrap.appendChild(sCard);
  });
}

// --- Tab 4: Live Simulator + Mapped PDF Preview + Real PDF Export ---
function resetSimulator() {
  const phaseIds = Object.keys(state.bundle.phases || {});
  const firstPhaseId = phaseIds[0];
  const firstQId = firstPhaseId ? Object.keys(state.bundle.phases[firstPhaseId].questions || {})[0] : null;
  state.sim = {
    phaseId: firstPhaseId,
    qId: firstQId,
    branches: [],
    branchIdx: 0,
    history: [], // { qId, question, textValue, selectedValues, trigger }
    complete: !firstQId,
  };
  renderSimulator();
}

function findQuestionLocation(targetId) {
  const phases = state.bundle.phases || {};
  if (phases[targetId]) {
    const firstQ = Object.keys(phases[targetId].questions || {})[0];
    return firstQ ? { phaseId: targetId, qId: firstQ } : null;
  }
  for (const [pId, p] of Object.entries(phases)) {
    if (p.questions && p.questions[targetId]) return { phaseId: pId, qId: targetId };
  }
  return null;
}

function advanceSimulator(answer) {
  const s = state.sim;
  const phase = state.bundle.phases[s.phaseId];
  const q = phase.questions[s.qId];
  let trigger = null;
  if (q.triggers && answer.textValue && q.triggers[answer.textValue]) {
    trigger = q.triggers[answer.textValue];
  }
  s.history.push({ qId: s.qId, question: q, ...answer, trigger });

  let nextId = q.next || null;
  if (q.options && answer.selectedValues?.length === 1) {
    const chosen = q.options.find((o) => o.value === answer.selectedValues[0]);
    if (chosen && chosen.next) nextId = chosen.next;
  }

  if (nextId === "selected_branches") {
    s.branches = (answer.selectedValues || [])
      .map((val) => (q.options || []).find((o) => o.value === val)?.branch)
      .filter((b) => b && state.bundle.phases[b]);
    s.branchIdx = 0;
    if (s.branches.length) {
      const loc = findQuestionLocation(s.branches[0]);
      if (loc) { s.phaseId = loc.phaseId; s.qId = loc.qId; return renderSimulator(); }
    }
    nextId = "phase_4";
  }

  if (nextId === "phase_3_end") {
    s.branchIdx++;
    if (s.branchIdx < s.branches.length) {
      const loc = findQuestionLocation(s.branches[s.branchIdx]);
      if (loc) { s.phaseId = loc.phaseId; s.qId = loc.qId; return renderSimulator(); }
    }
    nextId = state.bundle.phases.phase_4 ? "phase_4" : null;
  }

  if (nextId === "complete" || nextId === "mode_2_silent") {
    s.complete = true;
    return renderSimulator();
  }

  if (nextId) {
    const loc = findQuestionLocation(nextId);
    if (loc) { s.phaseId = loc.phaseId; s.qId = loc.qId; return renderSimulator(); }
  }

  // Fallback: next question in current phase
  const qKeys = Object.keys(phase.questions || {});
  const idx = qKeys.indexOf(s.qId);
  if (idx >= 0 && idx + 1 < qKeys.length) {
    s.qId = qKeys[idx + 1];
    return renderSimulator();
  }
  s.complete = true;
  renderSimulator();
}

function renderSimulator() {
  if (!state.sim) resetSimulator();
  const s = state.sim;
  const youth = document.getElementById("simYouthToggle").checked;
  const chat = document.getElementById("simChat");
  const inputArea = document.getElementById("simInputArea");
  chat.innerHTML = "";

  for (const h of s.history) {
    const qText = youth && h.question.textYouth ? h.question.textYouth : h.question.text;
    chat.innerHTML += `<div class="bubble bot"><small class="muted mono">${escapeHtml(h.qId)}</small><div>${escapeHtml(qText)}</div></div>`;
    const ansLabel = h.textValue || (h.selectedValues || []).join(", ");
    chat.innerHTML += `<div class="bubble user">${escapeHtml(ansLabel)}</div>`;
    if (h.trigger) {
      chat.innerHTML += `<div class="bubble trigger"><strong>Trigger (${escapeHtml(h.trigger.type)}):</strong> ${escapeHtml(h.trigger.message || "")}</div>`;
    }
  }

  if (s.complete) {
    chat.innerHTML += `<div class="bubble bot" style="border-color:var(--teal)"><strong>Conversation Complete!</strong> Review the live mapped PDF fields on the right or download a test PDF.</div>`;
    inputArea.innerHTML = "";
  } else {
    const q = state.bundle.phases[s.phaseId].questions[s.qId];
    const qText = youth && q.textYouth ? q.textYouth : q.text;
    chat.innerHTML += `<div class="bubble bot" style="border-color:var(--blue)"><small class="muted mono">${escapeHtml(s.phaseId)} / ${escapeHtml(s.qId)} (${escapeHtml(q.responseType)})</small><div>${escapeHtml(qText)}</div></div>`;

    inputArea.innerHTML = "";
    if (q.responseType === "button") {
      const box = document.createElement("div");
      box.className = "sim-controls";
      for (const opt of q.options || []) {
        const b = document.createElement("button");
        b.textContent = opt.label;
        b.onclick = () => advanceSimulator({ textValue: opt.value, selectedValues: [opt.value] });
        box.appendChild(b);
      }
      inputArea.appendChild(box);
    } else if (q.responseType === "multi_select") {
      const selected = new Set();
      const box = document.createElement("div");
      box.className = "sim-controls";
      for (const opt of q.options || []) {
        const b = document.createElement("button");
        b.textContent = opt.label;
        b.onclick = () => {
          if (selected.has(opt.value)) { selected.delete(opt.value); b.classList.remove("primary"); }
          else { selected.add(opt.value); b.classList.add("primary"); }
        };
        box.appendChild(b);
      }
      const go = document.createElement("button");
      go.className = "primary";
      go.textContent = "Continue →";
      go.onclick = () => {
        if (!selected.size) return toast("Select at least one option.");
        advanceSimulator({ selectedValues: Array.from(selected) });
      };
      inputArea.appendChild(box);
      const wrap = document.createElement("div");
      wrap.style.marginTop = "10px";
      wrap.appendChild(go);
      inputArea.appendChild(wrap);
    } else {
      inputArea.innerHTML = `
        <div style="display:flex; gap:8px">
          <input id="simFreeInput" placeholder="Type simulated voice/text answer..." />
          <button id="simSendBtn" class="primary">Submit</button>
        </div>
      `;
      const send = () => {
        const v = document.getElementById("simFreeInput").value.trim();
        if (!v) return;
        advanceSimulator({ textValue: v });
      };
      document.getElementById("simSendBtn").onclick = send;
      document.getElementById("simFreeInput").onkeydown = (e) => { if (e.key === "Enter") send(); };
    }
  }
  chat.scrollTop = chat.scrollHeight;
  renderSimPdfPreview();
}

function evaluateFieldForSim(field) {
  const hist = state.sim?.history || [];
  let raw = "";
  let sel = [];
  if ((field.sourceType || "question") === "question") {
    const match = [...hist].reverse().find((h) => h.qId === field.sourceQuestionId);
    if (match) {
      sel = match.selectedValues || [];
      raw = match.textValue || sel.join(", ");
    }
  } else if (field.sourceType === "profile") {
    raw = field.sourceKey === "fullName" ? "Alex Taylor (Simulated)" : "(Profile field)";
  } else if (field.sourceType === "static") {
    raw = field.defaultValue || "";
  }

  let checked = false;
  if (field.matchOptionValue) {
    const needle = field.matchOptionValue.toLowerCase();
    checked = sel.some((v) => v.toLowerCase() === needle) || raw.toLowerCase() === needle;
  } else {
    checked = ["yes", "true", "1"].includes(raw.toLowerCase());
  }

  let display = raw;
  if (field.transform === "checkboxTick") display = checked ? "[X] Yes" : "[ ] No";
  else if (field.transform === "yesNo") display = checked ? "Yes" : raw ? "No" : "(Unanswered)";
  else if (field.transform === "bulletList") display = (sel.length ? sel : raw.split("\n")).filter(Boolean).map((x) => `- ${x}`).join("\n");
  else if (field.transform === "joinComma" && sel.length) display = sel.join(", ");

  return { display: display || "(Not yet answered)", checked };
}

function renderSimPdfSelect() {
  const sel = document.getElementById("simPdfSelect");
  const forms = state.bundle.pdfForms || [];
  sel.innerHTML = forms.length
    ? forms.map((f, i) => `<option value="${i}">${escapeHtml(f.formName || f.formId)}</option>`).join("")
    : `<option value="">No PDF form mapped</option>`;
  renderSimPdfPreview();
}

function renderSimPdfPreview() {
  const wrap = document.getElementById("simPdfPreview");
  const idx = Number(document.getElementById("simPdfSelect").value);
  const form = (state.bundle.pdfForms || [])[idx];
  if (!form) {
    wrap.innerHTML = `<span class="muted">Add a PDF form in Tab 3 to preview mapped fields live.</span>`;
    return;
  }
  let html = "";
  for (const sec of form.sections || []) {
    html += `<div style="margin-bottom:10px"><strong style="color:#67e8d6">Section ${escapeHtml(sec.sectionNumber)}: ${escapeHtml(sec.title)}</strong>`;
    for (const f of sec.fields || []) {
      const ev = evaluateFieldForSim(f);
      html += `
        <div style="display:flex; justify-content:space-between; gap:10px; padding:5px 0; border-bottom:1px solid var(--border)">
          <span>${escapeHtml(f.label)} ${f.acroFieldName ? `<code class="muted">(${escapeHtml(f.acroFieldName)})</code>` : ""}</span>
          <strong style="color:var(--text)">${escapeHtml(ev.display)}</strong>
        </div>`;
    }
    html += `</div>`;
  }
  wrap.innerHTML = html;
}

async function generateTestPdf() {
  if (!window.PDFLib) return toast("pdf-lib still loading (requires internet for CDN or local bundle).");
  const idx = Number(document.getElementById("simPdfSelect").value);
  const form = (state.bundle.pdfForms || [])[idx];
  if (!form) return toast("No PDF form selected.");

  const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
  let pdfBytes;

  if (state.uploadedAcroPdfBytes && form.renderMode !== "declarative") {
    // Fill the uploaded official AcroForm PDF!
    const pdfDoc = await PDFDocument.load(state.uploadedAcroPdfBytes);
    const acro = pdfDoc.getForm();
    for (const sec of form.sections || []) {
      for (const f of sec.fields || []) {
        if (!f.acroFieldName) continue;
        const ev = evaluateFieldForSim(f);
        try {
          if (f.acroFieldType === "checkbox") {
            const cb = acro.getCheckBox(f.acroFieldName);
            ev.checked ? cb.check() : cb.uncheck();
          } else {
            acro.getTextField(f.acroFieldName).setText(ev.display);
          }
        } catch (_) {}
      }
    }
    pdfBytes = await pdfDoc.save();
  } else {
    // Render declarative MMI court-formatted PDF
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    let page = pdfDoc.addPage([595, 842]);
    let y = 790;
    page.drawText(form.formName || form.formId, { x: 48, y, size: 15, font: bold, color: rgb(0.1, 0.1, 0.18) });
    y -= 20;
    page.drawText(`Jurisdiction: ${form.jurisdiction || "AU"}  |  MYO Studio Test Render`, { x: 48, y, size: 9, font, color: rgb(0.4, 0.4, 0.4) });
    y -= 28;
    for (const sec of form.sections || []) {
      if (y < 90) { page = pdfDoc.addPage([595, 842]); y = 790; }
      page.drawText(`Section ${sec.sectionNumber}: ${sec.title}`, { x: 48, y, size: 12, font: bold, color: rgb(0.16, 0.61, 0.56) });
      y -= 18;
      for (const f of sec.fields || []) {
        if (y < 70) { page = pdfDoc.addPage([595, 842]); y = 790; }
        const ev = evaluateFieldForSim(f);
        page.drawText(`${f.label}:`, { x: 54, y, size: 10, font: bold, color: rgb(0.12, 0.12, 0.16) });
        y -= 14;
        page.drawText(ev.display.slice(0, 95), { x: 54, y, size: 10, font, color: rgb(0.2, 0.2, 0.25) });
        y -= 20;
      }
      y -= 8;
    }
    pdfBytes = await pdfDoc.save();
  }

  const blob = new Blob([pdfBytes], { type: "application/pdf" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${form.formId || "myo-form"}-test.pdf`;
  a.click();
  toast("Downloaded test PDF!");
}

// --- Local Server + Cloud Publish ---
async function refreshLocalTrees() {
  try {
    const res = await fetch("/api/local/trees");
    if (!res.ok) return;
    const data = await res.json();
    const grp = document.getElementById("localTreesGroup");
    grp.innerHTML = "";
    for (const t of data.trees || []) {
      const opt = document.createElement("option");
      opt.value = `local:${t.source}:${t.filename}`;
      opt.textContent = `[${t.source}] ${t.filename} (${t.phases} phases)`;
      grp.appendChild(opt);
    }
  } catch (_) {}
}

async function saveToLocalRepo(target) {
  const v = validateBundle(state.bundle);
  if (!v.valid) return toast(`Fix ${v.errors.length} validation error(s) before saving.`);
  try {
    const res = await fetch("/api/local/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target, bundle: state.bundle }),
    });
    const out = await res.json();
    if (!res.ok) throw new Error(out.error || "Save failed");
    toast(`Saved to ${out.path}`);
    document.getElementById("cloudLog").textContent = `Saved locally: ${out.path}`;
    refreshLocalTrees();
  } catch (e) {
    toast(`Local save requires running via start-studio.ps1 (${e.message})`);
  }
}

async function callCloudApi(path, method = "GET", body = null) {
  const base = document.getElementById("cloudApiUrl").value.trim().replace(/\/+$/, "");
  if (!base) return toast("Enter your Firebase myoApi URL first.");
  const key = document.getElementById("cloudStudioKey").value.trim();
  const headers = { "Content-Type": "application/json" };
  if (key) headers["X-MMI-Studio-Key"] = key;
  const log = document.getElementById("cloudLog");
  log.textContent = `${method} ${base}${path} ...`;
  try {
    const res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const txt = await res.text();
    log.textContent = `HTTP ${res.status}\n${txt}`;
    toast(res.ok ? "Cloud request succeeded!" : `Cloud error (${res.status})`);
  } catch (e) {
    log.textContent = `Network error: ${e.message}`;
    toast("Cloud request failed");
  }
}

// --- Navigation & Event Wiring ---
function switchTab(tabName) {
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
  if (tabName === "flowchart") renderFlowchartAndValidation();
  if (tabName === "simulator") resetSimulator();
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.onclick = () => switchTab(btn.dataset.tab);
});

// Meta bar bindings
["metaId", "metaName", "metaProduct", "metaCategory", "metaJurisdiction", "metaLocale", "metaStatus"].forEach((elId) => {
  document.getElementById(elId).onchange = () => {
    ensureMeta();
    const m = state.bundle.moduleMeta;
    m.id = document.getElementById("metaId").value.trim();
    m.name = document.getElementById("metaName").value.trim();
    m.product = document.getElementById("metaProduct").value;
    m.category = document.getElementById("metaCategory").value.trim();
    m.jurisdiction = document.getElementById("metaJurisdiction").value.trim();
    m.locale = document.getElementById("metaLocale").value;
    m.status = document.getElementById("metaStatus").value;
    state.bundle.locale = m.locale;
    renderValidationPill();
  };
});

document.getElementById("phaseIdInput").onchange = (e) => {
  const newId = e.target.value.trim();
  const oldId = state.activePhaseId;
  if (!newId || newId === oldId || state.bundle.phases[newId]) return renderActivePhase();
  const rebuilt = {};
  for (const [k, v] of Object.entries(state.bundle.phases)) {
    rebuilt[k === oldId ? newId : k] = v;
  }
  state.bundle.phases = rebuilt;
  state.activePhaseId = newId;
  renderAll();
};
document.getElementById("phaseNameInput").oninput = (e) => {
  if (state.bundle.phases[state.activePhaseId]) {
    state.bundle.phases[state.activePhaseId].name = e.target.value;
    renderPhaseList();
  }
};
document.getElementById("phaseCheckpointInput").onchange = (e) => {
  if (state.bundle.phases[state.activePhaseId]) {
    state.bundle.phases[state.activePhaseId].checkpoint = e.target.checked;
    renderPhaseList();
  }
};

document.getElementById("addPhaseBtn").onclick = () => {
  const id = `phase_${Object.keys(state.bundle.phases).length + 1}`;
  state.bundle.phases[id] = { name: "New Phase", checkpoint: false, questions: {} };
  state.activePhaseId = id;
  renderAll();
};
document.getElementById("addBranchBtn").onclick = () => {
  const suffix = prompt("Short code for new Abuse Module branch (e.g. elder, cyber, tech):", "custom");
  if (!suffix) return;
  const clean = suffix.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  const id = `phase_3_${clean}`;
  const qId = `Q3.${clean.toUpperCase()}.1`;
  state.bundle.phases[id] = {
    name: `Abuse Module: ${suffix}`,
    checkpoint: false,
    questions: {
      [qId]: {
        text: `Tell me more about the ${suffix} behaviour:`,
        responseType: "voice",
        next: "phase_3_end",
      },
    },
  };
  state.activePhaseId = id;
  renderAll();
  toast(`Created Abuse Branch "${id}" — wire it to a multi_select option!`);
};
document.getElementById("deletePhaseBtn").onclick = () => {
  if (Object.keys(state.bundle.phases).length <= 1) return toast("Must keep at least one phase.");
  delete state.bundle.phases[state.activePhaseId];
  state.activePhaseId = Object.keys(state.bundle.phases)[0];
  renderAll();
};
document.getElementById("addQuestionBtn").onclick = () => {
  const phase = state.bundle.phases[state.activePhaseId];
  if (!phase) return;
  phase.questions = phase.questions || {};
  const qId = `Q${Object.keys(state.bundle.phases).indexOf(state.activePhaseId) + 1}.${Object.keys(phase.questions).length + 1}`;
  phase.questions[qId] = { text: "New question prompt...", responseType: "text" };
  renderAll();
};

document.getElementById("addPdfFormBtn").onclick = () => {
  ensureMeta();
  state.bundle.pdfForms.push({
    formId: `custom-form-${state.bundle.pdfForms.length + 1}`,
    formName: "New Mapped PDF Form",
    jurisdiction: state.bundle.moduleMeta.jurisdiction || "AU",
    renderMode: "both",
    sections: [{ sectionNumber: "1", title: "Incident Details", fields: [] }],
  });
  state.activePdfFormIdx = state.bundle.pdfForms.length - 1;
  renderAll();
};

document.getElementById("uploadAcroPdfInput").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (!window.PDFLib) return toast("pdf-lib not loaded yet.");
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const pdfDoc = await window.PDFLib.PDFDocument.load(bytes);
    const form = pdfDoc.getForm();
    const fields = form.getFields().map((f) => {
      const ctor = f.constructor.name;
      const type = ctor.includes("CheckBox") ? "checkbox" : ctor.includes("Radio") ? "radio" : "text";
      return { name: f.getName(), type };
    });
    state.uploadedAcroPdfBytes = bytes;
    state.uploadedAcroFields = fields;
    document.getElementById("acroPdfStatus").textContent = `Loaded "${file.name}" — detected ${fields.length} AcroForm field(s). Click any chip below to bind it:`;
    renderPdfTab();
    toast(`Inspected ${fields.length} AcroForm field(s) from ${file.name}`);
  } catch (err) {
    toast(`Could not parse PDF AcroForm: ${err.message}`);
  }
};

document.getElementById("loaderSelect").onchange = async (e) => {
  const val = e.target.value;
  if (!val) return;
  if (val.startsWith("tpl:")) {
    state.bundle = structuredClone(TEMPLATES[val.slice(4)]);
    state.activePhaseId = Object.keys(state.bundle.phases)[0];
    state.activePdfFormIdx = 0;
    renderAll();
    toast("Loaded starter template!");
  } else if (val.startsWith("local:")) {
    const [, src, fname] = val.split(":");
    const res = await fetch(`/api/local/trees/${src}/${fname}`);
    if (res.ok) {
      const data = await res.json();
      state.bundle = data.bundle;
      state.activePhaseId = Object.keys(state.bundle.phases)[0];
      state.activePdfFormIdx = 0;
      renderAll();
      toast(`Loaded ${fname} from repo!`);
    }
  }
  e.target.value = "";
};

document.getElementById("importJsonInput").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    state.bundle = JSON.parse(await file.text());
    state.activePhaseId = Object.keys(state.bundle.phases || {})[0] || "";
    state.activePdfFormIdx = 0;
    renderAll();
    toast(`Imported ${file.name}`);
  } catch (err) {
    toast(`Invalid JSON: ${err.message}`);
  }
};

document.getElementById("exportJsonBtn").onclick = () => {
  const blob = new Blob([JSON.stringify(state.bundle, null, 2) + "\n"], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${state.bundle.moduleMeta?.id || "myo-module"}.json`;
  a.click();
  toast("Exported Question Tree + PDF Mapping JSON!");
};

document.getElementById("revalidateBtn").onclick = renderFlowchartAndValidation;
document.getElementById("simResetBtn").onclick = resetSimulator;
document.getElementById("simYouthToggle").onchange = renderSimulator;
document.getElementById("simPdfSelect").onchange = renderSimPdfPreview;
document.getElementById("generateTestPdfBtn").onclick = generateTestPdf;
document.getElementById("saveLocalMyoBtn").onclick = () => saveToLocalRepo("myo");
document.getElementById("saveLocalBundledBtn").onclick = () => saveToLocalRepo("bundled");
document.getElementById("cloudListBtn").onclick = () => callCloudApi("/modules", "GET");
document.getElementById("cloudSaveDraftBtn").onclick = () => callCloudApi("/modules", "POST", state.bundle);
document.getElementById("cloudPublishBtn").onclick = () =>
  callCloudApi(`/modules/${encodeURIComponent(state.bundle.moduleMeta?.id || "")}/publish`, "POST");

const regionPresetEl = document.getElementById("cloudRegionPreset");
if (regionPresetEl) {
  regionPresetEl.onchange = () => {
    document.getElementById("cloudApiUrl").value = regionPresetEl.value;
    toast("Switched MYO target to " + regionPresetEl.options[regionPresetEl.selectedIndex].text);
  };
}

const genVoiceBtn = document.getElementById("generateAllVoiceBtn");
if (genVoiceBtn) {
  genVoiceBtn.onclick = async () => {
    const logEl = document.getElementById("cloudLog");
    const locale = state.bundle.locale || "en-AU";
    const items = [];
    for (const phase of Object.values(state.bundle.phases || {})) {
      for (const [qId, q] of Object.entries(phase.questions || {})) {
        if (q.text && q.voiceFile) {
          items.push({ qId, text: q.text, voiceFile: q.voiceFile });
        }
      }
    }
    if (!items.length) {
      toast("No questions with voiceFile configured.");
      return;
    }
    logEl.textContent = `Generating ${items.length} ElevenLabs Therapist prompts (${locale})...\n`;
    let ok = 0;
    for (const item of items) {
      try {
        const resp = await fetch("/api/local/generate-voice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: item.text, voiceFile: item.voiceFile, locale }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          logEl.textContent += `ERR ${item.qId}: ${data.error}\n`;
          break;
        }
        ok++;
        logEl.textContent += `OK  ${item.qId} -> ${data.path} (${data.bytes} bytes)\n`;
      } catch (e) {
        logEl.textContent += `ERR ${item.qId}: ${e.message}\n`;
        break;
      }
    }
    toast(`Generated ${ok}/${items.length} ElevenLabs prompts.`);
  };
}

// Init
document.getElementById("cloudApiUrl").value =
  "https://australia-southeast1-dcf-mmi-au.cloudfunctions.net/myoApi";
refreshLocalTrees();
renderAll();
