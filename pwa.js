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
        // يختفي الزر فور النقر عليه
        hideInstallBtn();

        if (deferredPrompt) {
            const promptEvent = deferredPrompt;
            deferredPrompt = null;
            promptEvent.prompt();
            try { await promptEvent.userChoice; } catch (e) { /* تجاهل */ }
        } else if (isIOS()) {
            showAppModal('لتثبيت التطبيق على الآيفون: اضغط زر المشاركة (المربع والسهم) في متصفح Safari ثم اختر «إضافة إلى الشاشة الرئيسية».');
        }
    });

    // آيفون لا يدعم نافذة التثبيت التلقائية، فيظهر الزر مع شرح الخطوات
    if (isIOS() && !isStandalone()) showInstallBtn();
})();
