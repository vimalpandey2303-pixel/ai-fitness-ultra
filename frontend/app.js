"use strict";

const state = {
  profiles: [],
  activeProfile: null,
  previewPlan: null,
  checkins: [],
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatRichText(text) {
  return esc(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

function readFormPayload() {
  const form = $("#assessment-form");
  const fd = new FormData(form);
  return {
    name: String(fd.get("name") || "Athlete").trim(),
    age: Number(fd.get("age")),
    sex: String(fd.get("sex")),
    height_cm: Number(fd.get("height_cm")),
    weight_kg: Number(fd.get("weight_kg")),
    target_weight_kg: Number(fd.get("target_weight_kg")),
    activity_level: String(fd.get("activity_level")),
    goal: String(fd.get("goal")),
    diet_type: String(fd.get("diet_type")),
    experience_level: String(fd.get("experience_level")),
    equipment: String(fd.get("equipment")),
    bmi_standard: String(fd.get("bmi_standard")),
  };
}

function populateFormFromProfile(p) {
  $("#input-name").value = p.name;
  $("#input-age").value = p.age;
  $("#input-sex").value = p.sex;
  $("#input-height").value = p.height_cm;
  $("#input-weight").value = p.weight_kg;
  $("#input-target-weight").value = p.target_weight_kg;
  $("#input-standard").value = p.bmi_standard || "asian_pacific";
  $("#input-activity").value = p.activity_level;
  $("#input-diet").value = p.diet_type;
  $("#input-experience").value = p.experience_level;
  $("#input-equipment").value = p.equipment;
  const radio = $(`input[name="goal"][value="${p.goal}"]`);
  if (radio) radio.checked = true;
}

function switchTab(tabName) {
  $$(".nav-link").forEach((b) => b.classList.toggle("is-active", b.dataset.tab === tabName));
  $$(".tab-panel").forEach((panel) => {
    panel.classList.toggle("is-active", panel.id === `tab-${tabName}`);
  });
}

async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      msg = body.detail || msg;
    } catch (_) {}
    throw new Error(msg);
  }
  return res.json();
}

function renderSnapshot(plan, labelText) {
  const m = plan.metrics;
  const t = plan.targets;
  $("#snapshot-subtitle").textContent = labelText || "Calculated from your current inputs.";
  $("#snap-bmi").textContent = m.bmi.toFixed(1);

  const tag = $("#snap-category");
  tag.textContent = m.bmi_category;
  tag.className = `status-tag tone-${m.bmi_tone}`;

  // Map BMI 14..38 -> -90deg..+90deg on semicircle needle
  const clamped = Math.max(14, Math.min(38, m.bmi));
  const deg = -90 + ((clamped - 14) / (38 - 14)) * 180;
  $("#gauge-needle").style.transform = `rotate(${deg.toFixed(1)}deg)`;

  $("#snap-range").textContent = `${m.healthy_weight_min_kg} – ${m.healthy_weight_max_kg} kg`;
  $("#snap-bf").textContent = `${m.estimated_body_fat_pct}%`;
  $("#snap-energy").textContent = `${m.bmr} / ${m.tdee} kcal`;
  $("#snap-target-kcal").textContent = `${t.calories} kcal`;
  $("#snap-timeline").textContent =
    t.estimated_weeks > 0 ? `~${t.estimated_weeks} wks (${t.weight_delta_kg > 0 ? "+" : ""}${t.weight_delta_kg} kg)` : "Maintenance";
  $("#snap-habits").textContent = `${t.water_liters} L · ${t.steps_target.toLocaleString()} steps`;

  const pKcal = t.protein_g * 4;
  const cKcal = t.carbs_g * 4;
  const fKcal = t.fat_g * 9;
  const total = Math.max(1, pKcal + cKcal + fKcal);
  $("#bar-protein").style.width = `${Math.round((pKcal / total) * 100)}%`;
  $("#bar-carbs").style.width = `${Math.round((cKcal / total) * 100)}%`;
  $("#bar-fat").style.width = `${Math.round((fKcal / total) * 100)}%`;
  $("#snap-macro-text").textContent = `${t.protein_g}g P · ${t.carbs_g}g C · ${t.fat_g}g F`;
}

function renderPlan(plan, name) {
  const t = plan.targets;
  $("#plan-heading").textContent = name ? `${name}'s Blueprint` : "Personalized Blueprint";
  $("#plan-focus-copy").textContent = `${t.goal_label} — ${t.goal_focus}`;
  $("#plan-kcal").textContent = `${t.calories} kcal`;
  $("#plan-delta").textContent = t.calorie_delta === 0 ? "At maintenance" : `${t.calorie_delta > 0 ? "+" : ""}${t.calorie_delta} kcal vs TDEE`;
  $("#plan-protein").textContent = `${t.protein_g} g`;
  $("#plan-water").textContent = `${t.water_liters} L`;
  $("#plan-fiber").textContent = `${t.fiber_g} g fiber target`;
  $("#plan-steps").textContent = `${t.steps_target.toLocaleString()}`;

  $("#meal-list").innerHTML = plan.meal_plan
    .map(
      (meal) => `
      <article class="row-item">
        <div class="row-top">
          <span class="slot-label">${esc(meal.slot)}</span>
          <span class="mono-num">${meal.calories} kcal</span>
        </div>
        <p class="row-title">${esc(meal.name)}</p>
        <p class="row-meta">${meal.protein_g}g P · ${meal.carbs_g}g C · ${meal.fat_g}g F</p>
        <p class="alt-line">Swap options: ${meal.alternatives.map(esc).join(" · ")}</p>
      </article>`
    )
    .join("");

  $("#coping-list").innerHTML = plan.coping_techniques
    .map(
      (tip) => `
      <article class="row-item">
        <div class="row-top">
          <span class="slot-label">${esc(tip.trigger)}</span>
        </div>
        <p class="row-title">${esc(tip.title)}</p>
        <p class="row-meta">${esc(tip.action)}</p>
      </article>`
    )
    .join("");

  $("#workout-grid").innerHTML = plan.workout_plan
    .map(
      (day) => `
      <article class="day-block">
        <div class="day-head">
          <span class="day-name">${esc(day.day)}</span>
          <span class="day-dur">${day.duration_min ? day.duration_min + " min" : "Recovery"}</span>
        </div>
        <h3 class="day-title">${esc(day.title)}</h3>
        <ul class="ex-list">
          ${day.exercises
            .map(
              (ex) => `<li><span>${esc(ex.name)}</span><span class="ex-spec">${ex.sets}×${esc(ex.reps)}</span></li>`
            )
            .join("")}
        </ul>
      </article>`
    )
    .join("");
}

function renderTrendChart(checkins, targetWeight) {
  const wrap = $("#trend-chart-wrap");
  if (!checkins.length) {
    wrap.innerHTML = `<p style="text-align:center;color:#72807B;padding:2rem 0;margin:0;">Log your first check-in to plot progress.</p>`;
    return;
  }

  const w = 600;
  const h = 190;
  const pad = { top: 20, right: 24, bottom: 30, left: 46 };
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;

  const weights = checkins.map((c) => c.weight_kg);
  const allVals = targetWeight ? [...weights, targetWeight] : weights;
  const minV = Math.floor(Math.min(...allVals) - 1.5);
  const maxV = Math.ceil(Math.max(...allVals) + 1.5);
  const span = Math.max(2, maxV - minV);

  const xOf = (idx) =>
    checkins.length === 1 ? pad.left + innerW / 2 : pad.left + (idx / (checkins.length - 1)) * innerW;
  const yOf = (val) => pad.top + ((maxV - val) / span) * innerH;

  const pts = checkins.map((c, i) => `${xOf(i).toFixed(1)},${yOf(c.weight_kg).toFixed(1)}`).join(" ");
  const targetLine = targetWeight
    ? `<line x1="${pad.left}" y1="${yOf(targetWeight).toFixed(1)}" x2="${w - pad.right}" y2="${yOf(targetWeight).toFixed(1)}" stroke="#C25E3E" stroke-dasharray="5 4" stroke-width="1.5"/>
       <text x="${w - pad.right}" y="${yOf(targetWeight) - 6}" text-anchor="end" font-size="11" fill="#C25E3E">Goal ${targetWeight} kg</text>`
    : "";

  const dots = checkins
    .map(
      (c, i) =>
        `<circle cx="${xOf(i).toFixed(1)}" cy="${yOf(c.weight_kg).toFixed(1)}" r="4.5" fill="#1E6B52" stroke="#fff" stroke-width="1.5">
           <title>${esc(c.log_date)}: ${c.weight_kg} kg (BMI ${c.bmi})</title>
         </circle>`
    )
    .join("");

  wrap.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Weight trajectory chart">
      <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${h - pad.bottom}" stroke="#D7D3CA"/>
      <line x1="${pad.left}" y1="${h - pad.bottom}" x2="${w - pad.right}" y2="${h - pad.bottom}" stroke="#D7D3CA"/>
      <text x="${pad.left - 8}" y="${pad.top + 4}" text-anchor="end" font-size="11" fill="#72807B">${maxV}</text>
      <text x="${pad.left - 8}" y="${h - pad.bottom + 4}" text-anchor="end" font-size="11" fill="#72807B">${minV}</text>
      ${targetLine}
      ${checkins.length > 1 ? `<polyline points="${pts}" fill="none" stroke="#1E6B52" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` : ""}
      ${dots}
      <text x="${pad.left}" y="${h - 8}" font-size="10.5" fill="#72807B">${esc(checkins[0].log_date)}</text>
      <text x="${w - pad.right}" y="${h - 8}" text-anchor="end" font-size="10.5" fill="#72807B">${esc(checkins[checkins.length - 1].log_date)}</text>
    </svg>`;
}

function renderTracker() {
  const hasProfile = Boolean(state.activeProfile);
  $("#tracker-empty").classList.toggle("hidden", hasProfile);
  $("#tracker-content").classList.toggle("hidden", !hasProfile);
  $("#btn-delete-profile").classList.toggle("hidden", !hasProfile);
  if (!hasProfile) return;

  const list = state.checkins;
  const first = list[0];
  const last = list[list.length - 1];
  if (first && last) {
    const diff = (last.weight_kg - first.weight_kg).toFixed(1);
    $("#trend-summary").textContent = `${list.length} log(s) · Change: ${Number(diff) > 0 ? "+" : ""}${diff} kg since ${first.log_date}`;
    $("#ci-weight").value = last.weight_kg;
  }

  renderTrendChart(list, state.activeProfile.target_weight_kg);

  $("#checkins-tbody").innerHTML = list
    .slice()
    .reverse()
    .map(
      (c) => `
      <tr>
        <td class="mono-num">${esc(c.log_date)}</td>
        <td class="mono-num">${c.weight_kg} kg</td>
        <td class="mono-num">${c.bmi}</td>
        <td class="mono-num">${c.water_liters} L</td>
        <td class="mono-num">${c.sleep_hours} h</td>
        <td>${c.workout_done ? "Done" : "Rest"}</td>
        <td><button class="btn-del-mini" data-del-ci="${c.id}" title="Delete check-in" type="button">✕</button></td>
      </tr>`
    )
    .join("");
}

function renderCoachMessages(messages) {
  const thread = $("#coach-thread");
  if (!state.activeProfile) {
    thread.innerHTML = `<div class="msg msg-coach">Save a health profile on the <strong>Assessment</strong> tab first so I can personalize answers to your BMI, macros, and progress logs.</div>`;
    return;
  }
  if (!messages.length) {
    thread.innerHTML = `<div class="msg msg-coach">Hi <strong>${esc(state.activeProfile.name)}</strong>! I have your live BMI (${state.activeProfile.plan.metrics.bmi}) and daily target (${state.activeProfile.plan.targets.calories} kcal). Ask me about plateaus, macros, hydration, cravings, or workouts.</div>`;
    return;
  }
  thread.innerHTML = messages
    .map((m) => `<div class="msg ${m.role === "user" ? "msg-user" : "msg-coach"}">${formatRichText(m.content)}</div>`)
    .join("");
  thread.scrollTop = thread.scrollHeight;
}

function refreshProfileSelector() {
  const sel = $("#profile-selector");
  const options = ['<option value="">New Profile</option>'].concat(
    state.profiles.map((p) => `<option value="${p.id}">${esc(p.name)} (BMI ${p.plan.metrics.bmi})</option>`)
  );
  sel.innerHTML = options.join("");
  sel.value = state.activeProfile ? String(state.activeProfile.id) : "";
}

async function loadProfiles() {
  state.profiles = await apiJson("/api/profiles");
  if (!state.activeProfile && state.profiles.length > 0) {
    await selectProfile(state.profiles[0].id);
  } else {
    refreshProfileSelector();
    renderTracker();
    renderCoachMessages([]);
  }
}

async function selectProfile(profileId) {
  if (!profileId) {
    state.activeProfile = null;
    state.checkins = [];
    refreshProfileSelector();
    renderTracker();
    renderCoachMessages([]);
    await previewCurrentForm();
    return;
  }
  const p = await apiJson(`/api/profiles/${profileId}`);
  state.activeProfile = p;
  populateFormFromProfile(p);
  renderSnapshot(p.plan, `Saved profile: ${p.name}`);
  renderPlan(p.plan, p.name);
  state.checkins = await apiJson(`/api/profiles/${p.id}/checkins`);
  const messages = await apiJson(`/api/profiles/${p.id}/coach`);
  refreshProfileSelector();
  renderTracker();
  renderCoachMessages(messages);
}

async function previewCurrentForm() {
  try {
    const payload = readFormPayload();
    const plan = await apiJson("/api/preview-plan", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    state.previewPlan = plan;
    renderSnapshot(plan, "Live preview (not yet saved).");
    renderPlan(plan, payload.name);
    $("#form-feedback").textContent = "";
    $("#form-feedback").classList.remove("is-error");
  } catch (err) {
    $("#form-feedback").textContent = err.message;
    $("#form-feedback").classList.add("is-error");
  }
}

function bindEvents() {
  $$(".nav-link").forEach((btn) =>
    btn.addEventListener("click", () => switchTab(btn.dataset.tab))
  );

  $("#profile-selector").addEventListener("change", (e) => {
    selectProfile(e.target.value ? Number(e.target.value) : null);
  });

  $("#btn-preview-only").addEventListener("click", previewCurrentForm);

  $("#assessment-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fb = $("#form-feedback");
    try {
      const payload = readFormPayload();
      const saved = await apiJson("/api/profiles", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      state.profiles = await apiJson("/api/profiles");
      await selectProfile(saved.id);
      fb.textContent = `Saved profile for ${saved.name}. Switching to your plan.`;
      fb.classList.remove("is-error");
      setTimeout(() => switchTab("plan"), 400);
    } catch (err) {
      fb.textContent = err.message;
      fb.classList.add("is-error");
    }
  });

  $("#btn-print-plan").addEventListener("click", () => window.print());

  $("#checkin-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.activeProfile) return;
    const fb = $("#ci-feedback");
    try {
      await apiJson(`/api/profiles/${state.activeProfile.id}/checkins`, {
        method: "POST",
        body: JSON.stringify({
          log_date: $("#ci-date").value,
          weight_kg: Number($("#ci-weight").value),
          water_liters: Number($("#ci-water").value),
          sleep_hours: Number($("#ci-sleep").value),
          energy_score: Number($("#ci-energy").value),
          calories_consumed: $("#ci-calories").value ? Number($("#ci-calories").value) : null,
          workout_done: $("#ci-workout").checked,
          notes: $("#ci-notes").value,
        }),
      });
      state.checkins = await apiJson(`/api/profiles/${state.activeProfile.id}/checkins`);
      $("#ci-notes").value = "";
      fb.textContent = "Check-in saved.";
      fb.classList.remove("is-error");
      renderTracker();
    } catch (err) {
      fb.textContent = err.message;
      fb.classList.add("is-error");
    }
  });

  $("#checkins-tbody").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-del-ci]");
    if (!btn || !state.activeProfile) return;
    await apiJson(`/api/checkins/${btn.dataset.delCi}`, { method: "DELETE" });
    state.checkins = await apiJson(`/api/profiles/${state.activeProfile.id}/checkins`);
    renderTracker();
  });

  $("#btn-delete-profile").addEventListener("click", async () => {
    if (!state.activeProfile) return;
    await apiJson(`/api/profiles/${state.activeProfile.id}`, { method: "DELETE" });
    state.activeProfile = null;
    await loadProfiles();
    switchTab("assessment");
  });

  $$(".prompt-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      $("#coach-input").value = chip.dataset.q;
      if (state.activeProfile) $("#coach-form").requestSubmit();
    });
  });

  $("#coach-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.activeProfile) return;
    const input = $("#coach-input");
    const q = input.value.trim();
    if (!q) return;
    input.value = "";
    const data = await apiJson(`/api/profiles/${state.activeProfile.id}/coach`, {
      method: "POST",
      body: JSON.stringify({ question: q }),
    });
    renderCoachMessages(data.messages);
  });
}

async function init() {
  $("#ci-date").value = new Date().toISOString().slice(0, 10);
  bindEvents();
  await loadProfiles();
  if (!state.activeProfile) {
    await previewCurrentForm();
  }
}

init();
