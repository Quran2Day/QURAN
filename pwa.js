/* تثبيت التطبيق على الهاتف (PWA) */

(function () {
    const installBtn = document.getElementById('installBtn');
    let deferredPrompt = null;

    const isStandalone = () =>
        window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

    const isIOS = () =>
        /iphone|ipad|ipod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    function showInstallBtn() {
        if (!isStandalone()) installBtn.style.display = 'block';
    }

    function hideInstallBtn() {
        installBtn.style.display = 'none';
    }

    // تسجيل عامل الخدمة (يعمل فقط عند التشغيل عبر http/https مثل GitHub Pages)
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js').catch(() => {});
        });
    }

    // المتصفح أعلن أن التطبيق قابل للتثبيت (Chrome / Edge / Samsung Internet على أندرويد)
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        showInstallBtn();
    });

    // اكتمل التثبيت
    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        hideInstallBtn();
    });

    installBtn.addEventListener('click', async () => {
        if (deferredPrompt) {
            const promptEvent = deferredPrompt;
            deferredPrompt = null;
            try {
                await promptEvent.prompt();
                const choice = await promptEvent.userChoice;
                if (choice && choice.outcome === 'accepted') {
                    hideInstallBtn();
                } else {
                    hideInstallBtn();
                    showAppModal('لم يتم اختيار التثبيت. أعد تحميل الصفحة إذا أردت المحاولة مرة أخرى.');
                }
            } catch (e) {
                showAppModal('تعذر فتح نافذة التثبيت. أعد تحميل الصفحة وتأكد من استخدام متصفح يدعم تثبيت تطبيقات الويب.');
            }
        } else if (isIOS()) {
            showAppModal('على الآيفون: افتح التطبيق في Safari، واضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية». سيعمل كتطبيق ويب مستقل، لكنه ليس تطبيقًا أصليًا من App Store أو ملف APK.');
        } else {
            showAppModal('لم يعلن هذا المتصفح أن الموقع قابل للتثبيت كتطبيق. افتح رابط GitHub Pages عبر HTTPS في Chrome أو Edge، وتأكد من تحديث ملفات التطبيق وأيقوناته.');
        }
    });

    // آيفون لا يدعم نافذة التثبيت التلقائية، فيظهر الزر مع شرح الخطوات
    if (isIOS() && !isStandalone()) showInstallBtn();
})();
