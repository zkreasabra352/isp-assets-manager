import { startPage } from "./layout.js";
import { watchCollection } from "./data.js";
import { escapeHtml, icon, toMillis, formatDateTime } from "./ui.js";


export default async function init() {
await startPage();
const $ = id => document.getElementById(id);
const LIMIT = 300;

const body = $("logsTableBody");
const actionFilter = $("actionFilter");
const sectionFilter = $("sectionFilter");
const searchInput = $("searchInput");

let logs = [];

watchCollection("logs", data => {
    logs = data.sort((a, b) => toMillis(b.timestamp) - toMillis(a.timestamp));
    render();
}, () => {
    body.innerHTML = `<tr><td colspan="5" class="state-cell error">تعذر تحميل سجل الحركات.</td></tr>`;
}, { order: ["timestamp", "desc"], limit: LIMIT });   // أحدث 300 حركة فقط: أسرع بكثير

const ACTIONS = {
    "إضافة": { cls: "badge-add", icon: "plus" },
    "تعديل": { cls: "badge-edit", icon: "edit" },
    "حذف": { cls: "badge-del", icon: "trash" }
};

function actionBadge(action) {
    const a = ACTIONS[action];
    return `<span class="badge ${a ? a.cls : ""}">${a ? icon(a.icon, 14) : ""}${escapeHtml(action || "—")}</span>`;
}

function render() {
    const action = actionFilter.value;
    const section = sectionFilter.value;
    const q = searchInput.value.trim().toLowerCase();

    const matches = logs.filter(log =>
        (!action || log.action === action) &&
        (!section || log.section === section) &&
        (!q || [log.details, log.userEmail, log.targetName].join(" ").toLowerCase().includes(q))
    );
    const shown = matches;

    $("resultsCount").textContent = logs.length >= LIMIT && matches.length === logs.length
        ? `أحدث ${LIMIT} حركة`
        : `${matches.length} حركة`;

    body.innerHTML = shown.length ? shown.map(log => `
        <tr>
            <td><span class="muted-cell">${escapeHtml(formatDateTime(log.timestamp))}</span></td>
            <td>${actionBadge(log.action)}</td>
            <td><span class="badge">${escapeHtml(log.section || "عام")}</span></td>
            <td><div class="log-details">${escapeHtml(log.details || "—")}</div></td>
            <td><span class="user-cell">${escapeHtml(log.userEmail || "النظام")}</span></td>
        </tr>`).join("")
        : `<tr><td colspan="5" class="state-cell">${logs.length ? "لا توجد سجلات مطابقة." : "لا توجد حركات مسجلة بعد."}</td></tr>`;
}

[actionFilter, sectionFilter].forEach(el => el.addEventListener("change", render));
searchInput.addEventListener("input", render);
}
