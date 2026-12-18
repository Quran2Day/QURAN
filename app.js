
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

function populateSurahSelect() {
    const surahNameSelect = document.getElementById('surahName');
    surahNames.forEach((name) => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        surahNameSelect.appendChild(option);
    });
}

function formatDateOnly(timestamp) {
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return '';
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function showKhatmMessage() {
    showAppConfirm(
        'بارك الله فيك لقد ختمت القرآن<br><span style="font-size:14px;color:#555">هل تريد نقل بياناتك إلى الأرشيف وبدء ختمة جديدة؟</span>',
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

    // التحقق من اكتمال السورة السابقة
    if (surahNumber > 1) {
        const prevSurah = surahNames[surahNumber - 2];
        if (!isSurahComplete(prevSurah)) {
            showAppConfirm(
                `هل أتممت آيات سورة ${prevSurah}؟`,
                () => addBookmark(surahName, ayahNumber),
                null,
                { yes: 'نعم', no: 'لا' }
            );
            return;
        }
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
                ${bookmark.surahName} <span class="ayah-tag">آية ${bookmark.ayah}</span><br>
                ${remainingSurah}
            </td>
            <td>
                ${bookmark.juz}<br>
                <span class="remaining">${getRemainingJuz(juzNumber)}</span>
            </td>
            <td class="timestamp">${formatTimestamp(bookmark.timestamp)}</td>
        `;

        const actionsTd = document.createElement('td');
        if (reviewItem) {
            actionsTd.textContent = '—';
        } else {
            const actions = document.createElement('div');
            actions.className = 'actions';
            actions.appendChild(makeButton('حذف', 'btn-del', () => deleteBookmark(index)));
            actions.appendChild(makeButton('تعديل', 'btn-edit', () => editBookmark(index)));
            actionsTd.appendChild(actions);
        }
        row.appendChild(actionsTd);

        tableBody.appendChild(row);
    });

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

    // تبديل خلية السورة إلى حقل اختيار + حقل رقم الآية
    surahTd.innerHTML = `
        <select class="edit-surah">${surahNames.map(n => `<option ${n === originalSurah ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <input type="number" class="edit-ayah" min="1" inputmode="numeric" placeholder="رقم الآية" value="${originalAyah}">
    `;

    const saveBtn = makeButton('حفظ', 'btn-save', () => {
        const newSurah = surahTd.querySelector('.edit-surah').value;
        const newAyah = parseInt(surahTd.querySelector('.edit-ayah').value);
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

        // عند تغيير السورة: التحقق من اكتمال السورة السابقة (دون احتساب السطر الجاري تعديله)
        if (newSurah !== originalSurah && surahNumber > 1) {
            const prevSurah = surahNames[surahNumber - 2];
            if (!isSurahComplete(prevSurah, index)) {
                showAppConfirm(
                    `هل أتممت آيات سورة ${prevSurah}؟`,
                    commit,
                    null,
                    { yes: 'نعم', no: 'لا' }
                );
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
    showView('archive');
    window.scrollTo(0, 0);
}

/* ===== التنقل بين قسم الجدول وقسم الأرشيف ===== */

function showView(name) {
    document.getElementById('mainView').style.display = name === 'main' ? 'block' : 'none';
    document.getElementById('archiveView').style.display = name === 'archive' ? 'block' : 'none';
}

function updateArchiveStar() {
    const n = archive.length;
    document.getElementById('openArchiveBtn').innerHTML =
        'الأرشيف' + (n ? ` <span class="star">⭐</span>${n}` : '');
    document.getElementById('archiveTitle').innerHTML =
        `أرشيف الختمات <span class="star">⭐</span>${n}`;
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
            note.textContent = `⭐ الختمة رقم ${number} — قيد المراجعة في الجدول`;
            list.appendChild(note);
            return;
        }

        const details = document.createElement('details');
        details.className = 'archive-item';

        const summary = document.createElement('summary');
        summary.textContent = `⭐ الختمة رقم ${number} — ${formatDateOnly(item.finishedAt)} — عدد السور: ${item.entries.length}`;
        details.appendChild(summary);

        const table = document.createElement('table');
        table.innerHTML = `
            <thead><tr><th>السورة</th><th>الجزء</th><th>تاريخ القراءة</th></tr></thead>
            <tbody>${item.entries.map(b => `
                <tr>
                    <td>${b.surahName} <span class="ayah-tag">آية ${b.ayah}</span></td>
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
    populateSurahSelect();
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
