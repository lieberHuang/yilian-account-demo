"use strict";

function mountDoctorView(root) {
  const summary = root.querySelector("#summary");
  const filters = root.querySelector("#filters");
  const filterError = root.querySelector("#filter-error");
  const tbody = root.querySelector("#records");
  const listCount = root.querySelector("#list-count");
  const range = root.querySelector("#range");
  const pager = root.querySelector("#pager");
  const dialog = root.querySelector("#account-dialog");
  const PAGE_SIZE = 6;
  const state = { records: demoRecords("doctors"), activeFilters: {}, page: 1, store: null, revision: 0 };
  let saveInProgress = false;
  let repNames = new Map();

  const icon = (name) => config.icons[name];
  function action(label, name, record, negative = false) {
    return `<button type="button" class="action-btn${negative ? " negative" : ""}" data-action="${name}" data-id="${escapeHtml(record.id)}">${label}</button>`;
  }

  function renderDoctor(record) {
    const chipGroup = (items) => items.length
      ? `<div class="tag-group">${items.join("")}</div>` : '<span class="cell-empty">—</span>';
    return `<tr>
      <td class="cell-code number">${escapeHtml(record.phone)}</td>
      <td>${timestamp(record.created)}</td>
      <td>${chipGroup(record.notes.map((note) => `<span class="note-chip">${escapeHtml(note)}</span>`))}</td>
      <td>${chipGroup(record.reps.map(repChip))}</td>
      <td>${tone(record.enabled ? "启用" : "停用", record.enabled ? "success" : "muted")}</td>
      <td class="cell-actions">${action(record.enabled ? "停用" : "启用", "doctor-status", record, record.enabled)}
      ${action("关联关系管理", "relations", record)}</td>
    </tr>`;
  }

  function matching(record) {
    const { keyword = "", start, end, enabled } = state.activeFilters;
    const query = keyword.trim();
    if (query && record.phone !== query) return false;
    const day = record.created.slice(0, 10);
    if ((start && day < start) || (end && day > end)) return false;
    return enabled === undefined || enabled === record.enabled;
  }

  function summaryMetrics() {
    const count = (predicate) => state.records.filter(predicate).length;
    return [
      ["all", "医生总数", state.records.length, "people", "purple"],
      ["enabled", "启用账号", count((row) => row.enabled), "check-circle", "green"],
      ["disabled", "停用账号", count((row) => !row.enabled), "off", "gray"],
      ["relations", "关联关系", state.records.reduce((total, row) => total + row.reps.length, 0), "link", "purple"],
    ];
  }

  function activeMetric() {
    const active = state.activeFilters;
    const entries = Object.keys(active).filter((key) => active[key] !== "" && active[key] !== undefined);
    if (entries.length !== 1) return "";
    if (active.enabled !== undefined) return active.enabled ? "enabled" : "disabled";
    return "";
  }

  function renderSummary() {
    const selected = activeMetric();
    summary.innerHTML = summaryMetrics().map(([key, label, count, symbol, color]) => {
      const contents = `<span class="metric-mark ${color}">${icon(symbol)}</span>
        <span class="metric-copy"><span class="metric-label">${label}</span><strong>${count}</strong></span>`;
      return key === "relations" ? `<div class="metric">${contents}</div>`
        : `<button type="button" class="metric" data-metric="${key}" aria-label="${label} ${count}，${key === "all" ? "查看全部" : "快速筛选"}"${key !== "all" ? ` aria-pressed="${selected === key}"` : ""}>${contents}${icon("forward")}</button>`;
    }).join("");
  }

  function renderList() {
    const results = state.records.filter(matching);
    const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
    state.page = Math.min(state.page, pageCount);
    const offset = (state.page - 1) * PAGE_SIZE;
    const rows = results.slice(offset, offset + PAGE_SIZE);
    tbody.innerHTML = rows.length ? rows.map(renderDoctor).join("") :
      `<tr><td class="empty" colspan="6">${icon("search")}<strong>没有匹配的账号</strong>试试调整条件或重置筛选。</td></tr>`;
    listCount.textContent = `${results.length} 个账号`;
    range.textContent = results.length ? `显示第 ${offset + 1}–${offset + rows.length} 条，共 ${results.length} 条` : "共 0 条";
    const pageButton = (target, label, content, disabled = false, current = false) =>
      `<button class="page-btn" type="button" data-page="${target}" aria-label="${label}"${disabled ? " disabled" : ""}${current ? ' aria-current="page"' : ""}>${content}</button>`;
    const pages = new Set([1, pageCount, state.page - 1, state.page, state.page + 1]);
    const visible = [...pages].filter((page) => page >= 1 && page <= pageCount).sort((a, b) => a - b);
    const pageNumbers = visible.map((page, index) =>
      (index > 0 && page - visible[index - 1] > 1 ? '<span aria-hidden="true">…</span>' : "")
      + pageButton(page, `第 ${page} 页`, page, false, page === state.page)).join("");
    pager.innerHTML = pageButton(state.page - 1, "上一页", icon("back"), state.page === 1)
      + pageNumbers + pageButton(state.page + 1, "下一页", icon("forward"), state.page === pageCount);
  }

  function render() {
    renderSummary();
    renderList();
  }

  function syncDateInputs() {
    for (const input of filters.querySelectorAll('input[type="date"]')) {
      input.classList.toggle("is-empty", !input.value);
    }
  }

  function setFilterError(message = "") {
    filterError.textContent = message;
    filterError.hidden = !message;
  }

  function clearSearch() {
    filters.reset();
    setFilterError();
    state.activeFilters = {};
    state.page = 1;
    syncDateInputs();
  }

  filters.addEventListener("input", () => {
    syncDateInputs();
    if (!filterError.hidden) setFilterError();
  });
  filters.addEventListener("submit", (event) => {
    event.preventDefault();
    const next = Object.fromEntries(new FormData(filters));
    if (next.start && next.end && next.start > next.end) {
      setFilterError("结束日期应晚于或等于开始日期。");
      filters.elements.end.focus();
      return;
    }
    setFilterError();
    state.activeFilters = next;
    state.page = 1;
    render();
  });
  root.querySelector("#clear-filters").addEventListener("click", () => {
    clearSearch();
    render();
  });
  summary.addEventListener("click", (event) => {
    const key = event.target.closest("[data-metric]")?.dataset.metric;
    if (!key) return;
    const selected = activeMetric();
    clearSearch();
    if (key !== selected) {
      if (key === "enabled" || key === "disabled") state.activeFilters.enabled = key === "enabled";
    }
    render();
    summary.querySelector(`[data-metric="${key}"]`)?.focus();
  });
  pager.addEventListener("click", (event) => {
    const button = event.target.closest("[data-page]");
    if (!button || button.disabled) return;
    state.page = Number(button.dataset.page);
    renderList();
    pager.querySelector('[aria-current="page"]')?.focus();
  });

  const { show: showDialog, close: closeDialog, error: dialogError, notify } = createOverlay(root, () => saveInProgress);

  async function saveRecords(getNext, message, after) {
    if (saveInProgress) return;
    saveInProgress = true;
    const buttons = [...dialog.querySelectorAll("button:not(:disabled)")];
    buttons.forEach((button) => { button.disabled = true; });
    let next;
    let conflict;
    try {
      next = await getNext();
      if (state.store) conflict = await state.store.set(next, state.revision);
    } catch {
      dialogError("当前浏览器无法保存这次更改，请重试。");
      return;
    } finally {
      buttons.forEach((button) => { button.disabled = false; });
      saveInProgress = false;
    }
    if (conflict) {
      state.records = conflict.records;
      state.revision = conflict.revision;
      closeDialog();
      render();
      notify("另一个标签页已保存更改。已载入最新数据，请重新操作。");
      return;
    }
    if (state.store) state.revision += 1;
    state.records = next;
    after?.();
    render();
    if (message) notify(state.store ? message : `${message}（仅本次打开有效）`);
  }

  const updateRecord = (record, update) => state.records.map((item) => item.id === record.id ? { ...item, ...update } : item);

  function confirmDoctorStatus(record) {
    const stopping = record.enabled;
    showDialog({
      title: stopping ? "停用医生账号？" : "启用医生账号？", subtitle: record.phone,
      body: stopping ? "<p>停用后，该手机号将无法登录。</p>" : "<p>启用后，该手机号恢复登录权限。</p>",
      footer: cancelButton + submitButton(stopping ? "确认停用" : "确认启用", stopping ? "danger" : "primary"),
      submit: () => saveRecords(() => updateRecord(record, { enabled: !stopping }), stopping ? "医生账号已停用" : "医生账号已启用", closeDialog),
    });
  }

  function manageRelations(record) {
    const list = record.reps.map((id) => {
      const name = repNames.get(id);
      return `<li class="relation"><div class="relation-text"><div>${repChip(id)}</div>
        ${name ? `<span>${escapeHtml(name)}</span>` : ""}</div>
        <button class="btn outline-danger" type="button" data-unlink="${escapeHtml(id)}" aria-label="解除与 ${escapeHtml(id)} 的关联">解除关联</button></li>`;
    }).join("");
    showDialog({
      title: "关联关系管理", subtitle: `医生 ${record.phone} / ${record.reps.length} 位关联代表`,
      body: list ? `<ul class="relations">${list}</ul>` : `<div class="empty">${icon("link")}<strong>暂无关联代表</strong></div>`,
      footer: '<button class="btn primary" type="button" data-close>完成</button>',
    });
    dialog.querySelectorAll("[data-unlink]").forEach((button) => button.addEventListener("click", () => confirmUnlink(record, button.dataset.unlink)));
  }

  function confirmUnlink(record, id) {
    showDialog({
      title: "解除代表关联？", subtitle: `医生 ${record.phone} / 代表 ${id}`,
      body: "<p>解除后，该医生账号的关联代表列表将移除该工号。</p>",
      footer: '<button class="btn" type="button" id="back-relations">返回</button>' + submitButton("确认解除", "danger"),
      submit: () => saveRecords(() => updateRecord(record, updateBindings(record, bindingsFor(record).filter(({ repId }) => repId !== id))), "已解除关联", () => {
        manageRelations(state.records.find((item) => item.id === record.id));
      }),
    });
    dialog.querySelector("#back-relations").addEventListener("click", () => manageRelations(record));
  }

  const actions = {
    "doctor-status": confirmDoctorStatus, relations: manageRelations,
  };
  tbody.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button || button.disabled) return;
    const record = state.records.find((item) => item.id === button.dataset.id);
    if (record) actions[button.dataset.action]?.(record);
  });

  async function init() {
    syncDateInputs();
    filters.querySelector('button[type="submit"]').disabled = true;
    try {
      const { store, records, revision } = await readCollection("doctors");
      Object.assign(state, { store, records, revision });
      const { records: reps } = await readCollection("representatives");
      repNames = new Map(reps.map(({ id, name }) => [id, name]));
    } catch {
      state.store = null;
    }
    if (!root.isConnected) return;
    filters.querySelector('button[type="submit"]').disabled = false;
    render();
    if (!state.store) notify("浏览器本地保存不可用。本次更改将在关闭页面后清除。");
  }
  init();
}
