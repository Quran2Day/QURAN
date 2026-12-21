
function loadList(key) {
    try {
        const v = JSON.parse(localStorage.getItem(key));
        return Array.isArray(v) ? v : [];
    } catch (e) {
        return [];
    }
}

let bookmarks = loadList('bookmarks');
let archive = loadList('quranArchive');

// سور أجاب المستخدم بـ«نعم» أنه أتم آياتها، فلا تُذكر في التنبيه مرة أخرى (تُصفَّر مع كل ختمة جديدة)
let acknowledged = loadList('quranAcknowledged');

function persistAcknowledged() {
    localStorage.setItem('quranAcknowledged', JSON.stringify(acknowledged));
}

function resetAcknowledged() {
    acknowledged = [];
    localStorage.removeItem('quranAcknowledged');
}

// معرّف الختمة المسترجعة للمراجعة (إن وُجدت) — للقراءة فقط
let reviewId = Number(localStorage.getItem('quranReview')) || null;
if (reviewId && !archive.some(a => a.id === reviewId)) {
    reviewId = null;
    localStorage.removeItem('quranReview');
}

function getReviewItem() {
    return reviewId ? archive.find(a => a.id === reviewId) || null : null;
}

function persistBookmarks() {
    if (bookmarks.length) {
        localStorage.setItem('bookmarks', JSON.stringify(bookmarks));
    } else {
        localStorage.removeItem('bookmarks');
    }
}

function persistArchive() {
    localStorage.setItem('quranArchive', JSON.stringify(archive));
}

// آخر آية في المصحف: سورة الناس (114) الآية 6
function isKhatmEntry(b) {
    const n = surahNames.indexOf(b.surahName) + 1;
    return n === 114 && Number(b.ayah) === surahAyahCounts[113];
}

// هل السورة مكتملة في الجدول؟ (يوجد سطر لها برقم آخر آية فيها)
function isSurahComplete(surahName, ignoreIndex) {
    const n = surahNames.indexOf(surahName) + 1;
    if (!n) return false;
    const total = surahAyahCounts[n - 1];
    return bookmarks.some((b, i) => i !== ignoreIndex && b.surahName === surahName && Number(b.ayah) >= total);
}

function hasKhatm() {
    return bookmarks.some(isKhatmEntry);
}

function validateAyahInput(ayah, surahName) {
    const surahNumber = surahNames.indexOf(surahName) + 1;
    const maxAyah = surahAyahCounts[surahNumber - 1];

    if (!ayah || isNaN(ayah) || parseInt(ayah) <= 0) {
        showAppModal("يرجى إدخال رقم آية صحيح وموجب.");
        return false;
    }

    if (parseInt(ayah) > maxAyah) {
        showAppModal(`رقم الآية يجب أن يكون بين 1 و ${maxAyah} لسورة ${surahName}`);
        return false;
    }

    return true;
}

function formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) {
        return "تاريخ غير صالح";
    }
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'م' : 'ص';
    const formattedHours = hours % 12 || 12;
    return `${day}/${month}/${year} <span class="time">الساعه:${formattedHours}:${minutes < 10 ? '0' + minutes : minutes} ${ampm}</span>`;
}

// عرض رقم الآية مع علامة الوقف القرآنية ۝، مستخدمًا الأرقام العربية داخل العلامة.
function formatAyahMarker(ayah) {
    const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
    const number = String(ayah).replace(/[0-9]/g, digit => arabicDigits[Number(digit)]);
    return `آية۝${number}`;
}

function getJuzNumber(surahNumber, ayahNumber) {
    for (let i = 0; i < juzRanges.length; i++) {
        const range = juzRanges[i];
        if (
            (surahNumber > range.startSurah || (surahNumber === range.startSurah && ayahNumber >= range.startAyah)) &&
            (surahNumber < range.endSurah || (surahNumber === range.endSurah && ayahNumber <= range.endAyah))
        ) {
            return `الجزء (${i + 1})`;
        }
    }
    return "الجزء (1)";
}

function getRemainingJuz(currentJuz) {
    const totalJuz = 30;
    const remaining = totalJuz - currentJuz;
    return `الأجزاء المتبقية: ${remaining}`;
}

function getRemainingSurah(currentSurah) {
    const totalSurah = 114;
    const remaining = totalSurah - currentSurah;
    return `السور المتبقية: ${remaining}`;
}

/* ===== منتقي السور (اسم السورة + عدد آياتها باللون الأزرق) ===== */

function closeAllPickers(except) {
    document.querySelectorAll('.surah-picker.open').forEach(p => {
        if (p !== except) p.classList.remove('open');
    });
}

// توحيد النص العربي للبحث (تجاهل التشكيل والهمزات والتاء المربوطة ...)
function normalizeArabic(t) {
    return String(t)
        .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي')
        .replace(/ؤ/g, 'و')
        .replace(/ئ/g, 'ي')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

// يحوّل العنصر wrap إلى قائمة اختيار قابلة للبحث بالكتابة؛ وتبقى قيمته متاحة عبر wrap.value
function setupSurahPicker(wrap, initial) {
    wrap.classList.add('surah-picker');
    wrap.innerHTML = '';

    const display = document.createElement('div');
    display.className = 'sp-display';
    display.tabIndex = 0;
    display.setAttribute('role', 'combobox');

    const label = document.createElement('span');
    label.className = 'sp-label';

    const search = document.createElement('input');
    search.type = 'text';
    search.className = 'sp-input';
    search.placeholder = 'اكتب للبحث';
    search.setAttribute('autocomplete', 'off');
    search.setAttribute('autocapitalize', 'off');
    search.setAttribute('spellcheck', 'false');

    display.appendChild(label);
    display.appendChild(search);

    const panel = document.createElement('div');
    panel.className = 'sp-panel';
    panel.setAttribute('role', 'listbox');

    const empty = document.createElement('div');
    empty.className = 'sp-empty';
    empty.textContent = 'لا توجد سورة بهذا الاسم';
    empty.style.display = 'none';

    let value = '';
    let activeItem = null;

    function labelHTML(name) {
        const n = surahNames.indexOf(name) + 1;
        return `<span class="sp-name">${name}</span> <span class="sp-count">${surahAyahCounts[n - 1]}</span>`;
    }

    function setValue(v) {
        value = surahNames.includes(v) ? v : '';
        label.innerHTML = value
            ? labelHTML(value)
            : '<span class="sp-placeholder">اختر السورة</span>';
        panel.querySelectorAll('.sp-item').forEach(it => {
            it.classList.toggle('selected', it.dataset.name === value);
        });
    }

    const items = surahNames.map(name => {
        const item = document.createElement('div');
        item.className = 'sp-item';
        item.dataset.name = name;
        item.dataset.norm = normalizeArabic(name);
        item.setAttribute('role', 'option');
        item.innerHTML = labelHTML(name);
        item.addEventListener('click', (e) => {
            e.stopPropagation();
            choose(name);
        });
        panel.appendChild(item);
        return item;
    });
    panel.appendChild(empty);

    function visibleItems() {
        return items.filter(it => it.style.display !== 'none');
    }

    function setActive(item) {
        if (activeItem) activeItem.classList.remove('active');
        activeItem = item || null;
        if (activeItem) {
            activeItem.classList.add('active');
            const top = activeItem.offsetTop;
            if (top < panel.scrollTop) panel.scrollTop = top;
            else if (top + activeItem.offsetHeight > panel.scrollTop + panel.clientHeight) {
                panel.scrollTop = top + activeItem.offsetHeight - panel.clientHeight;
            }
        }
    }

    function applyFilter() {
        const q = normalizeArabic(search.value);
        items.forEach(it => {
            it.style.display = (!q || it.dataset.norm.includes(q)) ? '' : 'none';
        });
        const vis = visibleItems();
        empty.style.display = vis.length ? 'none' : 'block';
        setActive(q ? vis[0] : null);
    }

    function choose(name) {
        setValue(name);
        close();
    }

    function open() {
        closeAllPickers(wrap);
        wrap.classList.add('open');
        search.value = '';
        applyFilter();
        const sel = panel.querySelector('.sp-item.selected');
        panel.scrollTop = sel ? sel.offsetTop - panel.clientHeight / 2 : 0;
        search.focus();
    }

    function close() {
        wrap.classList.remove('open');
        search.value = '';
        search.blur();
    }

    display.addEventListener('click', (e) => {
        e.stopPropagation();
        // النقر على الحقل يفتح القائمة، والنقر عليه مرة أخرى يطويها.
        if (!wrap.classList.contains('open')) open();
        else close();
    });

    display.addEventListener('keydown', (e) => {
        const isOpen = wrap.classList.contains('open');
        if (e.key === 'Escape') { close(); return; }
        if (!isOpen) {
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); open(); }
            return;
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const vis = visibleItems();
            if (!vis.length) return;
            let idx = vis.indexOf(activeItem);
            idx = e.key === 'ArrowDown' ? Math.min(idx + 1, vis.length - 1) : Math.max(idx - 1, 0);
            setActive(vis[idx < 0 ? 0 : idx]);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const target = activeItem || visibleItems()[0];
            if (target) choose(target.dataset.name);
        }
    });

    search.addEventListener('input', applyFilter);

    wrap.appendChild(display);
    wrap.appendChild(panel);

    Object.defineProperty(wrap, 'value', {
        get: () => value,
        set: (v) => setValue(v),
        configurable: true
    });

    setValue(initial);
}

document.addEventListener('click', () => closeAllPickers());

/* ===== السور السابقة غير المكتملة ===== */

// أسماء كل السور التي قبل السورة المحددة وغير مكتملة الآيات (بترتيب المصحف)
function getIncompletePrevSurahs(surahNumber, ignoreIndex) {
    const names = [];
    for (let i = 0; i < surahNumber - 1; i++) {
        if (!acknowledged.includes(surahNames[i]) && !isSurahComplete(surahNames[i], ignoreIndex)) names.push(surahNames[i]);
    }
    return names;
}

function confirmPrevSurahs(names, onYes) {
    const message = names.length === 1
        ? `هل أتممت آيات سورة ${names[0]}؟`
        : `هل أتممت آيات السور السابقة وهي: ${names.join('، ')}؟`;
    showAppConfirm(message, () => {
        names.forEach(n => { if (!acknowledged.includes(n)) acknowledged.push(n); });
        persistAcknowledged();
        onYes();
    }, null, { yes: 'نعم', no: 'لا' });
}

function formatDateOnly(timestamp) {
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return '';
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function showKhatmMessage() {
    showAppConfirm(
        'بارك الله فيك لقد ختمت القرآن<br><span style="font-size:17px">هل تريد نقل بياناتك إلى الأرشيف وبدء ختمة جديدة؟</span>',
        archiveCurrent,
        null,
        { yes: 'نقل إلى الأرشيف', no: 'لاحقًا' }
    );
}

function addBookmark(surahName, ayahNumber) {
    const surahNumber = surahNames.indexOf(surahName) + 1;
    bookmarks.unshift({
        surahName,
        juz: getJuzNumber(surahNumber, ayahNumber),
        ayah: ayahNumber,
        timestamp: new Date().toISOString()
    });
    persistBookmarks();
    displayBookmarks();

    document.getElementById('surahName').value = '';
    document.getElementById('ayah').value = '';

    if (isKhatmEntry(bookmarks[0])) {
        showKhatmMessage();
    }
}

function saveAyah() {
    if (reviewId) {
        showAppModal('أنت في وضع مراجعة ختمة. أرجعها إلى الأرشيف أولاً لتتمكن من إضافة آيات جديدة.');
        return;
    }

    const surahName = document.getElementById('surahName').value;
    const ayah = document.getElementById('ayah').value;

    if (!surahName || !ayah) {
        showAppModal('الرجاء إدخال اسم السورة ورقم الآية');
        return;
    }

    if (!validateAyahInput(ayah, surahName)) {
        return;
    }

    const surahNumber = surahNames.indexOf(surahName) + 1;
    const ayahNumber = parseInt(ayah);

    // التحقق من التكرار
    const exists = bookmarks.some(b => b.surahName === surahName && Number(b.ayah) === ayahNumber);
    if (exists) {
        showAppModal('هذه الآية محفوظة مسبقًا');
        return;
    }

    const savedAyahs = bookmarks
        .filter(b => b.surahName === surahName)
        .map(b => Number(b.ayah));

    // سورة محفوظة سابقًا: لا يُحفظ رقم آية أصغر من المحفوظ إلا بعد التأكيد
    if (savedAyahs.length) {
        const maxSaved = Math.max(...savedAyahs);
        if (ayahNumber < maxSaved) {
            showAppConfirm(
                `لقد أنتهيت من هذه الآية. هل تريد إعادة القراءة؟<br><span style="font-size:17px">سورة ${surahName} محفوظة حتى الآية ${maxSaved}</span>`,
                () => addBookmark(surahName, ayahNumber),
                null,
                { yes: 'نعم', no: 'لا' }
            );
        } else {
            addBookmark(surahName, ayahNumber);
        }
        return;
    }

    // أول حفظ لهذه السورة: التحقق من اكتمال السور السابقة (مرة واحدة فقط لكل سورة)
    const incomplete = getIncompletePrevSurahs(surahNumber);
    if (incomplete.length) {
        confirmPrevSurahs(incomplete, () => addBookmark(surahName, ayahNumber));
        return;
    }

    addBookmark(surahName, ayahNumber);
}

function makeButton(text, cls, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = text;
    btn.className = 'act-btn ' + cls;
    btn.onclick = onClick;
    return btn;
}

function displayBookmarks() {
    const tableBody = document.querySelector('#bookmarksTable tbody');
    tableBody.innerHTML = '';

    const reviewItem = getReviewItem();
    const list = reviewItem ? reviewItem.entries : bookmarks;

    list.forEach((bookmark, index) => {
        const surahNumber = surahNames.indexOf(bookmark.surahName) + 1;
        const juzNumber = parseInt((bookmark.juz || '').match(/\d+/)?.[0] || 1);

        const remainingSurah = (surahNumber === 114 && isKhatmEntry(bookmark))
            ? '<span class="khatm">لقد ختمت القرآن</span>'
            : `<span class="remaining">${getRemainingSurah(surahNumber)}</span>`;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                ${bookmark.surahName} <span class="ayah-tag">${formatAyahMarker(bookmark.ayah)}</span><br>
                ${remainingSurah}
            </td>
            <td>
                ${bookmark.juz}<br>
                <span class="remaining">${getRemainingJuz(juzNumber)}</span>
            </td>
            <td class="timestamp">${formatTimestamp(bookmark.timestamp)}</td>
        `;

        if (!reviewItem) {
            const actions = document.createElement('div');
            actions.className = 'actions';
            actions.appendChild(makeButton('حذف', 'btn-del', () => deleteBookmark(index)));
            actions.appendChild(makeButton('تعديل', 'btn-edit', () => editBookmark(index)));
            const actionsTd = document.createElement('td');
            actionsTd.appendChild(actions);
            row.appendChild(actionsTd);
        }

        tableBody.appendChild(row);
    });

    // عمود الإجراءات لا يظهر أثناء مراجعة ختمة
    document.getElementById('actionsTh').style.display = reviewItem ? 'none' : '';

    // زر نقل الختمة إلى الأرشيف (لا يظهر أثناء المراجعة)
    document.getElementById('archiveBtn').style.display = (!reviewItem && hasKhatm()) ? 'inline-block' : 'none';
    displayReviewBanner();
}

function displayReviewBanner() {
    const banner = document.getElementById('reviewBanner');
    const reviewItem = getReviewItem();
    banner.innerHTML = '';
    if (!reviewItem) {
        banner.style.display = 'none';
        return;
    }
    const number = archive.indexOf(reviewItem) + 1;
    const text = document.createElement('div');
    text.textContent = `وضع المراجعة: الختمة رقم ${number} (للقراءة فقط)`;
    banner.appendChild(text);

    const actions = document.createElement('div');
    actions.className = 'actions';
    actions.appendChild(makeButton('إرجاع الختمة إلى الأرشيف', 'btn-edit', endReview));
    banner.appendChild(actions);
    banner.style.display = 'block';
}

function editBookmark(index) {
    const tr = document.querySelectorAll('#bookmarksTable tbody tr')[index];
    const surahTd = tr.cells[0];
    const originalSurah = bookmarks[index].surahName;
    const originalAyah = bookmarks[index].ayah;

    // تبديل خلية السورة إلى منتقي السور + حقل رقم الآية
    surahTd.innerHTML = '';
    const picker = document.createElement('div');
    picker.className = 'edit-surah';
    setupSurahPicker(picker, originalSurah);
    const ayahInput = document.createElement('input');
    ayahInput.type = 'number';
    ayahInput.className = 'edit-ayah';
    ayahInput.min = '1';
    ayahInput.setAttribute('inputmode', 'numeric');
    ayahInput.placeholder = 'رقم الآية';
    ayahInput.value = originalAyah;
    surahTd.appendChild(picker);
    surahTd.appendChild(ayahInput);

    const saveBtn = makeButton('حفظ', 'btn-save', () => {
        const newSurah = picker.value;
        const newAyah = parseInt(ayahInput.value);
        if (!validateAyahInput(newAyah, newSurah)) return;

        const duplicate = bookmarks.some((b, i) => i !== index && b.surahName === newSurah && Number(b.ayah) === newAyah);
        if (duplicate) {
            showAppModal('هذه الآية محفوظة مسبقًا');
            return;
        }

        const surahNumber = surahNames.indexOf(newSurah) + 1;

        const commit = () => {
            bookmarks[index] = {
                surahName: newSurah,
                juz: getJuzNumber(surahNumber, newAyah),
                ayah: newAyah,
                timestamp: bookmarks[index].timestamp
            };
            persistBookmarks();
            displayBookmarks();

            if (isKhatmEntry(bookmarks[index])) {
                showKhatmMessage();
            }
        };

        // عند الانتقال إلى سورة غير موجودة في الجدول: التحقق من اكتمال السور السابقة (دون احتساب السطر الجاري تعديله)
        const surahAlreadySaved = bookmarks.some((b, i) => i !== index && b.surahName === newSurah);
        if (newSurah !== originalSurah && !surahAlreadySaved) {
            const incomplete = getIncompletePrevSurahs(surahNumber, index);
            if (incomplete.length) {
                confirmPrevSurahs(incomplete, commit);
                return;
            }
        }

        commit();
    });

    const cancelBtn = makeButton('إلغاء', 'btn-cancel', () => displayBookmarks());

    const actions = document.createElement('div');
    actions.className = 'actions';
    actions.appendChild(saveBtn);
    actions.appendChild(cancelBtn);

    const actionsTd = tr.cells[3];
    actionsTd.innerHTML = '';
    actionsTd.appendChild(actions);
}

function deleteBookmark(index) {
    const bookmark = bookmarks[index];
    showAppConfirm(`هل أنت متأكد من حذف آية ${bookmark.ayah} من سورة ${bookmark.surahName}؟`, () => {
        bookmarks.splice(index, 1);
        persistBookmarks();
        displayBookmarks();
    });
}

function clearAllData() {
    if (reviewId) {
        showAppModal('أنت في وضع مراجعة ختمة. أرجعها إلى الأرشيف أولاً.');
        return;
    }
    if (!bookmarks.length) {
        showAppModal('لا توجد بيانات لمسحها');
        return;
    }
    showAppConfirm('هل أنت متأكد من مسح جميع البيانات؟ لا يمكن التراجع عن هذا الإجراء.', () => {
        bookmarks = [];
        resetAcknowledged();
        persistBookmarks();
        displayBookmarks();
    });
}

/* ===== الأرشيف ===== */

function archiveCurrent() {
    if (reviewId) return;
    if (!bookmarks.length) {
        showAppModal('لا توجد بيانات لأرشفتها');
        return;
    }
    const khatmEntry = bookmarks.find(isKhatmEntry);
    archive.push({
        id: Date.now(),
        archivedAt: new Date().toISOString(),
        finishedAt: khatmEntry ? khatmEntry.timestamp : new Date().toISOString(),
        entries: bookmarks.slice()
    });
    persistArchive();

    bookmarks = [];
    resetAcknowledged();
    persistBookmarks();
    displayBookmarks();
    displayArchive();
    showAppModal('تم نقل بيانات الختمة إلى الأرشيف، يمكنك البدء من جديد 🌙');
}

function deleteArchived(id) {
    showAppConfirm('هل أنت متأكد من حذف هذه الختمة من الأرشيف؟ لا يمكن التراجع عن هذا الإجراء.', () => {
        archive = archive.filter(a => a.id !== id);
        persistArchive();
        displayArchive();
    });
}

/* ===== مراجعة ختمة من الأرشيف ===== */

function startReview(id) {
    if (reviewId) {
        showAppModal('أنت تراجع ختمة الآن. أرجعها إلى الأرشيف أولاً.');
        return;
    }
    reviewId = id;
    localStorage.setItem('quranReview', String(id));
    showView('main');
    displayBookmarks();
    displayArchive();
    window.scrollTo(0, 0);
}

function endReview() {
    reviewId = null;
    localStorage.removeItem('quranReview');
    displayBookmarks();
    displayArchive();
    showView('main');
    window.scrollTo(0, 0);
}

/* ===== التنقل بين قسم الجدول وقسم الأرشيف ===== */

function showView(name) {
    document.getElementById('mainView').style.display = name === 'main' ? 'block' : 'none';
    document.getElementById('archiveView').style.display = name === 'archive' ? 'block' : 'none';
    document.getElementById('feedbackView').style.display = name === 'feedback' ? 'block' : 'none';
    document.getElementById('topBar').style.display = name === 'feedback' ? 'none' : 'flex';
}

// عدد النجوم = رقم الختمة (الختمة 1 نجمة، الختمة 2 نجمتان ...)
function stars(n) {
    return '⭐'.repeat(n);
}

function updateArchiveStar() {
    const n = archive.length;
    // لا تظهر أي نجمة إذا لم توجد ختمات في الأرشيف
    document.getElementById('openArchiveBtn').innerHTML =
        'الأرشيف' + (n ? ` <span class="star">⭐</span>${n}` : '');
    document.getElementById('archiveTitle').innerHTML =
        'أرشيف الختمات' + (n ? ` <span class="star-row">${stars(n)}</span>` : '');
}

function displayArchive() {
    updateArchiveStar();

    const list = document.getElementById('archiveList');
    list.innerHTML = '';

    if (!archive.length) {
        list.innerHTML = '<p class="archive-empty">لا توجد ختمات مؤرشفة بعد</p>';
        return;
    }

    // الأحدث أولاً، مع ترقيم الختمات حسب ترتيبها الزمني
    archive.map((item, i) => ({ item, number: i + 1 })).reverse().forEach(({ item, number }) => {
        if (item.id === reviewId) {
            const note = document.createElement('div');
            note.className = 'archive-item archive-reviewing';
            note.textContent = `${stars(number)} الختمة رقم ${number} — قيد المراجعة في الجدول`;
            list.appendChild(note);
            return;
        }

        const details = document.createElement('details');
        details.className = 'archive-item';

        const summary = document.createElement('summary');
        summary.textContent = `${stars(number)} الختمة رقم ${number} — ${formatDateOnly(item.finishedAt)} — عدد السور: ${item.entries.length}`;
        details.appendChild(summary);

        const table = document.createElement('table');
        table.innerHTML = `
            <thead><tr><th>السورة</th><th>الجزء</th><th>تاريخ القراءة</th></tr></thead>
            <tbody>${item.entries.map(b => `
                <tr>
                    <td>${b.surahName} <span class="ayah-tag">${formatAyahMarker(b.ayah)}</span></td>
                    <td>${b.juz}</td>
                    <td class="timestamp">${formatTimestamp(b.timestamp)}</td>
                </tr>`).join('')}
            </tbody>`;
        details.appendChild(table);

        const actions = document.createElement('div');
        actions.className = 'actions archive-actions';
        actions.appendChild(makeButton('استرجاع للمراجعة', 'btn-edit', () => startReview(item.id)));
        actions.appendChild(makeButton('حذف', 'btn-del', () => deleteArchived(item.id)));
        details.appendChild(actions);

        list.appendChild(details);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    setupSurahPicker(document.getElementById('surahName'), '');
    displayBookmarks();
    displayArchive();
    document.getElementById('clearBtn').addEventListener('click', clearAllData);
    document.getElementById('saveBtn').addEventListener('click', saveAyah);
    document.getElementById('openArchiveBtn').addEventListener('click', () => {
        showView('archive');
        window.scrollTo(0, 0);
    });
    document.getElementById('backBtn').addEventListener('click', () => showView('main'));
    document.getElementById('archiveBtn').addEventListener('click', () => {
        showAppConfirm(
            'سيتم نقل جميع بيانات الجدول الحالي إلى الأرشيف لتبدأ ختمة جديدة. هل تريد المتابعة؟',
            archiveCurrent,
            null,
            { yes: 'نقل إلى الأرشيف', no: 'إلغاء' }
        );
    });
    document.getElementById('ayah').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') saveAyah();
    });
});

/* ===== إرسال الملاحظات إلى البريد مباشرة (بدون فتح أي نافذة) ===== */

const FEEDBACK_EMAIL = 'alndirip@gmail.com';
const FEEDBACK_ENDPOINT = `https://formsubmit.co/ajax/${FEEDBACK_EMAIL}`;

// لا نعرض نصاً وارداً من خدمة خارجية داخل نافذة HTML إلا بعد تهريبه.
function escapeFeedbackHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
}

function getFeedbackFailureMessage(data, status) {
    const providerMessage = typeof data?.message === 'string' ? data.message.trim() : '';
    const lowerMessage = providerMessage.toLowerCase();

    if (/activat|confirm/.test(lowerMessage)) {
        return 'خدمة البريد تطلب تفعيل نموذج الإرسال أولاً. راجع صندوق الوارد والبريد غير المرغوب فيه لعنوان الاستقبال، وافتح رسالة FormSubmit واضغط رابط التفعيل. قد تُسلَّم الملاحظات بعد التفعيل.';
    }

    if (/web server|html file|referer|referrer|open this page/.test(lowerMessage)) {
        return 'خدمة البريد لم تتعرّف على رابط التطبيق. افتح التطبيق من موقع منشور عبر HTTPS، وليس كملف محلي، ثم جرّب مجددًا.';
    }

    const detail = providerMessage
        ? `<br><small>تفاصيل رد الخدمة: ${escapeFeedbackHtml(providerMessage.slice(0, 350))}</small>`
        : '';
    return `رفضت خدمة إرسال البريد الطلب${status ? ` (HTTP ${status})` : ''}. تحقق من تفعيل النموذج أو أعد المحاولة لاحقًا.${detail}`;
}

async function sendFeedback(note) {
    if (!/^https?:$/.test(window.location.protocol)) {
        return {
            ok: false,
            message: 'يجب فتح التطبيق من رابط موقع (HTTP/HTTPS) لإرسال الملاحظة، وليس من ملف محفوظ على الجهاز.'
        };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
        const pageUrl = `${window.location.origin}${window.location.pathname}`;
        const res = await fetch(FEEDBACK_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({
                _subject: 'ملاحظات على برنامج متابعة قراءة آيات القرآن الكريم',
                _template: 'table',
                _url: pageUrl,
                'الملاحظة': note,
                'التطبيق': 'برنامج متابعة قراءة آيات القرآن الكريم'
            }),
            signal: controller.signal
        });

        const responseText = await res.text();
        let data = {};
        try {
            data = responseText ? JSON.parse(responseText) : {};
        } catch (e) {
            // نحتفظ برمز HTTP أدناه كي لا نخفي سبب ردّ غير JSON.
        }

        if (res.ok && String(data.success).toLowerCase() === 'true') {
            return { ok: true };
        }

        return { ok: false, message: getFeedbackFailureMessage(data, res.status) };
    } catch (e) {
        if (e.name === 'AbortError') {
            return { ok: false, message: 'استغرق الاتصال بخدمة البريد أكثر من 20 ثانية. احتفظ بملاحظتك وحاول مرة أخرى.' };
        }
        return { ok: false, message: 'تعذّر الوصول إلى خدمة إرسال البريد نفسها. قد تكون الخدمة محجوبة أو متعطلة مؤقتًا؛ اتصال التطبيق بالإنترنت قد يظل يعمل.' };
    } finally {
        clearTimeout(timer);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const textarea = document.getElementById('feedbackText');
    const counter = document.getElementById('feedbackCount');
    const sendBtn = document.getElementById('sendFeedbackBtn');
    const sendLabel = document.getElementById('sendFeedbackLabel');
    const openFeedbackBtn = document.getElementById('openFeedbackBtn');
    const feedbackBackBtn = document.getElementById('feedbackBackBtn');
    let returnView = 'main';

    function openFeedback() {
        returnView = document.getElementById('archiveView').style.display === 'block' ? 'archive' : 'main';
        showView('feedback');
        window.scrollTo(0, 0);
    }

    // اربط زر فتح الملاحظات أولاً حتى لا يمنع نقص عنصر آخر في النموذج عمله.
    if (openFeedbackBtn) openFeedbackBtn.addEventListener('click', openFeedback);
    if (feedbackBackBtn) feedbackBackBtn.addEventListener('click', () => showView(returnView));

    if (textarea && counter) {
        textarea.addEventListener('input', () => {
            counter.textContent = `${textarea.value.length} / ${textarea.maxLength}`;
        });
    }

    if (sendBtn && textarea && counter && sendLabel) sendBtn.addEventListener('click', async () => {
        const note = textarea.value.trim();
        if (!note) {
            showAppModal('الرجاء كتابة ملاحظتك أولاً');
            return;
        }

        sendBtn.disabled = true;
        sendLabel.textContent = 'جارٍ الإرسال...';
        const result = await sendFeedback(note);
        sendBtn.disabled = false;
        sendLabel.textContent = 'إرسال الملاحظة';

        if (result.ok) {
            textarea.value = '';
            counter.textContent = `0 / ${textarea.maxLength}`;
            showAppModal('استلمت خدمة الإرسال ملاحظتك بنجاح، شكرًا لك 🌹. قد يتأخر ظهورها في صندوق الوارد حتى يزامن تطبيق البريد رسائله.', () => showView(returnView));
        } else {
            showAppModal(result.message);
        }
    });
});
