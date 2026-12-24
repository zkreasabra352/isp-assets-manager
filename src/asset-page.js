/* =========================================================
   asset-page.js — محرك واحد لصفحات (قطع الشبكة / قطع الزبائن)
   عرض، بحث، فلترة، فرز، ترقيم صفحات، تحديد، إضافة، تعديل،
   حذف جماعي، تصدير CSV، نسخ IP/MAC، وسجل حركات.
   كل صفحة تمرّر إعداداً (config) يصف حقولها وأعمدتها وقواعدها فقط.
   ========================================================= */
import {
    collection,
    addDoc,
    updateDoc,
    doc,
    serverTimestamp,
    writeBatch
} from "firebase/firestore";

import { db } from "./firebase.js";
import { startPage } from "./layout.js";
import {
    watchCollection, logActivity, findDuplicate, validators, formatters
} from "./data.js";
import { bindExportButtons, exportButtonsHtml } from "./export.js";
import {
    escapeHtml, icon, toast, openModal, closeModal, toMillis,
    formatDate, initial, matchesPeriod, todayInputValue
} from "./ui.js";

/* ---------- خلايا الجدول الجاهزة ---------- */
/** لون ثابت لكل نوع قطعة (6 درجات) */
const tone = text => [...String(text || "")].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 6, 0);

export const cell = {
    name: text => `<div class="cell-name"><span class="mini-avatar">${escapeHtml(initial(text))}</span><strong>${escapeHtml(text || "بدون اسم")}</strong></div>`,
    badge: text => text ? `<span class="badge badge-t${tone(text)}"><i></i>${escapeHtml(text)}</span>` : "—",
    server: text => text ? `<span class="badge badge-t1"><i></i>${escapeHtml(text)}</span>` : "—",
    chip: text => text ? `<span class="chip" dir="ltr">${escapeHtml(text)}</span>` : "—",
    mono: text => text
        ? `<button type="button" class="copy mono" dir="ltr" data-copy="${escapeHtml(text)}" title="انقر للنسخ">${escapeHtml(text)}${icon("copy", 13)}</button>`
        : "—",
    freq: text => `<span class="mono accent" dir="ltr">${escapeHtml(text || "—")}</span>`,
    date: (value, fallback) => `<span class="muted-cell">${escapeHtml(formatDate(value, fallback))}</span>`,
    note: text => `<span class="note-cell" title="${escapeHtml(text || "")}">${escapeHtml(text || "—")}</span>`
};

/** أعمدة جاهزة: value للفرز، text للتصدير */
export const col = {
    text: (label, key, render) => ({
        label, render, mono: ["ip", "mac", "frequency"].includes(key),
        value: i => String(i[key] ?? "").toLowerCase(), text: i => i[key] ?? ""
    }),
    date: (label, key, fallback, render = cell.date) => ({
        label, render: i => render(i[key], fallback),
        value: i => toMillis(i[key]) || (key === "createdAt" ? Date.now() : 0),
        text: i => formatDate(i[key], "")
    })
};

const PERIODS = [
    { value: "today", label: "اليوم" },
    { value: "week", label: "آخر 7 أيام" },
    { value: "month", label: "هذا الشهر" }
];

const asOptions = list => list.map(o => typeof o === "string" ? { value: o, label: o } : o);
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

/* ---------- القوالب ---------- */
function fieldHtml(f) {
    const id = `f_${f.key}`;
    const tag = f.required ? '<span class="req" aria-hidden="true">*</span>' : "<small>اختياري</small>";
    const attrs = `id="${id}" ${f.required ? "required" : ""} ${f.mono ? 'dir="ltr"' : ""} autocomplete="off"`;
    let control;
    if (f.type === "select") {
        control = `<select ${attrs}><option value="">${escapeHtml(f.placeholder || "اختر")}</option>${
            asOptions(f.options).map(o => `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`).join("")
        }</select>`;
    } else if (f.type === "textarea") {
        control = `<textarea ${attrs} rows="3" placeholder="${escapeHtml(f.placeholder || "")}"></textarea>`;
    } else {
        control = `<input type="${f.type === "date" ? "date" : "text"}" ${attrs} placeholder="${escapeHtml(f.placeholder || "")}">`;
    }
    return `
        <div class="field${f.full ? " full" : ""}">
            <label for="${id}">${escapeHtml(f.label)} ${tag}</label>
            ${control}
        </div>`;
}

const skeletonRows = cols => Array.from({ length: 7 }, () =>
    `<tr class="skeleton-row">${Array.from({ length: cols + 1 }, (_, i) =>
        `<td><span class="skeleton" style="width:${i === 0 ? 18 : 40 + ((i * 23) % 50)}%"></span></td>`).join("")}</tr>`
).join("");

function pageHtml(cfg) {
    const filters = (cfg.filters || []).map(f => `
        <select id="flt_${f.key}" class="select" aria-label="${escapeHtml(f.all)}">
            <option value="">${escapeHtml(f.all)}</option>
            ${f.kind === "period" ? PERIODS.map(p => `<option value="${p.value}">${p.label}</option>`).join("") : ""}
        </select>`).join("");

    return `
        <section class="page-head">
            <p class="page-lead">${escapeHtml(cfg.description)}</p>
            <div class="head-actions">
                ${exportButtonsHtml()}
                <button class="btn btn-primary" id="addBtn" type="button">${icon("plus", 16)}<span>إضافة قطعة</span></button>
            </div>
        </section>

        <section class="stats">
            ${cfg.stats.map((s, i) => `
                <div class="stat">
                    <div class="stat-top"><span>${escapeHtml(s.label)}</span>${icon(s.icon, 18)}</div>
                    <strong data-stat="${i}">—</strong>
                </div>`).join("")}
        </section>

        <section class="card">
            <div class="toolbar">
                <div class="toolbar-title"><h3>${escapeHtml(cfg.listTitle)}</h3><span class="count" id="resultsCount">…</span></div>
                <div class="toolbar-actions">
                    <label class="search">
                        ${icon("search", 16)}
                        <input type="search" id="searchInput" placeholder="${escapeHtml(cfg.searchPlaceholder)}" autocomplete="off">
                        <kbd>/</kbd>
                    </label>
                    ${filters}
                </div>
            </div>

            <div class="table-wrap">
                <table>
                    <thead><tr>
                        <th class="check-col"><input type="checkbox" id="headerSelectAll" aria-label="تحديد الصفحة"></th>
                        ${cfg.columns.map((c, i) => `
                            <th ${c.value ? `class="sortable" data-sort="${i}" aria-sort="none"` : ""}>
                                <span>${escapeHtml(c.label)}</span><i class="sort-ico"></i>
                            </th>`).join("")}
                    </tr></thead>
                    <tbody id="tableBody">${skeletonRows(cfg.columns.length)}</tbody>
                </table>
            </div>

            <div class="empty hidden" id="emptyState">
                <span class="empty-icon">${icon("inbox", 26)}</span>
                <h3>لا توجد قطع مطابقة</h3>
                <p id="emptyText">ابدأ بإضافة أول قطعة، أو عدّل البحث والفلاتر.</p>
                <button class="btn btn-primary" id="emptyAddBtn" type="button">${icon("plus", 16)}<span>إضافة قطعة</span></button>
            </div>

            <div class="pager" id="pager">
                <span id="pagerInfo"></span>
                <div class="pager-controls">
                    <select id="pageSize" class="select select-sm" aria-label="عدد الصفوف">
                        <option value="25">25 صف</option><option value="50">50 صف</option><option value="100">100 صف</option>
                    </select>
                    <button class="icon-btn" id="prevPage" type="button" aria-label="الصفحة السابقة">${icon("chevR", 18)}</button>
                    <span id="pageLabel" class="page-label"></span>
                    <button class="icon-btn" id="nextPage" type="button" aria-label="الصفحة التالية">${icon("chevL", 18)}</button>
                </div>
            </div>
        </section>

        <div class="action-bar" id="actionBar" role="toolbar" aria-label="إجراءات التحديد">
            <span class="action-count" id="selectionText"></span>
            <button class="btn btn-link btn-sm hidden" id="selectAllBtn" type="button"></button>
            <span class="action-sep"></span>
            <button class="btn btn-ghost btn-sm" id="editBtn" type="button">${icon("edit", 15)}<span>تعديل</span></button>
            <button class="btn btn-danger btn-sm" id="deleteBtn" type="button">${icon("trash", 15)}<span>حذف</span></button>
            <button class="icon-btn" id="clearBtn" type="button" aria-label="إلغاء التحديد" title="إلغاء التحديد (Esc)">${icon("x", 16)}</button>
        </div>

        <div class="modal-overlay" id="formModal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
            <div class="modal">
                <div class="modal-head">
                    <h3 id="modalTitle">إضافة قطعة جديدة</h3>
                    <button class="icon-btn" type="button" data-close aria-label="إغلاق">${icon("x", 18)}</button>
                </div>
                <form id="assetForm" novalidate>
                    <div class="form-grid">${cfg.fields.map(fieldHtml).join("")}</div>
                    <div class="modal-foot">
                        <button class="btn btn-primary" type="submit" id="saveBtn">حفظ القطعة</button>
                        <button class="btn btn-ghost" type="button" data-close>إلغاء</button>
                    </div>
                </form>
            </div>
        </div>

        <div class="modal-overlay" id="deleteModal" role="alertdialog" aria-modal="true" aria-labelledby="deleteTitle">
            <div class="modal modal-sm confirm">
                <span class="confirm-icon">${icon("alert", 24)}</span>
                <h3 id="deleteTitle">تأكيد الحذف</h3>
                <p id="deleteMessage"></p>
                <div class="modal-foot center">
                    <button class="btn btn-danger" type="button" id="confirmDeleteBtn">نعم، حذف</button>
                    <button class="btn btn-ghost" type="button" data-close>إلغاء</button>
                </div>
            </div>
        </div>`;
}

/* ---------- المحرك ---------- */
export async function createAssetPage(cfg) {
    const ready = startPage();                       // يبني الهيكل فوراً إن أمكن
    const root = document.getElementById("page-content");
    root.innerHTML = pageHtml(cfg);                  // الواجهة تظهر قبل وصول البيانات
    const $ = id => root.querySelector(`#${id}`);

    const el = {
        body: $("tableBody"), empty: $("emptyState"), count: $("resultsCount"),
        search: $("searchInput"), headerCheck: $("headerSelectAll"),
        selText: $("selectionText"), selBar: $("actionBar"), selAll: $("selectAllBtn"), clear: $("clearBtn"),
        edit: $("editBtn"), del: $("deleteBtn"),
        pager: $("pager"), pagerInfo: $("pagerInfo"), pageLabel: $("pageLabel"),
        prev: $("prevPage"), next: $("nextPage"), pageSize: $("pageSize"),
        formModal: $("formModal"), form: $("assetForm"), save: $("saveBtn"), title: $("modalTitle"),
        delModal: $("deleteModal"), delMsg: $("deleteMessage"), confirmDel: $("confirmDeleteBtn")
    };
    const input = key => $(`f_${key}`);
    const statEls = [...root.querySelectorAll("[data-stat]")];
    const heads = [...root.querySelectorAll("th.sortable")];

    let items = [];
    let visible = [];
    let pageRows = [];
    let loading = true;
    let page = 1;
    let sort = null;                                  // { index, dir }
    let editingId = null;
    const selected = new Set();

    await ready;

    /* ----- بيانات ----- */
    watchCollection(cfg.collection, data => {
        loading = false;
        items = data;
        [...selected].forEach(id => { if (!items.some(i => i.id === id)) selected.delete(id); });
        buildFilters();
        render();
    }, () => {
        loading = false;
        el.body.innerHTML = `<tr><td colspan="${cfg.columns.length + 1}" class="state-cell error">تعذر تحميل البيانات. تحقق من الاتصال ثم أعد تحميل الصفحة.</td></tr>`;
        toast("خطأ", "تعذر تحميل البيانات.", "error");
    });

    /* ----- فلاتر وفرز ----- */
    function buildFilters() {
        (cfg.filters || []).filter(f => f.kind !== "period").forEach(f => {
            const select = $(`flt_${f.key}`);
            const current = select.value;
            const values = [...new Set(items.map(i => i[f.key]).filter(Boolean))].sort();
            select.innerHTML = `<option value="">${escapeHtml(f.all)}</option>` +
                values.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("");
            if (values.includes(current)) select.value = current;
        });
    }

    function applyFilters() {
        const q = el.search.value.trim().toLowerCase();
        visible = items.filter(item => {
            if (q) {
                const text = cfg.searchKeys.map(k => item[k]).filter(Boolean).join(" ").toLowerCase();
                if (!text.includes(q)) return false;
            }
            return (cfg.filters || []).every(f => {
                const chosen = $(`flt_${f.key}`).value;
                if (!chosen) return true;
                return f.kind === "period" ? matchesPeriod(item[f.key], chosen) : item[f.key] === chosen;
            });
        });

        if (sort) {
            const { value } = cfg.columns[sort.index];
            const dir = sort.dir === "asc" ? 1 : -1;
            visible.sort((a, b) => {
                const x = value(a), y = value(b);
                return (x > y ? 1 : x < y ? -1 : 0) * dir;
            });
        } else {
            const stamp = item => item.createdAt ? toMillis(item.createdAt) : Date.now();
            visible.sort((a, b) => stamp(b) - stamp(a));
        }
    }

    heads.forEach(th => th.addEventListener("click", () => {
        const index = +th.dataset.sort;
        if (!sort || sort.index !== index) sort = { index, dir: "asc" };
        else if (sort.dir === "asc") sort.dir = "desc";
        else sort = null;                              // الضغطة الثالثة تعيد الترتيب الافتراضي
        page = 1;
        render();
    }));

    /* ----- عرض ----- */
    function render() {
        if (loading) return;
        applyFilters();

        const size = +el.pageSize.value;
        const pages = Math.max(1, Math.ceil(visible.length / size));
        page = Math.min(page, pages);
        pageRows = visible.slice((page - 1) * size, page * size);

        el.count.textContent = `${visible.length} قطعة`;

        const filtering = el.search.value.trim() || (cfg.filters || []).some(f => $(`flt_${f.key}`).value);
        el.empty.classList.toggle("hidden", visible.length > 0);
        el.pager.classList.toggle("hidden", visible.length === 0);
        $("emptyText").textContent = filtering
            ? "لم يتم العثور على أي قطعة مطابقة للبحث أو الفلترة."
            : "ابدأ بإضافة أول قطعة إلى هذا القسم.";

        heads.forEach(th => {
            const active = sort && +th.dataset.sort === sort.index;
            th.setAttribute("aria-sort", active ? (sort.dir === "asc" ? "ascending" : "descending") : "none");
            th.querySelector(".sort-ico").innerHTML = active ? icon(sort.dir === "asc" ? "arrowUp" : "arrowDown", 13) : "";
        });

        el.body.innerHTML = pageRows.map(item => {
            const on = selected.has(item.id);
            return `
                <tr data-id="${escapeHtml(item.id)}" class="${on ? "selected" : ""}">
                    <td class="check-col"><input type="checkbox" class="row-check" ${on ? "checked" : ""} aria-label="تحديد"></td>
                    ${cfg.columns.map(c => `<td>${c.render(item)}</td>`).join("")}
                </tr>`;
        }).join("");

        const from = visible.length ? (page - 1) * size + 1 : 0;
        el.pagerInfo.textContent = `عرض ${from}–${from + pageRows.length - (visible.length ? 1 : 0)} من ${visible.length}`;
        el.pageLabel.textContent = `${page} / ${pages}`;
        el.prev.disabled = page <= 1;
        el.next.disabled = page >= pages;

        syncSelection();
    }

    function syncSelection() {
        const n = selected.size;
        el.selText.textContent = n === 1 ? "قطعة واحدة محددة" : `${n} قطع محددة`;
        el.selBar.classList.toggle("show", n > 0);
        document.body.classList.toggle("has-selection", n > 0);
        el.edit.disabled = n !== 1;
        el.del.disabled = n === 0;

        const canSelectAll = visible.length > pageRows.length && selected.size < visible.length;
        el.selAll.classList.toggle("hidden", !canSelectAll);
        el.selAll.textContent = `تحديد كل النتائج (${visible.length})`;

        const picked = pageRows.filter(i => selected.has(i.id)).length;
        el.headerCheck.checked = pageRows.length > 0 && picked === pageRows.length;
        el.headerCheck.indeterminate = picked > 0 && picked < pageRows.length;
        statEls.forEach((node, i) => { node.textContent = cfg.stats[i].value(items, n); });
    }

    function toggleRow(tr, on) {
        const id = tr.dataset.id;
        on ? selected.add(id) : selected.delete(id);
        tr.classList.toggle("selected", on);
        tr.querySelector(".row-check").checked = on;
        syncSelection();
    }

    el.body.addEventListener("change", e => {
        if (e.target.matches(".row-check")) toggleRow(e.target.closest("tr"), e.target.checked);
    });
    el.body.addEventListener("click", async e => {
        const copy = e.target.closest("[data-copy]");
        if (copy) {
            try {
                await navigator.clipboard.writeText(copy.dataset.copy);
                toast("تم النسخ", copy.dataset.copy);
            } catch { toast("تعذر النسخ", "", "error"); }
            return;
        }
        if (e.target.closest("input, button, a")) return;
        const tr = e.target.closest("tr[data-id]");
        if (tr) toggleRow(tr, !selected.has(tr.dataset.id));
    });
    el.headerCheck.addEventListener("change", () => {
        pageRows.forEach(i => el.headerCheck.checked ? selected.add(i.id) : selected.delete(i.id));
        render();
    });
    el.selAll.addEventListener("click", () => { visible.forEach(i => selected.add(i.id)); render(); });
    el.clear.addEventListener("click", () => { selected.clear(); render(); });
    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && selected.size && !document.querySelector(".modal-overlay.show, .palette-overlay.show")) {
            selected.clear();
            render();
        }
    });

    el.prev.addEventListener("click", () => { page--; render(); });
    el.next.addEventListener("click", () => { page++; render(); });
    el.pageSize.addEventListener("change", () => { page = 1; render(); });

    const rerender = () => { page = 1; render(); };
    el.search.addEventListener("input", debounce(rerender, 120));
    (cfg.filters || []).forEach(f => $(`flt_${f.key}`).addEventListener("change", rerender));
    document.addEventListener("keydown", e => {
        if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
            e.preventDefault();
            el.search.focus();
        }
    });

    /* ----- التصدير (Excel / PDF / طباعة) ----- */
    const filtersText = () => {
        const parts = [];
        const q = el.search.value.trim();
        if (q) parts.push(`بحث: ${q}`);
        (cfg.filters || []).forEach(f => {
            const select = $(`flt_${f.key}`);
            if (select.value) parts.push(`${f.all.replace(/^كل\s*/, "")}: ${select.selectedOptions[0].textContent}`);
        });
        return parts.length ? `الفلاتر: ${parts.join(" · ")}` : "بدون فلاتر — جميع السجلات";
    };
    const distinct = key => new Set(visible.map(i => i[key]).filter(Boolean)).size;

    bindExportButtons(root, () => ({
        title: cfg.report.title,
        filename: cfg.report.file,
        columns: cfg.columns.map(c => ({ label: c.label, text: c.text || c.value, mono: c.mono })),
        rows: visible,
        summary: [
            { label: "إجمالي القطع", value: visible.length },
            { label: "عناوين IP", value: distinct("ip") },
            { label: "أنواع القطع", value: distinct("type") }
        ],
        groupBy: { label: "النوع", get: i => i.type },
        filtersText: filtersText()
    }));

    /* ----- نموذج الإضافة والتعديل ----- */
    function openForm(item = null) {
        editingId = item ? item.id : null;
        el.form.reset();
        cfg.fields.forEach(f => {
            const control = input(f.key);
            const value = item ? (item[f.key] ?? "") : (f.defaultToday ? todayInputValue() : "");
            if (f.type === "select" && value && ![...control.options].some(o => o.value === value)) {
                control.add(new Option(value, value));
            }
            control.value = value;
        });
        el.title.textContent = item ? "تعديل بيانات القطعة" : "إضافة قطعة جديدة";
        el.save.textContent = item ? "حفظ التعديلات" : "حفظ القطعة";
        openModal(el.formModal);
    }

    el.formModal.addEventListener("modalclose", () => { editingId = null; });
    $("addBtn").addEventListener("click", () => openForm());
    $("emptyAddBtn").addEventListener("click", () => openForm());
    el.edit.addEventListener("click", () => {
        if (selected.size !== 1) return toast("تنبيه", "حدد قطعة واحدة فقط للتعديل.", "error");
        const item = items.find(i => i.id === [...selected][0]);
        if (!item) return toast("خطأ", "تعذر العثور على القطعة.", "error");
        openForm(item);
    });

    /* رابط مباشر #add (من لوحة الأوامر ولوحة التحكم) */
    const handleHash = () => {
        if (location.hash === "#add") {
            history.replaceState(null, "", location.pathname);
            openForm();
        }
    };
    window.addEventListener("hashchange", handleHash);
    handleHash();

    function fail(message, key) {
        toast("تعذر الحفظ", message, "error");
        if (key) input(key).focus();
    }

    el.form.addEventListener("submit", async event => {
        event.preventDefault();

        const data = {};
        cfg.fields.forEach(f => { data[f.key] = input(f.key).value.trim(); });
        const current = editingId ? items.find(i => i.id === editingId) : null;

        for (const f of cfg.fields) {
            if (f.required && !data[f.key]) return fail(`يرجى تعبئة: ${f.label}`, f.key);
        }
        for (const f of cfg.fields) {
            const check = validators[f.key];
            const unchanged = current && current[f.key] === data[f.key];
            if (check && data[f.key] && !unchanged) {
                const problem = check(data[f.key]);
                if (problem) return fail(problem, f.key);
            }
            if (formatters[f.key] && data[f.key]) data[f.key] = formatters[f.key](data[f.key]);
        }

        const dup = findDuplicate(items, data, cfg.duplicates, editingId);
        if (dup) return fail(dup.rule.message(dup.value), dup.rule.key);

        el.save.disabled = true;
        el.save.textContent = editingId ? "جاري التعديل..." : "جاري الحفظ...";
        const wasEditing = Boolean(editingId);

        try {
            if (wasEditing) {
                await updateDoc(doc(db, cfg.collection, editingId), data);
                await logActivity(cfg.section, "تعديل", cfg.logs.edit(data));
                toast("تم التعديل", "تم تحديث بيانات القطعة بنجاح.");
            } else {
                await addDoc(collection(db, cfg.collection), { ...data, createdAt: serverTimestamp() });
                await logActivity(cfg.section, "إضافة", cfg.logs.add(data));
                toast("تمت الإضافة", "تمت إضافة القطعة بنجاح.");
            }
            closeModal(el.formModal);
            selected.clear();
            render();
        } catch (error) {
            console.error("Save Error:", error);
            toast("حدث خطأ", "تعذر حفظ بيانات القطعة.", "error");
        } finally {
            el.save.disabled = false;
            el.save.textContent = wasEditing ? "حفظ التعديلات" : "حفظ القطعة";
        }
    });

    /* ----- الحذف الجماعي ----- */
    el.del.addEventListener("click", () => {
        const n = selected.size;
        if (!n) return;
        el.delMsg.textContent = n === 1
            ? "هل أنت متأكد من حذف القطعة المحددة؟ لا يمكن التراجع عن هذه العملية."
            : `هل أنت متأكد من حذف ${n} قطع؟ لا يمكن التراجع عن هذه العملية.`;
        openModal(el.delModal);
    });

    el.confirmDel.addEventListener("click", async () => {
        const ids = [...selected];
        if (!ids.length) return;
        const names = ids.map(id => items.find(i => i.id === id)?.[cfg.nameKey] || "بدون اسم");

        el.confirmDel.disabled = true;
        el.confirmDel.textContent = "جاري الحذف...";
        try {
            for (let i = 0; i < ids.length; i += 400) {            // حد Firestore: 500 عملية لكل دفعة
                const batch = writeBatch(db);
                ids.slice(i, i + 400).forEach(id => batch.delete(doc(db, cfg.collection, id)));
                await batch.commit();
            }
            await logActivity(cfg.section, "حذف", cfg.logs.remove(ids.length, names));
            selected.clear();
            closeModal(el.delModal);
            render();
            toast("تم الحذف", ids.length === 1 ? "تم حذف القطعة بنجاح." : `تم حذف ${ids.length} قطع بنجاح.`);
        } catch (error) {
            console.error("Delete Error:", error);
            toast("حدث خطأ", "تعذر حذف القطع المحددة.", "error");
        } finally {
            el.confirmDel.disabled = false;
            el.confirmDel.textContent = "نعم، حذف";
        }
    });
}
