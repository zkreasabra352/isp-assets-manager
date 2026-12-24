/* =========================================================
   auth.js — صفحة تسجيل الدخول فقط
   (الحماية وتسجيل الخروج في بقية الصفحات داخل layout.js)
   ========================================================= */
import {
    signInWithEmailAndPassword,
    onAuthStateChanged,
    setPersistence,
    browserLocalPersistence
} from "firebase/auth";

import { auth } from "./firebase.js";
import { icon } from "./ui.js";


export default async function init() {
const form = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const message = document.getElementById("loginMessage");
const button = form.querySelector("button[type=submit]");
const label = button.querySelector("span");
const toggle = document.getElementById("togglePassword");

const ERRORS = {
    "auth/invalid-credential": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    "auth/user-not-found": "لا يوجد حساب بهذا البريد الإلكتروني.",
    "auth/wrong-password": "كلمة المرور غير صحيحة.",
    "auth/invalid-email": "البريد الإلكتروني غير صالح.",
    "auth/too-many-requests": "تمت محاولات كثيرة. حاول مرة أخرى لاحقاً.",
    "auth/network-request-failed": "تعذر الاتصال بالشبكة. تحقق من الإنترنت."
};

document.getElementById("loginMark").innerHTML = icon("signal", 22);
toggle.innerHTML = icon("eye", 18);
toggle.addEventListener("click", () => {
    const show = passwordInput.type === "password";
    passwordInput.type = show ? "text" : "password";
    toggle.innerHTML = icon(show ? "eyeOff" : "eye", 18);
    toggle.setAttribute("aria-label", show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور");
});

onAuthStateChanged(auth, user => {
    if (user) location.replace("dashboard.html");
});

form.addEventListener("submit", async event => {
    event.preventDefault();
    message.textContent = "";

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (!email || !password) {
        message.textContent = "يرجى إدخال البريد الإلكتروني وكلمة المرور.";
        return;
    }

    button.disabled = true;
    label.textContent = "جاري تسجيل الدخول...";

    try {
        await setPersistence(auth, browserLocalPersistence);
        await signInWithEmailAndPassword(auth, email, password);
        // التحويل يتم عبر onAuthStateChanged
    } catch (error) {
        console.error(error);
        message.textContent = ERRORS[error.code] || "حدث خطأ أثناء تسجيل الدخول. حاول مرة أخرى.";
        button.disabled = false;
        label.textContent = "تسجيل الدخول";
    }
});
}
