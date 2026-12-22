const STORAGE_KEY = "quest_tracker_state_v1";

export function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function ensureDaySummary(state, dateStr) {
  if (!state.dailySummary) state.dailySummary = {};
  if (!state.dailySummary[dateStr]) {
    state.dailySummary[dateStr] = {
      pointsIn: 0,
      pointsOut: 0,
      moneyIn: 0,
      moneyOut: 0
    };
  }
  return state.dailySummary[dateStr];
}

export function applyDailyResetIfNeeded(state) {
  const today = getTodayStr();
  if (!state.profile) {
    state.profile = { name: "Petualang", money: 0, points: 0, lastActiveDate: today };
  }
  if (!Array.isArray(state.rewards)) {
    state.rewards = [];
  }
  if (!Array.isArray(state.combinedLogs)) {
    state.combinedLogs = [];
  }
  if (state.profile.lastActiveDate !== today) {
    (state.routines || []).forEach((r) => {
      r.checkedToday = false;
    });
    (state.jobs || []).forEach((j) => {
      j.todayCount = 0;
    });
    (state.rewards || []).forEach((rw) => {
      rw.todayCount = 0;
    });
    state.profile.lastActiveDate = today;
    ensureDaySummary(state, today);
  }
  return state;
}

export async function loadInitialState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return applyDailyResetIfNeeded(parsed);
    } catch {
      // jatuh ke data-demo.json jika localStorage rusak
    }
  }
  const res = await fetch("./data-demo.json");
  const base = await res.json();
  const ready = applyDailyResetIfNeeded(base);
  saveState(ready);
  return ready;
}

export function saveState(state) {
  state.meta = {
    version: "1.1",
    lastUpdated: new Date().toISOString()
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function exportStateToJson(state) {
  const today = getTodayStr();
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `quest-data-${today}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importStateFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed.profile || !Array.isArray(parsed.routines) || !Array.isArray(parsed.jobs)) {
          reject(new Error("Format file JSON tidak sesuai."));
          return;
        }
        const ready = applyDailyResetIfNeeded(parsed);
        saveState(ready);
        resolve(ready);
      } catch {
        reject(new Error("File JSON tidak valid."));
      }
    };
    reader.onerror = () => reject(new Error("Gagal membaca file."));
    reader.readAsText(file);
  });
}
