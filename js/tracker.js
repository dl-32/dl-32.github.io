import { getTodayStr, ensureDaySummary } from "./storage.js";

function adjustSummary(state, dateStr, { pointsDelta = 0, moneyDelta = 0 }) {
  const sum = ensureDaySummary(state, dateStr);
  if (pointsDelta > 0) sum.pointsIn += pointsDelta;
  if (pointsDelta < 0) sum.pointsOut += Math.abs(pointsDelta);
  if (moneyDelta > 0) sum.moneyIn += moneyDelta;
  if (moneyDelta < 0) sum.moneyOut += Math.abs(moneyDelta);
}

function undoSummaryDelta(state, dateStr, { pointsDelta = 0, moneyDelta = 0 }) {
  const sum = ensureDaySummary(state, dateStr);
  if (pointsDelta > 0) sum.pointsIn = Math.max(0, (sum.pointsIn || 0) - pointsDelta);
  if (pointsDelta < 0) sum.pointsOut = Math.max(0, (sum.pointsOut || 0) - Math.abs(pointsDelta));
  if (moneyDelta > 0) sum.moneyIn = Math.max(0, (sum.moneyIn || 0) - moneyDelta);
  if (moneyDelta < 0) sum.moneyOut = Math.max(0, (sum.moneyOut || 0) - Math.abs(moneyDelta));
}

export function addRoutineTask(state, { title, description, points }) {
  state.routines.push({
    id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: title.trim(),
    description: (description || "").trim(),
    points: Math.max(1, Number(points) || 1),
    checkedToday: false
  });
}

export function addJobTask(state, { title, description, pointsPerClick }) {
  state.jobs.push({
    id: `jb-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: title.trim(),
    description: (description || "").trim(),
    pointsPerClick: Math.max(1, Number(pointsPerClick) || 1),
    todayCount: 0
  });
}

export function addRewardItem(state, { title, description, costType, costAmount }) {
  if (!Array.isArray(state.rewards)) state.rewards = [];
  state.rewards.push({
    id: `rw-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: title.trim(),
    description: (description || "").trim(),
    costType: costType === "money" ? "money" : "points",
    costAmount: Math.max(1, Number(costAmount) || 1),
    todayCount: 0
  });
}

export function toggleRoutineCheck(state, routineId) {
  const routine = state.routines.find((r) => r.id === routineId);
  if (!routine) return false;

  const today = getTodayStr();
  const pts = Number(routine.points) || 1;
  const autoLogId = `auto-rt-${today}-${routine.id}`;

  if (!routine.checkedToday) {
    routine.checkedToday = true;
    state.profile.points += pts;

    state.pointLogs.unshift({
      id: autoLogId,
      date: today,
      title: routine.title,
      description: "Otomatis dari rutinitas harian",
      amount: pts,
      direction: "in",
      source: "auto"
    });

    adjustSummary(state, today, { pointsDelta: pts });
    return true;
  }

  routine.checkedToday = false;
  state.profile.points -= pts;

  const idx = state.pointLogs.findIndex((x) => x.id === autoLogId);
  if (idx !== -1) state.pointLogs.splice(idx, 1);

  undoSummaryDelta(state, today, { pointsDelta: pts });
  return true;
}

export function incrementJob(state, jobId) {
  const job = state.jobs.find((j) => j.id === jobId);
  if (!job) return false;

  const today = getTodayStr();
  const pts = Number(job.pointsPerClick) || 1;
  job.todayCount = (Number(job.todayCount) || 0) + 1;
  state.profile.points += pts;

  state.pointLogs.unshift({
    id: `auto-jb-${today}-${job.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    date: today,
    title: job.title,
    description: `Otomatis dari pekerjaan harian (klik ke-${job.todayCount})`,
    amount: pts,
    direction: "in",
    source: "auto"
  });

  adjustSummary(state, today, { pointsDelta: pts });
  return true;
}

export function decrementJob(state, jobId) {
  const job = state.jobs.find((j) => j.id === jobId);
  if (!job) return false;

  const currentCount = Number(job.todayCount) || 0;
  if (currentCount <= 0) return false;

  const today = getTodayStr();
  const pts = Number(job.pointsPerClick) || 1;
  job.todayCount = currentCount - 1;
  state.profile.points -= pts;

  const prefix = `auto-jb-${today}-${job.id}-`;
  const idx = state.pointLogs.findIndex(
    (x) => x.source === "auto" && x.date === today && x.id.startsWith(prefix)
  );
  if (idx !== -1) state.pointLogs.splice(idx, 1);

  undoSummaryDelta(state, today, { pointsDelta: pts });
  return true;
}

export function claimReward(state, rewardId) {
  const reward = (state.rewards || []).find((r) => r.id === rewardId);
  if (!reward) return false;

  const today = getTodayStr();
  const cost = Math.max(1, Number(reward.costAmount) || 1);
  reward.todayCount = (Number(reward.todayCount) || 0) + 1;

  if (reward.costType === "money") {
    state.profile.money -= cost;
    state.moneyLogs.unshift({
      id: `auto-rw-m-${today}-${reward.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      date: today,
      title: reward.title,
      description: `Hadiah (klaim ke-${reward.todayCount})`,
      amount: cost,
      direction: "out",
      source: "auto"
    });
    adjustSummary(state, today, { moneyDelta: -cost });
  } else {
    state.profile.points -= cost;
    state.pointLogs.unshift({
      id: `auto-rw-p-${today}-${reward.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      date: today,
      title: reward.title,
      description: `Hadiah (klaim ke-${reward.todayCount})`,
      amount: cost,
      direction: "out",
      source: "auto"
    });
    adjustSummary(state, today, { pointsDelta: -cost });
  }

  return true;
}

export function unclaimReward(state, rewardId) {
  const reward = (state.rewards || []).find((r) => r.id === rewardId);
  if (!reward) return false;

  const currentCount = Number(reward.todayCount) || 0;
  if (currentCount <= 0) return false;

  const today = getTodayStr();
  const cost = Math.max(1, Number(reward.costAmount) || 1);
  reward.todayCount = currentCount - 1;

  if (reward.costType === "money") {
    state.profile.money += cost;
    const prefix = `auto-rw-m-${today}-${reward.id}-`;
    const idx = state.moneyLogs.findIndex(
      (x) => x.source === "auto" && x.date === today && x.id.startsWith(prefix)
    );
    if (idx !== -1) state.moneyLogs.splice(idx, 1);
    undoSummaryDelta(state, today, { moneyDelta: -cost });
  } else {
    state.profile.points += cost;
    const prefix = `auto-rw-p-${today}-${reward.id}-`;
    const idx = state.pointLogs.findIndex(
      (x) => x.source === "auto" && x.date === today && x.id.startsWith(prefix)
    );
    if (idx !== -1) state.pointLogs.splice(idx, 1);
    undoSummaryDelta(state, today, { pointsDelta: -cost });
  }

  return true;
}

function toSignedDelta(mode, amount) {
  if (!mode || mode === "none") return 0;
  const val = Math.abs(Number(amount) || 0);
  if (val === 0) return 0;
  return mode === "in" ? val : -val;
}

function applyCombinedDeltas(state, dateStr, pointsDelta, moneyDelta, sign = 1) {
  const pDelta = pointsDelta * sign;
  const mDelta = moneyDelta * sign;
  state.profile.points += pDelta;
  state.profile.money += mDelta;

  if (sign > 0) {
    adjustSummary(state, dateStr, { pointsDelta: pDelta, moneyDelta: mDelta });
  } else {
    undoSummaryDelta(state, dateStr, { pointsDelta: -pDelta, moneyDelta: -mDelta });
  }
}

export function addCombinedLog(
  state,
  { title, description, pointsMode, pointsAmount, moneyMode, moneyAmount }
) {
  if (!Array.isArray(state.combinedLogs)) state.combinedLogs = [];
  const today = getTodayStr();
  const pointsDelta = toSignedDelta(pointsMode, pointsAmount);
  const moneyDelta = toSignedDelta(moneyMode, moneyAmount);

  const entry = {
    id: `cb-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    date: today,
    title: title.trim(),
    description: (description || "").trim(),
    pointsDelta,
    moneyDelta,
    source: "manual"
  };

  state.combinedLogs.unshift(entry);
  applyCombinedDeltas(state, today, pointsDelta, moneyDelta, 1);
}

export function editCombinedLog(
  state,
  id,
  { title, description, pointsMode, pointsAmount, moneyMode, moneyAmount }
) {
  const today = getTodayStr();
  const list = state.combinedLogs || [];
  const item = list.find((x) => x.id === id);
  if (!item || item.source !== "manual" || item.date !== today) return false;

  applyCombinedDeltas(state, item.date, item.pointsDelta || 0, item.moneyDelta || 0, -1);

  const nextPointsDelta = toSignedDelta(pointsMode, pointsAmount);
  const nextMoneyDelta = toSignedDelta(moneyMode, moneyAmount);

  item.title = title.trim();
  item.description = (description || "").trim();
  item.pointsDelta = nextPointsDelta;
  item.moneyDelta = nextMoneyDelta;

  applyCombinedDeltas(state, item.date, nextPointsDelta, nextMoneyDelta, 1);
  return true;
}

export function deleteCombinedLog(state, id) {
  const today = getTodayStr();
  const list = state.combinedLogs || [];
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) return false;

  const item = list[idx];
  if (item.source !== "manual" || item.date !== today) return false;

  applyCombinedDeltas(state, item.date, item.pointsDelta || 0, item.moneyDelta || 0, -1);
  list.splice(idx, 1);
  return true;
}

export function editRoutineTask(state, id, { title, description, points }) {
  const item = (state.routines || []).find((r) => r.id === id);
  if (!item) return false;
  item.title = title.trim();
  item.description = (description || "").trim();
  item.points = Math.max(1, Number(points) || 1);
  return true;
}

export function deleteRoutineTask(state, id) {
  const idx = (state.routines || []).findIndex((r) => r.id === id);
  if (idx === -1) return false;
  state.routines.splice(idx, 1);
  return true;
}

export function editJobTask(state, id, { title, description, pointsPerClick }) {
  const item = (state.jobs || []).find((j) => j.id === id);
  if (!item) return false;
  item.title = title.trim();
  item.description = (description || "").trim();
  item.pointsPerClick = Math.max(1, Number(pointsPerClick) || 1);
  return true;
}

export function deleteJobTask(state, id) {
  const idx = (state.jobs || []).findIndex((j) => j.id === id);
  if (idx === -1) return false;
  state.jobs.splice(idx, 1);
  return true;
}

export function editRewardItem(state, id, { title, description, costType, costAmount }) {
  const item = (state.rewards || []).find((r) => r.id === id);
  if (!item) return false;
  item.title = title.trim();
  item.description = (description || "").trim();
  item.costType = costType === "money" ? "money" : "points";
  item.costAmount = Math.max(1, Number(costAmount) || 1);
  return true;
}

export function deleteRewardItem(state, id) {
  const idx = (state.rewards || []).findIndex((r) => r.id === id);
  if (idx === -1) return false;
  state.rewards.splice(idx, 1);
  return true;
}

