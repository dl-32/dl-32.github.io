const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

function parseDateLocal(dateStr) {
  const [y, m, d] = String(dateStr || "").split("-").map(Number);
  return new Date(y || 1970, (m || 1) - 1, d || 1);
}

function getStartOfMonday(dt) {
  const copy = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const day = copy.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diffToMonday);
  return copy;
}

function isWithinPeriod(dateStr, period, customStart, customEnd) {
  const target = parseDateLocal(dateStr);
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (period === "weekly") {
    const mon = getStartOfMonday(todayMidnight);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    sun.setHours(23, 59, 59, 999);
    return target >= mon && target <= sun;
  }

  if (period === "monthly") {
    const start = new Date(todayMidnight.getFullYear(), todayMidnight.getMonth(), 1);
    const end = new Date(todayMidnight.getFullYear(), todayMidnight.getMonth() + 1, 0, 23, 59, 59, 999);
    return target >= start && target <= end;
  }

  if (period === "yearly") {
    const start = new Date(todayMidnight.getFullYear(), 0, 1);
    const end = new Date(todayMidnight.getFullYear(), 11, 31, 23, 59, 59, 999);
    return target >= start && target <= end;
  }

  // custom
  if (!customStart && !customEnd) return true;
  const start = customStart ? parseDateLocal(customStart) : new Date(-8640000000000000);
  const end = customEnd
    ? new Date(parseDateLocal(customEnd).setHours(23, 59, 59, 999))
    : new Date(8640000000000000);
  return target >= start && target <= end;
}

function getGroupKey(dateStr, period) {
  if (period === "yearly") {
    const [y, m] = String(dateStr || "").split("-").map(Number);
    const monthLabel = MONTH_NAMES[(m || 1) - 1] || "";
    return { key: `${y}-${String(m || 1).padStart(2, "0")}`, label: `${monthLabel} ${y}` };
  }
  return { key: dateStr, label: dateStr };
}

export function getFilteredHistory(state, { period = "weekly", customStart = "", customEnd = "" }) {
  const entries = [];

  for (const item of state.combinedLogs || []) {
    entries.push({
      id: item.id,
      date: item.date,
      title: item.title,
      description: item.description,
      source: item.source || "manual",
      categoryLabel: "Poin & Uang",
      pointsDelta: Number(item.pointsDelta) || 0,
      moneyDelta: Number(item.moneyDelta) || 0
    });
  }

  for (const item of state.moneyLogs || []) {
    const signed = item.direction === "in" ? Math.abs(Number(item.amount) || 0) : -Math.abs(Number(item.amount) || 0);
    entries.push({
      id: item.id,
      date: item.date,
      title: item.title,
      description: item.description,
      source: item.source || "manual",
      categoryLabel: "Uang",
      pointsDelta: 0,
      moneyDelta: signed
    });
  }

  for (const item of state.pointLogs || []) {
    const signed = item.direction === "in" ? Math.abs(Number(item.amount) || 0) : -Math.abs(Number(item.amount) || 0);
    entries.push({
      id: item.id,
      date: item.date,
      title: item.title,
      description: item.description,
      source: item.source || "manual",
      categoryLabel: "Poin",
      pointsDelta: signed,
      moneyDelta: 0
    });
  }

  const filtered = entries
    .filter((item) => isWithinPeriod(item.date, period, customStart, customEnd))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const grouped = new Map();
  for (const item of filtered) {
    const { key, label } = getGroupKey(item.date, period);
    if (!grouped.has(key)) grouped.set(key, { key, label, items: [] });
    grouped.get(key).items.push(item);
  }
  return Array.from(grouped.values());
}

export function getValueSummaryByDate(state, { period = "weekly", customStart = "", customEnd = "" }) {
  const summary = state.dailySummary || {};
  const dates = Object.keys(summary)
    .filter((dateStr) => isWithinPeriod(dateStr, period, customStart, customEnd))
    .sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));

  const grouped = new Map();
  for (const date of dates) {
    const { key, label } = getGroupKey(date, period);
    const s = summary[date] || {};
    if (!grouped.has(key)) {
      grouped.set(key, { key, label, moneyIn: 0, moneyOut: 0, pointsIn: 0, pointsOut: 0 });
    }
    const acc = grouped.get(key);
    acc.moneyIn += Number(s.moneyIn) || 0;
    acc.moneyOut += Number(s.moneyOut) || 0;
    acc.pointsIn += Number(s.pointsIn) || 0;
    acc.pointsOut += Number(s.pointsOut) || 0;
  }

  return Array.from(grouped.values());
}
