#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import os from 'os';

const args = process.argv.slice(2);
const command = args[0];
let file = args[1];

const importMap = {
    imports: {
        "firebase/app": "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js",
        "firebase/auth": "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js",
        "firebase/firestore": "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js",
        "joelang": "https://unpkg.com/joelang@latest/index.js"
    }
};

function findJoeFile() {
    try {
        const files = fs.readdirSync(process.cwd());
        const joeFiles = files.filter(f => f.endsWith('.joe'));
        return joeFiles.length > 0 ? joeFiles[0] : null;
    } catch { return null; }
}

function generateHTML(fullJoeCode, startPage) {
    const base64Code = Buffer.from(fullJoeCode, 'utf8').toString('base64');
    return `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>تطبيق جو - ${startPage}</title>
    <script type="importmap">${JSON.stringify(importMap)}</script>
    <style>
        body { margin: 0; background: #f4f7f6; font-family: sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
        #app { width: 100%; max-width: 430px; background: white; min-height: 700px; border-radius: 30px; box-shadow: 0 20px 60px rgba(0,0,0,0.15); overflow: hidden; position: relative; }
        .loader { display: flex; justify-content: center; align-items: center; height: 700px; color: #888; font-size: 14px; }
    </style>
</head>
<body>
    <div id="app"><div class="loader">جاري تشغيل محرك جو...</div></div>
    <script type="module">
        import { JoeLang } from "joelang";
        function b64DecodeUnicode(str) {
            return decodeURIComponent(atob(str).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
        }
        window.onload = async () => {
            try {
                const engine = new JoeLang();
                const rawCode = b64DecodeUnicode('${base64Code}');
                document.getElementById('app').innerHTML = '';
                engine.load(rawCode);
                
                // ذكاء اصطناعي بسيط: إذا لم تكن الصفحة موجودة، ابدأ بأول صفحة متاحة في المحرك
                engine.start('#app', '${startPage}');
            } catch (e) {
                document.getElementById('app').innerHTML = '<div style="padding:20px; color:red;">خطأ: ' + e.message + '</div>';
            }
        };
    </script>
</body>
</html>`;
}

if (!command) {
    console.log("استخدم: joe شغل أو joe ابني");
    process.exit(0);
}

if (!file) file = findJoeFile();

if (!file) {
    console.log("❌ لم يتم العثور على ملف .joe");
    process.exit(1);
}

const joeCode = fs.readFileSync(path.resolve(process.cwd(), file), 'utf-8');

// استخراج أسماء الصفحات
const pageMatches = [...joeCode.matchAll(/صفحة:\s*([^\n\r]+)/g)];
const foundPages = pageMatches.map(m => m[1].trim());

// تحديد الصفحة الأولى المتاحة لتكون "الافتراضية"
const defaultPage = foundPages.length > 0 ? foundPages[0] : "الرئيسية";

if (command === 'شغل' || command === 'run') {
    const html = generateHTML(joeCode, defaultPage);
    const tempPath = path.join(os.tmpdir(), `joe_live.html`);
    fs.writeFileSync(tempPath, html);
    
    console.log(`🚀 تشغيل ${file} (بداية من صفحة: ${defaultPage})`);
    const openCmd = process.platform === 'win32' ? 'start' : 'open';
    exec(`${openCmd} ${tempPath}`);

} else if (command === 'ابني' || command === 'build') {
    const distDir = path.join(process.cwd(), 'dist');
    if (!fs.existsSync(distDir)) fs.mkdirSync(distDir);

    if (foundPages.length === 0) {
        // إذا كان ملف واحد بدون كلمة "صفحة:"
        fs.writeFileSync(path.join(distDir, 'index.html'), generateHTML(joeCode, 'الرئيسية'));
    } else {
        foundPages.forEach((name, index) => {
            // أول صفحة يجدها الكود ستكون دائماً index.html مهما كان اسمها
            const fileName = (index === 0) ? 'index.html' : `${name}.html`;
            const html = generateHTML(joeCode, name);
            fs.writeFileSync(path.join(distDir, fileName), html);
            console.log(`📄 تم توليد: ${fileName} (${name})`);
        });
    }
    console.log(`✨ اكتمل البناء بنجاح!`);
}