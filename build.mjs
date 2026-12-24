// يجمّع src/ في ملف واحد مصغّر: js/app.js (Firebase مُشجَّر + كل الصفحات)
import { build, context } from "esbuild";
import { rmSync } from "node:fs";

rmSync("js", { recursive: true, force: true });   // حذف حزم قديمة (أسماء الأجزاء مُجزَّأة بالمحتوى)

const options = {
    entryPoints: { app: "src/main.js" },
    outdir: "js",
    splitting: true,                 // مكتبات Excel / PDF تُحمَّل عند أول تصدير فقط
    chunkNames: "c-[hash]",
    external: ["canvg", "dompurify"],  // اختيارية في jsPDF ولا نستخدمها
    bundle: true,
    format: "esm",
    target: "es2020",
    minify: true,
    legalComments: "none",
    logLevel: "info"
};

if (process.argv.includes("--watch")) {
    const ctx = await context(options);
    await ctx.watch();
} else {
    await build(options);
}
