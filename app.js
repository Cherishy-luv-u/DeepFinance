/* ============================================================
   DeepFinance · 智能记账应用
   Local-first storage with optional WorkBuddy cloud sync
   ============================================================ */

// Public config from workbuddy_cloud_service (safe to ship in front-end)
const publicConfig = {
  resourceId: "wbcs_Bers8sfr22BdjO1ABNwilE",
  endpoint: "https://expense-tracker-28337.app.workbuddy.host",
  oauthRelayBaseUrl: "https://www.workbuddy.cn/v2/as/genie-baas/oauth",
  publishableKey: "wbpk_lTL995l9MWl5M1aGKR8R7h_a0JyGTcwQanrV6cLlQTgYvWtmKc0i3b8",
};

// Cloud SDK is optional — the app works fully without it.
let cloud = null;
try {
  if (typeof WorkBuddyCloud !== "undefined" && WorkBuddyCloud.createWorkBuddyCloud) {
    cloud = WorkBuddyCloud.createWorkBuddyCloud({
      endpoint: publicConfig.endpoint,
      oauthRelayBaseUrl: publicConfig.oauthRelayBaseUrl,
      publishableKey: publicConfig.publishableKey,
    });
  }
} catch (e) {
  cloud = null;
}

// ---------- Categories ----------
const EXPENSE_CATEGORIES = [
  { key: "餐饮", icon: "🍜", color: "#FFF0ED" },
  { key: "交通", icon: "🚕", color: "#E9F4FF" },
  { key: "购物", icon: "🛍️", color: "#FFF1F6" },
  { key: "娱乐", icon: "🎮", color: "#F1ECFF" },
  { key: "居住", icon: "🏠", color: "#E9F7F1" },
  { key: "医疗", icon: "💊", color: "#FFF2E8" },
  { key: "教育", icon: "📚", color: "#ECF0FF" },
  { key: "人情", icon: "🎁", color: "#FFF0F4" },
  { key: "旅行", icon: "✈️", color: "#E8F7F8" },
  { key: "数码", icon: "💻", color: "#EEF1FF" },
  { key: "宠物", icon: "🐾", color: "#FFF6E6" },
  { key: "其他", icon: "📦", color: "#F0F3F7" },
];

const INCOME_CATEGORIES = [
  { key: "工资", icon: "💰", color: "#E8F7EF" },
  { key: "生活费", icon: "💵", color: "#E6F6EC" },
  { key: "奖金", icon: "🏆", color: "#FFF4E0" },
  { key: "理财", icon: "📈", color: "#E9F1FF" },
  { key: "兼职", icon: "💼", color: "#F1ECFF" },
  { key: "分红", icon: "💎", color: "#FFECF4" },
  { key: "报销", icon: "🧾", color: "#E6F7F5" },
  { key: "红包", icon: "🧧", color: "#FFEDEC" },
  { key: "其他", icon: "✨", color: "#F0F3F7" },
];

// Icons and colors users can pick from when creating their own categories.
const ICON_LIBRARY = [
  "🍜", "🍔", "🍕", "☕", "🍵", "🍎", "🍰", "🥤",
  "🛒", "🛍️", "👕", "👟", "💄", "📦", "🏠", "💡",
  "🚕", "🚌", "🚇", "⛽", "🚲", "✈️", "🏨", "🎫",
  "🎮", "🎬", "🎵", "📚", "💊", "🏥", "💻", "📱",
  "🐾", "🎁", "💰", "💵", "🏆", "📈", "💼", "💎",
  "🧾", "🧧", "✨", "🎯", "🏦", "🌱", "🛠️", "🧸",
];

const COLOR_LIBRARY = [
  "#FFF0ED", "#E9F4FF", "#FFF1F6", "#F1ECFF", "#E9F7F1", "#FFF2E8",
  "#ECF0FF", "#FFF0F4", "#E8F7F8", "#EEF1FF", "#FFF6E6", "#F0F3F7",
];

// Custom categories are device-local settings (not bill data).
const CAT_KEY = "xiaoyu_custom_categories_v1";
const HIDDEN_KEY = "xiaoyu_hidden_categories_v1";
const customCategories = { expense: [], income: [] };
const hiddenCategories = { expense: [], income: [] };

function loadCustomCategories() {
  try {
    const raw = localStorage.getItem(CAT_KEY);
    const data = raw ? JSON.parse(raw) : null;
    customCategories.expense = Array.isArray(data?.expense) ? data.expense : [];
    customCategories.income = Array.isArray(data?.income) ? data.income : [];
  } catch (e) {
    customCategories.expense = [];
    customCategories.income = [];
  }
}

function saveCustomCategories() {
  try {
    if (storageAvailable) localStorage.setItem(CAT_KEY, JSON.stringify(customCategories));
  } catch (e) { /* settings stay in memory for this session */ }
}

function loadHiddenCategories() {
  try {
    const raw = localStorage.getItem(HIDDEN_KEY);
    const data = raw ? JSON.parse(raw) : null;
    hiddenCategories.expense = Array.isArray(data?.expense) ? data.expense : [];
    hiddenCategories.income = Array.isArray(data?.income) ? data.income : [];
  } catch (e) {
    hiddenCategories.expense = [];
    hiddenCategories.income = [];
  }
}

function saveHiddenCategories() {
  try {
    if (storageAvailable) localStorage.setItem(HIDDEN_KEY, JSON.stringify(hiddenCategories));
  } catch (e) { /* settings stay in memory for this session */ }
}

function isCategoryHidden(type, key) {
  const list = hiddenCategories[type] || [];
  return list.indexOf(key) !== -1;
}

function toggleCategoryHidden(type, key) {
  const list = hiddenCategories[type] || (hiddenCategories[type] = []);
  const idx = list.indexOf(key);
  if (idx === -1) {
    const visible = allCategoriesFor(type).filter((c) => !isCategoryHidden(type, c.key));
    if (visible.length <= 1) {
      showToast("至少保留一个可见分类");
      return undefined;
    }
    list.push(key);
  } else {
    list.splice(idx, 1);
  }
  saveHiddenCategories();
}

// ---------- Custom icon library · album photos, device-local ----------
const CUSTOM_ICONS_KEY = "xiaoyu_custom_icons_v1";
const customIcons = [];

function loadCustomIcons() {
  try {
    const raw = localStorage.getItem(CUSTOM_ICONS_KEY);
    const data = raw ? JSON.parse(raw) : [];
    customIcons.length = 0;
    if (Array.isArray(data)) customIcons.push(...data.filter((s) => typeof s === "string"));
  } catch (e) {
    customIcons.length = 0;
  }
}

function saveCustomIcons() {
  try {
    if (storageAvailable) localStorage.setItem(CUSTOM_ICONS_KEY, JSON.stringify(customIcons));
  } catch (e) {
    showToast("本地存储空间不足，图标仅在此会话可用");
  }
}

function allCategoriesFor(type) {
  const builtin = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return builtin.concat(customCategories[type] || []);
}

// Only the bill-entry grid hides categories already marked hidden by the user.
// History, statistics and editing of old bills still resolve every category.
function categoriesFor(type) {
  return allCategoriesFor(type).filter((c) => !isCategoryHidden(type, c.key));
}

function categoryMeta(type, key) {
  return allCategoriesFor(type).find((c) => c.key === key) || { key, icon: "📦", color: "#F0F3F7" };
}

// An icon is either an emoji string or a data-URI image picked from the album.
function iconMarkup(icon, imgClass) {
  const raw = String(icon || "");
  if (raw.indexOf("data:image/") === 0) {
    return `<img class="${imgClass || "cat-img-icon"}" src="${raw}" alt="">`;
  }
  return escapeHtml(raw || "📦");
}

// ---------- Note history · last 10 notes per CATEGORY, device-local ----------
const NOTE_HISTORY_KEY = "xiaoyu_note_history_v2";
const noteHistory = { expense: {}, income: {} };

function loadNoteHistory() {
  noteHistory.expense = {};
  noteHistory.income = {};
  try {
    const raw = localStorage.getItem(NOTE_HISTORY_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && typeof data === "object") {
        for (const type of ["expense", "income"]) {
          const bucket = data[type];
          if (bucket && typeof bucket === "object" && !Array.isArray(bucket)) {
            noteHistory[type] = bucket;
          }
        }
      }
    }
  } catch (e) { /* keep empty history */ }
}

function saveNoteHistory() {
  try {
    if (storageAvailable) localStorage.setItem(NOTE_HISTORY_KEY, JSON.stringify(noteHistory));
  } catch (e) { /* keep in memory for this session */ }
}

function pushNote(type, category, text) {
  const note = String(text || "").trim();
  const cat = String(category || "").trim();
  if (!note || !cat) return undefined;
  const bucket = noteHistory[type] || (noteHistory[type] = {});
  const list = Array.isArray(bucket[cat]) ? bucket[cat] : (bucket[cat] = []);
  const at = list.indexOf(note);
  if (at !== -1) list.splice(at, 1);
  list.unshift(note);
  if (list.length > 10) list.length = 10;
  saveNoteHistory();
}

function notesForCategory(type, category) {
  const bucket = noteHistory[type] || {};
  const list = bucket[category];
  return Array.isArray(list) ? list : [];
}

function renderNoteHistory() {
  const box = $("noteHistory");
  if (!box) return undefined;
  const list = notesForCategory(state.sheetType, state.selectedCategory);
  if (!list.length) { box.innerHTML = ""; box.classList.add("hidden"); return undefined; }
  box.classList.remove("hidden");
  box.innerHTML = `<span class="note-history-label">「${escapeHtml(state.selectedCategory)}」常用备注</span>` +
    list.map((n) =>
      `<button type="button" class="note-history-chip" data-note="${escapeHtml(n)}">${escapeHtml(n)}</button>`
    ).join("");
  box.querySelectorAll(".note-history-chip").forEach((el) => {
    el.addEventListener("click", () => {
      $("noteInput").value = el.dataset.note;
      $("noteInput").focus();
    });
  });
}

// ---------- Payment methods (expense only) ----------
const PAYMENT_METHODS = [
  { key: "微信", icon: "💬", color: "#E8F7EF" },
  { key: "支付宝", icon: "🅰️", color: "#E9F4FF" },
  { key: "银行卡", icon: "💳", color: "#F1ECFF" },
  { key: "现金", icon: "💵", color: "#FFF4E0" },
  { key: "其他", icon: "📦", color: "#F0F3F7" },
];

function paymentMeta(key) {
  return PAYMENT_METHODS.find((p) => p.key === key) || { key, icon: "📦", color: "#F0F3F7" };
}

// ---------- Manual assets (net worth components) ----------
const ASSETS_KEY = "xiaoyu_assets_v1";
const manualAssets = [];

function loadManualAssets() {
  try {
    const raw = localStorage.getItem(ASSETS_KEY);
    const data = raw ? JSON.parse(raw) : [];
    manualAssets.length = 0;
    if (Array.isArray(data)) manualAssets.push(...data);
  } catch (e) {
    manualAssets.length = 0;
  }
}

function saveManualAssets() {
  try {
    if (storageAvailable) localStorage.setItem(ASSETS_KEY, JSON.stringify(manualAssets));
  } catch (e) { /* settings stay in memory for this session */ }
}

// ---------- WeChat: binding flag and CSV bill parsing, device-local settings ----------
const WX_BIND_KEY = "xiaoyu_wx_bound_v1";
const WX_IDS_KEY = "xiaoyu_wx_imported_ids_v1";
let wxBound = false;
const wxImportedIds = new Set();

function loadWxState() {
  try {
    wxBound = localStorage.getItem(WX_BIND_KEY) === "1";
    const raw = localStorage.getItem(WX_IDS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    wxImportedIds.clear();
    if (Array.isArray(arr)) arr.forEach((id) => wxImportedIds.add(String(id)));
  } catch (e) {
    wxBound = false;
    wxImportedIds.clear();
  }
}

function saveWxBind() {
  try {
    if (storageAvailable) localStorage.setItem(WX_BIND_KEY, wxBound ? "1" : "0");
  } catch (e) { /* keep in memory for this session */ }
}

function saveWxIds() {
  try {
    if (storageAvailable) localStorage.setItem(WX_IDS_KEY, JSON.stringify(Array.from(wxImportedIds)));
  } catch (e) { /* keep in memory for this session */ }
}

// ---------- 支付自动记账：本机令牌 + 自动化打开专属链接 ----------
const BRIDGE_TOKEN_KEY = "xiaoyu_auto_bridge_token_v1";
const BRIDGE_LOG_KEY = "xiaoyu_auto_bridge_log_v1";
let bridgeToken = "";
let bridgeSeen = new Set();

function byteToHex(b) {
  return b.toString(16).padStart(2, "0");
}

function makeBridgeToken() {
  const ByteBuffer = window.Uint8Array;
  const bytes = new ByteBuffer(16);
  if (window.crypto && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, byteToHex).join("");
}

function loadBridgeState() {
  try {
    bridgeToken = localStorage.getItem(BRIDGE_TOKEN_KEY) || "";
    const raw = localStorage.getItem(BRIDGE_LOG_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    bridgeSeen = new Set();
    if (Array.isArray(arr)) {
      const recent = arr.slice(-200);
      for (const id of recent) bridgeSeen.add(String(id));
    }
  } catch (e) {
    bridgeToken = "";
    bridgeSeen = new Set();
  }
}

function saveBridgeToken() {
  try {
    if (storageAvailable) localStorage.setItem(BRIDGE_TOKEN_KEY, bridgeToken);
  } catch (e) { /* keep in memory for this session */ }
}

function saveBridgeLog() {
  try {
    if (storageAvailable) localStorage.setItem(BRIDGE_LOG_KEY, JSON.stringify(Array.from(bridgeSeen).slice(-200)));
  } catch (e) { /* keep in memory for this session */ }
}

function renderBridgeStatus() {
  const status = $("autoBridgeStatus");
  if (!status) return;
  status.textContent = bridgeToken ? "已开启" : "未开启";
  status.classList.toggle("bound", Boolean(bridgeToken));
  const tokenEl = $("autoBridgeToken");
  if (tokenEl) {
    tokenEl.textContent = bridgeToken
      ? "令牌 " + bridgeToken.slice(0, 8) + "…" + bridgeToken.slice(-4)
      : "尚未生成令牌";
  }
  const copyBtn = $("autoBridgeCopyBtn");
  if (copyBtn) copyBtn.disabled = !bridgeToken;
  const templateEl = $("autoBridgeTemplate");
  if (templateEl) templateEl.textContent = bridgeTemplate();
}

function bridgeTemplate() {
  const url = new URL(location.href);
  const paramsToClear = ["auto", "token", "amt", "cat", "note", "pay", "type", "k"];
  for (const p of paramsToClear) url.searchParams.delete(p);
  const token = bridgeToken || "TOKEN";
  url.searchParams.set("auto", "1");
  url.searchParams.set("token", token);
  url.searchParams.set("amt", "金额");
  url.searchParams.set("cat", "分类");
  url.searchParams.set("note", "备注");
  url.searchParams.set("pay", "微信");
  url.searchParams.set("k", "唯一编号");
  return decodeURIComponent(url.toString());
}

function ensureBridgeToken(regenerate) {
  if (!bridgeToken || regenerate) {
    bridgeToken = makeBridgeToken();
    saveBridgeToken();
  }
  renderBridgeStatus();
  return bridgeToken;
}

function copyPlainText(text) {
  const input = document.createElement("textarea");
  input.value = text;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.opacity = "0";
  document.body.appendChild(input);
  input.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
  document.body.removeChild(input);
  return ok;
}

function copyBridgeLink() {
  if (!bridgeToken) {
    showToast("请先生成令牌");
    return;
  }
  const ok = copyPlainText(bridgeTemplate());
  showToast(ok ? "配置链接已复制" : "复制失败，请长按链接手动复制");
}

async function processAutoBridge() {
  const url = new URL(location.href);
  if (url.searchParams.get("auto") !== "1") return;
  const token = url.searchParams.get("token") || "";
  const amount = Number(url.searchParams.get("amt"));
  const key = url.searchParams.get("k") || "";
  const paramsToClear = ["auto", "token", "amt", "cat", "note", "pay", "type", "k"];
  const cleanUrl = () => {
    for (const p of paramsToClear) url.searchParams.delete(p);
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  };
  if (!bridgeToken || token !== bridgeToken) {
    cleanUrl();
    showToast("自动记账令牌无效");
    return;
  }
  if (!amount || amount <= 0 || !isFinite(amount)) {
    cleanUrl();
    showToast("自动记账金额无效");
    return;
  }
  if (key && bridgeSeen.has(key)) {
    cleanUrl();
    showToast("这笔已自动记过，已跳过");
    return;
  }
  const type = url.searchParams.get("type") === "income" ? "income" : "expense";
  const keys = allCategoriesFor(type).map((c) => c.key);
  const wanted = url.searchParams.get("cat") || "";
  const fallback = type === "expense" ? "餐饮" : "生活费";
  const category = keys.indexOf(wanted) !== -1 ? wanted : fallback;
  const note = url.searchParams.get("note") || "支付自动记账";
  const payment = url.searchParams.get("pay") || "微信";
  cleanUrl();
  try {
    await saveRecord({
      type,
      amount: Math.round(amount * 100) / 100,
      category,
      note,
      tx_date: todayStr(),
      payment,
    });
    if (key) {
      bridgeSeen.add(key);
      saveBridgeLog();
    }
    await loadRecords();
    showToast("支付自动记账完成 ✓");
  } catch (e) {
    showToast("自动记账失败，请稍后重试");
  }
}

// 微信商品/对方名称 → 内置分类的关键词规则
const WX_CATEGORY_RULES = [
  ["餐饮", ["餐饮", "餐厅", "饭店", "美食", "外卖", "美团", "饿了么", "奶茶", "咖啡", "火锅", "食品", "小吃", "早餐", "午餐", "晚餐", "烘焙", "饮品", "肯德基", "麦当劳", "星巴克"]],
  ["交通", ["交通", "打车", "滴滴", "出租", "地铁", "公交", "高铁", "火车", "机票", "航空", "加油", "停车", "共享单车", "出行", "车票"]],
  ["购物", ["购物", "超市", "商场", "淘宝", "天猫", "京东", "拼多多", "唯品会", "服饰", "服装", "鞋", "美妆", "日用品", "便利店"]],
  ["居住", ["房租", "租金", "水费", "电费", "燃气", "物业", "宽带", "话费", "充值", "住房"]],
  ["娱乐", ["娱乐", "电影", "游戏", "KTV", "视频", "会员", "音乐", "网易云", "腾讯视频", "爱奇艺", "演出", "门票"]],
  ["医疗", ["医院", "药店", "医疗", "诊所", "体检", "挂号", "健康", "大药房"]],
  ["教育", ["教育", "学费", "培训", "课程", "书店", "图书", "学习"]],
  ["旅行", ["旅行", "酒店", "旅游", "民宿", "携程", "去哪儿", "飞猪", "景区"]],
  ["数码", ["数码", "手机", "电脑", "电子产品", "苹果", "华为", "小米", "配件"]],
  ["宠物", ["宠物", "猫", "狗", "兽医", "宠物店"]],
  ["人情", ["红包", "礼金", "人情", "份子", "转账"]],
];
const WX_INCOME_RULES = [
  ["工资", ["工资", "薪资", "劳务", "薪酬"]],
  ["生活费", ["生活费", "家用"]],
  ["奖金", ["奖金", "年终"]],
  ["理财", ["理财", "收益", "利息", "基金"]],
  ["兼职", ["兼职", "外快", "稿费"]],
  ["报销", ["报销", "退款"]],
  ["红包", ["红包", "转账收款"]],
];

function guessWxCategory(type, text) {
  const rules = type === "income" ? WX_INCOME_RULES : WX_CATEGORY_RULES;
  const s = String(text || "");
  for (const [cat, words] of rules) {
    for (const w of words) {
      if (s.indexOf(w) !== -1) return cat;
    }
  }
  return "其他";
}

// 解析一行 CSV（支持引号包裹字段与转义双引号）
function parseCsvLine(line) {
  const cells = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

// 解析微信「用于个人对账」CSV：跳过说明行，定位表头，提取交易字段
function decodeWxText(buffer) {
  const Decoder = window.TextDecoder;
  if (!Decoder) return null;
  const encodings = ["utf-8", "gb18030"];
  for (const enc of encodings) {
    try {
      const decoder = new Decoder(enc, { fatal: false });
      const text = decoder.decode(buffer);
      if (String(text).indexOf("交易时间") !== -1 || String(text).indexOf("金额") !== -1) return text;
    } catch (e) { /* 尝试下一种编码 */ }
  }
  return null;
}

function headerCol(cells, names) {
  for (const name of names) {
    const idx = cells.indexOf(name);
    if (idx !== -1) return idx;
  }
  return -1;
}

function parseWxBillCsv(text) {
  const clean = String(text || "").replace(/^\uFEFF/, "");
  const lines = clean.split(/\r?\n/);
  let header = null;
  let headerIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    if (headerCol(cells, ["交易时间"]) !== -1 && headerCol(cells, ["金额(元)", "金额（元）", "金额"]) !== -1) {
      header = cells;
      headerIdx = i;
      break;
    }
  }
  if (!header) return { rows: [], reason: "未找到账单表头，请确认是微信「用于个人对账」导出的 CSV 文件" };

  const col = (names) => headerCol(header, names);
  const iTime = col(["交易时间"]);
  const iType = col(["收/支", "收支"]);
  const iAmount = col(["金额(元)", "金额（元）", "金额"]);
  const iParty = col(["交易对方"]);
  const iProduct = col(["商品"]);
  const iStatus = col(["当前状态", "状态"]);
  const iTxId = col(["交易单号"]);
  if (iTime < 0 || iAmount < 0) return { rows: [], reason: "账单表头缺少必要字段（交易时间/金额）" };

  const rows = [];
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const cells = parseCsvLine(line);
    const time = cells[iTime] || "";
    const date = time.slice(0, 10).replace(/\//g, "-");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;

    const flow = iType >= 0 ? (cells[iType] || "") : "";
    let type = "expense";
    if (flow.indexOf("收入") !== -1) type = "income";
    else if (flow.indexOf("中性") !== -1 || flow === "/") continue;

    const status = iStatus >= 0 ? (cells[iStatus] || "") : "";
    if (status.indexOf("已全额退款") !== -1) continue;

    const rawAmount = String(cells[iAmount] || "").replace(/[¥￥,\s]/g, "");
    const amount = Math.round(Number(rawAmount) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const party = iParty >= 0 ? cells[iParty] : "";
    const product = iProduct >= 0 ? cells[iProduct] : "";
    const category = guessWxCategory(type, product + " " + party);
    const txId = iTxId >= 0 ? cells[iTxId] : "";
    const dedupeKey = txId || `${date}_${amount}_${product}_${party}`;

    rows.push({
      type: type,
      amount: amount,
      category: category,
      note: String(product || party || "微信账单").slice(0, 40),
      tx_date: date,
      payment: "微信",
      _key: dedupeKey,
    });
  }
  return { rows: rows, reason: "" };
}

// ---------- Monthly budget · device-local setting ----------
const BUDGET_KEY = "xiaoyu_budget_v1";
let monthlyBudget = 0;

function loadBudget() {
  try {
    const raw = localStorage.getItem(BUDGET_KEY);
    const n = Number(raw);
    monthlyBudget = Number.isFinite(n) && n > 0 ? n : 0;
  } catch (e) {
    monthlyBudget = 0;
  }
}

function saveBudget() {
  try {
    if (storageAvailable) localStorage.setItem(BUDGET_KEY, String(monthlyBudget));
  } catch (e) { /* settings stay in memory for this session */ }
}

// ---------- Account identity · device-local display info ----------
const ACCOUNT_KEY = "xiaoyu_account_v1";
const ACCOUNT_IDS_KEY = "xiaoyu_account_ids_v1";
const ACCOUNT_SEQ_KEY = "xiaoyu_account_seq_v1";

function loadAccount() {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY);
    const data = raw ? JSON.parse(raw) : null;
    state.accountPhone = data?.phone || "";
    state.accountId = data?.accountId || "";
  } catch (e) {
    state.accountPhone = "";
    state.accountId = "";
  }
}

function saveAccount(phone) {
  state.accountPhone = phone || "";
  state.accountId = phone ? accountIdForPhone(phone) : "";
  try {
    if (storageAvailable) localStorage.setItem(ACCOUNT_KEY, JSON.stringify({
      phone: state.accountPhone,
      accountId: state.accountId,
    }));
  } catch (e) { /* keep in memory for this session */ }
}

// Account IDs are sequential 5-digit values assigned by first registration order
// on this device, ranging from 00000 to 99999, mapped per phone and persisted locally.
function accountIdForPhone(phone) {
  if (!phone) return "";
  let map = {};
  let seq = 0;
  try {
    if (storageAvailable) {
      const rawMap = localStorage.getItem(ACCOUNT_IDS_KEY);
      const parsed = rawMap ? JSON.parse(rawMap) : null;
      if (parsed && typeof parsed === "object") map = parsed;
      const n = Number(localStorage.getItem(ACCOUNT_SEQ_KEY));
      if (Number.isFinite(n) && n >= 0) seq = n;
    }
  } catch (e) { /* start from a fresh sequence when storage is unavailable */ }
  if (map[phone]) return String(map[phone]);
  const id = String(seq % 100000).padStart(5, "0");
  map[phone] = id;
  try {
    if (storageAvailable) {
      localStorage.setItem(ACCOUNT_IDS_KEY, JSON.stringify(map));
      localStorage.setItem(ACCOUNT_SEQ_KEY, String((seq + 1) % 100000));
    }
  } catch (e) { /* keep the assignment in memory for this session */ }
  return id;
}

// ---------- State ----------
const state = {
  user: null,
  accountPhone: "",
  accountId: "",
  records: [],
  viewYear: new Date().getFullYear(),
  viewMonth: new Date().getMonth() + 1,
  panel: "list",
  sheetType: "expense",
  selectedCategory: "餐饮",
  sheetPayment: "微信",
  editingId: null,
  chartType: "expense",
  chartPeriod: "month",
  chartAnchor: new Date(),
};

// ---------- DOM helpers ----------
const $ = (id) => document.getElementById(id);
const appView = $("appView");

function showToast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add("hidden"), 2400);
}

// 应用内确认弹窗，替代浏览器原生 confirm，手机端更可靠
let confirmAction = null;
function askConfirm(message, onConfirm) {
  confirmAction = onConfirm;
  $("askConfirmMessage").textContent = message;
  $("askConfirmOverlay").classList.remove("hidden");
}
function closeConfirm() {
  $("askConfirmOverlay").classList.add("hidden");
  confirmAction = null;
}
$("askConfirmCancel").addEventListener("click", closeConfirm);
$("askConfirmOverlay").addEventListener("click", (e) => {
  if (e.target === $("askConfirmOverlay")) closeConfirm();
});
$("askConfirmYes").addEventListener("click", () => {
  const action = confirmAction;
  closeConfirm();
  if (typeof action === "function") action();
});

function fmtMoney(n) {
  return Number(n).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function pad(n) { return String(n).padStart(2, "0"); }

function dateStr(y, m, d) {
  return `${y}-${pad(m)}-${pad(d)}`;
}

function todayStr() {
  const d = new Date();
  return dateStr(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// ============================================================
// LOCAL STORAGE (default, zero-setup)
// ============================================================

const LS_KEY = "xiaoyu_bills_v1";
const memoryFallback = { list: [] };
let storageAvailable = true;
try {
  localStorage.setItem("__xiaoyu_test__", "1");
  localStorage.removeItem("__xiaoyu_test__");
} catch (e) {
  storageAvailable = false;
}

const localStore = {
  read() {
    if (!storageAvailable) return [...memoryFallback.list];
    try {
      const raw = localStorage.getItem(LS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [...memoryFallback.list];
    }
  },
  write(list) {
    memoryFallback.list = list;
    if (!storageAvailable) return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(list));
    } catch (e) {
      showToast("本地存储空间不足，本次修改仅保存在内存中");
    }
  },
  insert(payload) {
    const list = this.read();
    const rec = {
      ...payload,
      id: `L_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      created_at: new Date().toISOString(),
    };
    list.unshift(rec);
    this.write(list);
    return rec;
  },
  update(id, payload) {
    const list = this.read();
    const idx = list.findIndex((r) => String(r.id) === String(id));
    if (idx < 0) throw new Error("账单不存在");
    list[idx] = { ...list[idx], ...payload };
    this.write(list);
    return list[idx];
  },
  remove(id) {
    const list = this.read();
    const next = list.filter((r) => String(r.id) !== String(id));
    if (next.length === list.length) throw new Error("账单不存在");
    this.write(next);
  },
};

async function unwrap(res) {
  if (res.error) throw res.error;
  return res.data;
}

// ============================================================
// STORE (unified local / cloud)
// ============================================================

const store = {
  mode: "local", // "local" | "cloud"

  async init() {
    const url = new URL(location.href);
    if (url.searchParams.has("code") && cloud) {
      const provider = url.searchParams.get("provider");
      if (provider === "workbuddy" && typeof cloud.auth.handleWorkBuddyCallback === "function") {
        try {
          const { data: session, error } = await cloud.auth.handleWorkBuddyCallback.call(cloud.auth);
          if (!error && session) {
            for (const k of ["code", "state", "provider"]) url.searchParams.delete(k);
            history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
            this.mode = "cloud";
            state.user = session.user;
            await this._syncLocalToCloud();
            return;
          }
        } catch (e) { /* fall through to local */ }
      }
    }
    if (cloud) {
      try {
        const { data: session } = await cloud.auth.getSession();
        if (session) {
          this.mode = "cloud";
          state.user = session.user;
          return;
        }
      } catch (e) { /* fall through to local */ }
    }
    this.mode = "local";
  },

  async list() {
    if (this.mode === "cloud" && cloud) {
      try {
        const data = await unwrap(
          await cloud.database
            .from("transactions")
            .select("*")
            .order("tx_date", { ascending: false })
            .order("created_at", { ascending: false })
        );
        return Array.isArray(data) ? data : [];
      } catch (e) {
        showToast("云端读取失败，已切换到本地账单");
        this.mode = "local";
      }
    }
    return localStore.read().sort((a, b) => {
      const byDate = String(b.tx_date || "").localeCompare(String(a.tx_date || ""));
      return byDate || String(b.created_at || "").localeCompare(String(a.created_at || ""));
    });
  },

  async insert(payload) {
    if (this.mode === "cloud" && cloud) {
      const { data, error } = await cloud.database.from("transactions").insert(payload).select();
      if (error) throw error;
      const created = Array.isArray(data) ? data[0] : null;
      if (!created) throw new Error("保存失败");
      return created;
    }
    return localStore.insert(payload);
  },

  async update(id, payload) {
    if (this.mode === "cloud" && cloud) {
      const { data, error } = await cloud.database.from("transactions").update(payload).eq("id", id).select();
      if (error) throw error;
      const affected = Array.isArray(data) ? data : [];
      if (!affected.length) throw new Error("修改失败，账单可能已被删除");
      return affected[0];
    }
    return localStore.update(id, payload);
  },

  async remove(id) {
    if (this.mode === "cloud" && cloud) {
      const { data, error } = await cloud.database.from("transactions").delete().eq("id", id).select();
      if (error) throw error;
      const removed = Array.isArray(data) ? data : [];
      if (!removed.length) throw new Error("删除失败，账单可能已被删除");
      return;
    }
    return localStore.remove(id);
  },

  // Phone is the account identifier on this platform. Password login.
  signInWithPassword: async function (phone, password) {
    if (!cloud) throw new Error("云服务暂不可用，请稍后再试");
    const { data, error } = await cloud.auth.signInWithPassword({ phone, password });
    if (error) throw error;
    const session = data;
    if (!session) throw new Error("登录失败，请重试");
    saveAccount(phone);
    await this._adoptSession(session);
  },

  // Send an SMS code. Returns { verificationId, isExistingUser, phone }.
  sendPhoneCode: async function (phone) {
    if (!cloud) throw new Error("云服务暂不可用，请稍后再试");
    const { data, error } = await cloud.auth.sendOtp({ phone });
    if (error) throw error;
    return { phone, verificationId: data.verificationId, isExistingUser: data.isExistingUser };
  },

  // Verify an SMS code. For brand-new users, pass password to finish sign-up.
  verifyPhoneCode: async function (pending, code, password) {
    if (!cloud) throw new Error("云服务暂不可用，请稍后再试");
    const params = {
      phone: pending.phone,
      verificationId: pending.verificationId,
      isExistingUser: pending.isExistingUser,
      token: code,
    };
    if (!pending.isExistingUser && password) params.password = password;
    const { data, error } = await cloud.auth.verifyOtp(params);
    if (error) throw error;
    const session = data;
    if (!session) throw new Error("验证失败，请重试");
    saveAccount(pending.phone);
    await this._adoptSession(session);
  },

  _adoptSession: async function (session) {
    this.mode = "cloud";
    state.user = session.user || null;
    state.accountPhone = state.accountPhone || "";
    await this._syncLocalToCloud();
  },

  async signOut() {
    if (cloud) {
      try { await cloud.auth.signOut(); } catch (e) { /* ignore */ }
    }
    this.mode = "local";
    state.user = null;
  },

  // First cloud login: upload existing local bills only when cloud is empty.
  async _syncLocalToCloud() {
    const locals = localStore.read();
    if (!locals.length || !cloud) return;
    try {
      const remote = await unwrap(await cloud.database.from("transactions").select("*"));
      if (Array.isArray(remote) && remote.length) return;
      for (const r of locals) {
        const { type, amount, category, note, tx_date } = r;
        const { error } = await cloud.database.from("transactions").insert({ type, amount, category, note, tx_date });
        if (error) throw error;
      }
      localStore.write([]);
    } catch (e) { /* keep local data on failure */ }
  },
};

// ============================================================
// DATA LOADING
// ============================================================

async function loadRecords() {
  try {
    state.records = await store.list();
    renderAll();
  } catch (err) {
    showToast(err?.message || "加载账单失败，请重试");
  }
}

async function saveRecord(payload) {
  const created = await store.insert(payload);
  state.records.unshift(created);
}

async function updateRecord(id, payload) {
  const updated = await store.update(id, payload);
  const idx = state.records.findIndex((r) => String(r.id) === String(id));
  if (idx !== -1) state.records[idx] = updated;
}

async function deleteRecord(id) {
  await store.remove(id);
  state.records = state.records.filter((r) => String(r.id) !== String(id));
}

// ============================================================
// RENDER
// ============================================================

function currentMonthRecords() {
  const prefix = `${state.viewYear}-${pad(state.viewMonth)}-`;
  return state.records.filter((r) => String(r.tx_date || "").startsWith(prefix));
}

function renderProfile() {
  const cloudMode = store.mode === "cloud";
  const name = cloudMode ? (state.user?.name || "账号用户") : "本地用户";
  $("profileName").textContent = name;
  $("profileDesc").textContent = cloudMode
    ? "已安全同步到云端，换设备也不丢失"
    : "账单保存在此设备，登录可开启云同步";

  const avatar = $("avatar");
  if (cloudMode && state.user?.avatarUrl) {
    avatar.innerHTML = `<img src="${state.user.avatarUrl}" alt="头像" />`;
  } else {
    avatar.textContent = cloudMode ? (name || "D").slice(0, 1) : "D";
  }

  const badge = $("profileBadge");
  if (badge) badge.textContent = cloudMode ? "CLOUD" : "LOCAL";
  const acctCard = $("accountCard");
  if (acctCard) acctCard.classList.toggle("hidden", !cloudMode);
  if (cloudMode) {
    $("accountId").textContent = state.accountId || accountIdForPhone(state.accountPhone) || "—";
    const masked = state.accountPhone
      ? state.accountPhone.slice(0, 3) + "****" + state.accountPhone.slice(-4)
      : "—";
    $("accountPhone").textContent = masked;
  }

  $("logoutBtn").classList.toggle("hidden", !cloudMode);
  $("cloudBtn").classList.toggle("hidden", cloudMode);
  renderNetWorth();
}

function renderNetWorth() {
  const all = state.records;
  let totalIncome = 0;
  let totalExpense = 0;
  const byChannel = {};
  for (const r of all) {
    const amt = Number(r.amount) || 0;
    const key = r.payment || "未记录";
    if (!byChannel[key]) byChannel[key] = { income: 0, expense: 0 };
    if (r.type === "income") {
      totalIncome += amt;
      byChannel[key].income += amt;
    } else if (r.type === "expense") {
      totalExpense += amt;
      byChannel[key].expense += amt;
    }
  }

  const billNet = totalIncome - totalExpense;
  const manualTotal = manualAssets.reduce((s, a) => s + (Number(a.amount) || 0), 0);
  const net = billNet + manualTotal;
  const valueEl = $("netWorthValue");
  valueEl.textContent = `${net < 0 ? "-¥" : "¥ "}${fmtMoney(Math.abs(net))}`;
  valueEl.style.color = net < 0 ? "#ffb3ad" : "#ffffff";
  $("netWorthHint").textContent = "账单结余 + 手动资产";
  $("totalIncome").textContent = `¥ ${fmtMoney(totalIncome)}`;
  $("totalExpense").textContent = `¥ ${fmtMoney(totalExpense)}`;

  renderAssetList(billNet, manualTotal);

  const entries = Object.entries(byChannel)
    .map(([key, v]) => [key, v.income - v.expense])
    .sort((a, b) => b[1] - a[1]);
  const box = $("paymentBreakdown");
  if (!entries.length) {
    box.innerHTML = `<div class="breakdown-empty">还没有账单记录</div>`;
    return;
  }
  let html = `<div class="breakdown-title">各渠道净额（收入 − 支出）</div>`;
  for (const [key, val] of entries) {
    const meta = paymentMeta(key);
    html += `<div class="breakdown-row">
      <span class="breakdown-name">${meta.icon} ${escapeHtml(key)}</span>
      <span class="breakdown-val">${val < 0 ? "-¥" : "¥"}${fmtMoney(Math.abs(val))}</span>
    </div>`;
  }
  box.innerHTML = html;
}

function renderAssetList(billNet, manualTotal) {
  const box = $("assetList");
  const money = (n) => `${n < 0 ? "-¥" : "¥"}${fmtMoney(Math.abs(n))}`;
  let html = `<div class="asset-row asset-auto">
    <span class="asset-name">📒 账单结余 <small>自动</small></span>
    <b>${money(billNet)}</b>
  </div>`;
  for (const a of manualAssets) {
    html += `<div class="asset-row">
      <span class="asset-name">${a.icon} ${escapeHtml(a.name)} <small>手动</small></span>
      <span class="asset-actions"><b>${money(Number(a.amount) || 0)}</b>
        <button type="button" class="asset-edit" data-id="${escapeHtml(String(a.id))}">编辑</button>
      </span>
    </div>`;
  }
  html += `<div class="asset-subtotal"><span>手动资产小计</span><b>${money(manualTotal)}</b></div>`;
  box.innerHTML = html;
  box.querySelectorAll(".asset-edit").forEach((el) => {
    el.addEventListener("click", () => openAssetEditor(el.dataset.id));
  });
}

function renderSummary() {
  const list = currentMonthRecords();
  const expense = list.filter((r) => r.type === "expense").reduce((s, r) => s + Number(r.amount), 0);
  const income = list.filter((r) => r.type === "income").reduce((s, r) => s + Number(r.amount), 0);
  $("monthExpense").textContent = fmtMoney(expense);
  $("monthIncome").textContent = fmtMoney(income);
  const balance = income - expense;
  const balEl = $("monthBalance");
  balEl.textContent = `${balance < 0 ? "-" : ""}${fmtMoney(Math.abs(balance))}`;
  balEl.style.color = balance < 0 ? "#ffb3ad" : "#d7fbec";
  $("monthLabel").textContent = `${state.viewYear}年${state.viewMonth}月`;
  $("totalCount").textContent = state.records.length;
  $("thisMonthCount").textContent = list.length;
}

function renderBillList() {
  const list = currentMonthRecords();
  const container = $("billList");
  const empty = $("emptyState");

  if (!list.length) {
    container.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  const groups = {};
  for (const r of list) {
    const day = r.tx_date;
    if (!groups[day]) groups[day] = [];
    groups[day].push(r);
  }

  let html = "";
  for (const day of Object.keys(groups).sort((a, b) => b.localeCompare(a))) {
    const items = groups[day];
    const dayExpense = items.filter((r) => r.type === "expense").reduce((s, r) => s + Number(r.amount), 0);
    const dayIncome = items.filter((r) => r.type === "income").reduce((s, r) => s + Number(r.amount), 0);
    const parts = [];
    if (dayExpense > 0) parts.push(`支 ¥${fmtMoney(dayExpense)}`);
    if (dayIncome > 0) parts.push(`收 ¥${fmtMoney(dayIncome)}`);
    const d = new Date(day + "T00:00:00");
    const weekday = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][d.getDay()];
    const label = day === todayStr() ? "今天" : `${d.getMonth() + 1}月${d.getDate()}日 ${weekday}`;

    html += `<div class="date-group">
      <div class="date-header"><span>${label}</span><span class="date-sum">${parts.join("　")}</span></div>`;

    for (const r of items) {
      const meta = categoryMeta(r.type, r.category);
      const sign = r.type === "income" ? "+" : "-";
      const payTag = r.payment
        ? ` <span class="payment-tag">${paymentMeta(r.payment).icon} ${escapeHtml(r.payment)}</span>`
        : "";
      html += `<div class="bill-item" data-id="${escapeHtml(String(r.id))}">
        <div class="cat-icon" style="background:${meta.color}">${iconMarkup(meta.icon)}</div>
        <div class="bill-info">
          <div class="bill-category">${escapeHtml(r.category)}${payTag}</div>
          <div class="bill-note">${r.note ? escapeHtml(r.note) : meta.key + "记账"}</div>
        </div>
        <div class="bill-amount ${r.type}">${sign}¥${fmtMoney(r.amount)}</div>
      </div>`;
    }
    html += `</div>`;
  }
  container.innerHTML = html;

  container.querySelectorAll(".bill-item").forEach((el) => {
    el.addEventListener("click", () => openSheet("edit", el.dataset.id));
  });
}

function barColor(cat, type, index) {
  const palette = type === "income"
    ? ["#3b5bdb", "#12a870", "#0ea5e9", "#8b5cf6", "#f5a524", "#ec4899", "#14b8a6", "#64748b"]
    : ["#3b5bdb", "#e05754", "#8b5cf6", "#0ea5e9", "#f5a524", "#ec4899", "#5b78ea", "#fb7185", "#12a870", "#818cf8", "#fbbf24", "#94a3b8"];
  const list = allCategoriesFor(type);
  const idx = list.findIndex((c) => c.key === cat);
  return palette[(idx === -1 ? index : idx) % palette.length];
}

// 按给定锚点与周期返回 [start, end]（含端点，YYYY-MM-DD）及显示标签
function periodRangeFor(input, period) {
  const anchor = input instanceof Date ? input : new Date(input);
  const y = anchor.getFullYear();
  const m = anchor.getMonth();
  const d = anchor.getDate();

  if (period === "week") {
    // 自然周：周一为一周起点
    const day = anchor.getDay(); // 0=周日
    const offset = day === 0 ? -6 : 1 - day;
    const start = new Date(y, m, d + offset);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    return {
      start: dateStr(start.getFullYear(), start.getMonth() + 1, start.getDate()),
      end: dateStr(end.getFullYear(), end.getMonth() + 1, end.getDate()),
      label: `${start.getMonth() + 1}月${start.getDate()}日 - ${end.getMonth() + 1}月${end.getDate()}日`,
    };
  }

  if (period === "year") {
    return {
      start: dateStr(y, 1, 1),
      end: dateStr(y, 12, 31),
      label: `${y}年`,
    };
  }

  // 默认：月
  const last = new Date(y, m + 1, 0).getDate();
  return {
    start: dateStr(y, m + 1, 1),
    end: dateStr(y, m + 1, last),
    label: `${y}年${m + 1}月`,
  };
}

function chartPeriodRange() {
  return periodRangeFor(state.chartAnchor, state.chartPeriod);
}

// 上一个相邻周期，用于环比比较
function previousPeriodRange() {
  const anchor = state.chartAnchor instanceof Date ? new Date(state.chartAnchor) : new Date(state.chartAnchor);
  if (state.chartPeriod === "week") anchor.setDate(anchor.getDate() - 7);
  else if (state.chartPeriod === "year") anchor.setFullYear(anchor.getFullYear() - 1);
  else { anchor.setDate(1); anchor.setMonth(anchor.getMonth() - 1); }
  return periodRangeFor(anchor, state.chartPeriod);
}

function chartPeriodShift(delta) {
  const anchor = state.chartAnchor instanceof Date ? new Date(state.chartAnchor) : new Date(state.chartAnchor);
  if (state.chartPeriod === "week") {
    anchor.setDate(anchor.getDate() + delta * 7);
  } else if (state.chartPeriod === "year") {
    anchor.setFullYear(anchor.getFullYear() + delta);
  } else {
    anchor.setDate(1); // 避免月末溢出
    anchor.setMonth(anchor.getMonth() + delta);
  }
  state.chartAnchor = anchor;
  renderChart();
}

// 折线趋势数据：按周期生成各时间槽的合计金额
function buildTrendSeries(start, end, period, list) {
  const today = todayStr();
  const points = [];
  if (period === "year") {
    const y = Number(start.slice(0, 4));
    for (let m = 1; m <= 12; m++) {
      const prefix = `${y}-${pad(m)}-`;
      const sum = list.reduce((s, r) => String(r.tx_date || "").startsWith(prefix) ? s + Number(r.amount) : s, 0);
      points.push({ label: `${m}月`, key: `${y}-${pad(m)}`, value: sum, future: prefix > today });
    }
    return points;
  }
  const cur = new Date(Number(start.slice(0, 4)), Number(start.slice(5, 7)) - 1, Number(start.slice(8, 10)));
  const last = new Date(Number(end.slice(0, 4)), Number(end.slice(5, 7)) - 1, Number(end.slice(8, 10)));
  while (cur <= last) {
    const ds = dateStr(cur.getFullYear(), cur.getMonth() + 1, cur.getDate());
    const sum = list.reduce((s, r) => r.tx_date === ds ? s + Number(r.amount) : s, 0);
    points.push({ label: period === "week" ? `${pad(cur.getMonth() + 1)}-${pad(cur.getDate())}` : pad(cur.getDate()), key: ds, value: sum, future: ds > today });
    cur.setDate(cur.getDate() + 1);
  }
  return points;
}

// 用内联 SVG 绘制折线图：黄色数据点、未来日期空心点、顶部最大值标注
function renderTrendSvg(points) {
  const width = 640;
  const height = 230;
  const left = 14;
  const right = 14;
  const top = 34;
  const bottom = 40;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const actualMax = points.reduce((s, p) => Math.max(s, p.value), 0);
  const maxVal = Math.max(1, actualMax);
  const n = points.length;
  const xAt = (i) => left + (n <= 1 ? plotW / 2 : (plotW * i) / (n - 1));
  const yAt = (v) => top + plotH - (v / maxVal) * plotH;
  const nonFuture = points.filter((p) => !p.future);
  const total = nonFuture.reduce((s, p) => s + p.value, 0);
  const avg = nonFuture.length ? total / nonFuture.length : 0;

  let grid = "";
  for (let i = 0; i <= 2; i++) {
    const gy = top + (plotH * i) / 2;
    grid += `<line x1="${left}" y1="${gy}" x2="${width - right}" y2="${gy}" stroke="#e8edf5" stroke-width="1" stroke-dasharray="4 4"/>`;
  }
  let labels = "";
  const step = Math.max(1, Math.ceil(n / 7));
  for (let i = 0; i < n; i++) {
    if (i % step !== 0 && i !== n - 1) continue;
    labels += `<text x="${xAt(i)}" y="${height - 14}" text-anchor="middle" font-size="15" fill="#9aa4b8">${escapeHtml(points[i].label)}</text>`;
  }
  let dots = "";
  let lineParts = [];
  for (let i = 0; i < n; i++) {
    const p = points[i];
    const cx = xAt(i);
    const cy = yAt(p.value);
    if (!p.future) lineParts.push(`${cx.toFixed(1)},${cy.toFixed(1)}`);
    const fill = p.future ? "#fff" : "#F5B301";
    const stroke = p.future ? "#c9d1e0" : "#E8A300";
    dots += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
  }
  const polyline = lineParts.length > 1
    ? `<polyline points="${lineParts.join(" ")}" fill="none" stroke="#8e97a8" stroke-width="1.6" stroke-linejoin="round"/>`
    : "";

  return `<div class="trend-block">
    <div class="trend-stats"><span>总支出：<b>¥${fmtMoney(total)}</b></span><span>平均值：<b>¥${fmtMoney(avg)}</b></span></div>
    <div class="trend-max">¥${fmtMoney(actualMax)}</div>
    <svg class="trend-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="支出趋势折线图">
      ${grid}${polyline}${dots}${labels}
    </svg>
  </div>`;
}

// 用内联 SVG 绘制饼状图：分类名与百分比以对应颜色标注在饼图外侧，标签左右分列并垂直避让，引导线连回扇形
function renderPieSvg(sorted, grand, typeName) {
  const cx = 220;
  const cy = 145;
  const r = 100;
  const labelR = 110;
  let startAngle = -Math.PI / 2;
  let slices = "";
  const items = [];
  for (let i = 0; i < sorted.length; i++) {
    const cat = sorted[i][0];
    const val = sorted[i][1];
    const frac = val / grand;
    const color = barColor(cat, state.chartType, i);
    const pct = Math.round(frac * 100);
    let midAngle;
    if (sorted.length === 1) {
      slices += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>`;
      midAngle = -Math.PI / 2;
    } else {
      const endAngle = startAngle + frac * Math.PI * 2;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const large = frac > 0.5 ? 1 : 0;
      slices += `<path d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z" fill="${color}" stroke="#fff" stroke-width="1.5"/>`;
      midAngle = (startAngle + endAngle) / 2;
      startAngle = endAngle;
    }
    const dx = Math.cos(midAngle);
    const dy = Math.sin(midAngle);
    items.push({
      cat: cat,
      pct: pct,
      color: color,
      side: dx >= 0 ? "right" : "left",
      ex: cx + r * dx,
      ey: cy + r * dy,
      ay: cy + labelR * dy
    });
  }

  // 同侧标签按 y 排序后依次推开，保证最小行距，避免小占比分类挤在一起
  const rowH = 19;
  for (const side of ["left", "right"]) {
    const group = items.filter((it) => it.side === side).sort((a, b) => a.ay - b.ay);
    for (let i = 1; i < group.length; i++) {
      if (group[i].ay - group[i - 1].ay < rowH) {
        group[i].ay = group[i - 1].ay + rowH;
      }
    }
    if (group.length) {
      const overflow = group[group.length - 1].ay - (290 - 14);
      if (overflow > 0) {
        for (const it of group) it.ay -= overflow;
      }
      const topGap = 14 - group[0].ay;
      if (topGap > 0) {
        for (const it of group) it.ay += topGap;
      }
    }
  }

  let leaders = "";
  let labels = "";
  for (const it of items) {
    const anchor = it.side === "right" ? "start" : "end";
    const tx = it.side === "right" ? cx + labelR + 2 : cx - labelR - 2;
    const elbowX = it.side === "right" ? tx - 7 : tx + 7;
    leaders += `<polyline points="${it.ex.toFixed(1)},${it.ey.toFixed(1)} ${elbowX.toFixed(1)},${it.ay.toFixed(1)} ${tx.toFixed(1)},${it.ay.toFixed(1)}" fill="none" stroke="${it.color}" stroke-width="1.2" opacity=".5"/>`;
    labels += `<text x="${tx.toFixed(1)}" y="${it.ay.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="central" font-size="13" font-weight="700" fill="${it.color}">${escapeHtml(it.cat)} ${it.pct}%</text>`;
  }

  return `<div class="pie-block">
    <div class="rank-title">${typeName}构成</div>
    <div class="pie-wrap"><svg class="pie-svg" viewBox="0 0 440 290" role="img" aria-label="${typeName}构成饼状图">${slices}${leaders}${labels}</svg></div>
  </div>`;
}

function renderChart() {
  const { start, end, label } = chartPeriodRange();
  const list = state.records.filter((r) => {
    const ds = String(r.tx_date || "");
    return r.type === state.chartType && ds >= start && ds <= end;
  });
  const content = $("chartContent");

  document.querySelectorAll(".chart-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.type === state.chartType);
  });
  document.querySelectorAll(".period-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.period === state.chartPeriod);
  });
  const labelEl = $("chartPeriodLabel");
  if (labelEl) labelEl.textContent = label;

  const typeName = state.chartType === "expense" ? "支出" : "收入";

  if (!list.length) {
    content.innerHTML = `<div class="chart-empty">${label}还没有${typeName}记录</div>`;
    return;
  }

  const totals = {};
  for (const r of list) totals[r.category] = (totals[r.category] || 0) + Number(r.amount);
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const grand = sorted.reduce((s, [, v]) => s + v, 0);
  const max = sorted[0][1];

  // 上一周期同分类合计，用于环比上升箭头
  const prev = previousPeriodRange();
  const prevTotals = {};
  for (const r of state.records) {
    if (r.type !== state.chartType) continue;
    const ds = String(r.tx_date || "");
    if (ds < prev.start || ds > prev.end) continue;
    prevTotals[r.category] = (prevTotals[r.category] || 0) + Number(r.amount);
  }
  const upArrow = `<span class="trend-up" title="较上期增加">↗</span>`;

  const series = buildTrendSeries(start, end, state.chartPeriod, list);
  let html = `<div class="chart-total"><span>${label} 总${typeName}</span><b>¥ ${fmtMoney(grand)}</b></div>`;
  html += renderTrendSvg(series);
  html += renderPieSvg(sorted, grand, typeName);
  html += `<div class="rank-title">${typeName}排行榜</div>`;
  for (const [cat, val] of sorted) {
    const meta = categoryMeta(state.chartType, cat);
    const pct = ((val / grand) * 100).toFixed(1);
    const width = (val / max) * 100;
    const prevVal = prevTotals[cat] || 0;
    const up = val > prevVal && prevVal > 0 ? upArrow : "";
    html += `<div class="bar-row">
      <div class="bar-head">
        <span class="bar-cat"><span>${iconMarkup(meta.icon, "bar-img-icon")}</span>${up}${escapeHtml(cat)}</span>
        <span class="bar-val">¥${fmtMoney(val)} · ${pct}%</span>
      </div>
      <div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div>
    </div>`;
  }
  content.innerHTML = html;
  content.querySelectorAll(".bar-fill").forEach((el, i) => {
    const cat = sorted[i][0];
    el.style.background = barColor(cat, state.chartType, i);
  });
}

// ---------- Discover ----------
const FINANCE_TIPS = [
  { icon: "💰", color: "#E8F7EF", tag: "储蓄", title: "先存后花，工资到账先存 20%", desc: "把储蓄当作一笔固定支出，剩下的再用来消费，积少成多。" },
  { icon: "📊", color: "#E9F1FF", tag: "预算", title: "50/30/20 预算法则", desc: "必要开支占 50%，想要的生活占 30%，储蓄与投资占 20%。" },
  { icon: "🧾", color: "#FFF2E8", tag: "习惯", title: "每笔都记，坚持 21 天", desc: "记账不必追求精确，先养成随手记录习惯，再逐步优化。" },
  { icon: "🔍", color: "#F1ECFF", tag: "复盘", title: "每月复盘 Top 3 支出", desc: "找出花钱最多的三类，问问自己「值不值」，砍掉冲动消费。" },
  { icon: "🎯", color: "#E6F7F5", tag: "目标", title: "给每笔钱一个目标", desc: "旅行、换机、应急金……明确目标，花钱更有底气。" },
];

function renderDiscover() {
  const list = currentMonthRecords();
  const exps = list.filter((r) => r.type === "expense");

  // 消费天数
  const activeDays = new Set(list.map((r) => r.tx_date)).size;
  // 支出笔数
  const expenseCount = exps.length;
  // 最大单笔支出
  const biggest = exps.reduce((m, r) => Math.max(m, Number(r.amount) || 0), 0);
  // 日均支出
  const now = new Date();
  const isCurrentMonth = state.viewYear === now.getFullYear() && state.viewMonth === now.getMonth() + 1;
  const daysCounted = isCurrentMonth ? now.getDate() : new Date(state.viewYear, state.viewMonth, 0).getDate();
  const totalExpense = exps.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const dailyAvg = daysCounted > 0 ? totalExpense / daysCounted : 0;

  const insights = [
    { icon: "🗓️", color: "#E9F1FF", label: "记账天数", value: activeDays + " 天", sub: "本月有记录的日子" },
    { icon: "🧾", color: "#FFF2E8", label: "支出笔数", value: expenseCount + " 笔", sub: "每一笔都在掌握中" },
    { icon: "💎", color: "#E8F7EF", label: "最大单笔", value: "¥" + fmtMoney(biggest), sub: "本月最高支出" },
    { icon: "📉", color: "#F1ECFF", label: "日均支出", value: "¥" + fmtMoney(dailyAvg), sub: "按已过天数计算" },
  ];

  const grid = $("insightGrid");
  if (grid) {
    grid.innerHTML = insights.map((it) => `
      <div class="insight-card">
        <div class="insight-icon" style="background:${it.color}">${it.icon}</div>
        <div class="insight-label">${it.label}</div>
        <div class="insight-value">${it.value}</div>
        <div class="insight-sub">${it.sub}</div>
      </div>`).join("");
  }

  const tipsBox = $("tipsList");
  if (tipsBox) {
    tipsBox.innerHTML = FINANCE_TIPS.map((t) => `
      <div class="tip-card">
        <div class="tip-icon" style="background:${t.color}">${t.icon}</div>
        <div class="tip-body">
          <div class="tip-top"><span class="tip-tag">${t.tag}</span><span class="tip-title">${t.title}</span></div>
          <div class="tip-desc">${t.desc}</div>
        </div>
      </div>`).join("");
  }
}

function renderQuickEntries() {
  const monthList = currentMonthRecords();
  $("entryBillsSub").textContent = `本月 ${monthList.length} 笔`;

  const expense = monthList.filter((r) => r.type === "expense").reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const budgetSub = $("entryBudgetSub");
  const budgetCard = $("entryBudget");
  if (monthlyBudget > 0) {
    const pct = Math.round((expense / monthlyBudget) * 100);
    budgetSub.textContent = `${pct}% · 剩 ¥${fmtMoney(Math.max(0, monthlyBudget - expense))}`;
    budgetCard.classList.toggle("over", expense > monthlyBudget);
  } else {
    budgetSub.textContent = "点击设置";
    budgetCard.classList.remove("over");
  }

  const totalIncome = state.records.filter((r) => r.type === "income").reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const totalExpense = state.records.filter((r) => r.type === "expense").reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const net = totalIncome - totalExpense + manualAssets.reduce((s, a) => s + (Number(a.amount) || 0), 0);
  $("entryAssetsSub").textContent = `${net < 0 ? "-" : ""}¥${fmtMoney(Math.abs(net))}`;
}

function renderAll() {
  renderSummary();
  renderQuickEntries();
  if (state.panel === "list") renderBillList();
  if (state.panel === "chart") renderChart();
  if (state.panel === "discover") renderDiscover();
  renderProfile();
}

// ============================================================
// SHEET (add / edit)
// ============================================================

function renderCategoryGrid() {
  const grid = $("categoryGrid");
  let cats = categoriesFor(state.sheetType);
  // Editing an old bill whose category was later hidden: keep it selectable.
  if (state.editingId !== null && isCategoryHidden(state.sheetType, state.selectedCategory)
      && !cats.some((c) => c.key === state.selectedCategory)) {
    cats = cats.concat([categoryMeta(state.sheetType, state.selectedCategory)]);
  }
  if (!cats.some((c) => c.key === state.selectedCategory)) {
    state.selectedCategory = cats[0].key;
  }
  let html = "";
  for (const c of cats) {
    const active = c.key === state.selectedCategory ? "active" : "";
    const badge = c.custom ? `<span class="custom-badge">自</span>` : "";
    html += `<div class="category-item ${active}" data-type="${state.sheetType}" data-key="${escapeHtml(c.key)}">
      <div class="cat-icon-sm" style="background:${c.color}">${iconMarkup(c.icon)}${badge}</div>
      <div class="cat-name">${escapeHtml(c.key)}</div>
    </div>`;
  }
  html += `<div class="category-item add-category-item">
    <div class="cat-icon-sm add-cat-icon">＋</div>
    <div class="cat-name">添加</div>
  </div>`;
  grid.innerHTML = html;
  grid.querySelectorAll(".category-item:not(.add-category-item)").forEach((el) => {
    el.addEventListener("click", () => {
      state.selectedCategory = el.dataset.key;
      renderCategoryGrid();
      renderNoteHistory();
    });
  });
  const addBtn = grid.querySelector(".add-category-item");
  if (addBtn) addBtn.addEventListener("click", () => openCategoryEditor("sheet"));
}

function renderPaymentPicker() {
  const picker = $("paymentPicker");
  let html = "";
  for (const p of PAYMENT_METHODS) {
    html += `<button type="button" class="payment-option ${p.key === state.sheetPayment ? "active" : ""}" data-key="${escapeHtml(p.key)}">${p.icon} ${escapeHtml(p.key)}</button>`;
  }
  picker.innerHTML = html;
  picker.querySelectorAll(".payment-option").forEach((el) => {
    el.addEventListener("click", () => {
      state.sheetPayment = el.dataset.key;
      renderPaymentPicker();
    });
  });
}

function setSheetType(type) {
  state.sheetType = type;
  $("tabExpense").classList.toggle("active", type === "expense");
  $("tabIncome").classList.toggle("active", type === "income");
  $("paymentLabel").textContent = type === "income" ? "入账方式" : "支付方式";
  $("paymentRow").classList.remove("hidden");
  renderPaymentPicker();
  renderCategoryGrid();
  renderNoteHistory();
}

function openSheet(mode, id = null) {
  const record = mode === "edit"
    ? state.records.find((r) => String(r.id) === String(id))
    : null;
  state.editingId = record ? record.id : null;

  setSheetType(record ? record.type : "expense");
  state.selectedCategory = record ? record.category : categoriesFor(state.sheetType)[0].key;
  state.sheetPayment = record?.payment || "微信";
  renderCategoryGrid();
  renderNoteHistory();
  renderPaymentPicker();

  $("amountInput").value = record ? record.amount : "";
  $("dateInput").value = record ? record.tx_date : todayStr();
  $("noteInput").value = record?.note || "";
  $("deleteBtn").classList.toggle("hidden", mode !== "edit");

  $("sheetOverlay").classList.remove("hidden");
  setTimeout(() => $("amountInput").focus(), 120);
}

function closeSheet() {
  $("sheetOverlay").classList.add("hidden");
}

$("addBtn").addEventListener("click", () => openSheet("add"));
$("sheetClose").addEventListener("click", closeSheet);
$("sheetOverlay").addEventListener("click", (e) => {
  if (e.target === $("sheetOverlay")) closeSheet();
});
$("tabExpense").addEventListener("click", () => setSheetType("expense"));
$("tabIncome").addEventListener("click", () => setSheetType("income"));

$("sheetSave").addEventListener("click", async () => {
  const amountRaw = $("amountInput").value.trim();
  const amount = Number(amountRaw);
  const date = $("dateInput").value;
  const note = $("noteInput").value.trim();

  if (!amountRaw || isNaN(amount) || amount <= 0) { showToast("请输入正确的金额"); return; }
  if (!date) { showToast("请选择日期"); return; }

  const payload = {
    type: state.sheetType,
    amount: Math.round(amount * 100) / 100,
    category: state.selectedCategory,
    note: note || null,
    tx_date: date,
    payment: state.sheetPayment,
  };

  const btn = $("sheetSave");
  btn.disabled = true;
  try {
    if (state.editingId !== null) {
      await updateRecord(state.editingId, payload);
      showToast("修改成功");
    } else {
      await saveRecord(payload);
      showToast("记好啦 ✓");
    }
    pushNote(state.sheetType, state.selectedCategory, note);
    closeSheet();
    await loadRecords();
  } catch (err) {
    showToast(err?.message || "保存失败，请重试");
  } finally {
    btn.disabled = false;
  }
});

$("deleteBtn").addEventListener("click", async () => {
  if (state.editingId === null) return;
  if (!confirm("确定要删除这笔账单吗？")) return;
  const btn = $("deleteBtn");
  btn.disabled = true;
  try {
    await deleteRecord(state.editingId);
    closeSheet();
    await loadRecords();
    showToast("已删除");
  } catch (err) {
    showToast(err?.message || "删除失败，请重试");
  } finally {
    btn.disabled = false;
  }
});

// ============================================================
// NAVIGATION & MONTH
// ============================================================

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    const panel = btn.dataset.panel;
    state.panel = panel;
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b === btn));
    $("listPanel").classList.toggle("hidden", panel !== "list");
    $("chartPanel").classList.toggle("hidden", panel !== "chart");
    $("discoverPanel").classList.toggle("hidden", panel !== "discover");
    $("mePanel").classList.toggle("hidden", panel !== "me");
    if (panel === "chart") renderChart();
    if (panel === "discover") renderDiscover();
    if (panel === "me") renderProfile();
  });
});

// ---------- Quick entries ----------
function goPanel(panel) {
  state.panel = panel;
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.panel === panel));
  $("listPanel").classList.toggle("hidden", panel !== "list");
  $("chartPanel").classList.toggle("hidden", panel !== "chart");
  $("discoverPanel").classList.toggle("hidden", panel !== "discover");
  $("mePanel").classList.toggle("hidden", panel !== "me");
  if (panel === "chart") renderChart();
  if (panel === "discover") renderDiscover();
  if (panel === "me") renderProfile();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openBudgetEditor() {
  $("budgetInput").value = monthlyBudget > 0 ? monthlyBudget : "";
  $("budgetClear").classList.toggle("hidden", monthlyBudget <= 0);
  $("budgetOverlay").classList.remove("hidden");
  setTimeout(() => $("budgetInput").focus(), 100);
}
function closeBudgetEditor() {
  $("budgetOverlay").classList.add("hidden");
}

$("entryBills").addEventListener("click", () => {
  goPanel("list");
  const list = $("billList");
  if (list) list.scrollIntoView({ behavior: "smooth", block: "start" });
});
$("entryBudget").addEventListener("click", openBudgetEditor);
$("entryAssets").addEventListener("click", () => goPanel("me"));

$("budgetClose").addEventListener("click", closeBudgetEditor);
$("budgetOverlay").addEventListener("click", (e) => {
  if (e.target === $("budgetOverlay")) closeBudgetEditor();
});
$("budgetClear").addEventListener("click", () => {
  monthlyBudget = 0;
  saveBudget();
  renderQuickEntries();
  closeBudgetEditor();
  showToast("已取消月度预算");
});
$("budgetSave").addEventListener("click", () => {
  const raw = $("budgetInput").value.trim();
  const n = Number(raw);
  if (raw && (!Number.isFinite(n) || n < 0)) { showToast("请输入有效金额"); return; }
  monthlyBudget = n > 0 ? Math.round(n * 100) / 100 : 0;
  saveBudget();
  renderQuickEntries();
  closeBudgetEditor();
  showToast(monthlyBudget > 0 ? "预算已保存" : "已取消月度预算");
});

document.querySelectorAll(".chart-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    state.chartType = tab.dataset.type;
    renderChart();
  });
});

document.querySelectorAll(".period-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    state.chartPeriod = tab.dataset.period;
    state.chartAnchor = new Date();
    renderChart();
  });
});
$("chartPrev").addEventListener("click", () => chartPeriodShift(-1));
$("chartNext").addEventListener("click", () => chartPeriodShift(1));

function shiftMonth(delta) {
  let y = state.viewYear;
  let m = state.viewMonth + delta;
  if (m < 1) { m = 12; y -= 1; }
  if (m > 12) { m = 1; y += 1; }
  state.viewYear = y;
  state.viewMonth = m;
  renderSummary();
  if (state.panel === "list") renderBillList();
  if (state.panel === "chart") renderChart();
  if (state.panel === "discover") renderDiscover();
}
$("prevMonth").addEventListener("click", () => shiftMonth(-1));
$("nextMonth").addEventListener("click", () => shiftMonth(1));

// ============================================================
// AUTH · phone as account, password or SMS code
// ============================================================

const authUi = {
  mode: "login",       // "login" | "register"
  loginBy: "password", // "password" | "code"
  pending: null,       // saved OTP challenge
  countdown: 0,
  timer: null,
};

function authHint(msg, isError) {
  const el = $("authHint");
  el.textContent = msg;
  el.classList.toggle("error", !!isError);
}

function renderAuthForm() {
  const isReg = authUi.mode === "register";
  const isCode = authUi.loginBy === "code";
  document.querySelectorAll(".auth-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.mode === authUi.mode);
  });
  document.querySelectorAll(".auth-switch").forEach((s) => {
    s.classList.toggle("active", s.dataset.login === authUi.loginBy);
  });
  $("authTitle").textContent = isReg ? "注册账号" : "登录";
  $("authSubmit").textContent = isReg ? "注册并登录" : "登录";
  $("authSwitchRow").classList.toggle("hidden", isReg);
  $("authPwd2Row").classList.toggle("hidden", !isReg);
  $("authCodeRow").classList.toggle("hidden", isReg ? false : !isCode);
  $("authPwdRow").classList.toggle("hidden", !isReg && isCode);
  if (isReg) authHint("获取验证码并设置密码后即可注册，注册成功后按顺序分配 5 位账号 ID。", false);
  else if (isCode) authHint("输入手机号获取短信验证码，验证后即可登录。", false);
  else authHint("输入手机号与密码登录。账号 ID 在个人中心查看。", false);
}

function openAuth(mode) {
  authUi.mode = mode || "login";
  authUi.loginBy = "password";
  authUi.pending = null;
  authUi.countdown = 0;
  if (authUi.timer) { clearInterval(authUi.timer); authUi.timer = null; }
  $("authPhone").value = state.accountPhone || "";
  $("authCode").value = "";
  $("authPwd").value = "";
  $("authPwd2").value = "";
  $("authSendCode").textContent = "获取验证码";
  $("authSendCode").disabled = false;
  renderAuthForm();
  $("authOverlay").classList.remove("hidden");
}

function closeAuth() {
  $("authOverlay").classList.add("hidden");
  if (authUi.timer) { clearInterval(authUi.timer); authUi.timer = null; }
}

function validPhone(phone) {
  return /^1\d{10}$/.test(phone);
}

function startCodeCountdown() {
  authUi.countdown = 60;
  const btn = $("authSendCode");
  btn.disabled = true;
  btn.textContent = `${authUi.countdown}s 后重发`;
  if (authUi.timer) clearInterval(authUi.timer);
  authUi.timer = setInterval(() => {
    authUi.countdown -= 1;
    if (authUi.countdown <= 0) {
      clearInterval(authUi.timer);
      authUi.timer = null;
      btn.disabled = false;
      btn.textContent = "重新获取";
    } else {
      btn.textContent = `${authUi.countdown}s 后重发`;
    }
  }, 1000);
}

$("cloudBtn").addEventListener("click", () => openAuth("login"));
$("authClose").addEventListener("click", closeAuth);
$("authOverlay").addEventListener("click", (e) => {
  if (e.target === $("authOverlay")) closeAuth();
});

document.querySelectorAll(".auth-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    authUi.mode = tab.dataset.mode;
    authUi.pending = null;
    renderAuthForm();
  });
});

document.querySelectorAll(".auth-switch").forEach((sw) => {
  sw.addEventListener("click", () => {
    authUi.loginBy = sw.dataset.login;
    authUi.pending = null;
    renderAuthForm();
  });
});

$("authPhone").addEventListener("input", () => {
  authUi.pending = null;
  if ($("authHint").classList.contains("error")) authHint("", false);
});

$("authSendCode").addEventListener("click", async () => {
  const phone = $("authPhone").value.trim();
  if (!validPhone(phone)) {
    authHint("请输入正确的 11 位手机号", true);
    return;
  }
  const btn = $("authSendCode");
  btn.disabled = true;
  btn.textContent = "发送中…";
  try {
    authUi.pending = await store.sendPhoneCode(phone);
    authHint("验证码已发送，请查收短信。", false);
    startCodeCountdown();
  } catch (err) {
    authHint(err?.message || "验证码发送失败，请稍后重试", true);
    btn.disabled = false;
    btn.textContent = "获取验证码";
  }
});

$("authSubmit").addEventListener("click", async () => {
  const phone = $("authPhone").value.trim();
  const submit = $("authSubmit");
  if (!validPhone(phone)) {
    authHint("请输入正确的 11 位手机号", true);
    return;
  }
  const isReg = authUi.mode === "register";
  const byCode = isReg || authUi.loginBy === "code";

  if (isReg) {
    const pwd = $("authPwd").value;
    const pwd2 = $("authPwd2").value;
    if (pwd.length < 6) { authHint("密码至少 6 位", true); return; }
    if (pwd !== pwd2) { authHint("两次输入的密码不一致", true); return; }
  } else if (!byCode) {
    if (!$("authPwd").value) { authHint("请输入密码", true); return; }
  }

  const code = $("authCode").value.trim();
  if (byCode && !/^\d{4,8}$/.test(code)) {
    authHint("请输入短信验证码", true);
    return;
  }

  submit.disabled = true;
  submit.textContent = "请稍候…";
  try {
    if (byCode) {
      if (!authUi.pending || authUi.pending.phone !== phone) {
        throw new Error("请先获取验证码");
      }
      await store.verifyPhoneCode(authUi.pending, code, isReg ? $("authPwd").value : null);
    } else {
      await store.signInWithPassword(phone, $("authPwd").value);
    }
    closeAuth();
    await loadRecords();
    renderProfile();
    showToast(isReg ? "注册成功，已开启云同步" : "登录成功，已连接云端");
  } catch (err) {
    authHint(err?.message || "操作失败，请重试", true);
    submit.disabled = false;
    submit.textContent = isReg ? "注册并登录" : "登录";
  }
});

$("logoutBtn").addEventListener("click", async () => {
  await store.signOut();
  saveAccount("");
  await loadRecords();
  renderProfile();
  showToast("已退出登录，账单仍保存在此设备");
});

// ============================================================
// CUSTOM CATEGORIES (user picks name, icon and color)
// ============================================================

const catEditor = {
  source: "sheet", // "sheet" | "manage"
  manageType: "expense",
  icon: ICON_LIBRARY[0],
  color: COLOR_LIBRARY[0],
};

function openCategoryEditor(source) {
  catEditor.source = source;
  const type = source === "manage" ? catEditor.manageType : state.sheetType;
  $("catEditorTitle").textContent = `添加${type === "income" ? "收入" : "支出"}分类`;
  $("catNameInput").value = "";
  catEditor.icon = ICON_LIBRARY[0];
  catEditor.color = COLOR_LIBRARY[0];
  renderIconPicker();
  renderColorPicker();
  $("catEditorOverlay").classList.remove("hidden");
  setTimeout(() => $("catNameInput").focus(), 100);
}

function closeCategoryEditor() {
  $("catEditorOverlay").classList.add("hidden");
}

function renderIconPicker() {
  const picker = $("iconPicker");
  let html = "";
  if (customIcons.length) {
    html += `<div class="icon-picker-caption">我的相册图标</div><div class="icon-picker-custom">`;
    customIcons.forEach((src, i) => {
      const active = src === catEditor.icon ? "active" : "";
      html += `<div class="custom-icon-wrap">
        <button type="button" class="icon-option icon-image ${active}" data-customicon="${i}">${iconMarkup(src)}</button>
        <button type="button" class="custom-icon-del" data-delicon="${i}" title="删除图标">×</button>
      </div>`;
    });
    html += `</div>`;
  }
  html += `<div class="icon-picker-caption">内置图标</div><div class="icon-picker-builtin">`;
  for (const icon of ICON_LIBRARY) {
    const active = icon === catEditor.icon ? "active" : "";
    html += `<button type="button" class="icon-option ${active}" data-icon="${icon}">${icon}</button>`;
  }
  html += `</div>`;
  picker.innerHTML = html;
  picker.querySelectorAll("[data-customicon]").forEach((el) => {
    el.addEventListener("click", () => {
      catEditor.icon = customIcons[Number(el.dataset.customicon)];
      renderIconPicker();
    });
  });
  picker.querySelectorAll("[data-delicon]").forEach((el) => {
    el.addEventListener("click", () => {
      const idx = Number(el.dataset.delicon);
      if (!confirm("删除这个相册图标？已使用该图标的分类会回退为默认图标。")) return;
      const removed = customIcons[idx];
      customIcons.splice(idx, 1);
      saveCustomIcons();
      if (catEditor.icon === removed) catEditor.icon = ICON_LIBRARY[0];
      customCategories.expense.concat(customCategories.income).forEach((c) => {
        if (c.icon === removed) c.icon = "📦";
      });
      saveCustomCategories();
      renderIconPicker();
      renderCategoryGrid();
      showToast("图标已删除");
    });
  });
  picker.querySelectorAll("[data-icon]").forEach((el) => {
    el.addEventListener("click", () => {
      catEditor.icon = el.dataset.icon;
      renderIconPicker();
    });
  });
}

// Compress an album photo into a small square data-URI, then hand it to the
// named handler below. Native constructors are reached through window.
function photoToIcon(file) {
  if (!file || !file.type.startsWith("image/")) { onAlbumIconPicked(null); return; }
  const Reader = window.FileReader;
  const Bitmap = window.Image;
  const reader = new Reader();
  reader.onload = (e) => {
    const img = new Bitmap();
    img.onload = () => {
      try {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const canvas = document.createElement("canvas");
        canvas.width = 96;
        canvas.height = 96;
        canvas.getContext("2d").drawImage(img, sx, sy, side, side, 0, 0, 96, 96);
        onAlbumIconPicked(canvas.toDataURL("image/jpeg", 0.75));
      } catch (err) {
        onAlbumIconPicked(null);
      }
    };
    img.onerror = () => onAlbumIconPicked(null);
    img.src = e.target.result;
  };
  reader.onerror = () => onAlbumIconPicked(null);
  reader.readAsDataURL(file);
}

function onAlbumIconPicked(dataUrl) {
  $("albumIconBtn").textContent = "🖼️ 从相册选择图标";
  $("albumIconInput").value = "";
  if (!dataUrl) { showToast("图片读取失败，请重试"); return; }
  if (customIcons.indexOf(dataUrl) === -1) {
    customIcons.push(dataUrl);
    saveCustomIcons();
  }
  catEditor.icon = dataUrl;
  renderIconPicker();
  showToast("图标已添加到「我的相册图标」");
}

$("albumIconBtn").addEventListener("click", () => $("albumIconInput").click());
$("albumIconInput").addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  $("albumIconBtn").textContent = "处理中…";
  photoToIcon(file);
});

function renderColorPicker() {
  const picker = $("colorPicker");
  let html = "";
  for (const color of COLOR_LIBRARY) {
    html += `<button type="button" class="color-option ${color === catEditor.color ? "active" : ""}" data-color="${color}" style="background:${color}"></button>`;
  }
  picker.innerHTML = html;
  picker.querySelectorAll(".color-option").forEach((el) => {
    el.addEventListener("click", () => {
      catEditor.color = el.dataset.color;
      renderColorPicker();
    });
  });
}

$("catEditorSave").addEventListener("click", () => {
  const name = $("catNameInput").value.trim();
  if (!name) { showToast("请输入分类名称"); return; }
  if (name.length > 8) { showToast("分类名称最多 8 个字"); return; }
  const type = catEditor.source === "manage" ? catEditor.manageType : state.sheetType;
  if (allCategoriesFor(type).some((c) => c.key === name)) { showToast("该分类已存在"); return; }

  customCategories[type].push({ key: name, icon: catEditor.icon, color: catEditor.color, custom: true });
  saveCustomCategories();
  closeCategoryEditor();
  if (catEditor.source === "manage") {
    renderManageList();
  } else {
    state.selectedCategory = name;
    renderCategoryGrid();
  }
  showToast("分类已添加");
});

$("catEditorClose").addEventListener("click", closeCategoryEditor);
$("catEditorOverlay").addEventListener("click", (e) => {
  if (e.target === $("catEditorOverlay")) closeCategoryEditor();
});

// ---------- Category manager ----------

function openCategoryManager() {
  catEditor.manageType = "expense";
  renderManageTabs();
  renderManageList();
  $("catManageOverlay").classList.remove("hidden");
}

function closeCategoryManager() {
  $("catManageOverlay").classList.add("hidden");
}

function renderManageTabs() {
  $("manageTabExpense").classList.toggle("active", catEditor.manageType === "expense");
  $("manageTabIncome").classList.toggle("active", catEditor.manageType === "income");
}

function renderManageList() {
  const type = catEditor.manageType;
  const container = $("manageList");
  const builtin = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const custom = customCategories[type] || [];
  let html = "";

  html += `<div class="manage-group-title">内置分类 <span>隐藏后记账页不再显示</span></div>`;
  for (const c of builtin) {
    const hidden = isCategoryHidden(type, c.key);
    html += `<div class="manage-item ${hidden ? "manage-hidden" : ""}">
      <div class="cat-icon" style="background:${c.color}">${iconMarkup(c.icon)}</div>
      <span class="manage-name">${escapeHtml(c.key)}</span>
      <button type="button" class="manage-hide" data-key="${escapeHtml(c.key)}">${hidden ? "恢复" : "隐藏"}</button>
    </div>`;
  }

  html += `<div class="manage-group-title">自定义分类</div>`;
  if (!custom.length) {
    html += `<div class="manage-empty">还没有自定义分类<br><span>点上面的「添加分类」创建一个吧</span></div>`;
  } else {
    for (const c of custom) {
      const hidden = isCategoryHidden(type, c.key);
      html += `<div class="manage-item ${hidden ? "manage-hidden" : ""}">
        <div class="cat-icon" style="background:${c.color}">${iconMarkup(c.icon)}</div>
        <span class="manage-name">${escapeHtml(c.key)}</span>
        <button type="button" class="manage-hide" data-key="${escapeHtml(c.key)}">${hidden ? "恢复" : "隐藏"}</button>
        <button type="button" class="manage-delete" data-key="${escapeHtml(c.key)}">删除</button>
      </div>`;
    }
  }
  container.innerHTML = html;

  container.querySelectorAll(".manage-hide").forEach((el) => {
    el.addEventListener("click", () => {
      const key = el.dataset.key;
      toggleCategoryHidden(type, key);
      renderManageList();
      renderCategoryGrid();
      showToast(isCategoryHidden(type, key) ? `已隐藏「${key}」` : `已恢复「${key}」`);
    });
  });
  container.querySelectorAll(".manage-delete").forEach((el) => {
    el.addEventListener("click", () => {
      const key = el.dataset.key;
      if (!confirm(`删除分类「${key}」？已记的账单仍会保留该分类名称。`)) return;
      customCategories[type] = customCategories[type].filter((c) => c.key !== key);
      hiddenCategories[type] = hiddenCategories[type].filter((c) => c.key !== key);
      saveCustomCategories();
      saveHiddenCategories();
      renderManageList();
      renderCategoryGrid();
      showToast("分类已删除");
    });
  });
  $("manageAddBtn").onclick = () => openCategoryEditor("manage");
}

// ---------- Feedback ----------
const LOCAL_FEEDBACK_KEY = "xiaoyu_feedback_local_v1";

function openFeedback() {
  $("feedbackOverlay").classList.remove("hidden");
  $("feedbackContent").value = "";
  $("feedbackContact").value = "";
  updateFeedbackCount();
  setTimeout(() => $("feedbackContent").focus(), 120);
}

function closeFeedback() {
  $("feedbackOverlay").classList.add("hidden");
}

function updateFeedbackCount() {
  const el = $("feedbackCount");
  if (el) el.textContent = `${$("feedbackContent").value.length} / 500`;
}

function saveFeedbackLocally(record) {
  try {
    const raw = localStorage.getItem(LOCAL_FEEDBACK_KEY);
    const data = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(data) ? data : [];
    list.unshift(record);
    if (storageAvailable) localStorage.setItem(LOCAL_FEEDBACK_KEY, JSON.stringify(list));
  } catch (e) { /* keep in memory for this session */ }
}

async function submitFeedback() {
  const content = $("feedbackContent").value.trim();
  const contact = $("feedbackContact").value.trim();
  if (!content) { showToast("请先写下你的意见"); return undefined; }

  const btn = $("feedbackSubmit");
  btn.disabled = true;
  btn.textContent = "提交中…";
  const payload = { content: content, contact: contact || null };
  let ok = false;
  if (cloud) {
    try {
      const res = await cloud.database.from("feedback").insert(payload);
      if (!res.error) ok = true;
    } catch (e) { ok = false; }
  }
  if (!ok) {
    const record = { content: content, contact: contact || "", created_at: new Date().toISOString() };
    saveFeedbackLocally(record);
  }
  btn.disabled = false;
  btn.textContent = "提交";
  closeFeedback();
  showToast(ok ? "感谢反馈，已收到你的意见" : "已保存在本机，联网后将再次尝试提交");
}

$("feedbackBtn").addEventListener("click", openFeedback);
$("feedbackClose").addEventListener("click", closeFeedback);
$("feedbackSubmit").addEventListener("click", submitFeedback);
$("feedbackContent").addEventListener("input", updateFeedbackCount);
$("feedbackOverlay").addEventListener("click", (e) => {
  if (e.target === $("feedbackOverlay")) closeFeedback();
});

// ---------- WeChat UI: quick entry, binding and CSV bill loading ----------
let wxSelectedCategory = "餐饮";
let wxPendingRows = [];

function renderWxQuickCats() {
  const box = $("wxQuickCats");
  const cats = categoriesFor("expense").slice(0, 8);
  if (!cats.some((c) => c.key === wxSelectedCategory)) wxSelectedCategory = cats[0].key;
  let html = "";
  for (const c of cats) {
    html += `<button type="button" class="wx-cat-chip ${c.key === wxSelectedCategory ? "active" : ""}" data-key="${escapeHtml(c.key)}">${escapeHtml(c.key)}</button>`;
  }
  box.innerHTML = html;
  box.querySelectorAll(".wx-cat-chip").forEach((el) => {
    el.addEventListener("click", () => {
      wxSelectedCategory = el.dataset.key;
      renderWxQuickCats();
    });
  });
}

function renderWxBindStatus() {
  const status = $("wxBindStatus");
  status.textContent = wxBound ? "已绑定" : "未绑定";
  status.classList.toggle("bound", wxBound);
  $("wxBindBtn").textContent = wxBound ? "取消绑定" : "标记已绑定";
}

$("wxBindBtn").addEventListener("click", () => {
  wxBound = !wxBound;
  saveWxBind();
  renderWxBindStatus();
  showToast(wxBound ? "已标记为绑定微信账单同步" : "已取消绑定");
});

$("autoBridgeGenBtn").addEventListener("click", () => {
  ensureBridgeToken(true);
  showToast("令牌已生成，请复制配置链接");
});
$("autoBridgeCopyBtn").addEventListener("click", copyBridgeLink);
$("autoBridgeHelpBtn").addEventListener("click", () => {
  renderBridgeStatus();
  $("autoBridgeOverlay").classList.remove("hidden");
});
$("autoBridgeClose").addEventListener("click", () => $("autoBridgeOverlay").classList.add("hidden"));
$("autoBridgeOverlay").addEventListener("click", (e) => {
  if (e.target === $("autoBridgeOverlay")) $("autoBridgeOverlay").classList.add("hidden");
});

$("wxQuickSave").addEventListener("click", async () => {
  const raw = $("wxQuickAmount").value.trim();
  const amount = Number(raw);
  if (!raw || isNaN(amount) || amount <= 0) { showToast("请输入微信支付金额"); return; }
  const btn = $("wxQuickSave");
  btn.disabled = true;
  try {
    await saveRecord({
      type: "expense",
      amount: Math.round(amount * 100) / 100,
      category: wxSelectedCategory,
      note: "微信闪记",
      tx_date: todayStr(),
      payment: "微信",
    });
    $("wxQuickAmount").value = "";
    showToast("已记为今日微信支出 ✓");
    await loadRecords();
  } catch (err) {
    showToast(err?.message || "保存失败，请重试");
  } finally {
    btn.disabled = false;
  }
});

$("wxImportBtn").addEventListener("click", () => $("wxCsvInput").click());
$("wxCsvInput").addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  $("wxCsvInput").value = "";
  let text = "";
  try {
    const buffer = await file.arrayBuffer();
    text = decodeWxText(buffer);
    if (!text && typeof file.text === "function") text = await file.text();
  } catch (err) {
    showToast("文件读取失败，请重新选择账单文件");
    return;
  }
  if (!text) { showToast("无法识别文件编码，请重新导出账单后重试"); return; }
  const parsed = parseWxBillCsv(text);
  if (parsed.reason) { showToast(parsed.reason); return; }
  if (!parsed.rows.length) { showToast("已识别账单，但没有可用的收支记录，请检查文件内容"); return; }
  const fresh = parsed.rows.filter((r) => !wxImportedIds.has(r._key));
  wxPendingRows = fresh;
  renderWxImportPreview(fresh, parsed.rows.length);
  if (fresh.length) $("wxImportOverlay").classList.remove("hidden");
  else showToast("没有新账单，所有记录都已导入过");
});

function renderWxImportPreview(rows, total) {
  const income = rows.filter((r) => r.type === "income").reduce((s, r) => s + r.amount, 0);
  const expense = rows.filter((r) => r.type === "expense").reduce((s, r) => s + r.amount, 0);
  $("wxImportSummary").innerHTML =
    `文件共 <b>${total}</b> 笔，去重后可导入 <b>${rows.length}</b> 笔<br>` +
    `支出 <b>¥${fmtMoney(expense)}</b> · 收入 <b>¥${fmtMoney(income)}</b> · 净额 <b>${income - expense < 0 ? "-" : ""}¥${fmtMoney(Math.abs(income - expense))}</b>`;
  if (!rows.length) {
    $("wxImportList").innerHTML = `<div class="wx-import-empty">没有可导入的新账单</div>`;
    return;
  }
  let html = "";
  const show = rows.slice(0, 60);
  for (const r of show) {
    html += `<div class="wx-import-item">
      <span class="wx-i-name">${escapeHtml(r.note)}</span>
      <span class="wx-i-cat">${escapeHtml(r.category)}</span>
      <span class="wx-i-amt ${r.type}">${r.type === "expense" ? "-" : "+"}¥${fmtMoney(r.amount)}</span>
    </div>`;
  }
  if (rows.length > show.length) html += `<div class="wx-import-empty">仅显示前 60 笔，共 ${rows.length} 笔将全部导入</div>`;
  $("wxImportList").innerHTML = html;
}

$("wxImportClose").addEventListener("click", () => $("wxImportOverlay").classList.add("hidden"));
$("wxImportOverlay").addEventListener("click", (e) => {
  if (e.target === $("wxImportOverlay")) $("wxImportOverlay").classList.add("hidden");
});

$("wxImportConfirm").addEventListener("click", async () => {
  if (!wxPendingRows.length) { showToast("没有可导入的账单"); return; }
  const btn = $("wxImportConfirm");
  btn.disabled = true;
  btn.textContent = "导入中…";
  let income = 0;
  let expense = 0;
  let count = 0;
  const failed = [];
  let firstError = "";
  try {
    for (const r of wxPendingRows) {
      const bill = {
        type: r.type,
        amount: r.amount,
        category: r.category,
        note: r.note,
        tx_date: r.tx_date,
        payment: r.payment || "微信",
      };
      try {
        await saveRecord(bill);
        wxImportedIds.add(r._key);
        if (r.type === "income") income += r.amount;
        else expense += r.amount;
        count++;
      } catch (e) {
        failed.push(r);
        if (!firstError) {
          const msg = e && e.message ? e.message : String(e || "未知错误");
          firstError = String(msg).slice(0, 60);
        }
      }
    }
    saveWxIds();
    const net = Math.round((income - expense) * 100) / 100;
    let synced = false;
    if ($("wxSyncBalance").checked && count > 0) {
      synced = adjustWxBalance(net);
    }
    wxPendingRows = [];
    $("wxImportOverlay").classList.add("hidden");
    await loadRecords();
    const extra = failed.length ? `，${failed.length} 笔失败${firstError ? "：" + firstError : ""}` : "";
    showToast(`已导入 ${count} 笔账单${extra}${synced ? "，微信余额已更新" : ""}`);
  } catch (err) {
    showToast(err?.message || "导入失败，请重试");
  } finally {
    btn.disabled = false;
    btn.textContent = "确认导入";
  }
});

// 按账单净额更新微信资产项（找到名称含「微信」的项则累加，否则新建）
function adjustWxBalance(net) {
  const target = manualAssets.find((a) => String(a.name || "").indexOf("微信") !== -1);
  if (target) {
    target.amount = Math.round((Number(target.amount || 0) + net) * 100) / 100;
  } else {
    manualAssets.push({
      id: `A_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: "微信",
      icon: "💬",
      color: "#E8F7EF",
      amount: net,
    });
  }
  saveManualAssets();
  renderProfile();
  return true;
}

$("manageCatsBtn").addEventListener("click", openCategoryManager);
$("catManageClose").addEventListener("click", closeCategoryManager);
$("catManageDone").addEventListener("click", closeCategoryManager);
$("catManageOverlay").addEventListener("click", (e) => {
  if (e.target === $("catManageOverlay")) closeCategoryManager();
});
$("manageTabExpense").addEventListener("click", () => {
  catEditor.manageType = "expense";
  renderManageTabs();
  renderManageList();
});
$("manageTabIncome").addEventListener("click", () => {
  catEditor.manageType = "income";
  renderManageTabs();
  renderManageList();
});

// ============================================================
// MANUAL ASSETS
// ============================================================

const assetEditor = { id: null, icon: "💬", color: "#E8F7EF" };

function openAssetEditor(id = null) {
  const item = id !== null ? manualAssets.find((a) => String(a.id) === String(id)) : null;
  assetEditor.id = item ? item.id : null;
  $("assetTitle").textContent = item ? "编辑资产" : "添加资产";
  $("assetNameInput").value = item ? item.name : "";
  $("assetAmountInput").value = item ? item.amount : "";
  assetEditor.icon = item ? item.icon : "💬";
  assetEditor.color = item ? item.color : "#E8F7EF";
  renderAssetIconPicker();
  renderAssetColorPicker();
  $("assetDelete").classList.toggle("hidden", !item);
  $("assetOverlay").classList.remove("hidden");
  setTimeout(() => $("assetNameInput").focus(), 100);
}

function closeAssetEditor() {
  $("assetOverlay").classList.add("hidden");
}

function renderAssetIconPicker() {
  const picker = $("assetIconPicker");
  let html = "";
  for (const icon of ICON_LIBRARY) {
    html += `<button type="button" class="icon-option ${icon === assetEditor.icon ? "active" : ""}" data-icon="${icon}">${icon}</button>`;
  }
  picker.innerHTML = html;
  picker.querySelectorAll(".icon-option").forEach((el) => {
    el.addEventListener("click", () => {
      assetEditor.icon = el.dataset.icon;
      renderAssetIconPicker();
    });
  });
}

function renderAssetColorPicker() {
  const picker = $("assetColorPicker");
  let html = "";
  for (const color of COLOR_LIBRARY) {
    html += `<button type="button" class="color-option ${color === assetEditor.color ? "active" : ""}" data-color="${color}" style="background:${color}"></button>`;
  }
  picker.innerHTML = html;
  picker.querySelectorAll(".color-option").forEach((el) => {
    el.addEventListener("click", () => {
      assetEditor.color = el.dataset.color;
      renderAssetColorPicker();
    });
  });
}

$("assetAddBtn").addEventListener("click", () => openAssetEditor());
$("assetClose").addEventListener("click", closeAssetEditor);
$("assetOverlay").addEventListener("click", (e) => {
  if (e.target === $("assetOverlay")) closeAssetEditor();
});

$("assetSave").addEventListener("click", () => {
  const name = $("assetNameInput").value.trim();
  const amountRaw = $("assetAmountInput").value.trim();
  const amount = Number(amountRaw);
  if (!name) { showToast("请输入资产名称"); return; }
  if (!amountRaw || isNaN(amount) || amount === 0) { showToast("请输入金额，可为负数表示负债"); return; }
  const rounded = Math.round(amount * 100) / 100;
  if (assetEditor.id !== null) {
    const item = manualAssets.find((a) => String(a.id) === String(assetEditor.id));
    if (item) Object.assign(item, { name, amount: rounded, icon: assetEditor.icon, color: assetEditor.color });
  } else {
    manualAssets.push({
      id: `A_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name, amount: rounded, icon: assetEditor.icon, color: assetEditor.color,
    });
  }
  saveManualAssets();
  closeAssetEditor();
  renderNetWorth();
  showToast(assetEditor.id !== null ? "资产已更新" : "资产已添加");
});

$("assetDelete").addEventListener("click", () => {
  if (assetEditor.id === null) return;
  const targetId = assetEditor.id;
  askConfirm("确定删除这项资产？删除后不可恢复。", () => {
    const idx = manualAssets.findIndex((a) => String(a.id) === String(targetId));
    if (idx !== -1) manualAssets.splice(idx, 1);
    saveManualAssets();
    closeAssetEditor();
    renderNetWorth();
    showToast("资产已删除");
  });
});

// ============================================================
// BOOT
// ============================================================

async function boot() {
  appView.classList.remove("hidden");
  loadCustomCategories();
  loadHiddenCategories();
  loadCustomIcons();
  loadNoteHistory();
  loadManualAssets();
  loadWxState();
  loadBridgeState();
  renderBridgeStatus();
  loadBudget();
  loadAccount();
  renderCategoryGrid();
  renderWxQuickCats();
  renderWxBindStatus();
  await store.init();
  await loadRecords();
  await processAutoBridge();
  if (store.mode === "cloud") showToast("已连接云端，账单自动同步");
}

boot();
