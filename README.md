# پرکننده هوشمند فرم | Smart Profile Autofill

افزونه کروم (Manifest V3): مشخصاتت رو **یک بار** توی افزونه ذخیره کن، بعد روی هر سایتی که فرم مشخصات خواست، با یک کلیک روی «فرم رو پر کن» فیلدها خودشون پر می‌شن.

A Chrome MV3 extension: save your profile once, then fill details forms on any site with one click. Plain JS/CSS/HTML, no build step.

## امکانات

- پروفایل کامل: نام، نام خانوادگی، نام کامل، ایمیل، موبایل، نام کاربری، شرکت، سمت، وب‌سایت، آدرس، شهر، استان، کد پستی، کشور، کد ملی و تاریخ تولد (اختیاری) + فیلدهای دلخواه با برچسب خودت (مثلاً «شماره دانشجویی»).
- تشخیص فیلد با اولویت: ویژگی `autocomplete` ← نوع فیلد (`email`/`tel`/`url`) ← نام/آیدی/placeholder/برچسب (label) / `aria-label`؛ هم فارسی هم انگلیسی (نام خانوادگی، کد ملی، کد پستی، موبایل…).
- پشتیبانی از `input` و `textarea` و `select` (مثلاً انتخاب کشور از لیست).
- با فرم‌های React/Vue هم کار می‌کنه (مقدار با setter نیتیو ست و رویدادهای `input`/`change` فرستاده می‌شن).
- فیلدی که از قبل پر شده دست نمی‌خوره، مگر اینکه تیک «بازنویسی» رو توی پاپ‌آپ بزنی.
- فیلدهای پرشده چند لحظه با کادر سبز مشخص می‌شن و تعدادشون توی پاپ‌آپ نشون داده می‌شه.

## نصب (حالت توسعه‌دهنده)

1. توی کروم برو به `chrome://extensions`
2. «Developer mode / حالت توسعه‌دهنده» رو روشن کن.
3. «Load unpacked / بارگذاری افزونه بازشده» رو بزن و پوشه همین پروژه رو انتخاب کن.
4. روی آیکن افزونه کلیک کن ← «ویرایش مشخصات من» ← اطلاعاتت رو ذخیره کن.
5. روی هر سایتی فرم دیدی، آیکن افزونه ← «فرم رو پر کن».

## حریم خصوصی و امنیت

- اطلاعات **فقط** در `chrome.storage.local` روی مرورگر خودت ذخیره می‌شه؛ هیچ سروری در کار نیست و چیزی ارسال نمی‌شه.
- افزونه عمداً **رمز عبور، کد تأیید پیامکی (OTP)، شماره کارت و کپچا رو پر نمی‌کنه** و اصلاً فیلد ذخیره رمز نداره.
- دسترسی‌ها حداقلی‌ان: `storage` (ذخیره پروفایل)، `activeTab` + `scripting` (فقط وقتی خودت دکمه رو می‌زنی، روی همون تب فعال کد اجرا می‌شه). به همین دلیل نیازی به `host_permissions` برای همه سایت‌ها (`<all_urls>`) نیست و افزونه روی هیچ سایتی خودکار اجرا نمی‌شه.
- کد ملی و تاریخ تولد اختیاری‌ان؛ اگه لازم نداری خالی بذارشون. با دکمه «پاک کردن همه» توی صفحه تنظیمات می‌تونی همه‌چیز رو حذف کنی.

## محدودیت‌ها

- فرم‌هایی که داخل iframe با دامنه دیگه‌ان یا فیلدهای سفارشی غیراستاندارد (div قابل ویرایش) ممکنه شناسایی نشن.
- تشخیص بر اساس برچسب/نام فیلده؛ سایتی که برچسب مبهم گذاشته باشه ممکنه فیلدی رو اشتباه یا اصلاً پر نکنه — قبل از ارسال فرم، یه نگاه به مقادیر بنداز.
- روی صفحات داخلی کروم (`chrome://`) و فروشگاه افزونه‌ها کار نمی‌کنه (محدودیت خود کروم).

## توسعه و تست

```sh
node --test tests/mapping.test.js   # تست منطق تشخیص فیلد
node --check src/mapping.js         # بررسی سینتکس
```

منطق تشخیص فیلد در `src/mapping.js` خالص و بدون DOM ـه تا با Node تست بشه؛ `src/content.js` فقط موقع کلیک کاربر به تب فعال تزریق می‌شه.

## English summary

Save your details once in the options page; on any site, click **Fill the form** and matching fields (English or Persian labels) are filled, including `<select>` options, with proper `input`/`change` events for React/Vue forms. Data lives only in `chrome.storage.local`; password/OTP/card/captcha fields are never filled. Permissions are minimal (`storage`, `activeTab`, `scripting`) — no `<all_urls>` host access, nothing runs until you click. Install via `chrome://extensions` → Developer mode → Load unpacked.

> نکته: اگر ریپو را کلون کرده‌اید و پوشه `icons/` خالی است، قبل از بارگذاری افزونه اجرا کنید: `pip install pillow && python tools/generate_icons.py`
