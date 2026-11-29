# فاز ۰ — گزارش سنجش مدل Brain Project (2026-11-29)

**مدل:** itayinbarr/brainproject — `brain-atlas/models/brain.glb` + `manifest.json`
**لایسنس:** مدل CC BY-SA 4.0 (Z-Anatomy / BodyParts3D)، کد Apache 2.0 — تأییدشده توسط علیرضا 2026-11-29

## اعداد اندازه‌گیری‌شده (دانلود واقعی)
- حجم GLB: **4,650,816 bytes (~4.4 MB)** — Draco-compressed (`KHR_draco_mesh_compression` required)
- حجم manifest: 232,455 bytes
- **437 mesh / 437 node / 563 primitive / 13 material** — هر ساختار mesh جدا با نام TA2
- دسته‌ها (12): cortex 128، cranial_nerves 44، brainstem 30، tracts 54، diencephalon 41، arteries 48، white_matter 9، veins_sinuses 17، cerebellum 33، deep_grey 23، ventricles 7، meninges_dura 3
- طرف: left 202، right 201، median 34 — ساختارهای core: 271

## نتیجه
مدل برای فاز ۱ کاملاً مناسب است: حجم در سقف بودجه موبایل (۲–۴MB هدف؛ 4.4MB با Draco قابل قبول، در صورت نیاز Meshopt/simplify در فاز ۱)، سگمنت‌بندی جراحی کامل از روز اول (لوب‌ها، عمقی، عروق، اعصاب، بطن‌ها، تراکت‌ها). فایل‌ها در `~/workspace/brain-3d/models/` ذخیره شدند.

## قدم بعد
ساخت ویوئر فاز ۱ (Vite + Three.js: GLTFLoader+DRACO، OrbitControls، Raycaster picking، CSS2D labels، clipping سه‌محوره، پنل لایه‌ها) و دیپلوی روی سرور جدید علیرضا (منتظر اطلاعات سرور).
