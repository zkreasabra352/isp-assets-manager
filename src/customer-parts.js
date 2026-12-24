import { createAssetPage, cell, col } from "./asset-page.js";
import { DEVICE_TYPES } from "./data.js";

const unique = (items, key) => new Set(items.map(i => i[key]).filter(Boolean)).size;

export default () => createAssetPage({
    collection: "customerParts",
    section: "قطع الزبائن",
    nameKey: "customerName",
    description: "تتبع القطع الممنوحة للزبائن مع تاريخ المنح وعناوين الاتصال.",
    listTitle: "قائمة قطع الزبائن",
    report: { title: "تقرير قطع الزبائن", file: "قطع-الزبائن" },
    searchPlaceholder: "ابحث عن زبون، IP، MAC...",
    searchKeys: ["customerName", "type", "ip", "mac", "note"],

    fields: [
        { key: "customerName", label: "اسم الزبون", type: "text", required: true, placeholder: "مثال: أحمد محمد" },
        { key: "type", label: "نوع القطعة", type: "select", required: true, placeholder: "اختر نوع القطعة", options: DEVICE_TYPES },
        { key: "ip", label: "عنوان IP", type: "text", required: true, mono: true, placeholder: "192.168.1.2" },
        { key: "mac", label: "MAC Address", type: "text", mono: true, placeholder: "AA:BB:CC:DD:EE:FF" },
        { key: "grantDate", label: "تاريخ المنح", type: "date", required: true, defaultToday: true },
        { key: "note", label: "الملاحظة", type: "textarea", full: true, placeholder: "أضف أي ملاحظات..." }
    ],

    columns: [
        col.text("اسم الزبون", "customerName", p => cell.name(p.customerName)),
        col.text("نوع القطعة", "type", p => cell.badge(p.type)),
        col.text("IP", "ip", p => cell.mono(p.ip)),
        col.text("MAC", "mac", p => cell.mono(p.mac)),
        col.date("تاريخ المنح", "grantDate", "—"),
        col.date("تاريخ الإضافة", "createdAt", "جاري التسجيل..."),
        col.text("الملاحظة", "note", p => cell.note(p.note))
    ],

    stats: [
        { label: "إجمالي قطع الزبائن", icon: "router", tone: "teal", value: items => items.length },
        { label: "عدد الزبائن", icon: "users", tone: "green", value: items => unique(items, "customerName") },
        { label: "عناوين IP", icon: "link", tone: "violet", value: items => unique(items, "ip") },
        { label: "أنواع القطع", icon: "tag", tone: "amber", value: items => unique(items, "type") }
    ],

    filters: [
        { key: "type", all: "كل الأنواع" },
        { key: "createdAt", kind: "period", all: "كل الفترات" }
    ],

    duplicates: [
        { key: "customerName", message: v => `اسم الزبون "${v}" موجود مسبقًا.` },
        { key: "ip", message: v => `عنوان IP "${v}" مستخدم مسبقًا.` },
        { key: "mac", message: v => `عنوان MAC "${v}" مستخدم مسبقًا.` }
    ],

    logs: {
        add: d => `تم منح قطعة جديدة للزبون: ${d.customerName} - IP: ${d.ip}`,
        edit: d => `تم تعديل قطعة للزبون: ${d.customerName} - النوع: ${d.type}`,
        remove: (n, names) => `تم حذف ${n} قطعة زبون: (${names.join(", ")})`
    }
});
