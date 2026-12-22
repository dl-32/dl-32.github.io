import {
  loadInitialState,
  saveState,
  exportStateToJson,
  importStateFromFile
} from "./storage.js";
import {
  addRoutineTask,
  addJobTask,
  addRewardItem,
  editRoutineTask,
  deleteRoutineTask,
  editJobTask,
  deleteJobTask,
  editRewardItem,
  deleteRewardItem,
  toggleRoutineCheck,
  incrementJob,
  decrementJob,
  claimReward,
  unclaimReward,
  addCombinedLog,
  editCombinedLog,
  deleteCombinedLog
} from "./tracker.js";
import {
  renderTopPanel,
  renderMetaInfo,
  renderTabContent,
  openItemModal,
  closeItemModal,
  openTaskModal,
  closeTaskModal
} from "./ui.js";

let appState = null;

const uiState = {
  activeTab: "tasks",
  showChart: false,
  chartMetric: "points",
  chartRangeMode: "1w",
  chartViewMode: "net", // "total" | "net" | "in" | "out"
  historyDisplay: "activity",
  historyPeriod: "weekly",
  historyStartDate: "",
  historyEndDate: ""
};

function renderAll() {
  renderTopPanel(appState, uiState);
  renderMetaInfo(appState);
  renderTabContent(appState, uiState);
}

function commit() {
  saveState(appState);
  renderAll();
}

function bindEvents() {
  document.getElementById("top-panel").addEventListener("click", (e) => {
    if (e.target.id === "btn-toggle-chart") {
      uiState.showChart = !uiState.showChart;
      renderTopPanel(appState, uiState);
      return;
    }
    const metricBtn = e.target.closest("[data-chart-metric]");
    if (metricBtn) {
      uiState.chartMetric = metricBtn.dataset.chartMetric;
      renderTopPanel(appState, uiState);
      return;
    }
    const rangeBtn = e.target.closest("[data-chart-range]");
    if (rangeBtn) {
      uiState.chartRangeMode = rangeBtn.dataset.chartRange;
      renderTopPanel(appState, uiState);
    }
    const chartViewBtn = e.target.closest("[data-chart-view]");
    if (chartViewBtn) {
      uiState.chartViewMode = chartViewBtn.dataset.chartView;
      renderTopPanel(appState, uiState);
      return;
    }
  });

  document.querySelector(".tabs").addEventListener("click", (e) => {
    const tabBtn = e.target.closest("[data-tab]");
    if (!tabBtn) return;
    uiState.activeTab = tabBtn.dataset.tab;
    renderTabContent(appState, uiState);
  });

  const tabContent = document.getElementById("tab-content");

  tabContent.addEventListener("click", (e) => {
    const newTaskBtn = e.target.closest("[data-open-new-task]");
    if (newTaskBtn) {
      openTaskModal(newTaskBtn.dataset.openNewTask);
      return;
    }

    const routineBtn = e.target.closest("[data-toggle-routine-id]");
    if (routineBtn && toggleRoutineCheck(appState, routineBtn.dataset.toggleRoutineId)) {
      commit();
      return;
    }

    const incJobBtn = e.target.closest("[data-inc-job-id]");
    if (incJobBtn && incrementJob(appState, incJobBtn.dataset.incJobId)) {
      commit();
      return;
    }

    const decJobBtn = e.target.closest("[data-dec-job-id]");
    if (decJobBtn && decrementJob(appState, decJobBtn.dataset.decJobId)) {
      commit();
      return;
    }

    const incRewardBtn = e.target.closest("[data-inc-reward-id]");
    if (incRewardBtn && claimReward(appState, incRewardBtn.dataset.incRewardId)) {
      commit();
      return;
    }

    const decRewardBtn = e.target.closest("[data-dec-reward-id]");
    if (decRewardBtn && unclaimReward(appState, decRewardBtn.dataset.decRewardId)) {
      commit();
      return;
    }

    const createCombinedBtn = e.target.closest("[data-open-create-combined]");
    if (createCombinedBtn) {
      openItemModal(null);
      return;
    }

    const editCombinedBtn = e.target.closest("[data-edit-combined-id]");
    if (editCombinedBtn) {
      const id = editCombinedBtn.dataset.editCombinedId;
      const item = (appState.combinedLogs || []).find((x) => x.id === id);
      if (item) openItemModal(item);
      return;
    }

    const delCombinedBtn = e.target.closest("[data-del-combined-id]");
    if (delCombinedBtn) {
      if (deleteCombinedLog(appState, delCombinedBtn.dataset.delCombinedId)) {
        commit();
      }
      return;
    }

    const displayChip = e.target.closest("[data-history-display]");
    if (displayChip) {
      uiState.historyDisplay = displayChip.dataset.historyDisplay;
      renderTabContent(appState, uiState);
      return;
    }

    const periodChip = e.target.closest("[data-history-period]");
    if (periodChip) {
      uiState.historyPeriod = periodChip.dataset.historyPeriod;
      renderTabContent(appState, uiState);
      return;
    }

    const editTaskBtn = e.target.closest("[data-edit-task-id]");
    if (editTaskBtn) {
      const kind = editTaskBtn.dataset.editTaskKind;
      const id = editTaskBtn.dataset.editTaskId;
      const list =
        kind === "routine"
          ? appState.routines
          : kind === "job"
            ? appState.jobs
            : appState.rewards;
      const item = (list || []).find((x) => x.id === id);
      if (item) openTaskModal(kind, item);
      return;
    }

    const delTaskBtn = e.target.closest("[data-del-task-id]");
    if (delTaskBtn) {
      const kind = delTaskBtn.dataset.delTaskKind;
      const id = delTaskBtn.dataset.delTaskId;
      if (!confirm("Hapus item ini dari daftar? Riwayat lama tetap tersimpan.")) return;
      const ok =
        kind === "routine"
          ? deleteRoutineTask(appState, id)
          : kind === "job"
            ? deleteJobTask(appState, id)
            : deleteRewardItem(appState, id);
      if (ok) commit();
      return;
    }

  });

  tabContent.addEventListener("change", (e) => {
    if (e.target.id === "history-start-date") {
      uiState.historyStartDate = e.target.value;
      renderTabContent(appState, uiState);
    } else if (e.target.id === "history-end-date") {
      uiState.historyEndDate = e.target.value;
      renderTabContent(appState, uiState);
    }
  });

  document.getElementById("item-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const editId = document.getElementById("form-edit-id").value;
    const payload = {
      title: document.getElementById("form-title").value,
      description: document.getElementById("form-desc").value,
      pointsMode: document.getElementById("form-points-mode").value,
      pointsAmount: document.getElementById("form-points-amount").value,
      moneyMode: document.getElementById("form-money-mode").value,
      moneyAmount: document.getElementById("form-money-amount").value
    };

    if (editId) {
      editCombinedLog(appState, editId, payload);
    } else {
      addCombinedLog(appState, payload);
    }

    closeItemModal();
    commit();
  });

  document.getElementById("task-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const kind = document.getElementById("task-kind").value;
    const title = document.getElementById("task-title").value;
    const description = document.getElementById("task-desc").value;
    const editId = document.getElementById("task-edit-id").value;

    if (kind === "routine") {
      const payload = {
        title,
        description,
        points: document.getElementById("task-points").value
      };
      if (editId) editRoutineTask(appState, editId, payload);
      else addRoutineTask(appState, payload);
    } else if (kind === "job") {
      const payload = {
        title,
        description,
        pointsPerClick: document.getElementById("task-points").value
      };
      if (editId) editJobTask(appState, editId, payload);
      else addJobTask(appState, payload);
    } else {
      const payload = {
        title,
        description,
        costType: document.getElementById("task-cost-type").value,
        costAmount: document.getElementById("task-cost-amount").value
      };
      if (editId) editRewardItem(appState, editId, payload);
      else addRewardItem(appState, payload);
    }


    closeTaskModal();
    commit();
  });

  document.getElementById("btn-close-modal").addEventListener("click", closeItemModal);
  document.getElementById("btn-cancel-modal").addEventListener("click", closeItemModal);
  document.getElementById("btn-close-task-modal").addEventListener("click", closeTaskModal);
  document.getElementById("btn-cancel-task-modal").addEventListener("click", closeTaskModal);

  document.getElementById("btn-export").addEventListener("click", () => {
    exportStateToJson(appState);
  });

  document.getElementById("input-import").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      appState = await importStateFromFile(file);
      renderAll();
    } catch (err) {
      alert(err.message);
    } finally {
      e.target.value = "";
    }
  });
}

async function init() {
  appState = await loadInitialState();
  bindEvents();
  renderAll();
}

init();
