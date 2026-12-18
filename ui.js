function showAppModal(message, onClose) {
    const modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:9999;font-family:Arial,sans-serif';
    modal.innerHTML = `
        <div style="background:#fff;padding:22px;border-radius:10px;text-align:center;min-width:240px;max-width:300px;direction:rtl;box-shadow:0 4px 14px rgba(0,0,0,.25)">
            <p style="margin:0 0 16px;font-size:16px;color:#222;line-height:1.6;max-height:50vh;overflow-y:auto">${message}</p>
            <button id="closeBtn" style="width:auto;min-width:90px;background:#007bff;color:#fff;border:none;padding:10px 22px;border-radius:6px;cursor:pointer;font-size:17px;font-weight:bold">حسنًا</button>
        </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#closeBtn').onclick = () => { modal.remove(); if (onClose) onClose(); };
}

// labels (اختياري): { yes: 'نص زر التأكيد', no: 'نص زر الإلغاء' }
function showAppConfirm(message, onConfirm, onCancel, labels) {
    const yesText = (labels && labels.yes) || 'نعم';
    const noText = (labels && labels.no) || 'إلغاء';
    const modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:9999;font-family:Arial,sans-serif';
    modal.innerHTML = `
        <div style="background:#fff;padding:22px;border-radius:10px;text-align:center;min-width:240px;max-width:300px;direction:rtl;box-shadow:0 4px 14px rgba(0,0,0,.25)">
            <p style="margin:0 0 18px;font-size:16px;color:#222;line-height:1.6;max-height:50vh;overflow-y:auto">${message}</p>
            <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:10px">
                <button id="confirmBtn" style="width:auto;min-width:90px;background:#dc3545;color:#fff;border:none;padding:10px 18px;border-radius:6px;cursor:pointer;font-size:17px;font-weight:bold">${yesText}</button>
                <button id="cancelBtn" style="width:auto;min-width:90px;background:#6c757d;color:#fff;border:none;padding:10px 18px;border-radius:6px;cursor:pointer;font-size:17px;font-weight:bold">${noText}</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#confirmBtn').onclick = () => { modal.remove(); if (onConfirm) onConfirm(); };
    modal.querySelector('#cancelBtn').onclick = () => { modal.remove(); if (onCancel) onCancel(); };
}
