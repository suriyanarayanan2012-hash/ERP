/**
 * Sahara Motors ERP - Delivery & Client Handover Checklist Module
 * Handles 7-item delivery verification, state persistence, and invoice checkmark rendering.
 */
    // ========== DELIVERY & HANDOVER CHECKLIST ENGINE ==========
    function getSaleDeliveryChecklist(sale) {
        if (!sale) return {};
        const salePrice = parseFloat(sale.sale_price || sale.sold_price || 0);
        const vatAmount = parseFloat(sale.vat_amount || 0);
        const transferFee = parseFloat(sale.ownership_transfer_fee || sale.transfer_fee || 0);
        const totalAmount = parseFloat(sale.total_amount) || (salePrice + vatAmount + transferFee);
        const paymentHistory = (typeof getNormalizedPaymentHistory === 'function') ? getNormalizedPaymentHistory(sale) : (sale.payment_history || []);
        const totalPaid = paymentHistory.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
        const balanceDue = Math.max(0, totalAmount - totalPaid);
        const isFullyPaid = balanceDue <= 0.001;
        const hasInsurance = Boolean(sale.policy_number && sale.policy_number.trim() !== '-' && sale.policy_number.trim() !== '');

        const cl = sale.delivery_checklist || {};
        return {
            invoice_signed: cl.invoice_signed !== undefined ? Boolean(cl.invoice_signed) : (sale.check_invoice_signed === 'yes'),
            payment_cleared: cl.payment_cleared !== undefined ? Boolean(cl.payment_cleared) : (isFullyPaid || sale.check_payment_cleared === 'yes'),
            insurance_issued: cl.insurance_issued !== undefined ? Boolean(cl.insurance_issued) : (hasInsurance || sale.check_insurance_issued === 'yes'),
            rc_transfer: cl.rc_transfer !== undefined ? Boolean(cl.rc_transfer) : (sale.check_rc_transfer === 'yes'),
            agreement: cl.agreement !== undefined ? Boolean(cl.agreement) : (sale.check_agreement === 'yes'),
            delivery_note: cl.delivery_note !== undefined ? Boolean(cl.delivery_note) : (sale.check_delivery_note === 'yes'),
            condition_cert: cl.condition_cert !== undefined ? Boolean(cl.condition_cert) : (sale.check_condition_cert === 'yes')
        };
    }
    window.getSaleDeliveryChecklist = getSaleDeliveryChecklist;

    function toggleDeliveryChecklistItem(saleId, key, isChecked) {
        const saleList = JSON.parse(localStorage.getItem('sale_data')) || [];
        const cleanId = String(saleId || window.currentSelectedSaleId || '').trim().toLowerCase();
        let saleIdx = saleList.findIndex(s => 
            (s.sale_id && s.sale_id.toLowerCase() === cleanId) || 
            (s.invoice_number && s.invoice_number.toLowerCase() === cleanId)
        );
        if (saleIdx === -1 && saleList.length > 0) saleIdx = 0;
        if (saleIdx === -1) return;

        const sale = saleList[saleIdx];
        const current = getSaleDeliveryChecklist(sale);
        current[key] = Boolean(isChecked);
        sale.delivery_checklist = current;
        sale['check_' + key] = isChecked ? 'yes' : 'no';
        sale.updated_at = new Date().toISOString();

        saleList[saleIdx] = sale;
        localStorage.setItem('sale_data', JSON.stringify(saleList));
        window.activeSelectedSale = sale;
        window.currentSelectedSaleId = sale.sale_id || sale.invoice_number;

        // Re-render split detail panel smoothly
        renderSaleDetail(sale);
    }
    window.toggleDeliveryChecklistItem = toggleDeliveryChecklistItem;

    function toggleAllDeliveryChecklist(saleId) {
        const saleList = JSON.parse(localStorage.getItem('sale_data')) || [];
        const cleanId = String(saleId || window.currentSelectedSaleId || '').trim().toLowerCase();
        let saleIdx = saleList.findIndex(s => 
            (s.sale_id && s.sale_id.toLowerCase() === cleanId) || 
            (s.invoice_number && s.invoice_number.toLowerCase() === cleanId)
        );
        if (saleIdx === -1 && saleList.length > 0) saleIdx = 0;
        if (saleIdx === -1) return;

        const sale = saleList[saleIdx];
        const current = getSaleDeliveryChecklist(sale);
        const allChecked = Object.values(current).every(v => Boolean(v));
        const newState = !allChecked;

        sale.delivery_checklist = {
            invoice_signed: newState,
            payment_cleared: newState,
            insurance_issued: newState,
            rc_transfer: newState,
            agreement: newState,
            delivery_note: newState,
            condition_cert: newState
        };
        for (let k of Object.keys(sale.delivery_checklist)) {
            sale['check_' + k] = newState ? 'yes' : 'no';
        }
        sale.updated_at = new Date().toISOString();

        saleList[saleIdx] = sale;
        localStorage.setItem('sale_data', JSON.stringify(saleList));
        window.activeSelectedSale = sale;
        window.currentSelectedSaleId = sale.sale_id || sale.invoice_number;

        renderSaleDetail(sale);
    }
    window.toggleAllDeliveryChecklist = toggleAllDeliveryChecklist;

    function renderInvoiceChecklistItem(titleEn, titleAr, isChecked, extraAttr = '') {
        const bg = isChecked ? '#ecfdf5' : '#ffffff';
        const border = isChecked ? '#10b981' : '#cbd5e1';
        const textColor = isChecked ? '#065f46' : '#334155';
        const checkIcon = isChecked
            ? '<span style="display:inline-flex; align-items:center; justify-content:center; width:16px; height:16px; background-color:#10b981; color:#ffffff; border-radius:3px; font-size:11px; font-weight:900; margin-right:6px; flex-shrink:0;">&#10003;</span>'
            : '<span style="display:inline-block; width:16px; height:16px; border:1.8px solid #94a3b8; border-radius:3px; background:#ffffff; margin-right:6px; flex-shrink:0;"></span>';
        
        return `
            <td ${extraAttr} style="background:${bg}; border:1px solid ${border}; border-radius:4px; padding:6px 8px; vertical-align:middle;">
                <div style="display:flex; align-items:center;">
                    ${checkIcon}
                    <div style="line-height:1.2;">
                        <div style="font-weight:700; font-size:10.5px; color:${textColor};">${titleEn}</div>
                        <div style="font-size:9.5px; color:#64748b; font-weight:600;" dir="rtl">${titleAr}</div>
                    </div>
                </div>
            </td>
        `;
    }

window.getSaleDeliveryChecklist = getSaleDeliveryChecklist;
window.toggleDeliveryChecklistItem = toggleDeliveryChecklistItem;
window.toggleAllDeliveryChecklist = toggleAllDeliveryChecklist;
window.renderInvoiceChecklistItem = renderInvoiceChecklistItem;
