import { getTodayStr } from "./storage.js";
import { getFilteredHistory, getValueSummaryByDate } from "./history.js";
import { buildSeries, renderChartSvg } from "./chart.js";

function formatMoney(num) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(num) || 0);
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderTopPanel(state, uiState) {
  const el = document.getElementById("top-panel");
  const { name, money, points } = state.profile;

  if (!uiState.showChart) {
    el.innerHTML = `
      <div class="profile-head">
        <h1 class="player-name">${escapeHtml(name)}</h1>
        <button type="button" id="btn-toggle-chart" class="btn btn-outline-accent btn-small">Lihat Grafik</button>
      </div>
      <div class="stats-row">
        <div class="stat-box">
          <span class="label">Saldo Uang</span>
          <span class="value">${formatMoney(money)}</span>
        </div>
        <div class="stat-box">
          <span class="label">Total Poin</span>
          <span class="value">${Number(points) || 0} pts</span>
        </div>
      </div>
    `;
    return;
  }

  const series = buildSeries(state, {
    metric: uiState.chartMetric,
    rangeMode: uiState.chartRangeMode,
    viewMode: uiState.chartViewMode
  });

  el.innerHTML = `
    <div class="profile-head">
      <h1 class="player-name">Grafik Pencatatan</h1>
      <button type="button" id="btn-toggle-chart" class="btn btn-outline-accent btn-small">Kembali ke Profil</button>
    </div>
    <div class="chart-controls-split">
      <div class="chip-group metric-group">
        <button type="button" class="metric-chip ${uiState.chartMetric === "points" ? "active" : ""}" data-chart-metric="points">Poin</button>
        <button type="button" class="metric-chip ${uiState.chartMetric === "money" ? "active" : ""}" data-chart-metric="money">Uang</button>
      </div>
      <div class="chip-group range-group">
        <button type="button" class="range-chip ${uiState.chartRangeMode === "1w" ? "active" : ""}" data-chart-range="1w">1 Minggu</button>
        <button type="button" class="range-chip ${uiState.chartRangeMode === "1m" ? "active" : ""}" data-chart-range="1m">1 Bulan</button>
        <button type="button" class="range-chip ${uiState.chartRangeMode === "1y" ? "active" : ""}" data-chart-range="1y">1 Tahun</button>
      </div>
    </div>
    ${renderChartSvg(series, uiState.chartMetric)}
    <div class="chart-view-controls">
      <div class="chip-group view-group">
        <button type="button" class="display-chip ${uiState.chartViewMode === "total" ? "active" : ""}" data-chart-view="total">Total</button>
        <button type="button" class="display-chip ${uiState.chartViewMode === "net" ? "active" : ""}" data-chart-view="net">Selisih</button>
        <button type="button" class="display-chip ${uiState.chartViewMode === "in" ? "active" : ""}" data-chart-view="in">Masuk</button>
        <button type="button" class="display-chip ${uiState.chartViewMode === "out" ? "active" : ""}" data-chart-view="out">Keluar</button>
      </div>
    </div>
  `;
}

export function renderMetaInfo(state) {
  const el = document.getElementById("last-updated");
  if (!el) return;
  const ts = state.meta?.lastUpdated ? new Date(state.meta.lastUpdated) : null;
  el.textContent = ts ? `Update: ${ts.toLocaleDateString("id-ID")}` : "";
}

export function renderTabs(activeTab) {
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === activeTab);
  });
}

export function renderTabContent(state, uiState) {
  const container = document.getElementById("tab-content");
  renderTabs(uiState.activeTab);

  if (uiState.activeTab === "tasks") {
    container.innerHTML = renderTasksView(state);
    return;
  }
  if (uiState.activeTab === "finance") {
    container.innerHTML = renderFinanceView(state);
    return;
  }
  container.innerHTML = renderHistoryView(state, uiState);
}

function formatRewardCost(reward) {
  const amt = Math.max(1, Number(reward.costAmount) || 1);
  return reward.costType === "money" ? `-${formatMoney(amt)}` : `-${amt} pts`;
}

function renderTasksView(state) {
  const routinesHtml = (state.routines || [])
    .map(
      (r) => `
      <div class="card">
        <div>
          <div class="card-title">${escapeHtml(r.title)}</div>
          <div class="card-desc">${escapeHtml(r.description)}</div>
          <div class="card-meta">
            <span>+${Number(r.points) || 1} poin • Sekali/hari</span>
            <span class="inline-actions">
              <button type="button" class="link-btn" data-edit-task-kind="routine" data-edit-task-id="${escapeHtml(r.id)}">Edit</button>
              <button type="button" class="link-btn danger" data-del-task-kind="routine" data-del-task-id="${escapeHtml(r.id)}">Hapus</button>
            </span>
          </div>
        </div>
        <div class="card-actions">
          <button
            type="button"
            class="check-btn ${r.checkedToday ? "done" : ""}"
            data-toggle-routine-id="${escapeHtml(r.id)}"
            aria-pressed="${r.checkedToday ? "true" : "false"}"
            aria-label="Toggle ${escapeHtml(r.title)}"
          >${r.checkedToday ? "✓" : ""}</button>
        </div>
      </div>
    `,
    )
    .join("");

  const jobsHtml = (state.jobs || [])
    .map((j) => {
      const count = Number(j.todayCount) || 0;
      return `
        <div class="card">
          <div>
            <div class="card-title">${escapeHtml(j.title)}</div>
            <div class="card-desc">${escapeHtml(j.description)}</div>
            <div class="card-meta">
              <span>Hari ini: <strong>${count}</strong>x • +${Number(j.pointsPerClick) || 1} poin/klik</span>
              <span class="inline-actions">
                <button type="button" class="link-btn" data-edit-task-kind="job" data-edit-task-id="${escapeHtml(j.id)}">Edit</button>
                <button type="button" class="link-btn danger" data-del-task-kind="job" data-del-task-id="${escapeHtml(j.id)}">Hapus</button>
              </span>
            </div>
          </div>
          <div class="card-actions">
            <button
              type="button"
              class="btn btn-minus"
              data-dec-job-id="${escapeHtml(j.id)}"
              ${count <= 0 ? "disabled" : ""}
              aria-label="Kurangi ${escapeHtml(j.title)}"
            >−</button>
            <button
              type="button"
              class="btn btn-plus"
              data-inc-job-id="${escapeHtml(j.id)}"
              aria-label="Tambah ${escapeHtml(j.title)}"
            >+</button>
          </div>
        </div>
      `;
    })
    .join("");

  const rewardsHtml = (state.rewards || [])
    .map((rw) => {
      const count = Number(rw.todayCount) || 0;
      return `
        <div class="card">
          <div>
            <div class="card-title">${escapeHtml(rw.title)}</div>
            <div class="card-desc">${escapeHtml(rw.description)}</div>
            <div class="card-meta">
              <span>Hari ini: <strong>${count}</strong>x • ${formatRewardCost(rw)}/klaim</span>
              <span class="inline-actions">
                <button type="button" class="link-btn" data-edit-task-kind="reward" data-edit-task-id="${escapeHtml(rw.id)}">Edit</button>
                <button type="button" class="link-btn danger" data-del-task-kind="reward" data-del-task-id="${escapeHtml(rw.id)}">Hapus</button>
              </span>
            </div>
          </div>
          <div class="card-actions">
            <button
              type="button"
              class="btn btn-minus"
              data-dec-reward-id="${escapeHtml(rw.id)}"
              ${count <= 0 ? "disabled" : ""}
              aria-label="Batalkan klaim ${escapeHtml(rw.title)}"
            >−</button>
            <button
              type="button"
              class="btn btn-plus"
              data-inc-reward-id="${escapeHtml(rw.id)}"
              aria-label="Klaim ${escapeHtml(rw.title)}"
            >+</button>
          </div>
        </div>
      `;
    })
    .join("");

  return `
    <section class="section-block">
      <div class="section-header">
        <h2>Rutinitas Harian</h2>
        <button type="button" class="btn btn-add-new" data-open-new-task="routine" aria-label="Buat rutinitas baru">+</button>
      </div>
      ${routinesHtml || `<div class="empty-state">Belum ada rutinitas.</div>`}
    </section>

    <section class="section-block">
      <div class="section-header">
        <h2>Pekerjaan Harian</h2>
        <button type="button" class="btn btn-add-new" data-open-new-task="job" aria-label="Buat pekerjaan baru">+</button>
      </div>
      ${jobsHtml || `<div class="empty-state">Belum ada pekerjaan.</div>`}
    </section>

    <section class="section-block">
      <div class="section-header">
        <h2>Hadiah</h2>
        <button type="button" class="btn btn-add-new" data-open-new-task="reward" aria-label="Buat hadiah baru">+</button>
      </div>
      ${rewardsHtml || `<div class="empty-state">Belum ada hadiah.</div>`}
    </section>
  `;
}


function renderDeltaBadges(pointsDelta, moneyDelta) {
  const parts = [];
  const p = Number(pointsDelta) || 0;
  const m = Number(moneyDelta) || 0;

  if (p !== 0) {
    const cls = p > 0 ? "badge-in" : "badge-out";
    parts.push(`<span class="${cls}">${p > 0 ? `+${p}` : p} pts</span>`);
  }
  if (m !== 0) {
    const cls = m > 0 ? "badge-in" : "badge-out";
    const formatted =
      m > 0 ? `+${formatMoney(m)}` : `-${formatMoney(Math.abs(m))}`;
    parts.push(`<span class="${cls}">${formatted}</span>`);
  }
  return parts.length ? parts.join(" • ") : `<span class="meta-text">0</span>`;
}

function renderFinanceView(state) {
  const today = getTodayStr();
  const manualToday = (state.combinedLogs || []).filter(
    (item) => item.source === "manual" && item.date === today,
  );

  const listHtml = manualToday.length
    ? manualToday
      .map(
        (item) => `
          <div class="card">
            <div>
              <div class="card-title">${escapeHtml(item.title)}</div>
              <div class="card-desc">${escapeHtml(item.description)}</div>
              <div class="card-meta">${renderDeltaBadges(item.pointsDelta, item.moneyDelta)}</div>
            </div>
            <div class="card-actions">
              <button type="button" class="btn btn-small" data-edit-combined-id="${escapeHtml(item.id)}">Edit</button>
              <button type="button" class="btn btn-small btn-danger" data-del-combined-id="${escapeHtml(item.id)}">Hapus</button>
            </div>
          </div>
        `,
      )
      .join("")
    : `<div class="empty-state">Belum ada catatan poin & uang manual hari ini.</div>`;

  return `
    <section class="section-block">
      <div class="section-header">
        <h2>Catatan Poin & Uang Hari Ini</h2>
        <button type="button" class="btn btn-add-new" data-open-create-combined aria-label="Tambah catatan poin dan uang">+</button>
      </div>
      ${listHtml}
    </section>
  `;
}

function renderHistoryView(state, uiState) {
  const filterOpts = {
    period: uiState.historyPeriod,
    customStart: uiState.historyStartDate,
    customEnd: uiState.historyEndDate
  };

  let bodyHtml = "";

  if (uiState.historyDisplay === "value") {
    const rows = getValueSummaryByDate(state, filterOpts);
    bodyHtml = rows.length
      ? rows
        .map(
          (r) => `
            <div class="date-group">
              <div class="date-divider">${escapeHtml(r.label)}</div>
              <div class="summary-grid">
                <div class="summary-item">
                  <span class="s-label">Uang Masuk</span>
                  <span class="s-val badge-in">+${formatMoney(r.moneyIn)}</span>
                </div>
                <div class="summary-item">
                  <span class="s-label">Uang Keluar</span>
                  <span class="s-val badge-out">-${formatMoney(r.moneyOut)}</span>
                </div>
                <div class="summary-item">
                  <span class="s-label">Poin Masuk</span>
                  <span class="s-val badge-in">+${r.pointsIn} pts</span>
                </div>
                <div class="summary-item">
                  <span class="s-label">Poin Keluar</span>
                  <span class="s-val badge-out">-${r.pointsOut} pts</span>
                </div>
              </div>
            </div>
          `
        )
        .join("")
      : `<div class="empty-state">Belum ada rekap nilai pada periode ini.</div>`;
  } else {
    const groups = getFilteredHistory(state, filterOpts);
    bodyHtml = groups.length
      ? groups
        .map((grp) => {
          const cardsHtml = grp.items
            .map((item) => {
              const srcLabel = item.source === "auto" ? "Otomatis" : "Manual";
              return `
                  <div class="card">
                    <div>
                      <div class="card-title">${escapeHtml(item.title)}</div>
                      <div class="card-desc">${escapeHtml(item.description || "-")}</div>
                      <div class="card-meta">${escapeHtml(item.date)} • ${escapeHtml(item.categoryLabel)} • ${srcLabel}</div>
                    </div>
                    <div class="dual-badges">${renderDeltaBadges(item.pointsDelta, item.moneyDelta)}</div>
                  </div>
                `;
            })
            .join("");

          return `
              <div class="date-group">
                <div class="date-divider">${escapeHtml(grp.label)}</div>
                ${cardsHtml}
              </div>
            `;
        })
        .join("")
      : `<div class="empty-state">Belum ada aktivitas pada periode ini.</div>`;
  }

  return `
    <div class="filters-box">
      <div class="filter-group">
        <span class="filter-label">Tampilan</span>
        <div class="chip-group display-group">
          <button type="button" class="display-chip ${uiState.historyDisplay === "activity" ? "active" : ""}" data-history-display="activity">Aktivitas</button>
          <button type="button" class="display-chip ${uiState.historyDisplay === "value" ? "active" : ""}" data-history-display="value">Rekap Nilai</button>
        </div>
      </div>
      <div class="filter-group">
        <span class="filter-label">Periode</span>
        <div class="chip-group range-group">
          <button type="button" class="range-chip ${uiState.historyPeriod === "weekly" ? "active" : ""}" data-history-period="weekly">1 Minggu</button>
          <button type="button" class="range-chip ${uiState.historyPeriod === "monthly" ? "active" : ""}" data-history-period="monthly">1 Bulan</button>
          <button type="button" class="range-chip ${uiState.historyPeriod === "yearly" ? "active" : ""}" data-history-period="yearly">1 Tahun</button>
          <button type="button" class="range-chip ${uiState.historyPeriod === "custom" ? "active" : ""}" data-history-period="custom">Pilih Tanggal</button>
        </div>
      </div>
      ${uiState.historyPeriod === "custom"
      ? `
          <div class="date-range-row">
            <label>
              <span>Dari Tanggal</span>
              <input type="date" id="history-start-date" value="${escapeHtml(uiState.historyStartDate)}" />
            </label>
            <label>
              <span>Sampai Tanggal</span>
              <input type="date" id="history-end-date" value="${escapeHtml(uiState.historyEndDate)}" />
            </label>
          </div>
        `
      : ""
    }
    </div>
    ${bodyHtml}
  `;
}

export function openItemModal(existingItem = null) {
  const backdrop = document.getElementById("modal-backdrop");
  document.getElementById("modal-title").textContent = existingItem
    ? "Edit Catatan Poin & Uang"
    : "Catat Poin & Uang";

  const pDelta = Number(existingItem?.pointsDelta) || 0;
  const mDelta = Number(existingItem?.moneyDelta) || 0;

  document.getElementById("form-edit-id").value = existingItem
    ? existingItem.id
    : "";
  document.getElementById("form-title").value = existingItem
    ? existingItem.title
    : "";
  document.getElementById("form-desc").value = existingItem
    ? existingItem.description
    : "";

  document.getElementById("form-points-mode").value =
    pDelta > 0 ? "in" : pDelta < 0 ? "out" : "none";
  document.getElementById("form-points-amount").value =
    pDelta !== 0 ? Math.abs(pDelta) : "";

  document.getElementById("form-money-mode").value =
    mDelta > 0 ? "in" : mDelta < 0 ? "out" : "none";
  document.getElementById("form-money-amount").value =
    mDelta !== 0 ? Math.abs(mDelta) : "";

  backdrop.classList.remove("hidden");
  document.getElementById("form-title").focus();
}

export function closeItemModal() {
  document.getElementById("modal-backdrop").classList.add("hidden");
  document.getElementById("item-form").reset();
}

export function openTaskModal(kind, existingItem = null) {
  const backdrop = document.getElementById("task-modal-backdrop");
  const rewardFields = document.getElementById("task-reward-fields");
  const pointsField = document.getElementById("task-points-field");
  const submitBtn = document.querySelector("#task-form button[type='submit']");

  document.getElementById("task-kind").value = kind;
  document.getElementById("task-edit-id").value = existingItem
    ? existingItem.id
    : "";
  document.getElementById("task-title").value = existingItem
    ? existingItem.title
    : "";
  document.getElementById("task-desc").value = existingItem
    ? existingItem.description
    : "";
  submitBtn.textContent = existingItem ? "Simpan" : "Buat";

  if (kind === "reward") {
    document.getElementById("task-modal-title").textContent = existingItem
      ? "Edit Hadiah"
      : "Buat Hadiah Baru";
    rewardFields.classList.remove("hidden");
    pointsField.classList.add("hidden");
    document.getElementById("task-cost-type").value =
      existingItem?.costType || "points";
    document.getElementById("task-cost-amount").value =
      existingItem?.costAmount ?? "5";
  } else {
    document.getElementById("task-modal-title").textContent = existingItem
      ? kind === "routine"
        ? "Edit Rutinitas"
        : "Edit Pekerjaan"
      : kind === "routine"
        ? "Buat Rutinitas Baru"
        : "Buat Pekerjaan Baru";
    rewardFields.classList.add("hidden");
    pointsField.classList.remove("hidden");
    document.getElementById("task-points-label").textContent =
      kind === "routine" ? "Poin saat dicentang" : "Poin per tombol +";
    document.getElementById("task-points").value =
      existingItem?.points ?? existingItem?.pointsPerClick ?? "1";
  }

  backdrop.classList.remove("hidden");
  document.getElementById("task-title").focus();
}

export function closeTaskModal() {
  document.getElementById("task-modal-backdrop").classList.add("hidden");
  document.getElementById("task-form").reset();
}
