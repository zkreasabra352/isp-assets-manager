/* =========================================================
   ui.js — أدوات الواجهة المشتركة (أيقونات، تواريخ، تنبيهات، نوافذ)
   ========================================================= */

/* ---------- الأيقونات ---------- */
const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    router: '<rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 16.5h.01M11 16.5h.01"/><path d="M8 13V8M16 13V8"/><path d="M5.5 5.5v2.5M18.5 5.5V8"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6"/><path d="M18 14.8c1.8.7 3 2.4 3 5.2"/>',
    report: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
    log: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    logout: '<path d="M10 4H5v16h5"/><path d="M15 8l4 4-4 4"/><path d="M19 12H9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    download: '<path d="M12 4v11"/><path d="M7.5 11 12 15.5 16.5 11"/><path d="M5 20h14"/>',
    printer: '<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    eyeOff: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/><path d="M4 4l16 16"/>',
    server: '<rect x="3.5" y="4" width="17" height="6.5" rx="1.8"/><rect x="3.5" y="13.5" width="17" height="6.5" rx="1.8"/><path d="M7 7.2h.01M7 16.8h.01"/>',
    signal: '<path d="M5 19v-3M10 19v-7M15 19V9M20 19V5"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><path d="M7.5 8h.01"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    chevL: '<path d="M15 6l-6 6 6 6"/>',
    chevR: '<path d="M9 6l6 6-6 6"/>',
    arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    command: '<path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z"/>',
    zap: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
    sheet: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16M3 15h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};

export function icon(name, size = 18) {
    return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

/* ---------- النصوص ---------- */
export function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

export function initial(text) {
    const t = String(text ?? "").trim();
    return t ? t.charAt(0).toUpperCase() : "؟";
}

/* ---------- التواريخ ---------- */
export function latinDigits(value) {
    return String(value)
        .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
        .replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
}

/** يحوّل أي صيغة تاريخ مستخدمة في المشروع إلى ميلي ثانية (0 إن لم يُفهم). */
export function toMillis(value) {
    if (!value) return 0;
    if (typeof value.toMillis === "function") return value.toMillis();
    if (typeof value.toDate === "function") return value.toDate().getTime();
    if (value instanceof Date) return value.getTime();
    if (typeof value === "number") return value;
    if (typeof value === "string") {
        const s = latinDigits(value).trim();
        let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (m) return new Date(+m[1], +m[2] - 1, +m[3]).getTime();
        m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
        if (m) return new Date(+m[3], +m[2] - 1, +m[1]).getTime();
        const parsed = Date.parse(s);
        return Number.isNaN(parsed) ? 0 : parsed;
    }
    return 0;
}

export function formatDate(value, fallback = "—") {
    const ms = toMillis(value);
    if (!ms) return typeof value === "string" && value ? value : fallback;
    return new Date(ms).toLocaleDateString("ar-SY", {
        year: "numeric", month: "2-digit", day: "2-digit"
    });
}

export function formatDateTime(value, fallback = "—") {
    const ms = toMillis(value);
    if (!ms) return fallback;
    return new Date(ms).toLocaleString("ar-SY", {
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit"
    });
}

export function todayInputValue() {
    const d = new Date();
    const pad = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** فلتر الفترات المشترك: today | week | month */
export function matchesPeriod(value, period) {
    if (!period) return true;
    const ms = toMillis(value);
    if (!ms) return false;
    const date = new Date(ms);
    const now = new Date();
    if (period === "today") return date.toDateString() === now.toDateString();
    if (period === "week") return ms >= now.getTime() - 7 * 864e5;
    if (period === "month") {
        return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
    }
    return true;
}

/* ---------- التنبيهات ---------- */
let toastHost = null;

export function toast(title, message = "", type = "success") {
    if (!toastHost) {
        toastHost = document.createElement("div");
        toastHost.className = "toast-host";
        toastHost.setAttribute("aria-live", "polite");
        document.body.appendChild(toastHost);
    }
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    el.setAttribute("role", type === "error" ? "alert" : "status");
    el.innerHTML = `
        <span class="toast-icon">${icon(type === "error" ? "alert" : "check", 16)}</span>
        <div><strong>${escapeHtml(title)}</strong>${message ? `<span>${escapeHtml(message)}</span>` : ""}</div>`;
    toastHost.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => {
        el.classList.remove("show");
        setTimeout(() => el.remove(), 250);
    }, 3800);
}

/* ---------- النوافذ المنبثقة ---------- */
let lastFocus = null;

export function openModal(overlay) {
    lastFocus = document.activeElement;
    overlay.classList.add("show");
    document.body.classList.add("modal-open");
    const target = overlay.querySelector("[autofocus], input:not([type=hidden]), select, textarea, button");
    setTimeout(() => target && target.focus(), 60);
}

export function closeModal(overlay) {
    if (!overlay.classList.contains("show")) return;
    overlay.classList.remove("show");
    if (!document.querySelector(".modal-overlay.show")) {
        document.body.classList.remove("modal-open");
    }
    overlay.dispatchEvent(new CustomEvent("modalclose"));
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
}

document.addEventListener("click", event => {
    const overlay = event.target.classList?.contains("modal-overlay") ? event.target : null;
    if (overlay) return closeModal(overlay);
    const closer = event.target.closest("[data-close]");
    if (closer) closeModal(closer.closest(".modal-overlay"));
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        document.querySelectorAll(".modal-overlay.show").forEach(closeModal);
    }
});

/* ---------- المظهر (فاتح / داكن) ---------- */
export const getTheme = () => document.documentElement.dataset.theme || "light";

export function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("isp:theme", theme); } catch { /* التخزين غير متاح */ }
    document.querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", theme === "dark" ? "#09090b" : "#fafafa");
    window.dispatchEvent(new Event("themechange"));
}

export const toggleTheme = () => setTheme(getTheme() === "dark" ? "light" : "dark");

/* ---------- وقت نسبي: "منذ 5 دقائق" ---------- */
const rtf = new Intl.RelativeTimeFormat("ar", { numeric: "auto" });

export function timeAgo(value) {
    const ms = toMillis(value);
    if (!ms) return "—";
    const sec = Math.round((ms - Date.now()) / 1000);
    const units = [["day", 86400], ["hour", 3600], ["minute", 60]];
    for (const [unit, size] of units) {
        if (Math.abs(sec) >= size) return rtf.format(Math.round(sec / size), unit);
    }
    return "الآن";
}
