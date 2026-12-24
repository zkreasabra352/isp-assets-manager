import { startPage } from "./layout.js";
import { watchCollection } from "./data.js";
import { bindExportButtons, exportButtonsHtml } from "./export.js";
import { escapeHtml, toMillis, formatDate } from "./ui.js";

/* تعريف الأعمدة مرة واحدة: يُستخدم للجدول وكذلك لملفات Excel / PDF / الطباعة */
const COLUMNS = [
    { label: "#", width: "5%", center: true, screenOnly: true, value: (_, i) => i + 1 },
    { label: "الاسم / الزبون", width: "25%", bold: true, value: r => r.name || r.customerName },
    { label: "المصدر", width: "12%", center: true, value: r => r.sourceType === "network" ? "قطعة شبكة" : "قطعة زبون" },
    { label: "النوع", width: "16%", center: true, value: r => r.type },
    { label: "عنوان IP", width: "14%", center: true, mono: true, value: r => r.ip },
    { label: "عنوان MAC", width: "16%", center: true, mono: true, value: r => r.mac },
    { label: "السيرفر / تاريخ المنح", width: "12%", center: true, value: r => r.server || formatDate(r.grantDate, "") }
];

const cellValue = (col, row, i) => {
    const v = col.value(row, i);
    return v === undefined || v === null || v === "" ? "—" : String(v);
};

export default async function init() {
    const ready = startPage();
    const $ = id => document.getElementById(id);

    $("exportActions").innerHTML = exportButtonsHtml(true);
    $("reportsHead").innerHTML = `<tr>${COLUMNS.map(c => `<th style="width:${c.width}">${c.label}</th>`).join("")}</tr>`;
    await ready;

    let network = [];
    let customers = [];
    let rows = [];

    watchCollection("parts", d => { network = d.map(i => ({ ...i, sourceType: "network" })); refresh(); });
    watchCollection("customerParts", d => { customers = d.map(i => ({ ...i, sourceType: "customer" })); refresh(); });

    function refresh() {
        const typeFilter = $("typeFilter");
        const current = typeFilter.value;
        const types = [...new Set([...network, ...customers].map(i => i.type).filter(Boolean))].sort();
        typeFilter.innerHTML = `<option value="">كل الأنواع المتاحة</option>` +
            types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("");
        if (types.includes(current)) typeFilter.value = current;
        apply();
    }

    function apply() {
        const source = $("dataSource").value;
        const base = source === "network" ? network : source === "customer" ? customers : [...network, ...customers];
        const type = $("typeFilter").value;
        const from = $("dateFrom").value ? new Date($("dateFrom").value).getTime() : null;
        const to = $("dateTo").value ? new Date($("dateTo").value + "T23:59:59").getTime() : null;

        rows = base.filter(item => {
            if (type && item.type !== type) return false;
            const time = toMillis(item.createdAt || item.grantDate);
            if (from && time < from) return false;
            if (to && time > to) return false;
            return true;
        });

        $("reportsBody").innerHTML = rows.length
            ? rows.map((row, i) => `<tr>${COLUMNS.map(c => {
                const text = escapeHtml(cellValue(c, row, i));
                const cls = [c.center ? "ta-center" : "", c.mono ? "mono" : ""].join(" ");
                return `<td class="${cls}" ${c.mono ? 'dir="ltr"' : ""}>${c.bold ? `<strong>${text}</strong>` : text}</td>`;
            }).join("")}</tr>`).join("")
            : `<tr><td colspan="${COLUMNS.length}" class="state-cell">لا توجد أصول مطابقة لمعايير الفلترة المحددة.</td></tr>`;

        $("summaryCount").textContent = rows.length;
        $("summaryIps").textContent = new Set(rows.map(r => r.ip).filter(Boolean)).size;
        $("summaryTypes").textContent = new Set(rows.map(r => r.type).filter(Boolean)).size;
        $("exportActions").querySelectorAll("button").forEach(b => { b.disabled = !rows.length; });
    }

    ["dataSource", "typeFilter", "dateFrom", "dateTo"].forEach(id => $(id).addEventListener("change", apply));

    const filtersText = () => {
        const parts = [];
        const label = id => $(id).selectedOptions[0].textContent;
        if ($("dataSource").value !== "all") parts.push(`المصدر: ${label("dataSource")}`);
        if ($("typeFilter").value) parts.push(`النوع: ${label("typeFilter")}`);
        if ($("dateFrom").value) parts.push(`من: ${$("dateFrom").value}`);
        if ($("dateTo").value) parts.push(`إلى: ${$("dateTo").value}`);
        return parts.length ? `الفلاتر: ${parts.join(" · ")}` : "بدون فلاتر — جميع الأصول";
    };

    bindExportButtons($("exportActions"), () => ({
        title: "تقرير أصول الشبكة",
        filename: "تقرير-الأصول",
        columns: COLUMNS.filter(c => !c.screenOnly).map(c => ({ label: c.label, text: c.value, mono: c.mono, center: c.center })),
        rows,
        summary: [
            { label: "عدد الأصول", value: rows.length },
            { label: "عناوين IP", value: new Set(rows.map(r => r.ip).filter(Boolean)).size },
            { label: "أنواع القطع", value: new Set(rows.map(r => r.type).filter(Boolean)).size }
        ],
        groupBy: { label: "النوع", get: r => r.type },
        filtersText: filtersText()
    }));
}
