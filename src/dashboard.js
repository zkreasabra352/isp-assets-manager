import { startPage } from "./layout.js";
import { watchCollection } from "./data.js";
import { escapeHtml, icon, toMillis, formatDate, timeAgo } from "./ui.js";

const ACTION_ICON = { "إضافة": "plus", "تعديل": "edit", "حذف": "trash" };

export default async function init() {
    const $ = id => document.getElementById(id);
    const ready = startPage();

    let network = [];
    let customers = [];
    let activity = [];
    const loaded = { parts: false, customers: false };
    let failed = false;

    $("greeting").textContent = new Date().toLocaleDateString("ar-SY", {
        weekday: "long", year: "numeric", month: "long", day: "numeric"
    });

    const user = await ready;
    $("statusUser").textContent = user.email || "—";

    watchCollection("parts", d => { network = d; loaded.parts = true; failed = false; paint(); }, () => { failed = true; paint(); });
    watchCollection("customerParts", d => { customers = d; loaded.customers = true; failed = false; paint(); }, () => { failed = true; paint(); });
    watchCollection("logs", d => { activity = d; paintActivity(); }, () => {}, { order: ["timestamp", "desc"], limit: 6 });

    const uniqueCount = key =>
        new Set([...network, ...customers].map(i => i[key]?.trim()).filter(Boolean)).size;

    function paint() {
        $("totalParts").textContent = network.length;
        $("totalCustomerParts").textContent = customers.length;
        $("totalIps").textContent = uniqueCount("ip");
        $("totalTypes").textContent = uniqueCount("type");
        paintRecent();
        paintTypes();
        paintStatus();
    }

    function paintRecent() {
        const stamp = i => i.createdAt ? toMillis(i.createdAt) : Date.now();
        const rows = [
            ...network.map(i => ({ ...i, label: i.name, source: "شبكة" })),
            ...customers.map(i => ({ ...i, label: i.customerName, source: "زبون" }))
        ].sort((a, b) => stamp(b) - stamp(a)).slice(0, 6);

        $("recentBody").innerHTML = rows.length ? rows.map(r => `
            <tr>
                <td><strong>${escapeHtml(r.label || "—")}</strong></td>
                <td><span class="badge ${r.source === "شبكة" ? "badge-t0" : "badge-t2"}"><i></i>${r.source}</span></td>
                <td>${escapeHtml(r.type || "—")}</td>
                <td><span class="mono" dir="ltr">${escapeHtml(r.ip || "—")}</span></td>
                <td><span class="muted-cell">${escapeHtml(formatDate(r.createdAt, "جاري الحفظ..."))}</span></td>
            </tr>`).join("")
            : `<tr><td colspan="5" class="state-cell">${loaded.parts && loaded.customers ? "لا توجد قطع مضافة حتى الآن." : "جاري تحميل البيانات..."}</td></tr>`;
    }

    function paintTypes() {
        const counts = new Map();
        [...network, ...customers].forEach(i => {
            const t = i.type?.trim();
            if (t) counts.set(t, (counts.get(t) || 0) + 1);
        });
        const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6);
        const max = top[0]?.[1] || 1;
        $("typeBars").innerHTML = top.length ? top.map(([type, n]) => `
            <li>
                <span class="bar-label">${escapeHtml(type)}</span>
                <span class="bar-track"><i style="width:${Math.max(6, (n / max) * 100)}%"></i></span>
                <strong>${n}</strong>
            </li>`).join("")
            : `<li class="state-cell">لا توجد بيانات بعد.</li>`;
    }

    function paintActivity() {
        $("activity").innerHTML = activity.length ? activity.map(log => `
            <li>
                <span class="act-ico act-${ACTION_ICON[log.action] || "plus"}">${icon(ACTION_ICON[log.action] || "log", 14)}</span>
                <div><p>${escapeHtml(log.details || "—")}</p><small>${escapeHtml(timeAgo(log.timestamp))} · ${escapeHtml(log.section || "")}</small></div>
            </li>`).join("")
            : `<li class="state-cell">لا توجد حركات بعد.</li>`;
    }

    function paintStatus() {
        const ok = !failed && navigator.onLine;
        $("systemStatus").classList.toggle("bad", !ok);
        $("statusTitle").textContent = ok ? "النظام يعمل بشكل طبيعي" : "يوجد خلل في الاتصال";
        $("statusText").textContent = ok ? "الاتصال بقاعدة البيانات نشط" : "تعذر الوصول إلى قاعدة البيانات حالياً";
    }
    window.addEventListener("online", paintStatus);
    window.addEventListener("offline", paintStatus);
}
