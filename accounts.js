"use strict";

function mountAccountView(root, config, exactId, clearExactId) {
  const isRep = config.page === "representatives";
  const statuses = {
    "在职": "success", "离职": "muted", "未激活": "muted",
    "已签署CA": "purple", "未上传材料": "warn", "已生成": "aqua",
    "待生成": "blue", "未生成": "muted", "材料待审核": "warn",
    "已驳回待重新上传": "red", "启用": "success", "停用": "muted",
  };
  const statusDescriptions = {
    "未激活": "代表尚未登录并校验工号",
    "已签署CA": "代表已签署 CA",
    "未上传材料": "代表已签署 CA，尚未上传材料",
    "材料待审核": "代表已上传素材，等待审核",
  };

  const summary = root.querySelector("#summary");
  const filters = root.querySelector("#filters");
  const filterError = root.querySelector("#filter-error");
  const tbody = root.querySelector("#records");
  const listCount = root.querySelector("#list-count");
  const range = root.querySelector("#range");
  const pager = root.querySelector("#pager");
  const dialog = root.querySelector("#account-dialog");
  const PAGE_SIZE = 6;
  const state = { records: demoRecords(config.page), activeFilters: {}, page: 1, store: null, revision: 0 };
  let saveInProgress = false;
  let repNames = new Map();

  const icon = (name) => config.icons[name];
  function status(text, note = statusDescriptions[text]) {
    return `<span class="status ${statuses[text] ?? "muted"}"${note ? ` title="${escapeHtml(note)}"` : ""}>${escapeHtml(text)}</span>`;
  }

  function action(label, name, record, options = {}) {
    return `<button type="button" class="action-btn${options.negative ? " negative" : ""}" data-action="${name}" data-id="${escapeHtml(record.id)}"${options.disabled ? " disabled" : ""}${options.title ? ` title="${escapeHtml(options.title)}"` : ""}>${label}</button>`;
  }

  function renderRepresentative(record) {
    const workflow = [];
    if (record.digital === "材料待审核") workflow.push(action("审核", "review", record));
    if (record.digital === "待生成") {
      workflow.push(action("模拟生成", "generate", record, {
        disabled: record.employment === "离职",
        title: record.employment === "离职" ? "该代表已离职，无法生成新视频" : "模拟数字人生成完成",
      }));
    }
    workflow.push(action("修改", "edit", record));
    workflow.push(action(record.employment === "在职" ? "离职" : "启用", "employment", record, {
      negative: record.employment === "在职",
    }));
    const rejection = record.digital === "已驳回待重新上传" && record.lastSms
      ? `已记录模拟短信（${record.lastSms.at}），短信模板待定` : undefined;

    return `<tr>
      <td class="cell-code number" title="${record.archived ? "已建档" : "未建档"}">${escapeHtml(record.id)}</td>
      <td class="number">${escapeHtml(record.phone)}</td>
      <td class="cell-name">${escapeHtml(record.name)}</td>
      <td>${timestamp(record.created)}</td><td>${timestamp(record.digitalAt)}</td><td>${timestamp(record.accountAt)}</td>
      <td>${status(record.employment)}</td><td>${status(record.account)}</td><td>${status(record.digital, rejection)}</td>
      <td class="cell-actions">${workflow.join("")}</td>
    </tr>`;
  }

  function repLink(id) {
    return `<a class="rep-chip" href="?rep=${encodeURIComponent(id)}" title="查看代表账号 ${escapeHtml(id)}">${escapeHtml(id)}</a>`;
  }

  function renderDoctor(record) {
    const chipGroup = (items) => items.length
      ? `<div class="tag-group">${items.join("")}</div>` : '<span class="cell-empty">—</span>';
    return `<tr>
      <td class="cell-code number">${escapeHtml(record.phone)}</td>
      <td>${timestamp(record.created)}</td>
      <td>${chipGroup(record.notes.map((note) => `<span class="note-chip">${escapeHtml(note)}</span>`))}</td>
      <td>${chipGroup(record.reps.map(repLink))}</td>
      <td>${status(record.enabled ? "启用" : "停用")}</td>
      <td class="cell-actions">${action(record.enabled ? "停用" : "启用", "doctor-status", record, { negative: record.enabled })}
      ${action("关联关系管理", "relations", record)}</td>
    </tr>`;
  }

  function matching(record) {
    const { keyword = "", exactId, start, end, archive, employment, account, digital, enabled } = state.activeFilters;
    const query = keyword.trim().toUpperCase();
    if (exactId && record.id !== exactId) return false;
    if (!exactId && query && record.phone !== query && (!isRep || !record.id.toUpperCase().includes(query))) return false;
    const day = record.created.slice(0, 10);
    if ((start && day < start) || (end && day > end)) return false;
    if (!isRep) return enabled === undefined || enabled === record.enabled;
    if (archive && record.archived !== (archive === "已建档")) return false;
    return (!employment || record.employment === employment)
      && (!account || record.account === account)
      && (!digital || record.digital === digital);
  }

  function summaryMetrics() {
    const count = (predicate) => state.records.filter(predicate).length;
    return isRep ? [
      ["all", "代表总数", state.records.length, "people", "purple"],
      ["review", "材料待审核", count((row) => row.digital === "材料待审核"), "review", "orange"],
      ["generated", "数字人已生成", count((row) => row.digital === "已生成"), "video", "green"],
      ["departed", "离职代表", count((row) => row.employment === "离职"), "off", "gray"],
    ] : [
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
    if (active.digital === "材料待审核") return "review";
    if (active.digital === "已生成") return "generated";
    if (active.employment === "离职") return "departed";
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
    tbody.innerHTML = rows.length ? rows.map(isRep ? renderRepresentative : renderDoctor).join("") :
      `<tr><td class="empty" colspan="${isRep ? 10 : 6}">${icon("search")}<strong>没有匹配的账号</strong>试试调整条件或重置筛选。</td></tr>`;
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
    clearExactId();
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
    clearExactId();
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
      if (key === "review") state.activeFilters.digital = "材料待审核";
      if (key === "generated") state.activeFilters.digital = "已生成";
      if (key === "departed") state.activeFilters.employment = "离职";
      if (key === "enabled" || key === "disabled") state.activeFilters.enabled = key === "enabled";
    }
    if (isRep) {
      filters.elements.digital.value = state.activeFilters.digital ?? "";
      filters.elements.employment.value = state.activeFilters.employment ?? "";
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
  const subtitle = (record) => isRep ? `${record.name}  /  ${record.id}` : record.phone;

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
    } catch (error) {
      dialogError(error instanceof DemoInputError ? error.message : "当前浏览器无法保存这次更改。包含上传素材时，可以尝试使用更小的文件。");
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

  class DemoInputError extends Error {}
  const updateRecord = (record, update) => state.records.map((item) => item.id === record.id ? { ...item, ...update } : item);

  function changeDigital(record, digital, time = now()) {
    return record.digital === digital ? {} : { digital, digitalAt: time };
  }

  function openCreate() {
    const field = (name, label, input) => `<div class="field"><label for="new-${name}" class="field-label">${label}<span class="required" aria-hidden="true">*</span></label>
     <input class="control" id="new-${name}" name="${name}" ${input} required autocomplete="off"></div>`;
    showDialog({
      title: "新建代表账号",
      body: field("employee", "工号", 'maxlength="24" placeholder="例如 DB-26119"')
        + field("phone", "手机号", 'type="tel" inputmode="numeric" pattern="1[0-9]{10}" maxlength="11" placeholder="请输入 11 位手机号"')
        + field("person", "姓名", 'maxlength="30" placeholder="请输入代表姓名"')
        + '<p class="helper">新账号初始为在职、未激活、未建档，数字人状态为未生成。</p>',
      footer: cancelButton + submitButton("创建账号"),
      focus: "#new-employee",
      submit: (form) => {
        const data = new FormData(form);
        const id = data.get("employee").trim();
        const phone = data.get("phone").trim();
        const name = data.get("person").trim();
        if (!id || !name) {
          dialogError("请填写工号和姓名。");
          return;
        }
        if (state.records.some((record) => record.id.toUpperCase() === id.toUpperCase())) {
          dialogError("该工号已存在，请核对后重试。");
          return;
        }
        if (state.records.some((record) => record.phone === phone)) {
          dialogError("该手机号已绑定其他代表账号。");
          return;
        }
        const created = now();
        const record = {
          id, phone, name, created, digitalAt: created, accountAt: created,
          employment: "在职", account: "未激活", digital: "未生成", archived: false, material: {},
        };
        saveRecords(() => [record, ...state.records], "代表账号已创建", () => {
          clearSearch();
          closeDialog();
        });
      },
    });
  }
  root.querySelector("#new-account")?.addEventListener("click", openCreate);

  function renderMaterial(material, kind) {
    const item = material[kind];
    const isPhoto = kind === "photo";
    const label = isPhoto ? "照片" : "录音";
    const url = item?.sample ? (isPhoto ? config.samplePhoto : config.sampleAudio) : item?.url;
    if (!url) return `<div class="material-missing">暂无${label}</div>`;
    const media = isPhoto
      ? `<div class="photo-view"><img src="${escapeHtml(url)}" alt="用于审核的代表照片"></div>`
      : `<div class="audio-view"><audio controls preload="metadata" aria-label="试听代表录音" src="${escapeHtml(url)}">当前浏览器无法播放这段录音。</audio></div>`;
    return media + `<p class="helper material-filename">${escapeHtml(item.name)}</p>`;
  }

  function materialPanel(material, kind, editable) {
    const label = kind === "photo" ? "照片" : "录音";
    return `<section class="material"><h3>${icon(kind === "photo" ? "photo" : "sound")}${label}</h3>
      <div data-preview="${kind}">${renderMaterial(material, kind)}</div>
      ${editable ? `<input type="file" name="${kind}" class="file-control" accept="${kind === "photo" ? "image/*" : "audio/*"}" aria-label="选择${label}文件">` : ""}</section>`;
  }

  function reviewMaterials(record) {
    const body = `<div class="material-grid">${materialPanel(record.material, "photo", false)}${materialPanel(record.material, "audio", false)}</div>
      <p class="notice">通过后进入待生成。拒绝后可重新上传素材，并记录一次模拟短信通知。</p>`;
    showDialog({
      title: "审核数字人素材", subtitle: subtitle(record), wide: true, body,
      footer: '<button class="btn outline-danger first-action" type="button" id="reject">拒绝</button>' + cancelButton + submitButton("通过审核"),
      focus: ".dialog-head .icon-btn",
      submit: () => saveRecords(() => updateRecord(record, changeDigital(record, "待生成")), "审核已通过，数字人进入待生成", closeDialog),
    });
    dialog.querySelector("#reject").addEventListener("click", () => confirmRejection(record));
  }

  function confirmRejection(record) {
    showDialog({
      title: "拒绝数字人素材", subtitle: subtitle(record),
      body: `<p>拒绝后，数字人状态将切换为<strong>已驳回待重新上传</strong>。</p>
        <p class="notice">将为手机号 <strong>${escapeHtml(record.phone)}</strong> 记录一次模拟短信通知。短信模板待定。</p>`,
      footer: '<button type="button" class="btn" id="back-review">返回审核</button>' + submitButton("确认拒绝", "danger"),
      submit: () => {
        const at = now();
        saveRecords(() => updateRecord(record, {
          ...changeDigital(record, "已驳回待重新上传", at),
          lastSms: { at, phone: record.phone, template: "待定" },
        }), "素材已驳回，已记录模拟短信通知", closeDialog);
      },
    });
    dialog.querySelector("#back-review").addEventListener("click", () => reviewMaterials(record));
  }

  function fileData(file, kind) {
    if (!file.type.startsWith(kind === "photo" ? "image/" : "audio/")) {
      throw new DemoInputError(kind === "photo" ? "请选择图片文件。" : "请选择音频文件。");
    }
    if (file.size > 8 * 1024 * 1024) throw new DemoInputError("请选择不超过 8 MB 的素材。");
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new DemoInputError("无法读取选中的文件，请重新选择。"));
      reader.onload = () => resolve({ name: file.name, url: reader.result });
      reader.readAsDataURL(file);
    });
  }

  function editMaterials(record) {
    const pending = {};
    const invalid = new Set();
    const controls = new Map();
    showDialog({
      title: "修改数字人素材", subtitle: subtitle(record), wide: true,
      body: `<div class="material-grid">${materialPanel(record.material, "photo", true)}${materialPanel(record.material, "audio", true)}</div>
        <p class="helper">可单独替换照片或录音。两项素材齐全后进入待审核。</p>`,
      footer: cancelButton + submitButton("保存素材"),
      submit: () => {
        if (controls.size) {
          dialogError("素材正在读取，请稍候。");
          return;
        }
        if (invalid.size) {
          dialogError("请重新选择无法读取的素材。");
          return;
        }
        if (!Object.keys(pending).length) {
          dialogError("请选择要替换的照片或录音。");
          return;
        }
        const material = { ...record.material, ...pending };
        const complete = material.photo && material.audio;
        const at = now();
        const accountChange = complete && record.account === "未上传材料" ? { account: "已签署CA", accountAt: at } : {};
        saveRecords(() => updateRecord(record, {
          material, archived: record.archived || Boolean(complete), ...accountChange, ...changeDigital(record, complete ? "材料待审核" : "未生成", at),
        }), complete ? "素材已保存，等待审核" : "素材已保存，补齐后可进入审核", closeDialog);
      },
    });
    dialog.querySelectorAll('input[type="file"]').forEach((input) => {
      const kind = input.name;
      const editor = input.form;
      input.addEventListener("change", async () => {
        const file = input.files[0];
        const stamp = Symbol();
        controls.set(kind, stamp);
        invalid.delete(kind);
        delete pending[kind];
        try {
          const data = file ? await fileData(file, kind) : null;
          if (!editor.isConnected || !dialog.open || controls.get(kind) !== stamp) return;
          if (data) pending[kind] = data;
          editor.querySelector(`[data-preview="${kind}"]`).innerHTML = renderMaterial({ ...record.material, ...pending }, kind);
          if (!invalid.size) dialog.querySelector(".dialog-error").hidden = true;
        } catch (error) {
          if (editor.isConnected && dialog.open && controls.get(kind) === stamp) {
            invalid.add(kind);
            editor.querySelector(`[data-preview="${kind}"]`).innerHTML = renderMaterial(record.material, kind);
            dialogError(error.message);
          }
        } finally {
          if (controls.get(kind) === stamp) controls.delete(kind);
        }
      });
    });
  }

  function confirmEmployment(record) {
    const departing = record.employment === "在职";
    const employment = departing ? "离职" : "在职";
    showDialog({
      title: departing ? "将代表设为离职？" : "启用代表账号？", subtitle: subtitle(record),
      body: departing
        ? "<p>离职后，该代表的数字人将暂停生成新视频。已有视频仍可使用。</p>"
        : "<p>启用后，代表恢复在职，其数字人可继续生成视频。</p>",
      footer: cancelButton + submitButton(departing ? "确认离职" : "确认启用", departing ? "danger" : "primary"),
      submit: () => saveRecords(() => updateRecord(record, { employment }), `代表已设为${employment}`, closeDialog),
    });
  }

  function generateDigital(record) {
    if (record.employment !== "在职" || record.digital !== "待生成") return;
    showDialog({
      title: "模拟数字人生成完成", subtitle: subtitle(record),
      body: "<p>确认后，数字人状态将切换为<strong>已生成</strong>，并记录此次状态的切换时间。</p>",
      footer: cancelButton + submitButton("确认完成"),
      submit: () => saveRecords(() => updateRecord(record, changeDigital(record, "已生成")), "数字人已生成（模拟）", closeDialog),
    });
  }

  function confirmDoctorStatus(record) {
    const stopping = record.enabled;
    showDialog({
      title: stopping ? "停用医生账号？" : "启用医生账号？", subtitle: subtitle(record),
      body: stopping ? "<p>停用后，该手机号将无法登录。</p>" : "<p>启用后，该手机号恢复登录权限。</p>",
      footer: cancelButton + submitButton(stopping ? "确认停用" : "确认启用", stopping ? "danger" : "primary"),
      submit: () => saveRecords(() => updateRecord(record, { enabled: !stopping }), stopping ? "医生账号已停用" : "医生账号已启用", closeDialog),
    });
  }

  function manageRelations(record) {
    const list = record.reps.map((id) => {
      const name = repNames.get(id);
      return `<li class="relation"><div class="relation-text"><div>${repLink(id)}</div>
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
    review: reviewMaterials, edit: editMaterials, employment: confirmEmployment, generate: generateDigital,
    "doctor-status": confirmDoctorStatus, relations: manageRelations,
  };
  tbody.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button || button.disabled) return;
    const record = state.records.find((item) => item.id === button.dataset.id);
    if (record) actions[button.dataset.action]?.(record);
  });

  async function init() {
    if (isRep && exactId) {
      state.activeFilters = { keyword: exactId, exactId };
      filters.elements.keyword.value = exactId;
    }
    syncDateInputs();
    filters.querySelector('button[type="submit"]').disabled = true;
    if (isRep) root.querySelector("#new-account").disabled = true;
    try {
      const { store, records, revision } = await readCollection(config.page);
      Object.assign(state, { store, records, revision });
      if (!isRep) {
        const { records: reps } = await readCollection("representatives");
        repNames = new Map(reps.map(({ id, name }) => [id, name]));
      }
    } catch {
      state.store = null;
    }
    if (!root.isConnected) return;
    filters.querySelector('button[type="submit"]').disabled = false;
    if (isRep) root.querySelector("#new-account").disabled = false;
    render();
    if (!state.store) notify("浏览器本地保存不可用。本次更改将在关闭页面后清除。");
  }
  init();
}
