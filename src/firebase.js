import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
    initializeFirestore,
    getFirestore,
    persistentLocalCache,
    persistentMultipleTabManager
} from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyDQEucE0sNO1BrN7QNdq_q-JK2U5JB8MHE",
    authDomain: "isp-assets-manager.firebaseapp.com",
    projectId: "isp-assets-manager",
    storageBucket: "isp-assets-manager.firebasestorage.app",
    messagingSenderId: "439934314903",
    appId: "1:439934314903:web:3553911a573b8f19c17cd2"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

/* تخزين محلي دائم (IndexedDB): الزيارة الثانية تعرض البيانات فوراً من الجهاز
   ثم تتزامن مع الخادم في الخلفية. */
let db;
try {
    db = initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    });
} catch (error) {
    db = getFirestore(app);
}

export { app, auth, db };
