/* =========================================================
   layout.js — الهيكل المشترك: حماية الصفحة، الشريط الجانبي،
   الشريط العلوي، المظهر، تسجيل الخروج، لوحة الأوامر.
   الهيكل يظهر فوراً (من أثر الدخول المحفوظ) ثم يُتحقق من الجلسة بالخلفية.
   ========================================================= */
import { onAuthStateChanged, signOut } from "firebase/auth";

import { auth } from "./firebase.js";
import { icon, escapeHtml, initial, toast, toggleTheme } from "./ui.js";
import { initPalette } from "./palette.js";

const HINT_KEY = "isp:user";

const NAV = [
    {
        group: "الرئيسية",
        items: [{ id: "dashboard", href: "dashboard.html", label: "لوحة التحكم", icon: "grid" }]
    },
    {
        group: "إدارة الأصول",
        items: [
            { id: "parts", href: "parts.html", label: "قطع الشبكة", icon: "router" },
            { id: "customer-parts", href: "customer-parts.html", label: "قطع الزبائن", icon: "users" }
        ]
    },
    {
        group: "النظام",
        items: [
            { id: "reports", href: "reports.html", label: "التقارير", icon: "report" },
            { id: "logs", href: "logs.html", label: "السجلات", icon: "log" }
        ]
    }
];

const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

function sidebarHtml(page, email) {
    const groups = NAV.map(({ group, items }) => `
        <div class="nav-group">
            <span class="nav-title">${group}</span>
            ${items.map(item => `
                <a href="${item.href}" class="nav-item${item.id === page ? " active" : ""}"
                   ${item.id === page ? 'aria-current="page"' : ""}>
                    ${icon(item.icon, 18)}<span>${item.label}</span>
                </a>`).join("")}
        </div>`).join("");

    return `
        <div class="brand">
            <span class="brand-mark">${icon("signal", 20)}</span>
            <strong>ISP Assets</strong>
        </div>
        <nav class="sidebar-nav" aria-label="التنقل الرئيسي">${groups}</nav>
        <div class="sidebar-foot">
            <div class="user-chip">
                <span class="avatar">${escapeHtml(initial(email))}</span>
                <div><strong title="${escapeHtml(email)}">${escapeHtml(email || "المستخدم")}</strong><span>مدير النظام</span></div>
            </div>
            <button class="icon-btn" id="logoutBtn" type="button" aria-label="تسجيل الخروج" title="تسجيل الخروج">${icon("logout", 18)}</button>
        </div>`;
}

function mountShell(email) {
    const { page, title, crumb } = document.body.dataset;
    const content = document.getElementById("page-content");
    document.title = `${title} | ISP Assets Manager`;

    const shell = document.createElement("div");
    shell.className = "app-layout";
    shell.innerHTML = `
        <aside class="sidebar" id="sidebar">${sidebarHtml(page, email)}</aside>
        <div class="sidebar-backdrop" id="sidebarBackdrop"></div>
        <div class="main">
            <header class="topbar">
                <button class="icon-btn menu-btn" id="menuBtn" type="button" aria-label="فتح القائمة">${icon("menu", 20)}</button>
                <div class="topbar-title">
                    <span class="crumb">${escapeHtml(crumb || "")}</span>
                    <h1>${escapeHtml(title)}</h1>
                </div>
                <button class="palette-btn" id="paletteBtn" type="button">
                    ${icon("search", 16)}<span>بحث سريع</span><kbd>${isMac ? "⌘" : "Ctrl"} K</kbd>
                </button>
                <button class="icon-btn" id="themeBtn" type="button" aria-label="تبديل المظهر" title="تبديل المظهر"></button>
                <span class="net-pill" id="netPill"><i></i><span>متصل</span></span>
            </header>
            <div id="slot"></div>
        </div>`;

    document.body.prepend(shell);
    shell.querySelector("#slot").replaceWith(content);
    document.body.classList.add("shell-ready");

    const sidebar = shell.querySelector("#sidebar");
    const setMenu = open => {
        sidebar.classList.toggle("open", open);
        shell.classList.toggle("menu-open", open);
    };
    shell.querySelector("#menuBtn").addEventListener("click", () => setMenu(!sidebar.classList.contains("open")));
    shell.querySelector("#sidebarBackdrop").addEventListener("click", () => setMenu(false));
    document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

    shell.querySelector("#logoutBtn").addEventListener("click", async () => {
        try {
            localStorage.removeItem(HINT_KEY);
            await signOut(auth);
            location.replace("index.html");
        } catch (error) {
            console.error("Logout Error:", error);
            toast("تعذر تسجيل الخروج", "حاول مرة أخرى.", "error");
        }
    });

    const themeBtn = shell.querySelector("#themeBtn");
    const paintTheme = () => {
        themeBtn.innerHTML = icon(document.documentElement.dataset.theme === "dark" ? "sun" : "moon", 18);
    };
    themeBtn.addEventListener("click", toggleTheme);
    window.addEventListener("themechange", paintTheme);
    paintTheme();

    const pill = shell.querySelector("#netPill");
    const syncNet = () => {
        const online = navigator.onLine;
        pill.classList.toggle("offline", !online);
        pill.lastElementChild.textContent = online ? "متصل" : "غير متصل";
    };
    window.addEventListener("online", syncNet);
    window.addEventListener("offline", syncNet);
    syncNet();

    initPalette();
    hydrateIcons();
}

/** يستبدل عناصر [data-icon] بأيقونات SVG (للمحتوى الثابت في الصفحات). */
export function hydrateIcons(scope = document) {
    scope.querySelectorAll("[data-icon]").forEach(node => {
        node.innerHTML = icon(node.dataset.icon, Number(node.dataset.size) || 18);
    });
}

/**
 * يحمي الصفحة ويبني الهيكل.
 * إن وُجد أثر دخول سابق يظهر الهيكل فوراً قبل اكتمال فحص Firebase.
 */
export function startPage() {
    let mounted = false;
    const mount = email => { if (!mounted) { mounted = true; mountShell(email); } };

    let hint = "";
    try { hint = localStorage.getItem(HINT_KEY) || ""; } catch { /* تجاهل */ }
    if (hint) mount(hint);

    return new Promise(resolve => {
        onAuthStateChanged(auth, user => {
            if (!user) {
                try { localStorage.removeItem(HINT_KEY); } catch { /* تجاهل */ }
                location.replace("index.html");
                return;
            }
            try { localStorage.setItem(HINT_KEY, user.email || ""); } catch { /* تجاهل */ }
            mount(user.email);
            resolve(user);
        });
    });
}
