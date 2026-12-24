/* نقطة الدخول الوحيدة: ملف JS واحد لكل الصفحات (يُخزَّن مؤقتاً بعد أول زيارة) */
import login from "./login.js";
import dashboard from "./dashboard.js";
import parts from "./parts.js";
import customerParts from "./customer-parts.js";
import reports from "./reports.js";
import logs from "./logs.js";

const pages = { login, dashboard, parts, "customer-parts": customerParts, reports, logs };
const run = pages[document.body.dataset.page || "login"];
if (run) run();
