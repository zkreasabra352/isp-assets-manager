/* =========================================================
   export.js — تصدير احترافي موحّد: Excel (.xlsx) و PDF وطباعة
   كل الصيغ تُبنى من نفس البيانات (payload) فلا تكرار:
   {
     title, filename, columns:[{label, text(row,i), mono?, center?}],
     rows, summary:[{label,value}], groupBy:{label,get(row)}, filtersText
   }
   المكتبات الثقيلة (ExcelJS / jsPDF) تُحمَّل عند أول استخدام فقط.
   ========================================================= */
import { escapeHtml, icon, toast, todayInputValue } from "./ui.js";

const BRAND = "2F62FF";
const INK = "0B0B10";

/* ---------- تحضير البيانات ---------- */
function prepare(p) {
    const matrix = p.rows.map((row, i) => p.columns.map(c => {
        const v = String(c.text(row, i) ?? "").trim();
        return v || "—";
    }));
    const weights = p.columns.map((c, j) => {
        const longest = matrix.slice(0, 200).reduce((m, r) => Math.max(m, r[j].length), c.label.length * 1.05);
        return Math.min(Math.max(longest * (c.mono ? 1.08 : 1) + 4.2, 9), 27);
    });
    const total = weights.reduce((a, b) => a + b, 0);

    let groups = [];
    if (p.groupBy) {
        const counts = new Map();
        p.rows.forEach(r => {
            const k = String(p.groupBy.get(r) ?? "").trim() || "غير محدد";
            counts.set(k, (counts.get(k) || 0) + 1);
        });
        groups = [...counts].sort((a, b) => b[1] - a[1]);
    }

    let user = "";
    try { user = localStorage.getItem("isp:user") || ""; } catch { /* تجاهل */ }
    const now = new Date();
    return {
        ...p, matrix, groups, user,
        widthPct: weights.map(w => (w / total) * 100),
        weights,
        dateText: now.toLocaleDateString("ar-SY", { year: "numeric", month: "long", day: "numeric" }),
        timeText: now.toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit" })
    };
}

function save(blob, name) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

/* =========================================================
   Excel (.xlsx) — تنسيق كامل: عنوان، ملخص، ترويسة ملونة، تظليل
   متناوب، حدود، تجميد وفلتر، طباعة أفقية، وورقة ملخص حسب النوع
   ========================================================= */
async function toExcel(d) {
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    wb.creator = "ISP Assets Manager";
    wb.created = new Date();
    wb.title = d.title;

    const cols = d.columns.length + 1;                       // + عمود الترقيم
    const HEADER_ROW = 5;
    const ws = wb.addWorksheet(d.title.slice(0, 31), {
        views: [{ rightToLeft: true, showGridLines: false, state: "frozen", ySplit: HEADER_ROW }],
        properties: { tabColor: { argb: "FF" + BRAND } },
        pageSetup: {
            paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0,
            margins: { left: .4, right: .4, top: .6, bottom: .6, header: .3, footer: .3 },
            printTitlesRow: `${HEADER_ROW}:${HEADER_ROW}`
        }
    });
    ws.headerFooter.oddFooter = "&R&\"Arial\"&9ISP Assets Manager&C&\"Arial\"&9&P / &N&L&\"Arial\"&9&D";

    const font = (o = {}) => ({ name: "Segoe UI", size: 10, ...o });
    const thin = { style: "thin", color: { argb: "FFE2E5EF" } };
    const border = { top: thin, bottom: thin, left: thin, right: thin };
    const fill = argb => ({ type: "pattern", pattern: "solid", fgColor: { argb } });

    ws.columns = [
        { width: 6 },
        ...d.weights.map(w => ({ width: Math.round(Math.min(Math.max(w * 1.25 + 4, 11), 46)) }))
    ];

    // 1) العنوان
    ws.mergeCells(1, 1, 1, cols);
    Object.assign(ws.getCell(1, 1), {
        value: d.title,
        font: font({ size: 18, bold: true, color: { argb: "FFFFFFFF" } }),
        fill: fill("FF" + INK),
        alignment: { horizontal: "right", vertical: "middle", indent: 1 }
    });
    ws.getRow(1).height = 38;

    // 2) التفاصيل
    ws.mergeCells(2, 1, 2, cols);
    Object.assign(ws.getCell(2, 1), {
        value: `ISP Assets Manager  ·  ${d.dateText} — ${d.timeText}${d.user ? `  ·  بواسطة: ${d.user}` : ""}`,
        font: font({ size: 10, color: { argb: "FFB9BFD3" } }),
        fill: fill("FF" + INK),
        alignment: { horizontal: "right", vertical: "middle", indent: 1 }
    });
    ws.getRow(2).height = 22;

    // 3) الملخص: كل مؤشر في خلية مستقلة (يمنع اختلاط اتجاه النص)
    const kpis = d.summary;
    const span = Math.max(1, Math.floor(cols / kpis.length));
    kpis.forEach((s, k) => {
        const from = 1 + k * span;
        const to = k === kpis.length - 1 ? cols : from + span - 1;
        if (to > from) ws.mergeCells(3, from, 3, to);
        Object.assign(ws.getCell(3, from), {
            value: { richText: [
                { text: `${s.label}\n`, font: font({ size: 9, color: { argb: "FF6A6A78" } }) },
                { text: String(s.value), font: font({ size: 18, bold: true, color: { argb: "FF" + BRAND } }) }
            ] },
            fill: fill("FFEEF3FF"),
            alignment: { horizontal: "center", vertical: "middle", wrapText: true },
            border: { left: { style: "thick", color: { argb: "FFFFFFFF" } }, right: { style: "thick", color: { argb: "FFFFFFFF" } } }
        });
    });
    ws.getRow(3).height = 50;

    // 4) الفلاتر
    ws.mergeCells(4, 1, 4, cols);
    Object.assign(ws.getCell(4, 1), {
        value: d.filtersText || "",
        font: font({ size: 9, italic: true, color: { argb: "FF6A6A78" } }),
        alignment: { horizontal: "right", vertical: "middle", indent: 1 }
    });
    ws.getRow(4).height = 20;

    // 5) الترويسة
    const head = ws.getRow(HEADER_ROW);
    ["#", ...d.columns.map(c => c.label)].forEach((label, i) => {
        Object.assign(head.getCell(i + 1), {
            value: label,
            font: font({ bold: true, size: 10.5, color: { argb: "FFFFFFFF" } }),
            fill: fill("FF" + BRAND),
            alignment: { horizontal: "center", vertical: "middle", wrapText: true },
            border: { ...border, bottom: { style: "medium", color: { argb: "FF1F46CC" } } }
        });
    });
    head.height = 28;

    // 6) البيانات
    d.matrix.forEach((cells, r) => {
        const row = ws.getRow(HEADER_ROW + 1 + r);
        row.height = 22;
        const zebra = r % 2 ? fill("FFF6F8FC") : fill("FFFFFFFF");
        const put = (j, value, opts = {}) => Object.assign(row.getCell(j), {
            value, fill: zebra, border, font: font(opts.font),
            alignment: { vertical: "middle", horizontal: opts.center ? "center" : "right", wrapText: false, indent: opts.center ? 0 : 1 }
        });
        put(1, r + 1, { center: true, font: { color: { argb: "FF9B9BAA" } } });
        cells.forEach((v, c) => {
            const col = d.columns[c];
            put(c + 2, v, {
                center: col.mono || col.center,
                font: col.mono ? { name: "Consolas", size: 10 } : (c === 0 ? { bold: true } : {})
            });
        });
    });

    // 7) الإجمالي
    const last = HEADER_ROW + d.matrix.length;
    if (d.matrix.length) {
        const totalRow = ws.getRow(last + 1);
        ws.mergeCells(last + 1, 1, last + 1, cols);
        Object.assign(totalRow.getCell(1), {
            value: `الإجمالي: ${d.matrix.length}`,
            font: font({ bold: true, size: 11 }),
            fill: fill("FFEEF3FF"),
            alignment: { horizontal: "right", vertical: "middle", indent: 1 },
            border: { top: { style: "medium", color: { argb: "FF" + BRAND } } }
        });
        totalRow.height = 26;
        ws.autoFilter = { from: { row: HEADER_ROW, column: 1 }, to: { row: last, column: cols } };
    }

    // ورقة الملخص حسب النوع
    if (d.groups.length) {
        const sum = wb.addWorksheet("ملخص", {
            views: [{ rightToLeft: true, showGridLines: false }],
            properties: { tabColor: { argb: "FF7C4DFF" } },
            pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
        });
        sum.columns = [{ width: 34 }, { width: 14 }, { width: 14 }];
        sum.mergeCells("A1:C1");
        Object.assign(sum.getCell("A1"), {
            value: `ملخص حسب ${d.groupBy.label}`,
            font: font({ size: 16, bold: true, color: { argb: "FFFFFFFF" } }),
            fill: fill("FF" + INK), alignment: { horizontal: "right", vertical: "middle", indent: 1 }
        });
        sum.getRow(1).height = 34;
        ["الفئة", "العدد", "النسبة"].forEach((t, i) => Object.assign(sum.getRow(3).getCell(i + 1), {
            value: t, font: font({ bold: true, color: { argb: "FFFFFFFF" } }), fill: fill("FF" + BRAND),
            alignment: { horizontal: i ? "center" : "right", vertical: "middle", indent: i ? 0 : 1 }, border
        }));
        sum.getRow(3).height = 26;
        const all = d.rows.length || 1;
        d.groups.forEach(([name, n], i) => {
            const row = sum.getRow(4 + i);
            row.height = 22;
            const z = i % 2 ? fill("FFF6F8FC") : fill("FFFFFFFF");
            [[name, "right"], [n, "center"], [n / all, "center"]].forEach(([v, h], j) => Object.assign(row.getCell(j + 1), {
                value: v, fill: z, border, font: font(j === 0 ? { bold: true } : {}),
                alignment: { horizontal: h, vertical: "middle", indent: j === 0 ? 1 : 0 },
                ...(j === 2 ? { numFmt: "0.0%" } : {})
            }));
        });
        const end = 4 + d.groups.length;
        Object.assign(sum.getRow(end).getCell(1), { value: "الإجمالي", font: font({ bold: true }), fill: fill("FFEEF3FF"), alignment: { horizontal: "right", indent: 1 } });
        Object.assign(sum.getRow(end).getCell(2), { value: d.rows.length, font: font({ bold: true }), fill: fill("FFEEF3FF"), alignment: { horizontal: "center" } });
        Object.assign(sum.getRow(end).getCell(3), { value: 1, numFmt: "0%", font: font({ bold: true }), fill: fill("FFEEF3FF"), alignment: { horizontal: "center" } });
    }

    const buffer = await wb.xlsx.writeBuffer();
    save(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${d.filename}.xlsx`);
}

/* =========================================================
   قالب التقرير المطبوع / PDF (A4 أفقي) — يُستخدم للطباعة والـ PDF
   ========================================================= */
const FIRST_PAGE_ROWS = 14;
const OTHER_PAGE_ROWS = 18;

function pagesHtml(d) {
    const chunks = [d.matrix.slice(0, FIRST_PAGE_ROWS)];
    for (let i = FIRST_PAGE_ROWS; i < d.matrix.length; i += OTHER_PAGE_ROWS) chunks.push(d.matrix.slice(i, i + OTHER_PAGE_ROWS));
    const starts = chunks.map((_, p) => p === 0 ? 0 : FIRST_PAGE_ROWS + (p - 1) * OTHER_PAGE_ROWS);

    const colgroup = `<colgroup><col style="width:4.5%">${d.widthPct.map(w => `<col style="width:${(w * .955).toFixed(2)}%">`).join("")}</colgroup>`;
    const thead = `<thead><tr><th>#</th>${d.columns.map(c => `<th>${escapeHtml(c.label)}</th>`).join("")}</tr></thead>`;

    const summary = `
        <div class="rp-kpis">
            ${d.summary.map(s => `<div class="rp-kpi"><span>${escapeHtml(s.label)}</span><strong>${escapeHtml(s.value)}</strong></div>`).join("")}
            ${d.groups.length ? `<div class="rp-kpi rp-kpi-wide"><span>التوزيع حسب ${escapeHtml(d.groupBy.label)}</span>
                <p>${d.groups.slice(0, 5).map(([n, c]) => `<b>${escapeHtml(n)}</b> ${c}`).join(" · ")}</p></div>` : ""}
        </div>`;

    return chunks.map((rows, p) => `
        <section class="rp-page">
            <header class="rp-head${p ? " compact" : ""}">
                <div class="rp-title"><h1>${escapeHtml(d.title)}</h1>${p ? "" : `<p>${escapeHtml(d.dateText)} — ${escapeHtml(d.timeText)}${d.user ? ` · بواسطة <span dir="ltr">${escapeHtml(d.user)}</span>` : ""}</p>`}</div>
                <div class="rp-brand"><span class="rp-mark"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M5 19v-3M10 19v-7M15 19V9M20 19V5"/></svg></span><b>ISP Assets Manager</b></div>
            </header>
            ${p === 0 ? summary + (d.filtersText ? `<p class="rp-filters">${escapeHtml(d.filtersText)}</p>` : "") : ""}
            <table class="rp-table">${colgroup}${thead}<tbody>${
                rows.length ? rows.map((cells, r) => `
                    <tr><td class="n">${starts[p] + r + 1}</td>${cells.map((v, c) => {
                        const col = d.columns[c];
                        return `<td class="${col.mono ? "mono" : ""}${c === 0 ? " strong" : ""}${col.center ? " ctr" : ""}" ${col.mono ? 'dir="ltr"' : ""}>${escapeHtml(v)}</td>`;
                    }).join("")}</tr>`).join("")
                : `<tr><td colspan="${d.columns.length + 1}" class="empty">لا توجد بيانات مطابقة.</td></tr>`
            }</tbody></table>
            <footer class="rp-foot"><span>ISP Assets Manager · ${escapeHtml(d.dateText)}</span><span>صفحة ${p + 1} من ${chunks.length}</span></footer>
        </section>`).join("");
}

async function loadFonts() {
    try {
        await Promise.all([
            document.fonts.load('400 12px "Alexandria"', "ابجد abc"),
            document.fonts.load('700 12px "Alexandria"', "ابجد abc"),
            document.fonts.load('400 12px "JetBrains Mono"', "10.0.0.1")
        ]);
        await document.fonts.ready;
    } catch { /* نكمل بالخط البديل */ }
}

/* ---------- الطباعة ---------- */
async function toPrint(d) {
    const root = document.createElement("div");
    root.id = "print-root";
    root.innerHTML = pagesHtml(d);
    document.body.appendChild(root);
    document.body.classList.add("printing");
    await loadFonts();
    const previous = document.title;
    document.title = d.filename;
    const cleanup = () => {
        document.title = previous;
        document.body.classList.remove("printing");
        root.remove();
        window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
}

/* ---------- PDF (ملف مباشر) ---------- */
async function toPdf(d, onProgress) {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);

    const stage = document.createElement("div");
    stage.className = "rp-stage";
    stage.innerHTML = pagesHtml(d);
    document.body.appendChild(stage);
    await loadFonts();

    try {
        const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
        pdf.setProperties({ title: d.title, subject: "ISP Assets Manager", creator: "ISP Assets Manager" });
        const pages = [...stage.querySelectorAll(".rp-page")];
        for (let i = 0; i < pages.length; i++) {
            onProgress?.(i + 1, pages.length);
            const canvas = await html2canvas(pages[i], { scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false });
            if (i) pdf.addPage();
            pdf.addImage(canvas.toDataURL("image/jpeg", 0.93), "JPEG", 0, 0, 297, 210, undefined, "FAST");
        }
        pdf.save(`${d.filename}.pdf`);
    } finally {
        stage.remove();
    }
}

/* ---------- الواجهة: ربط أزرار التصدير ---------- */
export const exportButtonsHtml = (disabled = false) => `
    <button class="btn btn-ghost" type="button" data-export="xlsx" ${disabled ? "disabled" : ""}>${icon("sheet", 16)}<span>Excel</span></button>
    <button class="btn btn-ghost" type="button" data-export="pdf" ${disabled ? "disabled" : ""}>${icon("report", 16)}<span>PDF</span></button>
    <button class="btn btn-ghost" type="button" data-export="print" ${disabled ? "disabled" : ""}>${icon("printer", 16)}<span>طباعة</span></button>`;

/** getPayload() يرجع بيانات التقرير الحالية (المفلترة). */
export function bindExportButtons(root, getPayload) {
    root.querySelectorAll("[data-export]").forEach(button => {
        button.addEventListener("click", async () => {
            const payload = getPayload();
            if (!payload.rows.length) return toast("لا توجد بيانات", "لا توجد قطع مطابقة لتصديرها.", "error");

            const label = button.querySelector("span");
            const original = label.textContent;
            const buttons = root.querySelectorAll("[data-export]");
            buttons.forEach(b => { b.disabled = true; });
            label.textContent = "جاري التجهيز…";
            try {
                const d = prepare({ ...payload, filename: `${payload.filename}-${todayInputValue()}` });
                const kind = button.dataset.export;
                if (kind === "xlsx") { await toExcel(d); toast("تم تصدير Excel", `${d.rows.length} سجل في ملف منسّق.`); }
                else if (kind === "pdf") {
                    await toPdf(d, (i, n) => { label.textContent = `صفحة ${i}/${n}…`; });
                    toast("تم إنشاء PDF", `${d.rows.length} سجل في تقرير جاهز.`);
                } else await toPrint(d);
            } catch (error) {
                console.error("Export Error:", error);
                toast("تعذر التصدير", "حدث خطأ أثناء إنشاء الملف.", "error");
            } finally {
                label.textContent = original;
                buttons.forEach(b => { b.disabled = false; });
            }
        });
    });
}
