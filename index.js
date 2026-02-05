/**
 * JoeLang - المحرك الرسمي للغة البرمجة العربية
 * الإصدار: 1.0.0 (Stable)
 * الوصف: محرك مفسر يدعم بناء تطبيقات ويب سحابية باستخدام أوامر عربية
 */

import { initializeApp } from "firebase/app";
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged 
} from "firebase/auth";
import { 
    getFirestore, 
    doc, 
    setDoc, 
    getDoc, 
    serverTimestamp 
} from "firebase/firestore";

// إعدادات Firebase الخاصة بمشروعك (مدمجة داخل المحرك)
const DEFAULT_CONFIG = {
  apiKey: "AIzaSyDk5XDcDnBrhNo2TR4ZNF4_c5i8FKhlJQc",
  authDomain: "commerce-flow-e8860.firebaseapp.com",
  projectId: "commerce-flow-e8860",
  storageBucket: "commerce-flow-e8860.firebasestorage.app",
  messagingSenderId: "946951336268",
  appId: "1:946951336268:web:cd7d998d244f5c5af49fe9",
  measurementId: "G-HERFKDJ960"
};

export class JoeLang {
    constructor(customConfig = null) {
        // تهيئة Firebase
        this.app = initializeApp(customConfig || DEFAULT_CONFIG);
        this.auth = getAuth(this.app);
        this.db = getFirestore(this.app);
        
        // متغيرات النظام
        this.pages = new Map();
        this.currentUser = null;
        this.container = null;
        
        // الاستماع لحالة المستخدم
        onAuthStateChanged(this.auth, (user) => {
            this.currentUser = user;
            console.log(user ? `JoeLang: المستخدم متصل (${user.email})` : "JoeLang: لا يوجد مستخدم متصل");
        });
    }

    /**
     * تحميل كود JoeLang إلى المحرك
     * @param {string} code - الكود المكتوب بـ JoeLang
     */
    load(code) {
        const lines = code.split('\n');
        let currentPageName = null;
        let pageElements = [];
        let theme = "#4f46e5"; // اللون الافتراضي
        let nextRedirect = "";

        lines.forEach(line => {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('//')) return;

            const [cmd, ...valParts] = trimmed.split(':');
            const command = cmd.trim();
            const value = valParts.join(':').trim();

            if (command === 'صفحة') {
                // حفظ الصفحة السابقة قبل البدء بجديدة
                if (currentPageName) {
                    this.pages.set(currentPageName, { elements: pageElements, theme, next: nextRedirect });
                }
                currentPageName = value;
                pageElements = [];
                nextRedirect = ""; // تصفير التوجيه
            } else if (command === 'ثيم') {
                theme = value;
            } else if (command === 'بعد_الدخول') {
                nextRedirect = value;
            } else {
                pageElements.push({ command, value });
            }
        });

        // حفظ آخر صفحة
        if (currentPageName) {
            this.pages.set(currentPageName, { elements: pageElements, theme, next: nextRedirect });
        }
    }

    /**
     * بدء تشغيل التطبيق في المتصفح
     * @param {string} containerId - معرف الـ DIV الذي سيظهر فيه التطبيق
     * @param {string} startPage - اسم الصفحة الأولى
     */
    start(containerId, startPage = 'الرئيسية') {
        this.container = document.querySelector(containerId);
        if (!this.container) return console.error("JoeLang Error: Container not found!");
        this.render(startPage);
    }

    /**
     * محرك الرسم (Rendering Engine)
     * يحول الأوامر إلى عناصر DOM حقيقية
     */
    async render(pageName) {
        const page = this.pages.get(pageName);
        if (!page) return this.container.innerHTML = `<div style="padding:20px; color:red;">خطأ: الصفحة [${pageName}] غير موجودة</div>`;

        this.container.innerHTML = ''; // تنظيف الشاشة
        const wrapper = document.createElement('div');
        wrapper.className = 'joe-screen';
        // تنسيقات CSS أساسية لضمان المظهر الجيد
        wrapper.style.cssText = `
            font-family: sans-serif; 
            direction: rtl; 
            padding: 20px; 
            max-width: 500px; 
            margin: 0 auto;
            color: #333;
        `;

        const inputState = {}; // تخزين مدخلات المستخدم مؤقتاً

        // بناء العناصر
        for (const item of page.elements) {
            const el = this._createElement(item, page.theme, inputState, page.next);
            if (el) wrapper.appendChild(el);
        }

        this.container.appendChild(wrapper);
    }

    // مصنع العناصر (Element Factory)
    _createElement({ command, value }, theme, state, nextRedirect) {
        let el = null;

        switch (command) {
            case 'عنوان':
                el = document.createElement('h1');
                el.innerText = value;
                el.style.cssText = `color: ${theme}; font-size: 24px; font-weight: bold; margin-bottom: 10px;`;
                break;

            case 'نص':
                el = document.createElement('p');
                el.innerText = value;
                el.style.cssText = "color: #666; line-height: 1.6; margin-bottom: 15px;";
                break;

            case 'صورة':
                el = document.createElement('img');
                el.src = value;
                el.style.cssText = "width: 100%; border-radius: 15px; margin-bottom: 15px; box-shadow: 0 4px 10px rgba(0,0,0,0.1);";
                el.onerror = () => el.style.display = 'none';
                break;

            case 'فيديو':
                el = document.createElement('video');
                el.src = value;
                el.controls = true;
                el.style.cssText = "width: 100%; border-radius: 15px; margin-bottom: 15px;";
                break;
            
            case 'صوت':
                el = document.createElement('audio');
                el.src = value;
                el.controls = true;
                el.style.cssText = "width: 100%; margin-bottom: 15px;";
                break;

            case 'مدخل':
            case 'مدخل_سري':
                el = document.createElement('input');
                el.placeholder = value;
                el.type = command === 'مدخل_سري' ? 'password' : 'text';
                el.style.cssText = "width: 100%; padding: 12px; margin-bottom: 10px; border: 1px solid #ddd; border-radius: 8px; box-sizing: border-box;";
                el.oninput = (e) => state[value] = e.target.value; // حفظ القيمة في State
                break;

            case 'انتقل':
                el = this._createBtn(value, theme, () => this.render(value));
                break;

            case 'زر_دخول':
                el = this._createBtn(value, "#333", async () => {
                    try {
                        // البحث عن المدخلات في الـ State
                        const email = Object.values(state).find(v => v.includes('@'));
                        const pass = Object.values(state).find(v => v.length >= 6); 
                        if(!email || !pass) return alert("يرجى ملء البيانات");

                        await signInWithEmailAndPassword(this.auth, email, pass);
                        if (nextRedirect) this.render(nextRedirect);
                        else alert("تم تسجيل الدخول!");
                    } catch (e) { alert("خطأ: " + e.message); }
                });
                break;

            case 'زر_حساب_جديد':
                el = this._createBtn(value, theme, async () => {
                    try {
                        const email = Object.values(state).find(v => v.includes('@'));
                        const pass = Object.values(state).find(v => v.length >= 6);
                        
                        const res = await createUserWithEmailAndPassword(this.auth, email, pass);
                        // حفظ المستخدم في Firestore
                        await setDoc(doc(this.db, "users", res.user.uid), {
                            email: email,
                            createdAt: serverTimestamp(),
                            uid: res.user.uid
                        });

                        if (nextRedirect) this.render(nextRedirect);
                        else alert("تم إنشاء الحساب وحفظه!");
                    } catch (e) { alert("خطأ: " + e.message); }
                });
                break;

            case 'خروج':
                el = this._createBtn(value, "#ef4444", async () => {
                    await signOut(this.auth);
                    this.render('الرئيسية');
                });
                break;
        }
        return el;
    }

    // دالة مساعدة لإنشاء الأزرار
    _createBtn(text, bg, action) {
        const btn = document.createElement('button');
        btn.innerText = text;
        btn.onclick = action;
        btn.style.cssText = `width: 100%; padding: 14px; background: ${bg}; color: white; border: none; border-radius: 10px; font-weight: bold; cursor: pointer; margin-bottom: 10px;`;
        return btn;
    }
}

export default JoeLang;