/* نوافذ الرسائل بنمط ويندوز XP */

const APP_DIALOG_TITLE = 'برنامج متابعة قراءة آيات القرآن الكريم';

function ensureDialogStyles() {
    if (document.getElementById('xpDialogStyles')) return;
    const style = document.createElement('style');
    style.id = 'xpDialogStyles';
    style.textContent = `
        .xp-overlay {
            position: fixed; inset: 0; z-index: 9999;
            background: rgba(0, 0, 0, .45);
            display: flex; align-items: center; justify-content: center;
            font-family: Tahoma, Arial, sans-serif;
        }
        .xp-dialog {
            width: 320px; max-width: 90vw; box-sizing: border-box;
            background: #0054e3;
            border: 3px solid #0054e3;
            border-top-width: 0;
            border-radius: 8px 8px 2px 2px;
            box-shadow: 0 6px 20px rgba(0, 0, 0, .55), inset 0 0 0 1px #0831d9;
            overflow: hidden;
        }
        .xp-title {
            direction: rtl; text-align: right;
            padding: 6px 10px 7px;
            color: #fff; font-size: 15px; font-weight: bold; line-height: 1.35;
            text-shadow: 1px 1px 2px #0f1089;
            background: linear-gradient(to bottom,
                #3d95ff 0%, #0a64ee 12%, #0058ee 40%, #0055e8 85%, #0050d8 100%);
            border-radius: 7px 7px 0 0;
        }
        .xp-body {
            background: #ece9d8;
            border: 1px solid #0831d9;
            padding: 12px 12px 12px;
        }
        .xp-content {
            display: flex; direction: ltr; align-items: flex-start; gap: 10px;
        }
        .xp-icon { flex: 0 0 auto; width: 38px; height: 35px; }
        .xp-message {
            flex: 1 1 auto; min-width: 0;
            direction: rtl; text-align: right;
            margin: 0; font-size: 18px; font-weight: bold; color: blue; line-height: 1.55;
            max-height: 50vh; overflow-y: auto;
        }
        .xp-buttons {
            display: flex; justify-content: center; flex-wrap: wrap; gap: 8px;
            margin-top: 12px; direction: rtl;
        }
        .xp-btn {
            width: auto; min-width: 0; margin: 0;
            padding: 5px 14px; font-family: Tahoma, Arial, sans-serif;
            font-size: 16px; font-weight: bold; line-height: 1.3; color: #000;
            background: linear-gradient(to bottom, #fff 0%, #ecebe5 86%, #d8d0c4 100%);
            border: 1px solid #003c74; border-radius: 3px; cursor: pointer;
        }
        .xp-btn:hover { box-shadow: inset 0 0 0 2px #f8b330; }
        .xp-btn:active { background: #d8d0c4; }
        .xp-btn.xp-default { box-shadow: inset 0 0 0 2px #98b8ea; }
        .xp-btn.xp-default:hover { box-shadow: inset 0 0 0 2px #f8b330; }
    `;
    document.head.appendChild(style);
}

const XP_WARNING_ICON = `
    <svg class="xp-icon" viewBox="0 0 48 44" aria-hidden="true">
        <path d="M24 2.5 L45.5 39.5 Q47 42.5 43.5 42.5 H4.5 Q1 42.5 2.5 39.5 Z" fill="#fbbf1f"/>
        <rect x="21.7" y="14" width="4.6" height="15" rx="1.6" fill="#fff"/>
        <circle cx="24" cy="35" r="2.9" fill="#fff"/>
    </svg>`;

function buildDialog(message, buttonsHTML) {
    ensureDialogStyles();
    const modal = document.createElement('div');
    modal.className = 'xp-overlay';
    modal.innerHTML = `
        <div class="xp-dialog" role="alertdialog">
            <div class="xp-title">${APP_DIALOG_TITLE}</div>
            <div class="xp-body">
                <div class="xp-content">
                    ${XP_WARNING_ICON}
                    <p class="xp-message">${message}</p>
                </div>
                <div class="xp-buttons">${buttonsHTML}</div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    return modal;
}

function showAppModal(message, onClose) {
    const modal = buildDialog(message, '<button id="closeBtn" class="xp-btn xp-default">حسنًا</button>');
    modal.querySelector('#closeBtn').onclick = () => { modal.remove(); if (onClose) onClose(); };
}

// labels (اختياري): { yes: 'نص زر التأكيد', no: 'نص زر الإلغاء' }
function showAppConfirm(message, onConfirm, onCancel, labels) {
    const yesText = (labels && labels.yes) || 'نعم';
    const noText = (labels && labels.no) || 'إلغاء';
    const modal = buildDialog(message,
        `<button id="confirmBtn" class="xp-btn xp-default">${yesText}</button>
         <button id="cancelBtn" class="xp-btn">${noText}</button>`);
    modal.querySelector('#confirmBtn').onclick = () => { modal.remove(); if (onConfirm) onConfirm(); };
    modal.querySelector('#cancelBtn').onclick = () => { modal.remove(); if (onCancel) onCancel(); };
}
