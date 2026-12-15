"use strict";

const VIDEO_TYPES = { oral: "口播", drama: "情景剧" };
const VIDEO_STATES = {
  queued: ["待生成", "muted"],
  generating: ["生成中", "blue"],
  review: ["待审核", "warn"],
  completed: ["生成成功", "success"],
};
const SAMPLE_VIDEOS = {
  welcome: { title: "代表欢迎视频", file: "assets/welcome.mp4" },
  product: { title: "同样叫胸腺肽，为什么选胸腺法新", file: "assets/product.mp4" },
  perioperative: { title: "肺癌围术期，指南为什么把胸腺法新写进去了", file: "assets/perioperative.mp4" },
  pd1: { title: "PD-1 时代，免疫调节剂还能一起用吗？", file: "assets/pd1.mp4" },
};
const WORKBENCH_KEY = "video-workbench";
const QUEUE_MS = 3000;
const GENERATION_MS = 6000;

const waitingFor = (state, milliseconds, changedAt = now()) => ({
  state, changedAt, nextAt: Date.now() + milliseconds,
});
const videoStatus = (state) => tone(...VIDEO_STATES[state]);
const titleCase = (value) => String(value ?? "").trim().toLocaleLowerCase("zh-CN");
const includes = (value, query) => titleCase(value).includes(titleCase(query));
const canGenerate = (rep) => rep?.employment === "在职" && rep.digital === "已生成";
const cellCode = (value) => `<span class="cell-code number">${escapeHtml(value)}</span>`;
const formField = (label, control) =>
  `<label class="field"><span class="field-label">${label}</span>${control}</label>`;
const textField = (name, label, placeholder, attrs = "") =>
  formField(label, `<input class="control" name="${name}" placeholder="${escapeHtml(placeholder)}" ${attrs}>`);
const dateField = (name, label) => formField(label,
  `<span class="work-date"><input class="control is-empty" name="${name}" type="date">
    <span class="date-placeholder" aria-hidden="true">选择日期</span></span>`);
const button = (label, action, id = "", variant = "", isLink = false) =>
  `<button type="button" class="${isLink ? "action-btn" : "btn"} ${variant}" data-act="${action}" data-id="${escapeHtml(id)}">${label}</button>`;
const row = (cells, hasActions = true) => `<tr>${cells.map((cell, index) => `<td${hasActions && index === cells.length - 1 ? ' class="cell-actions"' : ""}>${cell}</td>`).join("")}</tr>`;

function makeOrder(script, repId, serial, at = now()) {
  return {
    id: `VD-${String(serial).padStart(5, "0")}`,
    scriptId: script.id, scriptName: script.name, title: script.name, text: script.text, sample: script.sample, type: script.type,
    repId, startedAt: at, attempt: 1,
    ...waitingFor("queued", QUEUE_MS, at),
  };
}

function seedWorkbench() {
  const scripts = [
    { id: "SC-001", type: "oral", name: "代表欢迎视频", sample: "welcome", text: "各位医生您好，我是您的医学信息代表。欢迎查看本期医学资料。如需了解资料来源或联系支持，可在对应服务入口留言。", uploader: "陈嘉宁", uploadedAt: "2026-11-18 09:15", share: true, unique: true },
    { id: "SC-002", type: "oral", name: "同样叫胸腺肽，为什么选胸腺法新", sample: "product", text: "本期介绍如何查阅胸腺法新相关的产品资料。请以经批准的药品说明书及审核通过的材料为准。", uploader: "陈嘉宁", uploadedAt: "2026-11-24 14:00", share: true, unique: false },
    { id: "SC-003", type: "oral", name: "医学资料获取指引", sample: "welcome", text: "如需取得最新版资料，可通过医学信息服务入口提交需求，并注明希望核对的资料名称。", uploader: "许佳怡", uploadedAt: "2026-12-04 11:25", share: false, unique: false },
    { id: "SC-004", type: "drama", name: "肺癌围术期，指南为什么把胸腺法新写进去了", sample: "perioperative", text: "医生与医学信息代表讨论如何查阅围术期相关的指南原文，以及如何核对证据与适用范围。", uploader: "许佳怡", uploadedAt: "2026-11-25 10:30", share: true, unique: true },
    { id: "SC-005", type: "drama", name: "PD-1 时代，免疫调节剂还能一起用吗？", sample: "pd1", text: "医生提出关于联合使用的资料需求，医学信息代表说明可供查阅的原始资料及反馈渠道。", uploader: "陈嘉宁", uploadedAt: "2026-11-30 15:05", share: true, unique: false },
    { id: "SC-006", type: "drama", name: "医学资料核对与反馈", sample: "perioperative", text: "讨论如何提交资料核对申请，并记录报告中的出处和版本信息。", uploader: "许佳怡", uploadedAt: "2026-12-08 10:05", share: false, unique: false },
  ];
  const sampleOrders = [
    [0, "DB-26117", "completed", "2026-12-02 11:18"],
    [0, "DB-26112", "completed", "2026-12-03 09:45"],
    [0, "DB-26109", "review", "2026-12-11 13:47"],
    [1, "DB-26117", "review", "2026-12-13 09:27"],
    [2, "DB-26117", "queued", "2026-12-14 15:16"],
    [3, "DB-26117", "completed", "2026-12-09 10:00"],
    [3, "DB-26109", "review", "2026-12-12 15:18"],
    [4, "DB-26109", "generating", "2026-12-14 15:20"],
  ];
  const orders = sampleOrders.map(([index, rep, state, at], offset) => ({
    ...makeOrder(scripts[index], rep, offset + 1001, at),
    state, nextAt: state === "generating" ? Date.now() + GENERATION_MS : Date.now() + QUEUE_MS,
  }));
  return { scripts, orders, nextOrder: 1001 + orders.length, nextScript: 7 };
}

const initialWorkbench = seedWorkbench();
const seededDepartures = new Map(demoRecords("representatives").filter(({ closedAt }) => closedAt)
  .map((record) => [record.id, record]));

function departuresFor(representatives) {
  return representatives.flatMap((record) => {
    if (record.employment !== "离职") return [];
    const seed = seededDepartures.get(record.id);
    const original = seed?.phone === record.phone && seed.created === record.created ? seed : {};
    const closedAt = record.closedAt ?? original.closedAt;
    const accountClosed = record.accountClosed ?? Boolean(closedAt);
    return accountClosed ? [{ ...record, leftAt: record.leftAt ?? original.leftAt, closedAt }] : [];
  });
}

function reactToTime(workbench, repsById) {
  const currentTime = Date.now();
  let changed = false;
  const orders = workbench.orders.map((order) => {
    if (!["queued", "generating"].includes(order.state) || order.nextAt > currentTime || !canGenerate(repsById.get(order.repId))) return order;
    changed = true;
    if (order.state === "queued" && order.nextAt + GENERATION_MS > currentTime) {
      return { ...order, state: "generating", changedAt: now(), nextAt: order.nextAt + GENERATION_MS };
    }
    return { ...order, state: "review", changedAt: now(), nextAt: null };
  });
  return changed ? { ...workbench, orders } : workbench;
}

const WORK_PAGES = {
  videos: {
    description: "查看生成进度、预览成片并执行人工审核。",
    filters: [["title", "视频标题", "输入标题关键词"], ["script", "对应脚本", "输入脚本名称或编号"], ["employee", "工号", "输入代表工号"]],
    columns: ["视频 ID", "视频标题", "对应脚本", "代表工号", "视频状态", "发起时间", "状态切换时间", "操作"],
  },
  scripts: {
    description: "管理口播及情景剧脚本、样片与使用规则。",
    filters: [["name", "脚本名称", "输入脚本名称"]],
    columns: ["编号", "脚本名称", "上传时间", "上传人", "类型", "是否生成", "是否支持分享", "唯一关联性", "操作"],
  },
  relationships: {
    description: "按代表查看关联医生和已生成的视频，维护绑定关系。",
    filters: [["employee", "代表工号", "输入代表工号"], ["phone", "代表手机号", "输入完整手机号", 'type="tel" inputmode="numeric" maxlength="11"']],
    columns: ["代表工号", "创建时间", "当前状态", "关联医生情况", "已生成口播", "已生成情景剧", "操作"],
  },
  departures: {
    description: "查询已离职且账号已关闭的代表。",
    filters: [
      ["employee", "代表工号", "输入代表工号"],
      ["name", "代表姓名", "输入姓名关键词"],
      ["phone", "代表手机号", "输入完整手机号", 'type="tel" inputmode="numeric" maxlength="11"'],
      ["start", "离职起始日期"],
      ["end", "离职结束日期"],
    ],
    columns: ["代表工号", "姓名", "手机号", "离职时间", "账号关闭时间", "在职状态", "账号状态"],
  },
};

function operationsContent(page) {
  const outline = WORK_PAGES[page];
  const hasTabs = page === "videos" || page === "scripts";
  const tabs = Object.entries(VIDEO_TYPES).map(([type, label]) => `<button class="work-tab" id="tab-${type}" role="tab" type="button" data-type="${type}" aria-controls="work-panel">${label}</button>`).join("");
  return `<main class="content work-view" aria-busy="true">
    <div class="heading">
      <div><h1 tabindex="-1">${config.titles[page]}</h1><p>${outline.description}</p></div>
      <div data-primary></div>
    </div>
    ${hasTabs ? `<div class="work-tabs" role="tablist" aria-label="视频类型">${tabs}</div>` : ""}
    <div id="work-panel"${hasTabs ? ' role="tabpanel" aria-labelledby="tab-oral"' : ""}>
      <section class="panel filter-panel" aria-label="搜索筛选">
        <div class="panel-title">${config.icons.filter}<h2>搜索筛选</h2></div>
        <form class="work-filters" data-filters>
          ${outline.filters.map(([name, label, placeholder, attrs]) =>
            placeholder === undefined ? dateField(name, label) : textField(name, label, placeholder, attrs)).join("")}
          <div class="filter-actions"><button class="btn" data-reset type="button">重置</button><button class="btn primary" type="submit">${config.icons.search}查询</button></div>
          ${page === "departures" ? '<p class="filter-error" data-date-error role="alert" hidden>结束日期应晚于或等于开始日期。</p>' : ""}
        </form>
      </section>
      <section class="panel" aria-labelledby="list-title">
        <div class="list-head"><div class="list-title"><h2 id="list-title">${config.titles[page]}列表</h2><span class="list-count" data-count>—</span></div><span class="scroll-note">滑动查看完整列表</span></div>
        <div class="table-scroll" tabindex="0" role="region" aria-labelledby="list-title">
          <table class="work-table ${page}-table"><thead><tr>${outline.columns.map((name) => `<th scope="col">${name}</th>`).join("")}</tr></thead>
            <tbody data-records><tr><td colspan="${outline.columns.length}" class="empty">正在读取记录…</td></tr></tbody>
          </table>
        </div>
        <div class="list-foot"><span data-range></span><nav class="pager" data-pager aria-label="列表分页"></nav></div>
      </section>
    </div>
    <dialog aria-labelledby="dialog-title"></dialog>
    <div class="toast" role="status" hidden></div>
  </main>`;
}

function videoRow(order) {
  const secondary = `<span class="row-secondary">${escapeHtml(order.scriptId)}</span>`;
  return row([
    cellCode(order.id),
    `<span class="work-title">${escapeHtml(order.title)}</span>`,
    `<span class="work-title work-secondary">${escapeHtml(order.scriptName)}</span>${secondary}`,
    repChip(order.repId),
    videoStatus(order.state),
    timestamp(order.startedAt),
    timestamp(order.changedAt),
    button("预览", "preview", order.id, "", true) + (order.state === "review" ? button("审核", "review", order.id, "", true) : ""),
  ]);
}

function scriptRow(script, orders) {
  const generated = orders.some((order) => order.scriptId === script.id && order.state === "completed");
  return row([
    cellCode(script.id), `<span class="work-title">${escapeHtml(script.name)}</span>`, timestamp(script.uploadedAt), escapeHtml(script.uploader),
    tone(VIDEO_TYPES[script.type], "purple"),
    tone(generated ? "已生成" : "未生成", generated ? "success" : "muted"),
    escapeHtml(script.share ? "是" : "否"), escapeHtml(script.unique ? "已开启" : "未开启"),
    button("查看", "script-preview", script.id, "", true) + button("编辑", "script-edit", script.id, "", true),
  ]);
}

function relationshipRow(rep, doctors, orders) {
  const count = doctors.filter(({ reps }) => reps.includes(rep.id)).length;
  const completed = orders.filter(({ repId, state }) => repId === rep.id && state === "completed");
  return row([
    cellCode(rep.id), timestamp(rep.created), tone(rep.employment, rep.employment === "在职" ? "success" : "muted"),
    `<span class="number">${count} 位</span>`,
    `<span class="number">${completed.filter(({ type }) => type === "oral").length} 条</span>`,
    `<span class="number">${completed.filter(({ type }) => type === "drama").length} 条</span>`,
    button("查看", "relationship", rep.id, "", true),
  ]);
}

function departureRow(rep) {
  const recordedTime = (time) => time ? timestamp(time) : '<span class="cell-empty">未记录</span>';
  return row([
    cellCode(rep.id),
    escapeHtml(rep.name),
    `<span class="number">${escapeHtml(rep.phone)}</span>`,
    recordedTime(rep.leftAt),
    recordedTime(rep.closedAt),
    tone("离职", "muted"),
    tone("已关闭", "red"),
  ], false);
}

function renderMedia(sample, label) {
  const video = SAMPLE_VIDEOS[sample];
  if (!video) return '<p class="notice">暂无可预览的视频。</p>';
  return `<video class="work-video" src="${video.file}" controls playsinline preload="metadata" aria-label="${escapeHtml(label)}">当前浏览器无法播放视频。</video>`;
}

function detailsFields(pairs) {
  return `<dl class="work-details">${pairs.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
}

function workflowStrip(state) {
  const names = Object.entries(VIDEO_STATES);
  const active = names.findIndex(([key]) => key === state);
  return `<ol class="order-steps" aria-label="工单流程">${names.map(([key, [label]], index) => (
    `<li${key === state ? ' aria-current="step"' : ""} class="${index < active ? "past" : ""}"><span>${index < active ? config.icons.check : index + 1}</span>${label}</li>`
  )).join("")}</ol>`;
}

function renderPager(pager, current, total) {
  if (total <= 1) {
    pager.innerHTML = "";
    return;
  }
  const control = (page, label, icon, disabled) => `<button type="button" class="page-btn" data-page="${page}" aria-label="${label}"${disabled ? " disabled" : ""}>${icon}</button>`;
  pager.innerHTML = control(current - 1, "上一页", config.icons.back, current === 1)
    + `<span class="page-position">${current} / ${total}</span>`
    + control(current + 1, "下一页", config.icons.forward, current === total);
}

function mountOperations(root, page, exactRep, clearExactRep) {
  root.innerHTML = operationsContent(page);
  const view = root.querySelector(".work-view");
  const primary = root.querySelector("[data-primary]");
  const filters = root.querySelector("[data-filters]");
  const tbody = root.querySelector("[data-records]");
  const pager = root.querySelector("[data-pager]");
  const dateError = root.querySelector("[data-date-error]");
  const dateInputs = [...filters.querySelectorAll('input[type="date"]')];
  const syncDates = () => {
    for (const input of dateInputs) input.classList.toggle("is-empty", !input.value);
  };
  const initialFilters = exactRep ? { employee: exactRep, exactEmployee: exactRep } : {};
  const state = { type: "oral", filters: initialFilters, page: 1, work: initialWorkbench, revision: 0, reps: [], doctors: [] };
  if (exactRep) filters.elements.employee.value = exactRep;
  const storePromise = page === "departures" ? null : createStore(WORKBENCH_KEY);
  const pageSize = 8;
  let store;
  let busy = false;
  let reconciling = false;
  let ready = false;
  let livePreview;
  const overlay = createOverlay(root, () => busy);

  overlay.dialog.addEventListener("close", () => { livePreview = undefined; });

  const currentRep = (id) => state.reps.find((rep) => rep.id === id);
  const currentOrder = (id) => state.work.orders.find((order) => order.id === id);
  const currentScript = (id) => state.work.scripts.find((script) => script.id === id);
  const workData = () => store?.get();
  const updateWork = (saved) => {
    state.work = saved?.records ?? initialWorkbench;
    state.revision = saved?.revision ?? 0;
  };

  function recordsForView() {
    const { title, script, employee, exactEmployee, name, phone, start, end } = state.filters;
    switch (page) {
      case "videos":
        return state.work.orders.filter((order) => order.type === state.type && includes(order.title, title)
          && (includes(order.scriptName, script) || includes(order.scriptId, script)) && includes(order.repId, employee))
          .sort((a, b) => b.startedAt.localeCompare(a.startedAt) || b.id.localeCompare(a.id));
      case "scripts":
        return state.work.scripts.filter((item) => item.type === state.type && includes(item.name, name))
          .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt) || b.id.localeCompare(a.id));
      case "departures":
        return departuresFor(state.reps).filter((rep) => {
          const day = rep.leftAt?.slice(0, 10);
          const dateMatches = (!start && !end) || Boolean(day && (!start || day >= start) && (!end || day <= end));
          return dateMatches && includes(rep.id, employee) && includes(rep.name, name) && (!phone || rep.phone === phone.trim());
        }).sort((a, b) => (b.leftAt || "").localeCompare(a.leftAt || "") || a.id.localeCompare(b.id));
      default:
        return state.reps.filter((rep) => (exactEmployee ? rep.id === exactEmployee : includes(rep.id, employee))
          && (!phone || rep.phone === phone.trim()));
    }
  }

  function render() {
    if (!view.isConnected) return;
    const primaryButton = page === "scripts" ? button("+ 新增脚本", "script-new", "", "primary hero")
      : page === "videos" && state.type === "oral" ? button("+ 发起口播工单", "order-new", "", "primary hero")
      : page === "videos" ? button("+ 模拟代表发起", "order-new", "", "primary hero") : "";
    if (primary.innerHTML !== primaryButton) primary.innerHTML = primaryButton;
    root.querySelectorAll("[data-type]").forEach((tab) => {
      const selected = tab.dataset.type === state.type;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    if (page === "videos" || page === "scripts") root.querySelector("#work-panel").setAttribute("aria-labelledby", `tab-${state.type}`);
    const items = recordsForView();
    const pages = Math.max(1, Math.ceil(items.length / pageSize));
    state.page = Math.min(state.page, pages);
    const start = (state.page - 1) * pageSize;
    const itemsOnPage = items.slice(start, start + pageSize);
    const output = itemsOnPage.map((item) => {
      if (page === "videos") return videoRow(item);
      if (page === "scripts") return scriptRow(item, state.work.orders);
      if (page === "departures") return departureRow(item);
      return relationshipRow(item, state.doctors, state.work.orders);
    });
    const cols = WORK_PAGES[page].columns.length;
    tbody.innerHTML = output.join("") || `<tr><td colspan="${cols}" class="empty">${config.icons.search}<strong>没有匹配的记录</strong>试试调整搜索条件。</td></tr>`;
    root.querySelector("[data-count]").textContent = `${items.length} 条`;
    root.querySelector("[data-range]").textContent = items.length ? `显示第 ${start + 1}–${start + itemsOnPage.length} 条，共 ${items.length} 条` : "共 0 条";
    renderPager(pager, state.page, pages);
  }

  function switchType(type) {
    state.type = type;
    state.page = 1;
    state.filters = {};
    filters.reset();
    render();
  }

  filters.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!ready) return;
    const values = Object.fromEntries(new FormData(filters));
    if (dateError && values.start && values.end && values.start > values.end) {
      dateError.hidden = false;
      filters.elements.end.focus();
      return;
    }
    if (dateError) dateError.hidden = true;
    state.filters = values;
    state.page = 1;
    clearExactRep();
    render();
  });
  filters.addEventListener("input", () => {
    syncDates();
    if (dateError) dateError.hidden = true;
  });

  function setBusy(value) {
    busy = value;
    for (const control of overlay.dialog.querySelectorAll("button[type=submit], [data-close]")) control.disabled = value;
  }

  async function saveWork(change, message, after = overlay.close) {
    if (busy) return;
    setBusy(true);
    try {
      const latest = await workData();
      if (store && (latest?.revision ?? 0) !== state.revision) throw new Error("工单或脚本已更新，请重新打开弹窗操作。");
      const next = await change(state.work);
      const conflict = await store?.set(next, state.revision);
      if (conflict) throw new Error("另一标签页已保存更改，请重新打开弹窗操作。");
      state.work = next;
      if (store) state.revision += 1;
    } catch (error) {
      overlay.error(error.name === "Error" ? error.message : "当前浏览器无法保存，请重试。");
      return;
    } finally {
      setBusy(false);
    }
    after();
    render();
    overlay.notify(message);
  }

  async function updateCollection(pageName, change, message, after) {
    if (busy) return;
    setBusy(true);
    try {
      const latest = await readCollection(pageName);
      if (!latest.store) throw new Error("当前浏览器无法保存，请重试。");
      const next = change(latest.records);
      const conflict = await latest.store.set(next, latest.revision);
      if (conflict) throw new Error("另一标签页已修改绑定关系，请重试。");
      if (pageName === "doctors") state.doctors = next;
    } catch (error) {
      overlay.error(error.name === "Error" ? error.message : "当前浏览器无法保存，请重试。");
      return;
    } finally {
      setBusy(false);
    }
    after();
    render();
    overlay.notify(message);
  }

  function openOrder(id, review = false) {
    const record = currentOrder(id);
    if (!record) return;
    const script = currentScript(record.scriptId);
    const rep = currentRep(record.repId);
    const isReview = review && record.state === "review";
    livePreview = ["queued", "generating"].includes(record.state) ? id : undefined;
    const hasVideo = ["review", "completed"].includes(record.state);
    const generateLocked = !canGenerate(rep);
    const reviewActions = button("拒绝并重新生成", "reject-order", id, "outline-danger first-action")
      + cancelButton + submitButton("通过审核");
    overlay.show({
      title: isReview ? "审核视频" : "预览视频工单",
      subtitle: `${record.id} / ${record.title}`,
      wide: true,
      body: workflowStrip(record.state)
        + (hasVideo ? renderMedia(record.sample, record.title) : `<p class="notice">${generateLocked ? "该代表暂无生成权限，工单将等待恢复。" : "成片生成后可在这里预览。"}${record.lastRejection ? " 本工单已退回重新生成。" : ""}</p>`)
        + detailsFields([
          ["代表工号", repChip(record.repId)],
          ["脚本", escapeHtml(`${record.scriptId} · ${record.scriptName}`)],
          ["发起时间", escapeHtml(record.startedAt)],
          ["状态切换时间", escapeHtml(record.changedAt)],
          ["用户端状态", escapeHtml(record.state === "completed" ? "生成成功" : "生成中")],
          ["生成次数", escapeHtml(record.attempt)],
        ])
        + (record.lastRejection ? `<p class="notice">上次驳回原因：${escapeHtml(record.lastRejection)}</p>` : "")
        + `<section class="script-text"><h3>脚本正文</h3><p>${escapeHtml(record.text)}</p></section>`
        + (script && !script.share ? '<p class="helper">当前脚本未开启分享权限。</p>' : ""),
      footer: isReview ? reviewActions : doneButton,
      submit: () => saveWork((work) => {
        if (currentOrder(id)?.state !== "review") throw new Error("当前工单已不在待审核状态。");
        return { ...work, orders: work.orders.map((item) => item.id === id
          ? { ...item, state: "completed", changedAt: now(), nextAt: null } : item) };
      }, "审核通过，视频生成成功"),
    });
  }

  function rejectOrder(id) {
    const order = currentOrder(id);
    if (order?.state !== "review") return;
    overlay.show({
      title: "拒绝并重新生成？",
      subtitle: order.title,
      body: formField("驳回原因", '<textarea class="control" name="reason" maxlength="200" placeholder="选填，记录需调整的内容"></textarea>'),
      footer: button("返回审核", "review", id) + submitButton("确认重新生成", "danger"),
      submit: (form) => {
        const reason = String(new FormData(form).get("reason")).trim();
        return saveWork(async (work) => {
          if (currentOrder(id)?.state !== "review") throw new Error("当前工单已不在待审核状态。");
          const { records } = await readCollection("representatives");
          if (!canGenerate(records.find(({ id: repId }) => repId === order.repId))) throw new Error("该代表暂无生成权限。请先恢复在职并完成数字人建模。");
          return { ...work, orders: work.orders.map((item) => item.id === id
            ? { ...item, ...waitingFor("generating", GENERATION_MS), attempt: item.attempt + 1, lastRejection: reason || "需重新生成" } : item) };
        }, "视频已退回工作流重新生成");
      },
    });
  }

  function openNewOrder() {
    const available = state.work.scripts.filter(({ type }) => type === state.type);
    const reps = state.reps.filter(canGenerate);
    const bulk = state.type === "oral";
    if (!available.length || !reps.length) {
      overlay.show({ title: "暂时无法发起工单", body: `<p>${available.length ? "至少需要一位在职且已完成数字人建模的代表。" : "请先在脚本维护中新增该类型的脚本。"}</p>` });
      return;
    }
    const options = available.map((script) => `<option value="${escapeHtml(script.id)}">${escapeHtml(script.name)}</option>`).join("");
    const repOptions = reps.map((rep) => `<option value="${escapeHtml(rep.id)}">${escapeHtml(rep.name)} · ${escapeHtml(rep.id)}</option>`).join("");
    const repChecks = reps.map((rep) => `<label><input type="checkbox" name="rep" value="${escapeHtml(rep.id)}"> <span>${escapeHtml(rep.name)}</span><small>${escapeHtml(rep.id)}</small></label>`).join("");
    const subtitle = bulk ? "每位选中的代表单独生成一笔口播工单。" : "在独立后台模拟一位代表提交一条情景剧工单。";
    overlay.show({
      title: bulk ? "发起口播工单" : "模拟代表发起情景剧", subtitle,
      body: formField("对应脚本", `<select name="script" class="control" required><option value="">请选择脚本</option>${options}</select>`)
        + (bulk ? `<fieldset class="rep-picker"><legend>选择代表</legend><div class="rep-options">${repChecks}</div></fieldset>`
          : formField("发起代表", `<select name="rep" class="control" required><option value="">请选择代表</option>${repOptions}</select>`)),
      footer: cancelButton + submitButton("提交生成"),
      submit: (form) => {
        const data = new FormData(form);
        const script = currentScript(data.get("script"));
        const repIds = [...new Set(data.getAll("rep"))];
        return saveWork(async (work) => {
          if (!script || script.type !== state.type) throw new Error("请选择当前类型的脚本。");
          if (!repIds.length || (!bulk && repIds.length !== 1)) throw new Error("请选择发起工单的代表。");
          const { records } = await readCollection("representatives");
          if (repIds.some((id) => !canGenerate(records.find((rep) => rep.id === id)))) throw new Error("所选代表包含离职或未完成建模的账号，请重新选择。");
          if (script.unique) {
            const duplicate = repIds.filter((id) => work.orders.some((item) => item.scriptId === script.id && item.repId === id));
            if (duplicate.length) throw new Error(`${duplicate.join("、")} 已关联该脚本，请调整代表名单。`);
          }
          const orders = repIds.map((repId, index) => makeOrder(script, repId, work.nextOrder + index));
          return { ...work, orders: [...orders, ...work.orders], nextOrder: work.nextOrder + orders.length };
        }, `已提交 ${repIds.length} 笔工单`, () => {
          state.filters = {};
          state.page = 1;
          filters.reset();
          overlay.close();
        });
      },
    });
  }

  function viewScript(id) {
    const script = currentScript(id);
    if (!script) return;
    overlay.show({
      title: "查看脚本", subtitle: `${script.id} / ${VIDEO_TYPES[script.type]}`, wide: true,
      body: detailsFields([
        ["脚本名称", escapeHtml(script.name)],
        ["上传人", escapeHtml(script.uploader)],
        ["上传时间", escapeHtml(script.uploadedAt)],
        ["分享权限", escapeHtml(script.share ? "支持分享" : "关闭")],
        ["唯一关联", escapeHtml(script.unique ? "同一代表只可为该脚本生成一次" : "关闭")],
      ]) + `<section class="script-text"><h3>脚本正文</h3><p>${escapeHtml(script.text)}</p></section>`
        + renderMedia(script.sample, "脚本样片"),
      footer: doneButton,
    });
  }

  function editScript(id) {
    const previous = currentScript(id);
    const type = previous?.type ?? state.type;
    const sampleOptions = Object.entries(SAMPLE_VIDEOS).map(([key, video]) =>
      `<option value="${key}"${key === previous?.sample ? " selected" : ""}>${escapeHtml(video.title)}</option>`).join("");
    const choice = (name, label, checked, hint = "") => `<label class="work-switch"><input type="checkbox" name="${name}"${checked ? " checked" : ""}><span>${label}${hint ? `<small>${hint}</small>` : ""}</span></label>`;
    overlay.show({
      title: previous ? "编辑脚本" : "新增脚本", subtitle: VIDEO_TYPES[type],
      body: formField("脚本名称", `<input class="control" name="name" required maxlength="80" value="${escapeHtml(previous?.name)}" placeholder="输入脚本名称">`)
        + formField("脚本正文", `<textarea class="control" name="text" required maxlength="5000" rows="4" placeholder="输入或粘贴脚本文本">${escapeHtml(previous?.text)}</textarea>`)
        + formField("生成样片", `<select class="control" name="sample" required><option value="">选择演示视频</option>${sampleOptions}</select>`)
        + (!previous ? textField("uploader", "上传人", "输入上传人姓名", 'required maxlength="30" value="运营管理员"') : "")
        + `<div class="script-settings">${choice("share", "支持分享", previous?.share ?? true)}
        ${choice("unique", "开启唯一关联", previous?.unique, "同一代表只可为该脚本发起一笔工单。")}</div>`,
      footer: cancelButton + submitButton(previous ? "保存脚本" : "新增脚本"),
      focus: "[name=name]",
      submit: (form) => {
        const data = new FormData(form);
        const name = String(data.get("name")).trim();
        const text = String(data.get("text")).trim();
        const sample = data.get("sample");
        const uploader = previous?.uploader ?? String(data.get("uploader")).trim();
        return saveWork((work) => {
          if (!name || !text || !uploader || !Object.hasOwn(SAMPLE_VIDEOS, sample)) throw new Error("请填写脚本名称、正文和上传人，并选择演示样片。");
          if (work.scripts.some((script) => script.id !== id && script.type === type && titleCase(script.name) === titleCase(name))) {
            throw new Error("该类型下已有同名脚本。");
          }
          const record = {
            id: previous?.id ?? `SC-${String(work.nextScript).padStart(3, "0")}`, type, name, text, sample, uploader,
            uploadedAt: previous?.uploadedAt ?? now(), share: data.has("share"), unique: data.has("unique"),
          };
          if (previous) return { ...work, scripts: work.scripts.map((script) => script.id === id ? record : script) };
          return { ...work, scripts: [record, ...work.scripts], nextScript: work.nextScript + 1 };
        }, previous ? "脚本已保存" : "脚本已新增", () => {
          state.filters = {};
          state.page = 1;
          filters.reset();
          overlay.close();
        });
      },
    });
  }

  function openRelationship(repId) {
    const rep = currentRep(repId);
    if (!rep) return;
    const linked = state.doctors.filter(({ reps }) => reps.includes(repId));
    const rows = linked.map((doctor) => row([
      cellCode(doctor.phone), timestamp(doctor.created), escapeHtml(bindingsFor(doctor).find((link) => link.repId === repId)?.note) || OTHER_EMPTY,
      button("解除绑定", "link-remove", `${repId}:${doctor.id}`, "negative", true),
    ])).join("");
    overlay.show({
      title: "关联医生", subtitle: `${rep.name} / ${rep.id} / ${linked.length} 位医生`, wide: true,
      body: rows ? `<div class="table-scroll modal-table" tabindex="0" role="region" aria-label="关联医生列表"><table>
          <thead><tr><th scope="col">手机号</th><th scope="col">注册时间</th><th scope="col">备注</th><th scope="col">操作</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : '<div class="empty"><strong>暂无关联医生</strong>可新增与已注册医生的绑定关系。</div>',
      footer: button("+ 新增绑定", "link-new", repId, "primary") + cancelButton,
    });
  }

  function openAddLink(repId) {
    const rep = currentRep(repId);
    if (!rep) return;
    overlay.show({
      title: "新增绑定", subtitle: `${rep.name} / ${rep.id}`,
      body: textField("phone", "医生手机号", "输入已注册医生的手机号", 'type="tel" inputmode="numeric" pattern="1[0-9]{10}" maxlength="11" required list="doctor-options"')
        + `<datalist id="doctor-options">${state.doctors.filter(({ reps }) => !reps.includes(repId)).map(({ phone }) => `<option value="${escapeHtml(phone)}"></option>`).join("")}</datalist>`
        + textField("note", "备注（选填）", "输入绑定备注", 'maxlength="40"'),
      footer: button("返回", "relationship", repId) + submitButton("确认绑定"),
      focus: "[name=phone]",
      submit: (form) => {
        const data = new FormData(form);
        const phone = String(data.get("phone")).trim();
        const note = String(data.get("note")).trim();
        return updateCollection("doctors", (doctors) => {
          const doctor = doctors.find((item) => item.phone === phone);
          if (!doctor) throw new Error("该手机号尚未注册为医生账号，请核对后重试。");
          if (doctor.reps.includes(repId)) throw new Error("这位医生已关联当前代表。");
          return doctors.map((item) => item === doctor ? updateBindings(doctor, [...bindingsFor(doctor), { repId, note }]) : item);
        }, "绑定已新增", () => openRelationship(repId));
      },
    });
  }

  function openRemoveLink(key) {
    const separator = key.lastIndexOf(":");
    const repId = key.slice(0, separator);
    const doctorId = key.slice(separator + 1);
    const doctor = state.doctors.find(({ id }) => id === doctorId);
    if (!doctor) return;
    overlay.show({
      title: "解除绑定？",
      subtitle: `${repId} / ${doctor.phone}`,
      body: "<p>确认解除这位医生与当前代表的关联？</p>",
      footer: button("返回", "relationship", repId) + submitButton("确认解除", "danger"),
      submit: () => updateCollection("doctors", (doctors) => doctors.map((row) =>
        row.id === doctorId ? updateBindings(row, bindingsFor(row).filter((link) => link.repId !== repId)) : row),
      "绑定已解除", () => openRelationship(repId)),
    });
  }

  const actions = {
    preview: openOrder, review: (id) => openOrder(id, true), "reject-order": rejectOrder, "order-new": openNewOrder,
    "script-new": () => editScript(), "script-edit": editScript, "script-preview": viewScript,
    relationship: openRelationship, "link-new": openAddLink, "link-remove": openRemoveLink,
  };
  root.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-type]");
    const action = event.target.closest("[data-act]");
    const pageButton = event.target.closest("[data-page]");
    if (!ready || busy) return;
    if (tab) switchType(tab.dataset.type);
    if (action) {
      livePreview = undefined;
      actions[action.dataset.act]?.(action.dataset.id);
    }
    if (pageButton) {
      state.page = Number(pageButton.dataset.page);
      render();
      pager.querySelector("button:not([disabled])")?.focus();
    }
    if (event.target.closest("[data-reset]")) {
      filters.reset();
      syncDates();
      if (dateError) dateError.hidden = true;
      state.filters = {};
      state.page = 1;
      clearExactRep();
      render();
    }
  });
  root.querySelector(".work-tabs")?.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? "oral" : event.key === "End" ? "drama" : state.type === "oral" ? "drama" : "oral";
    switchType(next);
    root.querySelector(`#tab-${next}`).focus();
  });

  const canReconcile = () => view.isConnected && !busy && (!overlay.dialog.open || livePreview);

  async function reconcile() {
    if (reconciling || !canReconcile()) return;
    reconciling = true;
    try {
      const saved = await workData();
      if (!canReconcile()) return;
      const previous = state.revision;
      const previewState = livePreview && currentOrder(livePreview)?.state;
      const active = document.activeElement;
      const latestReps = await readCollection("representatives");
      if (!canReconcile()) return;
      if (store) updateWork(saved);
      state.reps = latestReps.records;
      const at = state.work;
      const next = reactToTime(at, new Map(state.reps.map((item) => [item.id, item])));
      if (next !== at) {
        const conflict = await store?.set(next, state.revision);
        if (conflict) updateWork(conflict);
        else {
          state.work = next;
          if (store) state.revision += 1;
        }
      }
      if (previous !== state.revision || next !== at) {
        render();
        if (livePreview && previewState !== currentOrder(livePreview)?.state) openOrder(livePreview);
        if (active?.dataset.act && !active.isConnected) {
          [...tbody.querySelectorAll("[data-act]")].find((control) => control.dataset.act === active.dataset.act
            && control.dataset.id === active.dataset.id)?.focus({ preventScroll: true });
        }
      }
    } catch {
      clearInterval(ticker);
      overlay.notify("自动生成状态暂时无法保存，刷新页面后可重试。");
    } finally {
      reconciling = false;
    }
  }

  const ticker = page === "departures" ? null : setInterval(() => {
    if (!view.isConnected) clearInterval(ticker);
    else if (ready) reconcile();
  }, 1000);

  async function init() {
    try {
      store = await storePromise;
      const [saved, reps, doctors] = await Promise.all([
        workData(),
        readCollection("representatives"),
        page === "relationships" ? readCollection("doctors") : null,
      ]);
      if (!view.isConnected) return;
      updateWork(saved);
      state.reps = reps.records;
      if (doctors) state.doctors = doctors.records;
      if (store && !saved) {
        const conflict = await store.set(state.work, 0);
        if (conflict) updateWork(conflict);
        else state.revision = 1;
      }
      ready = true;
      view.removeAttribute("aria-busy");
      render();
      if (storePromise && !store) overlay.notify("浏览器本地保存不可用，工单更改仅在当前页面有效。");
    } catch {
      if (!view.isConnected) return;
      view.removeAttribute("aria-busy");
      tbody.innerHTML = `<tr><td colspan="${WORK_PAGES[page].columns.length}" class="empty"><strong>暂时无法读取记录</strong><button type="button" class="btn" data-retry>重新载入</button></td></tr>`;
      tbody.querySelector("[data-retry]").addEventListener("click", init);
    }
  }
  init();
}
