/* =========================================================
   palette.js — لوحة الأوامر السريعة (Ctrl/⌘ + K)
   ========================================================= */
import { icon, toggleTheme } from "./ui.js";

const go = href => {
    const [page, hash] = href.split("#");
    const here = location.pathname.split("/").pop() || "index.html";
    if (page === here) {
        location.hash = hash ? `#${hash}` : "";
        window.dispatchEvent(new HashChangeEvent("hashchange"));
    } else {
        location.href = href;
    }
};

const COMMANDS = [
    { group: "انتقال", label: "لوحة التحكم", icon: "grid", run: () => go("dashboard.html") },
    { group: "انتقال", label: "قطع الشبكة", icon: "router", run: () => go("parts.html") },
    { group: "انتقال", label: "قطع الزبائن", icon: "users", run: () => go("customer-parts.html") },
    { group: "انتقال", label: "التقارير", icon: "report", run: () => go("reports.html") },
    { group: "انتقال", label: "سجل الحركات", icon: "log", run: () => go("logs.html") },
    { group: "إجراءات", label: "إضافة قطعة شبكة", icon: "plus", run: () => go("parts.html#add") },
    { group: "إجراءات", label: "إضافة قطعة زبون", icon: "plus", run: () => go("customer-parts.html#add") },
    { group: "إجراءات", label: "تبديل المظهر (فاتح / داكن)", icon: "moon", run: toggleTheme },
    { group: "إجراءات", label: "تسجيل الخروج", icon: "logout", run: () => document.getElementById("logoutBtn")?.click() }
];

let overlay, input, list, active = 0, shown = COMMANDS;

function build() {
    overlay = document.createElement("div");
    overlay.className = "palette-overlay";
    overlay.innerHTML = `
        <div class="palette" role="dialog" aria-modal="true" aria-label="لوحة الأوامر">
            <label class="palette-search">${icon("search", 18)}
                <input type="text" placeholder="اكتب أمراً أو اسم صفحة..." autocomplete="off" spellcheck="false">
                <kbd>Esc</kbd>
            </label>
            <ul class="palette-list" role="listbox"></ul>
        </div>`;
    document.body.appendChild(overlay);
    input = overlay.querySelector("input");
    list = overlay.querySelector("ul");

    overlay.addEventListener("click", e => { if (e.target === overlay) close(); });
    input.addEventListener("input", () => filter(input.value));
    list.addEventListener("click", e => {
        const li = e.target.closest("li[data-i]");
        if (li) execute(+li.dataset.i);
    });
    list.addEventListener("mousemove", e => {
        const li = e.target.closest("li[data-i]");
        if (li && +li.dataset.i !== active) { active = +li.dataset.i; paintActive(); }
    });
    overlay.addEventListener("keydown", e => {
        if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
        else if (e.key === "Enter") { e.preventDefault(); execute(active); }
        else if (e.key === "Escape") { e.preventDefault(); close(); }
    });
}

function filter(text) {
    const q = text.trim().toLowerCase();
    shown = COMMANDS.filter(c => c.label.toLowerCase().includes(q));
    active = 0;
    paint();
}

function paint() {
    let group = "";
    list.innerHTML = shown.length ? shown.map((c, i) => {
        const header = c.group !== group ? `<li class="palette-group">${(group = c.group)}</li>` : "";
        return `${header}<li role="option" data-i="${i}" class="palette-item">${icon(c.icon, 18)}<span>${c.label}</span></li>`;
    }).join("") : `<li class="palette-empty">لا توجد نتائج مطابقة.</li>`;
    paintActive();
}

function paintActive() {
    list.querySelectorAll(".palette-item").forEach(li => {
        const on = +li.dataset.i === active;
        li.classList.toggle("active", on);
        if (on) li.scrollIntoView({ block: "nearest" });
    });
}

function move(step) {
    if (!shown.length) return;
    active = (active + step + shown.length) % shown.length;
    paintActive();
}

function execute(i) {
    const command = shown[i];
    close();
    if (command) command.run();
}

export function openPalette() {
    if (!overlay) build();
    input.value = "";
    filter("");
    overlay.classList.add("show");
    document.body.classList.add("modal-open");
    input.focus();
}

function close() {
    overlay?.classList.remove("show");
    document.body.classList.remove("modal-open");
}

export function initPalette() {
    document.addEventListener("keydown", e => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            overlay?.classList.contains("show") ? close() : openPalette();
        }
    });
    document.getElementById("paletteBtn")?.addEventListener("click", openPalette);
}
