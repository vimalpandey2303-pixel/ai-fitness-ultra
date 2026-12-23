"use strict";

const STORE_KEY = "ai_fitness_ultra_v3";
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const todayIso = () => new Date().toISOString().slice(0, 10);

function defaultStore() {
  return {
    unit: "metric",
    activeProfileId: null,
    profiles: [],
    selectedDayIdx: 0,
    mealSwaps: {},   // { [slot]: optionIndex }
    eatenMeals: {},  // { [date]: { [slot]: true } }
    customFoods: {}, // { [date]: [{ id, name, kcal, p, c, f }] }
    setLogs: {},     // { [dayIdx]: { [exIdx]: boolean[] } }
    loadLogs: {},    // { [dayIdx]: { [exIdx]: string } }
  };
}

let store = loadStore();
let currentPlan = null;
let timerState = { total: 90, left: 90, id: null };

function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return { ...defaultStore(), ...JSON.parse(raw) };
  } catch (_) {}
  return defaultStore();
}

function saveStore() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch (_) {}
}

function activeProfile() {
  return store.profiles.find((p) => p.id === store.activeProfileId) || null;
}

function ensureStarterProfile() {
  if (store.profiles.length > 0) return;
  const input = {
    name: "Vimal",
    age: 20,
    sex: "male",
    height_cm: 175,
    weight_kg: 76,
    target_weight_kg: 70,
    waist_cm: 84,
    neck_cm: 38,
    hip_cm: null,
    activity_level: "moderate",
    goal: "fat_loss",
    macro_profile: "balanced",
    diet_type: "veg",
    experience_level: "intermediate",
    equipment: "gym",
    bmi_standard: "asian_pacific",
  };
  const plan = window.FitnessEngine.buildPlan(input);
  const id = "p_" + Date.now();
  const baseDate = new Date();
  const d1 = new Date(baseDate.getTime() - 14 * 86400000).toISOString().slice(0, 10);
  const d2 = new Date(baseDate.getTime() - 7 * 86400000).toISOString().slice(0, 10);
  const d3 = todayIso();

  store.profiles.push({
    ...input,
    id,
    plan,
    checkins: [
      { id: "c1", log_date: d1, weight_kg: 77.2, bmi: window.FitnessEngine.calculateBmi(77.2, 175), waist_cm: 85.5, water_liters: 2.5, sleep_hours: 7.0, energy_score: 3, workout_done: true, notes: "Week 1 baseline" },
      { id: "c2", log_date: d2, weight_kg: 76.6, bmi: window.FitnessEngine.calculateBmi(76.6, 175), waist_cm: 84.8, water_liters: 2.9, sleep_hours: 7.5, energy_score: 4, workout_done: true, notes: "Solid upper push session" },
      { id: "c3", log_date: d3, weight_kg: 76.0, bmi: window.FitnessEngine.calculateBmi(76.0, 175), waist_cm: 84.0, water_liters: 3.1, sleep_hours: 8.0, energy_score: 5, workout_done: true, notes: "Bench 72.5kg x 10" },
    ],
    coachMessages: [
      { role: "coach", text: "TELEMETRY READY. Adjust any biometric above for live recalculation, track meals in 02 MEALS, or run your rest timer inside 03 TRAIN." },
    ],
  });
  store.activeProfileId = id;
  saveStore();
}

function readFormInput() {
  const isImp = store.unit === "imperial";
  const rawH = Number($("#f-height").value) || 175;
  const rawW = Number($("#f-weight").value) || 76;
  const rawT = Number($("#f-target").value) || 70;
  return {
    name: ($("#f-name").value || "Athlete").trim(),
    age: Number($("#f-age").value) || 20,
    sex: $("#f-sex").value,
    height_cm: isImp ? Math.round(rawH * 2.54 * 10) / 10 : rawH,
    weight_kg: isImp ? Math.round(rawW * 0.453592 * 10) / 10 : rawW,
    target_weight_kg: isImp ? Math.round(rawT * 0.453592 * 10) / 10 : rawT,
    waist_cm: $("#f-waist").value ? Number($("#f-waist").value) : null,
    neck_cm: $("#f-neck").value ? Number($("#f-neck").value) : null,
    hip_cm: $("#f-hip").value ? Number($("#f-hip").value) : null,
    bmi_standard: $("#f-standard").value,
    activity_level: $("#f-activity").value,
    goal: $('input[name="goal"]:checked')?.value || "fat_loss",
    macro_profile: $('input[name="macro_profile"]:checked')?.value || "balanced",
    diet_type: $("#f-diet").value,
    experience_level: $("#f-exp").value,
    equipment: $("#f-eq").value,
  };
}

function writeFormFromProfile(p) {
  const isImp = store.unit === "imperial";
  $("#f-name").value = p.name;
  $("#f-age").value = p.age;
  $("#f-sex").value = p.sex;
  $("#f-height").value = isImp ? (p.height_cm / 2.54).toFixed(1) : p.height_cm;
  $("#f-weight").value = isImp ? (p.weight_kg / 0.453592).toFixed(1) : p.weight_kg;
  $("#f-target").value = isImp ? (p.target_weight_kg / 0.453592).toFixed(1) : p.target_weight_kg;
  $("#f-waist").value = p.waist_cm || "";
  $("#f-neck").value = p.neck_cm || "";
  $("#f-hip").value = p.hip_cm || "";
  $("#f-standard").value = p.bmi_standard;
  $("#f-activity").value = p.activity_level;
  $("#f-diet").value = p.diet_type;
  $("#f-exp").value = p.experience_level;
  $("#f-eq").value = p.equipment;
  const g = $(`input[name="goal"][value="${p.goal}"]`);
  if (g) g.checked = true;
  const m = $(`input[name="macro_profile"][value="${p.macro_profile || "balanced"}"]`);
  if (m) m.checked = true;
}

function renderUnitLabels() {
  const isImp = store.unit === "imperial";
  $("#unit-metric").classList.toggle("is-active", !isImp);
  $("#unit-imperial").classList.toggle("is-active", isImp);
  $("#lbl-height").textContent = isImp ? "Height (inches)" : "Height (cm)";
  $("#lbl-weight").textContent = isImp ? "Weight (lbs)" : "Weight (kg)";
  $("#lbl-target").textContent = isImp ? "Target (lbs)" : "Target (kg)";
}

function renderTelemetry(plan) {
  const { metrics: m, targets: t } = plan;
  $("#live-ticker").textContent = `${t.calories} KCAL · ${t.protein_g}P / ${t.carbs_g}C / ${t.fat_g}F`;
  $("#kpi-bmi").textContent = m.bmi.toFixed(1);
  const tag = $("#kpi-bmi-tag");
  tag.textContent = m.bmi_category;
  tag.className = `t-code code-${m.bmi_code}`;
  $("#kpi-bmi-range").textContent = `Ideal ${m.healthy_min_kg}–${m.healthy_max_kg} kg`;

  $("#kpi-bf").textContent = `${m.body_fat_pct}%`;
  $("#kpi-bf-method").textContent = m.body_fat_method;
  $("#kpi-whtr").textContent = m.whtr ? `WHtR ${m.whtr.ratio} (${m.whtr.label})` : "WHtR: enter waist cm";

  $("#kpi-tdee").textContent = m.tdee;
  $("#kpi-bmr").textContent = `BMR ${m.bmr} kcal`;
  $("#kpi-target").textContent = t.calories;
  $("#kpi-delta").textContent = t.calorie_delta === 0 ? "Maintenance" : `${t.calorie_delta > 0 ? "+" : ""}${t.calorie_delta} vs TDEE`;
  $("#kpi-weeks").textContent = t.estimated_weeks || "—";
  $("#kpi-macros-mini").textContent = `${t.protein_g}P · ${t.carbs_g}C · ${t.fat_g}F`;

  // Horizontal BMI bar pin (15..38)
  const pct = Math.max(0, Math.min(100, ((m.bmi - 15) / (38 - 15)) * 100));
  $("#bmi-pin").style.left = `${pct.toFixed(1)}%`;
  $("#scale-std-label").textContent = m.bmi_standard === "global" ? "WHO GLOBAL SCALE" : "WHO ASIAN-PACIFIC SCALE";
  $("#cut-mid").style.display = m.bmi_standard === "global" ? "none" : "inline";
  $("#bmi-scale-bar").classList.toggle("is-global", m.bmi_standard === "global");

  // Macro bar
  const pk = t.protein_g * 4, ck = t.carbs_g * 4, fk = t.fat_g * 9;
  const tot = Math.max(1, pk + ck + fk);
  const pp = Math.round((pk / tot) * 100);
  const cp = Math.round((ck / tot) * 100);
  const fp = Math.max(5, 100 - pp - cp);
  $("#mbar-p").style.width = `${pp}%`;
  $("#mbar-c").style.width = `${cp}%`;
  $("#mbar-f").style.width = `${fp}%`;
  $("#macro-ratio-text").textContent = `${t.protein_g}g P (${pp}%) · ${t.carbs_g}g C (${cp}%) · ${t.fat_g}g F (${fp}%)`;

  $("#h-water").textContent = `${t.water_liters} L`;
  $("#h-fiber").textContent = `${t.fiber_g} g`;
  $("#h-steps").textContent = t.steps_target.toLocaleString();
  $("#h-pi").textContent = `${m.ponderal_index} kg/m³`;
}

function renderMeals(plan) {
  const date = todayIso();
  const eaten = store.eatenMeals[date] || {};
  const customs = store.customFoods[date] || [];
  let sumK = 0, sumP = 0, sumC = 0, sumF = 0;

  const html = plan.meal_slots
    .map((ms) => {
      const idx = (store.mealSwaps[ms.slot] || 0) % ms.options.length;
      const opt = ms.options[idx];
      const isDone = Boolean(eaten[ms.slot]);
      if (isDone) {
        sumK += opt.kcal;
        sumP += opt.protein_g;
        sumC += opt.carbs_g;
        sumF += opt.fat_g;
      }
      return `
      <div class="meal-row ${isDone ? "is-eaten" : ""}">
        <input class="meal-check" type="checkbox" data-slot="${esc(ms.slot)}" ${isDone ? "checked" : ""} aria-label="Mark ${esc(ms.slot)} eaten" />
        <span class="meal-slot">${esc(ms.slot)}</span>
        <div>
          <div class="meal-name">${esc(opt.name)}</div>
          <div class="meal-note">${esc(opt.note)}</div>
        </div>
        <div class="meal-macros mono">${opt.kcal} kcal · ${opt.protein_g}P / ${opt.carbs_g}C / ${opt.fat_g}F</div>
        <button class="btn btn-outline btn-sm" data-swap="${esc(ms.slot)}" type="button">Swap (${idx + 1}/${ms.options.length})</button>
      </div>`;
    })
    .join("");
  $("#meal-rows").innerHTML = html;

  customs.forEach((c) => { sumK += c.kcal; sumP += c.p; sumC += c.c; sumF += c.f; });
  $("#custom-food-list").innerHTML = customs
    .map(
      (c) => `
      <div class="custom-item mono">
        <span>${esc(c.name)} — ${c.kcal} kcal (${c.p}P / ${c.c}C / ${c.f}F)</span>
        <button class="del-x" data-del-cf="${esc(c.id)}" type="button">✕</button>
      </div>`
    )
    .join("");

  const t = plan.targets;
  const pct = (a, b) => Math.min(100, Math.round((a / Math.max(1, b)) * 100));
  $("#intake-kcal").textContent = `${sumK} / ${t.calories} kcal`;
  $("#intake-p").textContent = `${sumP} / ${t.protein_g} g`;
  $("#intake-c").textContent = `${sumC} / ${t.carbs_g} g`;
  $("#intake-f").textContent = `${sumF} / ${t.fat_g} g`;
  $("#prog-kcal").style.width = `${pct(sumK, t.calories)}%`;
  $("#prog-p").style.width = `${pct(sumP, t.protein_g)}%`;
  $("#prog-c").style.width = `${pct(sumC, t.carbs_g)}%`;
  $("#prog-f").style.width = `${pct(sumF, t.fat_g)}%`;
}

function renderTraining(plan) {
  const dayIdx = Math.min(store.selectedDayIdx, plan.workouts.length - 1);
  $("#day-strip").innerHTML = plan.workouts
    .map(
      (d, i) => `
      <button class="day-btn ${i === dayIdx ? "is-active" : ""}" data-day="${i}" type="button">
        <span class="d-code">${esc(d.day)} · ${d.min ? d.min + "M" : "OFF"}</span>
        <span class="d-lbl">${esc(d.label)}</span>
      </button>`
    )
    .join("");

  const day = plan.workouts[dayIdx];
  $("#session-day-code").textContent = `${day.day} · ${day.min ? day.min + " MIN" : "RECOVERY"}`;
  $("#session-title").textContent = day.label;

  const daySets = store.setLogs[dayIdx] || {};
  const dayLoads = store.loadLogs[dayIdx] || {};
  let totalSets = 0, doneSets = 0;

  $("#exercise-table").innerHTML = day.exercises
    .map((ex, ei) => {
      const checks = daySets[ei] || [];
      totalSets += ex.sets;
      const boxes = Array.from({ length: ex.sets }, (_, si) => {
        const done = Boolean(checks[si]);
        if (done) doneSets += 1;
        return `<button class="set-btn ${done ? "is-done" : ""}" data-ex="${ei}" data-set="${si}" type="button">${si + 1}</button>`;
      }).join("");
      return `
      <div class="ex-row">
        <div>
          <div class="ex-name">${esc(ex.name)}</div>
          <div class="ex-meta mono">${ex.sets} × ${esc(ex.reps)}${ex.restSec ? ` · Rest ${ex.restSec}s` : ""}</div>
        </div>
        <input class="load-input" data-load-ex="${ei}" type="text" placeholder="Load (kg)" value="${esc(dayLoads[ei] || "")}" />
        <button class="btn btn-outline btn-sm" data-start-rest="${ex.restSec || 90}" type="button">Rest ${ex.restSec || 90}s</button>
        <div class="set-boxes">${boxes}</div>
      </div>`;
    })
    .join("");

  $("#session-progress").textContent = `${doneSets} / ${totalSets} SETS`;

  $("#coping-rows").innerHTML = plan.coping
    .map(
      (c) => `
      <article class="coping-item">
        <span class="coping-code mono">${esc(c.code)} · ${esc(c.trigger)}</span>
        <strong>${esc(c.title)}</strong>
        <p>${esc(c.action)}</p>
      </article>`
    )
    .join("");
}

function renderChart(checkins, targetKg) {
  const box = $("#chart-box");
  if (!checkins.length) {
    box.innerHTML = `<p class="mono" style="text-align:center;color:#6C6C68;padding:3rem 0;margin:0;">NO ENTRIES LOGGED YET</p>`;
    return;
  }
  const w = 700, h = 200, pad = { t: 22, r: 24, b: 30, l: 44 };
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const vals = checkins.map((c) => c.weight_kg);
  const all = targetKg ? [...vals, targetKg] : vals;
  const minV = Math.floor(Math.min(...all) - 1.5);
  const maxV = Math.ceil(Math.max(...all) + 1.5);
  const span = Math.max(2, maxV - minV);
  const xOf = (i) => (checkins.length === 1 ? pad.l + iw / 2 : pad.l + (i / (checkins.length - 1)) * iw);
  const yOf = (v) => pad.t + ((maxV - v) / span) * ih;
  const line = checkins.map((c, i) => `${xOf(i).toFixed(1)},${yOf(c.weight_kg).toFixed(1)}`).join(" ");
  const goalLine = targetKg
    ? `<line x1="${pad.l}" y1="${yOf(targetKg)}" x2="${w - pad.r}" y2="${yOf(targetKg)}" stroke="#FF4D15" stroke-dasharray="4 4" stroke-width="1.5"/>
       <text x="${w - pad.r}" y="${yOf(targetKg) - 6}" text-anchor="end" font-family="IBM Plex Mono" font-size="10" fill="#FF4D15">TARGET ${targetKg} KG</text>`
    : "";
  const dots = checkins
    .map(
      (c, i) =>
        `<rect x="${xOf(i) - 4}" y="${yOf(c.weight_kg) - 4}" width="8" height="8" fill="#111111"><title>${esc(c.log_date)}: ${c.weight_kg} kg (BMI ${c.bmi})</title></rect>`
    )
    .join("");
  box.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Weight progress chart">
      <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${h - pad.b}" stroke="#111111"/>
      <line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" stroke="#111111"/>
      <line x1="${pad.l}" y1="${pad.t}" x2="${w - pad.r}" y2="${pad.t}" stroke="#E5E5E0"/>
      <text x="${pad.l - 8}" y="${pad.t + 4}" text-anchor="end" font-family="IBM Plex Mono" font-size="10" fill="#6C6C68">${maxV}</text>
      <text x="${pad.l - 8}" y="${h - pad.b + 4}" text-anchor="end" font-family="IBM Plex Mono" font-size="10" fill="#6C6C68">${minV}</text>
      ${goalLine}
      ${checkins.length > 1 ? `<polyline points="${line}" fill="none" stroke="#111111" stroke-width="2.5"/>` : ""}
      ${dots}
      <text x="${pad.l}" y="${h - 8}" font-family="IBM Plex Mono" font-size="10" fill="#6C6C68">${esc(checkins[0].log_date)}</text>
      <text x="${w - pad.r}" y="${h - 8}" text-anchor="end" font-family="IBM Plex Mono" font-size="10" fill="#6C6C68">${esc(checkins[checkins.length - 1].log_date)}</text>
    </svg>`;
}

function renderLog() {
  const p = activeProfile();
  if (!p) return;
  const list = [...(p.checkins || [])].sort((a, b) => a.log_date.localeCompare(b.log_date));
  $("#stat-entries").textContent = list.length;
  const delta = list.length >= 2 ? list[list.length - 1].weight_kg - list[0].weight_kg : 0;
  $("#stat-delta").textContent = `${delta > 0 ? "+" : ""}${delta.toFixed(1)} kg`;
  $("#stat-workouts").textContent = list.filter((c) => c.workout_done).length;
  $("#stat-sleep").textContent = list.length ? `${(list.reduce((s, c) => s + Number(c.sleep_hours || 0), 0) / list.length).toFixed(1)} h` : "-- h";
  $("#stat-water").textContent = list.length ? `${(list.reduce((s, c) => s + Number(c.water_liters || 0), 0) / list.length).toFixed(1)} L` : "-- L";
  $("#ci-weight").value = list.length ? list[list.length - 1].weight_kg : p.weight_kg;

  renderChart(list, p.target_weight_kg);

  $("#log-tbody").innerHTML = list
    .slice()
    .reverse()
    .map(
      (c) => `
      <tr>
        <td>${esc(c.log_date)}</td>
        <td>${c.weight_kg} kg</td>
        <td>${c.bmi}</td>
        <td>${c.waist_cm ? c.waist_cm + " cm" : "—"}</td>
        <td>${c.water_liters} L</td>
        <td>${c.sleep_hours} h</td>
        <td>${c.workout_done ? "DONE" : "OFF"}</td>
        <td><button class="del-x" data-del-ci="${esc(c.id)}" type="button">✕</button></td>
      </tr>`
    )
    .join("");
}

function renderCoach() {
  const p = activeProfile();
  if (!p) return;
  const log = $("#coach-log");
  log.innerHTML = (p.coachMessages || [])
    .map(
      (m) => `
      <div class="c-msg ${m.role === "user" ? "is-user" : ""}">
        <span class="c-role">${m.role === "user" ? "YOU" : "DIAGNOSTIC COACH"}</span>${esc(m.text)}
      </div>`
    )
    .join("");
  log.scrollTop = log.scrollHeight;
}

function renderProfileSelect() {
  $("#profile-select").innerHTML = store.profiles
    .map((p) => `<option value="${esc(p.id)}">${esc(p.name)} · BMI ${p.plan.metrics.bmi}</option>`)
    .join("");
  if (store.activeProfileId) $("#profile-select").value = store.activeProfileId;
}

function recomputeLive() {
  const input = readFormInput();
  currentPlan = window.FitnessEngine.buildPlan(input);
  renderTelemetry(currentPlan);
  renderMeals(currentPlan);
  renderTraining(currentPlan);
}

function renderAll() {
  renderUnitLabels();
  const p = activeProfile();
  if (p) {
    writeFormFromProfile(p);
    currentPlan = window.FitnessEngine.buildPlan(p);
    p.plan = currentPlan;
    renderTelemetry(currentPlan);
    renderMeals(currentPlan);
    renderTraining(currentPlan);
    renderLog();
    renderCoach();
  }
  renderProfileSelect();
}

function switchTab(name) {
  $$(".tab").forEach((b) => {
    const active = b.dataset.tab === name;
    b.classList.toggle("is-active", active);
    b.setAttribute("aria-selected", String(active));
  });
  $$(".panel").forEach((pl) => pl.classList.toggle("is-active", pl.id === `panel-${name}`));
}

/* REST TIMER WITH WEB AUDIO BEEP */
function fmtTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    osc.frequency.value = 880;
    osc.connect(ctx.destination);
    osc.start();
    setTimeout(() => { osc.stop(); ctx.close(); }, 220);
  } catch (_) {}
}

function setTimer(sec) {
  clearInterval(timerState.id);
  timerState.id = null;
  timerState.total = sec;
  timerState.left = sec;
  $("#timer-display").textContent = fmtTime(sec);
  $("#timer-toggle").textContent = "START";
  $$(".t-preset").forEach((b) => b.classList.toggle("is-active", Number(b.dataset.sec) === sec));
}

function toggleTimer() {
  if (timerState.id) {
    clearInterval(timerState.id);
    timerState.id = null;
    $("#timer-toggle").textContent = "START";
    return;
  }
  if (timerState.left <= 0) timerState.left = timerState.total;
  $("#timer-toggle").textContent = "PAUSE";
  timerState.id = setInterval(() => {
    timerState.left -= 1;
    $("#timer-display").textContent = fmtTime(Math.max(0, timerState.left));
    if (timerState.left <= 0) {
      clearInterval(timerState.id);
      timerState.id = null;
      $("#timer-toggle").textContent = "START";
      beep();
    }
  }, 1000);
}

function bindEvents() {
  $$(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));

  $("#unit-metric").addEventListener("click", () => {
    if (store.unit === "metric") return;
    const imp = readFormInput();
    store.unit = "metric";
    saveStore();
    renderUnitLabels();
    writeFormFromProfile(imp);
    recomputeLive();
  });

  $("#unit-imperial").addEventListener("click", () => {
    if (store.unit === "imperial") return;
    const met = readFormInput();
    store.unit = "imperial";
    saveStore();
    renderUnitLabels();
    writeFormFromProfile(met);
    recomputeLive();
  });

  $("#profile-form").addEventListener("input", recomputeLive);
  $("#profile-form").addEventListener("change", recomputeLive);

  $("#profile-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = readFormInput();
    const plan = window.FitnessEngine.buildPlan(input);
    const p = activeProfile();
    if (p) {
      Object.assign(p, input, { plan });
    } else {
      const id = "p_" + Date.now();
      store.profiles.push({ ...input, id, plan, checkins: [], coachMessages: [] });
      store.activeProfileId = id;
    }
    saveStore();
    renderAll();
    $("#save-status").textContent = `SAVED ${input.name.toUpperCase()} · ${plan.targets.calories} KCAL`;
    setTimeout(() => switchTab("meals"), 280);
  });

  $("#profile-select").addEventListener("change", (e) => {
    store.activeProfileId = e.target.value;
    saveStore();
    renderAll();
  });

  $("#btn-print").addEventListener("click", () => window.print());

  // Meals
  $("#meal-rows").addEventListener("change", (e) => {
    if (!e.target.matches(".meal-check")) return;
    const d = todayIso();
    store.eatenMeals[d] = store.eatenMeals[d] || {};
    store.eatenMeals[d][e.target.dataset.slot] = e.target.checked;
    saveStore();
    renderMeals(currentPlan);
  });
  $("#meal-rows").addEventListener("click", (e) => {
    const b = e.target.closest("[data-swap]");
    if (!b) return;
    const slot = b.dataset.swap;
    store.mealSwaps[slot] = (store.mealSwaps[slot] || 0) + 1;
    saveStore();
    renderMeals(currentPlan);
  });
  $("#btn-reset-meals").addEventListener("click", () => {
    const d = todayIso();
    delete store.eatenMeals[d];
    delete store.customFoods[d];
    saveStore();
    renderMeals(currentPlan);
  });
  $("#custom-food-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const d = todayIso();
    store.customFoods[d] = store.customFoods[d] || [];
    store.customFoods[d].push({
      id: "cf_" + Date.now(),
      name: $("#cf-name").value.trim(),
      kcal: Number($("#cf-kcal").value) || 0,
      p: Number($("#cf-p").value) || 0,
      c: Number($("#cf-c").value) || 0,
      f: Number($("#cf-f").value) || 0,
    });
    e.target.reset();
    $("#cf-p").value = 0; $("#cf-c").value = 0; $("#cf-f").value = 0;
    saveStore();
    renderMeals(currentPlan);
  });
  $("#custom-food-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-del-cf]");
    if (!b) return;
    const d = todayIso();
    store.customFoods[d] = (store.customFoods[d] || []).filter((x) => x.id !== b.dataset.delCf);
    saveStore();
    renderMeals(currentPlan);
  });

  // Training
  $("#day-strip").addEventListener("click", (e) => {
    const b = e.target.closest("[data-day]");
    if (!b) return;
    store.selectedDayIdx = Number(b.dataset.day);
    saveStore();
    renderTraining(currentPlan);
  });
  $("#exercise-table").addEventListener("click", (e) => {
    const sb = e.target.closest(".set-btn");
    if (sb) {
      const d = store.selectedDayIdx;
      const ex = sb.dataset.ex;
      const si = Number(sb.dataset.set);
      store.setLogs[d] = store.setLogs[d] || {};
      store.setLogs[d][ex] = store.setLogs[d][ex] || [];
      store.setLogs[d][ex][si] = !store.setLogs[d][ex][si];
      saveStore();
      renderTraining(currentPlan);
      return;
    }
    const rb = e.target.closest("[data-start-rest]");
    if (rb) {
      setTimer(Number(rb.dataset.startRest));
      toggleTimer();
    }
  });
  $("#exercise-table").addEventListener("input", (e) => {
    if (!e.target.matches("[data-load-ex]")) return;
    const d = store.selectedDayIdx;
    store.loadLogs[d] = store.loadLogs[d] || {};
    store.loadLogs[d][e.target.dataset.loadEx] = e.target.value;
    saveStore();
  });

  // Timer
  $$(".t-preset").forEach((b) => b.addEventListener("click", () => setTimer(Number(b.dataset.sec))));
  $("#timer-toggle").addEventListener("click", toggleTimer);
  $("#timer-reset").addEventListener("click", () => setTimer(timerState.total));

  // Progress log
  $("#checkin-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const p = activeProfile();
    if (!p) return;
    const w = Number($("#ci-weight").value);
    const entry = {
      id: "c_" + Date.now(),
      log_date: $("#ci-date").value || todayIso(),
      weight_kg: w,
      bmi: window.FitnessEngine.calculateBmi(w, p.height_cm),
      waist_cm: $("#ci-waist").value ? Number($("#ci-waist").value) : null,
      water_liters: Number($("#ci-water").value) || 0,
      sleep_hours: Number($("#ci-sleep").value) || 0,
      energy_score: Number($("#ci-energy").value) || 3,
      workout_done: $("#ci-workout").checked,
      notes: $("#ci-notes").value.trim(),
    };
    p.checkins = p.checkins || [];
    p.checkins.push(entry);
    p.weight_kg = w;
    p.plan = window.FitnessEngine.buildPlan(p);
    $("#ci-notes").value = "";
    saveStore();
    renderAll();
  });
  $("#log-tbody").addEventListener("click", (e) => {
    const b = e.target.closest("[data-del-ci]");
    if (!b) return;
    const p = activeProfile();
    if (!p) return;
    p.checkins = (p.checkins || []).filter((c) => c.id !== b.dataset.delCi);
    saveStore();
    renderLog();
  });
  $("#btn-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ai-fitness-ultra-backup-${todayIso()}.json`;
    a.click();
  });
  $("#import-file").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        store = { ...defaultStore(), ...JSON.parse(String(reader.result)) };
        saveStore();
        renderAll();
      } catch (_) {}
    };
    reader.readAsText(file);
  });
  $("#btn-delete-profile").addEventListener("click", () => {
    if (!store.activeProfileId) return;
    store.profiles = store.profiles.filter((p) => p.id !== store.activeProfileId);
    store.activeProfileId = store.profiles[0]?.id || null;
    ensureStarterProfile();
    saveStore();
    renderAll();
  });

  // Coach
  $$(".c-prompt").forEach((b) =>
    b.addEventListener("click", () => {
      $("#coach-q").value = b.dataset.q;
      $("#coach-form").requestSubmit();
    })
  );
  $("#coach-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const p = activeProfile();
    const q = $("#coach-q").value.trim();
    if (!p || !q) return;
    $("#coach-q").value = "";
    p.coachMessages = p.coachMessages || [];
    p.coachMessages.push({ role: "user", text: q });
    p.coachMessages.push({ role: "coach", text: window.FitnessEngine.answerCoach(q, p, p.checkins) });
    saveStore();
    renderCoach();
  });
}

async function detectBackend() {
  try {
    const res = await fetch("/api/health", { method: "GET" });
    if (res.ok) {
      $("#storage-mode").textContent = "API + LOCAL";
    }
  } catch (_) {
    $("#storage-mode").textContent = "VERCEL LOCAL";
  }
}

function init() {
  ensureStarterProfile();
  $("#ci-date").value = todayIso();
  bindEvents();
  renderAll();
  detectBackend();
}

init();
