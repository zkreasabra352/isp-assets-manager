/* =========================================================
   data.js — الوصول إلى Firestore والقواعد المشتركة
   (القوائم، السجل، منع التكرار، التحقق من الصيغ)
   ========================================================= */
import {
    collection,
    onSnapshot,
    addDoc,
    serverTimestamp,
    query,
    orderBy,
    limit
} from "firebase/firestore";

import { auth, db } from "./firebase.js";

/* ---------- القوائم المشتركة ---------- */
export const DEVICE_TYPES = [
    "PowerBeamM5", "RocketM5", "RocketM2", "NanoStationM5", "NanoStationM2",
    "LiteBeam 5AC", "C5x", "OmniTIK5 ac", "SXT", "Router", "Switch", "Access Point",
    { value: "Other", label: "أخرى / Other" }
];

export const CHANNEL_WIDTHS = [
    { value: "20MHz", label: "20 MHz" },
    { value: "20/40MHz", label: "20/40 MHz" },
    { value: "30MHz", label: "30 MHz" },
    { value: "40MHz", label: "40 MHz" },
    { value: "80MHz", label: "80 MHz" }
];

export const SERVERS = ["Server 1", "Server 2", "Server 3", "Server 4", "Other"];

/* ---------- القراءة اللحظية ---------- */
export function watchCollection(name, onData, onError, options = {}) {
    // options: { order: ["timestamp", "desc"], limit: 300 } — تقليل البيانات المنقولة
    const ref = collection(db, name);
    const constraints = [];
    if (options.order) constraints.push(orderBy(...options.order));
    if (options.limit) constraints.push(limit(options.limit));
    return onSnapshot(
        constraints.length ? query(ref, ...constraints) : ref,
        snapshot => onData(snapshot.docs.map(d => ({ id: d.id, ...d.data() }))),
        error => {
            console.error(`Firestore (${name}):`, error);
            if (onError) onError(error);
        }
    );
}

/* ---------- سجل الحركات ---------- */
export async function logActivity(section, action, details) {
    try {
        await addDoc(collection(db, "logs"), {
            userEmail: auth.currentUser?.email || "مستخدم",
            action,                // "إضافة" | "تعديل" | "حذف"
            section,
            details,
            timestamp: serverTimestamp()
        });
    } catch (error) {
        console.error("Logger Error:", error);
    }
}

/* ---------- منع التكرار ---------- */
export function normalizeKey(key, value) {
    const text = String(value ?? "").trim().toLowerCase();
    return key === "mac" ? text.replace(/[^0-9a-f]/g, "") : text;
}

/** يرجع أول تكرار لقواعد (name / ip / mac …) أو null. القيم الفارغة لا تُقارن. */
export function findDuplicate(items, data, rules, ignoreId = null) {
    for (const rule of rules) {
        const wanted = normalizeKey(rule.key, data[rule.key]);
        if (!wanted) continue;
        const hit = items.find(item =>
            item.id !== ignoreId && normalizeKey(rule.key, item[rule.key]) === wanted
        );
        if (hit) return { rule, value: hit[rule.key] };
    }
    return null;
}

/* ---------- التحقق من الصيغ ---------- */
const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const MAC = /^([0-9a-f]{2}[:-]?){5}[0-9a-f]{2}$/i;

export const validators = {
    ip: value => IPV4.test(value) ? "" : "صيغة عنوان IP غير صحيحة، مثال: 192.168.1.2",
    mac: value => MAC.test(value) ? "" : "صيغة MAC غير صحيحة، مثال: AA:BB:CC:DD:EE:FF"
};

export const formatters = {
    mac: value => {
        const hex = value.replace(/[^0-9a-f]/gi, "").toUpperCase();
        return hex.length === 12 ? hex.match(/.{2}/g).join(":") : value;
    }
};
