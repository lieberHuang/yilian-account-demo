"use strict";

const config = {
  "titles": {
    "representatives": "代表账号管理",
    "doctors": "医生账号管理",
    "videos": "视频工单",
    "scripts": "脚本维护",
    "relationships": "代表医生关系维护"
  },
  "samplePhoto": "assets/representative.jpg",
  "sampleAudio": "assets/representative.m4a",
  "icons": {
    "brand": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 2.6 20 7.2v9.6l-8 4.6-8-4.6V7.2z\"/><path d=\"M8.5 12h7m-3.5-3.5v7\"/></svg>",
    "representative": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><circle cx=\"8.5\" cy=\"10.5\" r=\"1.5\"/><path d=\"M6 15c.4-2 4.6-2 5 0m3-4h4m-4 4h4\"/></svg>",
    "doctor": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 3v5a4 4 0 0 0 8 0V3M3 3h4m4 0h4m-6 9v2a5 5 0 0 0 10 0v-2\"/><circle cx=\"19\" cy=\"10\" r=\"2\"/></svg>",
    "forward": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m9 6 6 6-6 6\"/></svg>",
    "back": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m15 6-6 6 6 6\"/></svg>",
    "down": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m6 9 6 6 6-6\"/></svg>",
    "shield": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m12 22 1.1-.6C16.8 19.3 20 16.1 20 11V5l-8-3-8 3v6c0 5.1 3.2 8.3 6.9 10.4z\"/><path d=\"m9 12 2 2 4-4\"/></svg>",
    "plus": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 5v14M5 12h14\"/></svg>",
    "people": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3a4 4 0 1 1 0 8\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/></svg>",
    "review": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"6\" y=\"4\" width=\"13\" height=\"17\" rx=\"2\"/><path d=\"M9 4V3h7v1m-6 6h5m-5 4h5m-5 4h2M3 8v9\"/></svg>",
    "video": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"m10 9 5 3-5 3z\"/></svg>",
    "off": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m6 6 12 12\"/></svg>",
    "check-circle": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m8 12 3 3 5-5\"/></svg>",
    "link": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m10 13 4-4m-6 6-1 1a3 3 0 0 0 4 4l3-3a3 3 0 0 0 0-4m2-4 1-1a3 3 0 0 0-4-4l-3 3a3 3 0 0 0 0 4\"/></svg>",
    "filter": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 7h16M7 12h10m-7 5h4\"/><circle cx=\"8\" cy=\"7\" r=\"1.5\" fill=\"white\"/><circle cx=\"15\" cy=\"12\" r=\"1.5\" fill=\"white\"/></svg>",
    "search": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"10.5\" cy=\"10.5\" r=\"5.5\"/><path d=\"m15 15 4 4\"/></svg>",
    "calendar": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M16 3v4M8 3v4M3 10h18\"/></svg>",
    "close": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>",
    "check": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m5 12 4 4L19 6\"/></svg>",
    "photo": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><circle cx=\"8\" cy=\"9\" r=\"1.5\"/><path d=\"m21 15-5-5-8 8\"/></svg>",
    "sound": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"9\" y=\"3\" width=\"6\" height=\"12\" rx=\"3\"/><path d=\"M5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6\"/></svg>",
    "script": "<svg class=\"icon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"6\" y=\"4\" width=\"13\" height=\"17\" rx=\"2\"/><path d=\"M9 4V3h7v1m-6 6h5m-5 4h5m-5 4h2M3 8v9\"/></svg>"
  }
};

let database;

const representativeSeeds = [
  ["DB-26118", "13900000118", "陈思雨", "2026-12-02 10:35", "2026-12-02 15:20", "2026-12-02 11:12", "在职", "已签署CA", "材料待审核", true],
  ["DB-26117", "13900000117", "林浩然", "2026-12-01 14:22", "2026-12-02 09:46", "2026-12-01 14:41", "在职", "已签署CA", "已生成", true],
  ["DB-26116", "13900000116", "周晓雯", "2026-11-30 09:18", "2026-12-01 16:32", "2026-11-30 10:03", "在职", "已签署CA", "待生成", true],
  ["DB-26115", "13900000115", "徐文静", "2026-11-28 15:41", "2026-11-30 14:08", "2026-11-28 16:38", "离职", "已签署CA", "已驳回待重新上传", true],
  ["DB-26114", "13900000114", "赵子昂", "2026-11-27 11:06", "2026-11-27 11:06", "2026-11-27 16:55", "在职", "未上传材料", "未生成", true],
  ["DB-26113", "13900000113", "谢安琪", "2026-11-26 13:45", "2026-11-30 11:32", "2026-11-26 15:01", "在职", "已签署CA", "材料待审核", true],
  ["DB-26112", "13900000112", "唐景明", "2026-11-25 09:30", "2026-11-26 15:00", "2026-11-25 11:50", "离职", "已签署CA", "已生成", true],
  ["DB-26111", "13900000111", "王若琳", "2026-11-24 10:08", "2026-11-24 10:08", "2026-11-24 10:08", "在职", "未激活", "未生成", false],
  ["DB-26110", "13900000110", "何嘉敏", "2026-11-23 15:36", "2026-11-26 10:12", "2026-11-23 16:08", "在职", "已签署CA", "材料待审核", true],
  ["DB-26109", "13900000109", "许庭远", "2026-11-21 08:55", "2026-11-24 16:12", "2026-11-21 09:46", "在职", "已签署CA", "已生成", true],
];

const doctorSeeds = [
  ["13800000208", "2026-12-02 16:10", ["心内科", "复诊随访"], ["DB-26118", "DB-26117"], true],
  ["13800000207", "2026-12-01 10:35", ["消化内科"], ["DB-26116"], true],
  ["13800000206", "2026-12-01 09:08", ["全科医学科", "科室联系人"], ["DB-26118", "DB-26114", "DB-26113"], true],
  ["13800000205", "2026-11-29 14:26", ["呼吸内科"], ["DB-26113"], false],
  ["13800000204", "2026-11-28 11:39", [], [], true],
  ["13800000203", "2026-11-27 09:47", ["内分泌科", "学术活动"], ["DB-26110", "DB-26109"], true],
  ["13800000202", "2026-11-25 10:16", ["神经内科"], ["DB-26117"], true],
  ["13800000201", "2026-11-24 14:31", [], ["DB-26109"], true],
];

function demoRecords(page) {
  if (page === "doctors") {
    return doctorSeeds.map(([phone, created, notes, reps, enabled]) =>
      ({ id: phone, phone, created, notes, reps, enabled }));
  }
  return representativeSeeds.map(([id, phone, name, created, digitalAt, accountAt, employment, account, digital, archived]) => {
    const material = digital === "未生成" ? {} : {
      photo: { sample: true, name: "示例照片.jpg" },
      audio: { sample: true, name: "示例录音.m4a" },
    };
    return { id, phone, name, created, digitalAt, accountAt, employment, account, digital, archived, material };
  });
}

async function createStore(page) {
  const STORAGE_KEY = `yilian-demo-2026-v1-${page}`;
  try {
    database ??= new Promise((resolve, reject) => {
      const request = indexedDB.open("yilian-account-demo", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("pages");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error("Storage is blocked"));
    });
    const db = await database;
    return {
      get: () => new Promise((resolve, reject) => {
        const transaction = db.transaction("pages");
        const request = transaction.objectStore("pages").get(STORAGE_KEY);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
      set: (records, revision) => new Promise((resolve, reject) => {
        const transaction = db.transaction("pages", "readwrite");
        const store = transaction.objectStore("pages");
        const request = store.get(STORAGE_KEY);
        let conflict;
        request.onsuccess = () => {
          const latest = request.result;
          if ((latest?.revision ?? 0) !== revision) conflict = latest;
          else store.put({ revision: revision + 1, records }, STORAGE_KEY);
        };
        transaction.oncomplete = () => resolve(conflict);
        transaction.onabort = () => reject(transaction.error);
        transaction.onerror = () => reject(transaction.error || request.error);
      }),
    };
  } catch {
    try {
      const localKey = `knowdrug-standalone-admin:${page}`;
      const probe = `${localKey}-probe`;
      localStorage.setItem(probe, "1");
      localStorage.removeItem(probe);
      const get = () => JSON.parse(localStorage.getItem(localKey));
      return {
        get,
        set: (records, revision) => {
          const latest = get();
          if ((latest?.revision ?? 0) !== revision) return latest;
          localStorage.setItem(localKey, JSON.stringify({ revision: revision + 1, records }));
        },
      };
    } catch {
      return null;
    }
  }
}

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);

const clock = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
function now() {
  const date = Object.fromEntries(clock.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return `${date.year}-${date.month}-${date.day} ${date.hour}:${date.minute}:${date.second}`;
}

function timestamp(value) {
  if (!value) return '<span class="cell-empty">—</span>';
  const [date, clockTime] = value.split(" ");
  const time = clockTime.length === 5 ? clockTime + ":00" : clockTime;
  return `<time class="timestamp number" datetime="${escapeHtml(date)}T${escapeHtml(time)}+08:00"><span>${escapeHtml(date)}</span><small>${escapeHtml(time)}</small></time>`;
}

const OTHER_EMPTY = '<span class="cell-empty">—</span>';
const repChip = (id) => `<a class="rep-chip" href="?rep=${encodeURIComponent(id)}">${escapeHtml(id)}</a>`;
const cancelButton = '<button class="btn" type="button" data-close>取消</button>';
const doneButton = '<button class="btn primary" type="button" data-close>完成</button>';
const submitButton = (label, style = "primary") => `<button class="btn ${style}" type="submit">${escapeHtml(label)}</button>`;

function bindingsFor(doctor) {
  return doctor.bindings ?? doctor.reps.map((repId, index) => ({ repId, note: doctor.notes[index] || "" }));
}

function updateBindings(doctor, bindings) {
  const otherNotes = doctor.otherNotes ?? doctor.notes.slice(doctor.reps.length);
  return {
    ...doctor, bindings, otherNotes,
    reps: bindings.map(({ repId }) => repId),
    notes: [...bindings.map(({ note }) => note).filter(Boolean), ...otherNotes],
  };
}

async function readCollection(page) {
  const store = await createStore(page);
  const saved = await store?.get();
  return {
    store,
    revision: saved?.revision ?? 0,
    records: saved?.records ?? (Array.isArray(saved) ? saved : demoRecords(page)),
  };
}

function createOverlay(root, isBusy = () => false) {
  const dialog = root.querySelector("dialog");
  const toast = root.querySelector(".toast");
  let lastFocus;
  let timer;

  const close = () => { if (!isBusy() && dialog.open) dialog.close(); };
  const error = (message) => {
    const area = dialog.querySelector(".dialog-error");
    area.textContent = message;
    area.hidden = false;
  };

  function show({ title, subtitle, body, footer = doneButton, wide = false, submit, focus }) {
    const wasOpen = dialog.open;
    if (!wasOpen) lastFocus = document.activeElement;
    dialog.querySelectorAll("video, audio").forEach((medium) => medium.pause());
    dialog.classList.toggle("wide", wide);
    dialog.innerHTML = `<form>
      <header class="dialog-head"><div><h2 id="dialog-title">${escapeHtml(title)}</h2>
        ${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ""}</div>
        <button type="button" class="icon-btn" data-close aria-label="关闭弹窗">${config.icons.close}</button>
      </header>
      <div class="dialog-body">${body}</div><p class="dialog-error" role="alert" hidden></p>
      <footer class="dialog-foot">${footer}</footer>
    </form>`;
    dialog.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", close));
    dialog.querySelector("form").addEventListener("submit", (event) => {
      event.preventDefault();
      if (!isBusy()) submit?.(event.currentTarget);
    });
    if (!wasOpen) dialog.showModal();
    document.body.classList.add("modal-open");
    dialog.querySelector(focus || ".dialog-head .icon-btn")?.focus({ preventScroll: true });
  }

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    dialog.querySelectorAll("video, audio").forEach((medium) => medium.pause());
    if (!root.isConnected) return;
    document.body.classList.remove("modal-open");
    const focus = lastFocus?.isConnected ? lastFocus : root.querySelector(".table-scroll");
    focus?.focus({ preventScroll: true });
  });
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
  });

  function notify(message) {
    clearTimeout(timer);
    toast.innerHTML = `${config.icons.check}<span>${escapeHtml(message)}</span>`;
    toast.hidden = false;
    timer = setTimeout(() => { toast.hidden = true; }, 4500);
  }

  return { dialog, show, close, error, notify };
}
