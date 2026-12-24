import { createAssetPage, cell, col } from "./asset-page.js";
import { DEVICE_TYPES, CHANNEL_WIDTHS, SERVERS } from "./data.js";

const unique = (items, key) => new Set(items.map(i => i[key]).filter(Boolean)).size;

export default () => createAssetPage({
    collection: "parts",
    section: "قطع الشبكة",
    nameKey: "name",
    description: "إدارة ومتابعة جميع معدات وقطع الشبكة المسجلة في النظام.",
    listTitle: "قائمة القطع",
    report: { title: "تقرير قطع الشبكة", file: "قطع-الشبكة" },
    searchPlaceholder: "ابحث عن اسم، IP، MAC، تردد...",
    searchKeys: ["name", "type", "ip", "mac", "frequency", "channelWidth", "server", "note"],

    fields: [
        { key: "name", label: "اسم القطعة", type: "text", required: true, placeholder: "مثال: Rocket 01" },
        { key: "type", label: "نوع القطعة", type: "select", required: true, placeholder: "اختر نوع القطعة", options: DEVICE_TYPES },
        { key: "ip", label: "عنوان IP", type: "text", required: true, mono: true, placeholder: "192.168.1.2" },
        { key: "mac", label: "MAC Address", type: "text", mono: true, placeholder: "AA:BB:CC:DD:EE:FF" },
        { key: "frequency", label: "التردد (Frequency)", type: "text", mono: true, placeholder: "5805" },
        { key: "channelWidth", label: "عرض الحزمة (Channel Width)", type: "select", placeholder: "اختر عرض الحزمة", options: CHANNEL_WIDTHS },
        { key: "server", label: "السيرفر", type: "select", required: true, placeholder: "اختر السيرفر", options: SERVERS },
        { key: "note", label: "الملاحظة", type: "textarea", full: true, placeholder: "أضف أي ملاحظات حول القطعة..." }
    ],

    columns: [
        col.text("اسم القطعة", "name", p => cell.name(p.name)),
        col.text("النوع", "type", p => cell.badge(p.type)),
        col.text("IP", "ip", p => cell.mono(p.ip)),
        col.text("MAC", "mac", p => cell.mono(p.mac)),
        col.text("التردد", "frequency", p => cell.freq(p.frequency)),
        col.text("عرض الحزمة", "channelWidth", p => cell.chip(p.channelWidth)),
        col.text("السيرفر", "server", p => cell.server(p.server)),
        col.date("تاريخ الإضافة", "createdAt", "جاري الحفظ..."),
        col.text("الملاحظة", "note", p => cell.note(p.note))
    ],

    stats: [
        { label: "إجمالي القطع", icon: "router", tone: "teal", value: items => items.length },
        { label: "القطع المحددة", icon: "check", tone: "green", value: (_, selected) => selected },
        { label: "أنواع القطع", icon: "tag", tone: "violet", value: items => unique(items, "type") },
        { label: "السيرفرات", icon: "server", tone: "amber", value: items => unique(items, "server") }
    ],

    filters: [
        { key: "type", all: "كل الأنواع" },
        { key: "server", all: "كل السيرفرات" }
    ],

    duplicates: [
        { key: "name", message: v => `اسم القطعة "${v}" موجود مسبقاً.` },
        { key: "ip", message: v => `عنوان IP "${v}" مستخدم مسبقاً.` },
        { key: "mac", message: v => `عنوان MAC "${v}" مستخدم مسبقاً.` }
    ],

    logs: {
        add: d => `تم إضافة قطعة شبكة جديدة: ${d.name} - IP: ${d.ip}`,
        edit: d => `تم تعديل قطعة شبكة: ${d.name} - السيرفر: ${d.server}`,
        remove: (n, names) => `تم حذف ${n} قطعة شبكة: (${names.join(", ")})`
    }
});
