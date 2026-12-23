<div dir="rtl">

# 🎓 دانش‌یار | DaneshYar

![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)
![PWA](https://img.shields.io/badge/PWA-Offline--first-blue.svg)
![No build step](https://img.shields.io/badge/Build-none-orange.svg)
![Persian](https://img.shields.io/badge/Language-فارسی-purple.svg)

**آموزش رایگان علوم برای همه؛ بدون ثبت‌نام، بدون اینترنت، برای همیشه رایگان.**

دانش‌یار یک سکوی یادگیری فارسی و آفلاین برای دانش‌آموزان ایرانی (مدرسه و کنکور) است:
درس‌های کوتاه و ساخت‌یافته، آزمون چهارگزینه‌ای با پاسخ تشریحی، فلش‌کارت لایتنر،
برگه فرمول، جدول تناوبی تعاملی و ابزارهای علمی — همه در مرورگر، بدون سرور و بدون حساب کاربری.
یک بار بازش کن، روی گوشی نصبش کن و بعد حتی بدون اینترنت درس بخوان.

## ✨ امکانات

- 🏠 **داشبورد**: XP، سطح، زنجیره مطالعه (Streak)، هدف روزانه، پیشرفت هر درس و چالش روزانه
- 📚 **درس‌ها**: ریاضی، فیزیک، شیمی، زیست‌شناسی و زمین‌شناسی؛ نکته کلیدی، فرمول و مثال حل‌شده
- 📝 **آزمون**: بانک سؤال چهارگزینه‌ای با توضیح؛ حالت تمرینی با بازخورد فوری و حالت آزمونی زمان‌دار با مرور اشتباه‌ها
- 🃏 **فلش‌کارت لایتنر**: مرور فاصله‌دار با جعبه‌های ۱ تا ۵، کارت شخصی و خروجی/ورودی JSON
- ∑ **برگه فرمول**: جست‌وجوپذیر، دسته‌بندی‌شده و قابل چاپ
- 🧰 **ابزارهای علمی**: حل معادله درجه دو با گام‌های Δ، جدول تناوبی تعاملی، جرم مولی، تبدیل واحد و ثابت‌های فیزیک
- 🍅 **تمرکز و برنامه**: تایمر پومودورو و برنامه مطالعه با تاریخ جلالی
- 🔎 **جست‌وجوی سراسری** در درس‌ها، فرمول‌ها و سؤال‌ها
- 🏅 **بازی‌وارسازی**: XP، سطح، نشان و زنجیره مطالعه
- 📲 **PWA آفلاین**: نصب روی گوشی و کامپیوتر؛ بعد از اولین بازدید بدون اینترنت کار می‌کند
- 🌙 **تم تیره و روشن**، واکنش‌گرا و موبایل‌محور
- 💾 **پشتیبان‌گیری**: خروجی/ورودی همه پیشرفت با JSON؛ داده‌ها فقط روی دستگاه خودت می‌مانند

## 🚀 اجرا

بدون هیچ نصب و ساخت‌وسازی:

```bash
git clone https://github.com/AhmadMuse12/daneshyar.git
cd daneshyar
python3 -m http.server 8000
# سپس http://localhost:8000 را باز کن
```

یا نسخه زنده روی GitHub Pages:
**https://ahmadmuse12.github.io/daneshyar/**

## 🧪 تست‌ها

```bash
node --test test.mjs
```

تست‌ها منطق خالص (حل معادله، جرم مولی، تبدیل واحد، لایتنر، تقویم جلالی) و سلامت داده‌ها
(تعداد و یکتایی درس‌ها، سؤال‌ها و کارت‌ها) را بررسی می‌کنند.

## 📸 تصویرها

> به‌زودی: تصویر داشبورد، آزمون و جدول تناوبی اینجا قرار می‌گیرد.
> مشارکت‌کننده‌ها می‌توانند اسکرین‌شات‌ها را در پوشه `docs/screenshots/` اضافه کنند.

## 🗺 نقشه راه

- [ ] درس‌های بیشتر برای هر پایه (دهم، یازدهم، دوازدهم)
- [ ] آزمون‌های کنکور سال‌های گذشته با زمان‌بندی واقعی
- [ ] حالت «دوئل» دونفره روی یک دستگاه
- [ ] نمودار پیشرفت هفتگی و ماهانه
- [ ] پشتیبانی از زبان‌های دیگر ایران (کردی، ترکی آذربایجانی، عربی)
- [ ] بسته آفلاین قابل دانلود برای مدارس بدون اینترنت

## 🤝 مشارکت

سؤال، درس یا فلش‌کارت جدید داری؟ راهنمای مشارکت را در [CONTRIBUTING.md](CONTRIBUTING.md) بخوان.
ساده‌ترین مشارکت: افزودن سؤال آزمون با پاسخ تشریحی به `js/data.js`.

## 📄 مجوز

MIT — آزاد برای استفاده، تغییر و انتشار؛ حتی در مدرسه‌ها و مؤسسه‌های آموزشی.

---

</div>

## English summary

**DaneshYar** is a free, offline-first Persian learning platform for Iranian
students (school + university entrance exam / Konkur). It ships structured
lessons in math, physics, chemistry, biology and geology, a multiple-choice
question bank with explanations (practice + timed exam modes), Leitner
flashcards, a searchable printable formula sheet, an interactive periodic
table, science tools (quadratic solver, molar mass, unit converter, physics
constants), a Pomodoro timer with a Jalali study planner, gamification
(XP, levels, badges, streaks) and full progress export/import — all in pure
HTML/CSS/JS with no build step, no sign-up and no server. Installable as a PWA
and fully usable offline after the first visit.
