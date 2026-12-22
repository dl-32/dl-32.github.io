function toDateKey(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getStartOfMonday(dt) {
  const copy = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const day = copy.getDay(); // 0 = Minggu, 1 = Senin ... 6 = Sabtu
  const diffToMonday = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diffToMonday);
  return copy;
}

function getRowValue(row, metric, viewMode) {
  const inVal =
    metric === "points" ? Number(row.pointsIn) || 0 : Number(row.moneyIn) || 0;
  const outVal =
    metric === "points" ? Number(row.pointsOut) || 0 : Number(row.moneyOut) || 0;

  if (viewMode === "in") return inVal;
  if (viewMode === "out") return outVal;
  // "net" dan "total" keduanya memakai selisih (masuk - keluar)
  return inVal - outVal;
}

function sumRange(summary, startDate, endDate, metric, viewMode) {
  let total = 0;
  const cur = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

  while (cur <= end) {
    const row = summary[toDateKey(cur)] || { pointsIn: 0, pointsOut: 0, moneyIn: 0, moneyOut: 0 };
    total += getRowValue(row, metric, viewMode);
    cur.setDate(cur.getDate() + 1);
  }
  return total;
}

function sumBeforeDate(summary, beforeDateStr, metric) {
  let total = 0;
  for (const [dateKey, row] of Object.entries(summary)) {
    if (dateKey < beforeDateStr) {
      total += getRowValue(row, metric, "net");
    }
  }
  return total;
}

export function buildSeries(
  state,
  { metric = "points", rangeMode = "1w", viewMode = "net" }
) {
  const summary = state.dailySummary || {};
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const series = [];

  if (rangeMode === "1w") {
    const thisMonday = getStartOfMonday(todayMidnight);
    const dayNames = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
    let runningTotal =
      viewMode === "total" ? sumBeforeDate(summary, toDateKey(thisMonday), metric) : 0;

    for (let i = 0; i < 7; i++) {
      const dt = new Date(thisMonday);
      dt.setDate(thisMonday.getDate() + i);
      if (dt > todayMidnight) {
        series.push({ label: dayNames[i], value: null });
      } else {
        const row = summary[toDateKey(dt)] || { pointsIn: 0, pointsOut: 0, moneyIn: 0, moneyOut: 0 };
        const val = getRowValue(row, metric, viewMode);
        if (viewMode === "total") {
          runningTotal += val;
          series.push({ label: dayNames[i], value: runningTotal });
        } else {
          series.push({ label: dayNames[i], value: val });
        }
      }
    }
    return series;
  }

  if (rangeMode === "1m") {
    const year = todayMidnight.getFullYear();
    const month = todayMidnight.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0).getDate();
    let runningTotal =
      viewMode === "total" ? sumBeforeDate(summary, toDateKey(firstDay), metric) : 0;

    for (let d = 1; d <= lastDay; d++) {
      const dt = new Date(year, month, d);
      if (dt > todayMidnight) {
        series.push({ label: String(d), value: null });
      } else {
        const row = summary[toDateKey(dt)] || { pointsIn: 0, pointsOut: 0, moneyIn: 0, moneyOut: 0 };
        const val = getRowValue(row, metric, viewMode);
        if (viewMode === "total") {
          runningTotal += val;
          series.push({ label: String(d), value: runningTotal });
        } else {
          series.push({ label: String(d), value: val });
        }
      }
    }
    return series;
  }

  // 1 Tahun: Jan - Des pada tahun berjalan
  const year = todayMidnight.getFullYear();
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  let runningTotal =
    viewMode === "total" ? sumBeforeDate(summary, `${year}-01-01`, metric) : 0;

  for (let m = 0; m < 12; m++) {
    const firstDay = new Date(year, m, 1);
    const lastDay = new Date(year, m + 1, 0);
    if (firstDay > todayMidnight) {
      series.push({ label: monthNames[m], value: null });
    } else {
      const effectiveEnd = lastDay > todayMidnight ? todayMidnight : lastDay;
      const val = sumRange(summary, firstDay, effectiveEnd, metric, viewMode);
      if (viewMode === "total") {
        runningTotal += val;
        series.push({ label: monthNames[m], value: runningTotal });
      } else {
        series.push({ label: monthNames[m], value: val });
      }
    }
  }
  return series;
}

function formatAxisNumber(num, metric) {
  if (metric === "money") {
    if (Math.abs(num) >= 1000000) return `${(num / 1000000).toFixed(1)}jt`;
    if (Math.abs(num) >= 1000) return `${Math.round(num / 1000)}rb`;
  }
  return String(Math.round(num));
}

export function renderChartSvg(series, metric = "points") {
  const width = 580;
  const height = 230;
  const padLeft = 52;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 26;

  const validValues = series
    .map((s) => s.value)
    .filter((v) => v !== null && v !== undefined);

  const dataMin = validValues.length ? Math.min(...validValues) : 0;
  const dataMax = validValues.length ? Math.max(...validValues) : 0;

  // Pastikan 0 selalu ikut terlihat sebagai acuan, namun tidak memaksa negatif jika tidak ada nilai minus
  let minBound = Math.min(0, dataMin);
  let maxBound = Math.max(0, dataMax);

  if (minBound === maxBound) {
    maxBound = minBound + 4;
  }

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const range = maxBound - minBound || 1;

  // Posisi Y berdasarkan nilai
  const getY = (val) => padTop + ((maxBound - val) / range) * plotH;

  // Buat garis horizontal (dibagi rata 4 atau 6 tingkat)
  const ticks = [];
  const stepCount = minBound < 0 && maxBound > 0 ? 8 : 4;
  for (let i = 0; i <= stepCount; i++) {
    ticks.push(minBound + (range * i) / stepCount);
  }

  const gridHtml = ticks
    .map((val) => {
      const y = getY(val);
      const isZero = Math.abs(val) < range * 0.001;
      const stroke = isZero ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.12)";
      const dash = isZero ? "none" : "4 4";
      return `
        <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}" stroke="${stroke}" stroke-dasharray="${dash}" />
        <text x="${padLeft - 6}" y="${(y + 3).toFixed(1)}" fill="${isZero ? "#f3effa" : "#a69ec0"}" font-size="9.5" text-anchor="end">${formatAxisNumber(val, metric)}</text>
      `;
    })
    .join("");

  const stepX = series.length > 1 ? plotW / (series.length - 1) : 0;

  const coords = series.map((item, idx) => {
    const x = padLeft + idx * stepX;
    if (item.value === null || item.value === undefined) {
      return { ...item, x, y: null };
    }
    return { ...item, x, y: getY(item.value) };
  });

  const segments = [];
  let currentSeg = [];
  for (const c of coords) {
    if (c.y === null) {
      if (currentSeg.length > 0) {
        segments.push(currentSeg);
        currentSeg = [];
      }
    } else {
      currentSeg.push(c);
    }
  }
  if (currentSeg.length > 0) segments.push(currentSeg);

  const linesHtml = segments
    .map((seg) => {
      const pts = seg.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
      return `<polyline fill="none" stroke="#8b5cf6" stroke-width="2.5" points="${pts}" />`;
    })
    .join("");

  const dotsHtml = coords
    .filter((c) => c.y !== null)
    .map(
      (c) =>
        `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${series.length > 15 ? 2.5 : 3.8}" fill="#c4b5fd" />`
    )
    .join("");

  const xLabelsHtml = coords
    .map((c, idx) => {
      if (coords.length > 20) {
        if (idx !== 0 && idx !== coords.length - 1 && (idx + 1) % 5 !== 0) return "";
      }
      return `<text x="${c.x.toFixed(1)}" y="${height - 6}" fill="#a69ec0" font-size="9.5" text-anchor="middle">${c.label}</text>`;
    })
    .join("");

  return `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Grafik perkembangan">
      <line x1="${padLeft}" y1="${padTop}" x2="${padLeft}" y2="${padTop + plotH}" stroke="rgba(255,255,255,0.2)" />
      ${gridHtml}
      ${linesHtml}
      ${dotsHtml}
      ${xLabelsHtml}
    </svg>
  `;
}

