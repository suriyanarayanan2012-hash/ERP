/**
 * Sahara Motors ERP - Official Bahrain Tax Invoice, Delivery Note & Receipt Voucher Engine
 * Bilingual (Arabic & English) statutory invoices compliant with NBR & VAT Profit Margin Mechanism.
 */
function fmtBhdMoney(num) {
    const val = parseFloat(num) || 0;
    return 'BHD ' + val.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}
window.fmtBhdMoney = fmtBhdMoney;

function getNormalizedPaymentHistory(sale) {
        if (Array.isArray(sale.payment_history) && sale.payment_history.length > 0) {
            return sale.payment_history;
        }
        const salePrice = parseFloat(sale.sale_price || sale.sold_price || 0);
        const vatAmount = parseFloat(sale.vat_amount || 0);
        const transferFee = parseFloat(sale.ownership_transfer_fee || sale.transfer_fee || 0);
        const total = parseFloat(sale.total_amount) || (salePrice + vatAmount + transferFee);
        const advance = parseFloat(sale.advance_received || sale.advance_paid || sale.paid_amount || 0);

        if (advance > 0) {
            const cleanInv = (sale.invoice_number || '000001').replace(/[^0-9]/g, '').padStart(6, '0');
            const synth = [{
                receipt_no: `REC-${cleanInv}-01`,
                date: sale.sale_date || new Date().toISOString().split('T')[0],
                time: '10:00 AM',
                type: advance >= (total - 0.001) ? 'Full Settlement' : 'Initial Advance Deposit',
                amount: advance,
                payment_mode: sale.payment_type || sale.payment_mode || 'BenefitPay',
                reference: sale.payment_reference || `INIT-${sale.sale_id || '01'}`,
                recorded_by: sale.delivery_incharge || sale.salesperson_id || 'Sales Staff',
                balance_after: Math.max(0, total - advance),
                notes: 'Initial deposit recorded on vehicle sale creation'
            }];
            sale.payment_history = synth;
            return synth;
        }
        return [];
    }
window.getNormalizedPaymentHistory = getNormalizedPaymentHistory;

    // Resilient Sale Record Lookup
    function findSaleRecord(saleId) {
        const targetId = saleId || window.currentSelectedSaleId || (typeof currentSelectedSaleId !== 'undefined' ? currentSelectedSaleId : null);
        const saleList = JSON.parse(localStorage.getItem('sale_data')) || [];
        let sale = null;
        if (targetId) {
            const cleanTarget = String(targetId).trim().toLowerCase();
            sale = saleList.find(s => 
                (s.sale_id && s.sale_id.toLowerCase() === cleanTarget) || 
                (s.invoice_number && s.invoice_number.toLowerCase() === cleanTarget) ||
                (s.sale_id && cleanTarget.includes(s.sale_id.toLowerCase())) ||
                (s.invoice_number && cleanTarget.includes(s.invoice_number.toLowerCase()))
            );
        }
        if (!sale && window.activeSelectedSale) {
            sale = window.activeSelectedSale;
        }
        if (!sale && saleList.length > 0) {
            sale = saleList[0];
        }
        return sale;
    }
    window.findSaleRecord = findSaleRecord;

    // WhatsApp share helper
    window.shareInvoiceWhatsApp = function (invoiceNo, customerName, balance) {
        const text = encodeURIComponent(`Hello ${customerName || 'Customer'}, your invoice ${invoiceNo || ''} from Sahara Motors has an outstanding balance of BHD ${balance || '0.000'}.`);
        window.open(`https://wa.me/?text=${text}`, '_blank');
    };

    function getOriginalLogoUrl() {
        return (window.location.pathname.indexOf('/tables/') !== -1 ? '../' : '') + 'assets/img/brand/sahara-motors-logo.png';
    }

    function isInvoiceArabic() {
        try {
            if (window.SaharaI18n && typeof window.SaharaI18n.isArabic === 'function') {
                return window.SaharaI18n.isArabic();
            }
            return localStorage.getItem('erp_lang') === 'ar';
        } catch (e) {
            return false;
        }
    }

    // Delivery note print helper
    window.printActiveDeliveryNote = function (saleId) {
        const isAr = isInvoiceArabic();
        const sale = findSaleRecord(saleId);
        if (!sale) {
            if (window.Swal) Swal.fire({
                icon: 'warning',
                title: isAr ? 'لم يتم العثور على سجل البيع' : 'Sale Record Not Found',
                text: isAr ? 'تعذر العثور على عملية البيع لإصدار مذكرة التسليم.' : 'Could not find the sale entry for delivery note.'
            });
            return;
        }
        
        const printWin = window.open('', '_blank', 'width=800,height=900');
        if (!printWin) {
            alert(isAr ? 'يرجى السماح بالنوافذ المنبثقة لطباعة مذكرة التسليم.' : 'Please allow popups in your browser to print the delivery note.');
            return;
        }
        
        printWin.document.title = (isAr ? 'مذكرة تسليم - ' : 'Delivery Note - ') + (sale.invoice_number || sale.sale_id);
        if (printWin.document.documentElement) {
            printWin.document.documentElement.lang = isAr ? 'ar' : 'en';
            printWin.document.documentElement.dir = isAr ? 'rtl' : 'ltr';
        }
        const container = printWin.document.createElement('div');
        container.dir = isAr ? 'rtl' : 'ltr';
        container.style.cssText = 'font-family: "Cairo", "Segoe UI", Tahoma, Arial, sans-serif; padding: 30px; color: #1e293b; max-width: 750px; margin: 0 auto;' + (isAr ? ' text-align: right;' : '');
        const dnNo = 'DN-' + (sale.invoice_number || '000001').replace(/[^0-9]/g, '');
        const dnDate = sale.delivery_date || sale.sale_date || new Date().toISOString().split('T')[0];
        container.innerHTML = isAr ? `
            <div style="text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 15px; margin-bottom: 20px;">
                <img src="${getOriginalLogoUrl()}" alt="سيارات الصحراء ذ.م.م" style="max-height: 52px; max-width: 220px; object-fit: contain; margin-bottom: 8px;">
                <p style="margin: 4px 0; color: #64748b; font-size: 13px;">مملكة البحرين &bull; السجل التجاري: 139456-3</p>
                <h3 style="margin: 10px 0 0 0; color: #2563eb; font-weight: 800;">مذكرة تسليم المركبة</h3>
            </div>
            <table style="width: 100%; margin-bottom: 20px; font-size: 14px;">
                <tr><td><strong>رقم المذكرة:</strong> <span dir="ltr">${dnNo}</span></td><td style="text-align: left;"><strong>التاريخ:</strong> <span dir="ltr">${dnDate}</span></td></tr>
                <tr><td><strong>مرجع الفاتورة:</strong> <span dir="ltr">${sale.invoice_number || '-'}</span></td><td style="text-align: left;"><strong>مسؤول التسليم:</strong> ${sale.delivery_incharge || 'الموظف'}</td></tr>
            </table>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
                <h4 style="margin: 0 0 10px 0;">بيانات العميل / المستلم</h4>
                <p style="margin: 3px 0;"><strong>الاسم:</strong> ${sale.customer_name || '-'}</p>
                <p style="margin: 3px 0;"><strong>البطاقة الذكية:</strong> <span dir="ltr">${sale.customer_cpr || '-'}</span></p>
                <p style="margin: 3px 0;"><strong>الهاتف:</strong> <span dir="ltr">${sale.customer_phone || '-'}</span></p>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; margin-bottom: 25px;">
                <h4 style="margin: 0 0 10px 0;">بيانات المركبة المسلمة</h4>
                <p style="margin: 3px 0;"><strong>الموديل:</strong> ${sale.vehicle_details || '-'}</p>
                <p style="margin: 3px 0;"><strong>رقم اللوحة:</strong> <span dir="ltr">${sale.vehicle_reg_no || '-'}</span></p>
                <p style="margin: 3px 0;"><strong>رقم المخزون:</strong> <span dir="ltr">${sale.vehicle_stock_no || '-'}</span></p>
                <p style="margin: 3px 0;"><strong>رقم الشاصي (VIN):</strong> <span dir="ltr">${sale.chassis_no || '-'}</span></p>
            </div>
            <div style="margin-top: 50px; display: flex; justify-content: space-between;">
                <div style="text-align: center; width: 220px; border-top: 1px solid #000; padding-top: 5px;">
                    توقيع العميل والتاريخ
                </div>
                <div style="text-align: center; width: 220px; border-top: 1px solid #000; padding-top: 5px;">
                    مسؤول التسليم المعتمد - سيارات الصحراء
                </div>
            </div>
        ` : `
            <div style="text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 15px; margin-bottom: 20px;">
                <img src="${getOriginalLogoUrl()}" alt="Sahara Motors W.L.L." style="max-height: 52px; max-width: 220px; object-fit: contain; margin-bottom: 8px;">
                <p style="margin: 4px 0; color: #64748b; font-size: 13px;">Kingdom of Bahrain &bull; Commercial Registration: 98214-1</p>
                <h3 style="margin: 10px 0 0 0; text-transform: uppercase; color: #2563eb; font-weight: 800;">Vehicle Delivery Note</h3>
            </div>
            <table style="width: 100%; margin-bottom: 20px; font-size: 14px;">
                <tr><td><strong>Delivery Note No:</strong> ${dnNo}</td><td style="text-align: right;"><strong>Date:</strong> ${dnDate}</td></tr>
                <tr><td><strong>Invoice Ref:</strong> ${sale.invoice_number || '-'}</td><td style="text-align: right;"><strong>Delivery Incharge:</strong> ${sale.delivery_incharge || 'Staff'}</td></tr>
            </table>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
                <h4 style="margin: 0 0 10px 0;">Customer / Consignee</h4>
                <p style="margin: 3px 0;"><strong>Name:</strong> ${sale.customer_name || '-'}</p>
                <p style="margin: 3px 0;"><strong>CPR:</strong> ${sale.customer_cpr || '-'}</p>
                <p style="margin: 3px 0;"><strong>Phone:</strong> ${sale.customer_phone || '-'}</p>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; margin-bottom: 25px;">
                <h4 style="margin: 0 0 10px 0;">Delivered Vehicle</h4>
                <p style="margin: 3px 0;"><strong>Model:</strong> ${sale.vehicle_details || '-'}</p>
                <p style="margin: 3px 0;"><strong>Plate No:</strong> ${sale.vehicle_reg_no || '-'}</p>
                <p style="margin: 3px 0;"><strong>Stock No:</strong> ${sale.vehicle_stock_no || '-'}</p>
                <p style="margin: 3px 0;"><strong>Chassis (VIN):</strong> ${sale.chassis_no || '-'}</p>
            </div>
            <div style="margin-top: 50px; display: flex; justify-content: space-between;">
                <div style="text-align: center; width: 220px; border-top: 1px solid #000; padding-top: 5px;">
                    Customer Signature &amp; Date
                </div>
                <div style="text-align: center; width: 220px; border-top: 1px solid #000; padding-top: 5px;">
                    Sahara Motors Authorized Delivery Incharge
                </div>
            </div>
        `;
        printWin.document.body.appendChild(container);
        setTimeout(() => { printWin.print(); }, 250);
    };

function getSaharaReceiptTemplateHtml(sale, options = {}) {
    const rec = options.receipt || null;
    const paymentHistory = (sale.payment_history || []);
    
    let make = sale.vehicle_make || '';
    let model = sale.vehicle_model || '';
    let year = sale.vehicle_year || '';
    const details = sale.vehicle_details || '';

    if (!make && details) {
        const parts = details.split(' ');
        make = parts[0] || 'NISSAN';
        const yearMatch = details.match(/\b(19\d\d|20\d\d)\b/);
        if (yearMatch) {
            year = yearMatch[0];
        }
        model = parts.slice(1).filter(p => !p.match(/\b(19\d\d|20\d\d)\b/) && !p.startsWith('(') && !p.endsWith(')')).join(' ') || 'URVAN';
    }
    if (!make) make = 'Nissan';
    if (!model) model = 'Urvan';

    const salePrice = parseFloat(sale.sale_price || sale.sold_price) || 0;
    const vatAmount = parseFloat(sale.vat_amount) || 0;
    const transferFee = parseFloat(sale.ownership_transfer_fee || sale.transfer_fee) || 0;
    const totalAmount = parseFloat(sale.total_amount) || (salePrice + vatAmount + transferFee);

    const totalPaid = paymentHistory.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    const balanceDue = Math.max(0, totalAmount - totalPaid);

    let advanceAmt = totalPaid;
    let balanceAmt = balanceDue;
    if (rec) {
        advanceAmt = parseFloat(rec.amount) || 0;
        balanceAmt = parseFloat(rec.balance_after) !== undefined ? parseFloat(rec.balance_after) : balanceDue;
    }
    const isFullyPaidDoc = (balanceAmt <= 0.001);

    let docDate = sale.sale_date || '';
    if (rec && rec.date) docDate = rec.date;
    if (docDate && docDate.includes('-')) {
        docDate = docDate.split('-').reverse().join('/');
    }
    if (!docDate) {
        const today = new Date();
        docDate = String(today.getDate()).padStart(2, '0') + '/' + String(today.getMonth() + 1).padStart(2, '0') + '/' + today.getFullYear();
    }

    let recNo = (rec && rec.receipt_no) ? rec.receipt_no : (options.receiptNo || '2026/10/01');
    if (recNo.startsWith('REC-')) {
        // e.g. REC-000001 -> 2026/10/01
        const cleanDigits = recNo.replace(/[^0-9]/g, '');
        if (cleanDigits.length >= 6) {
            recNo = '2026/' + cleanDigits.slice(-4, -2) + '/' + cleanDigits.slice(-2);
        }
    }

    const buyerName = (sale.customer_name || 'SOFT TOUCH PAPER PRODUCTS FACTORY').toUpperCase();
    const buyerCpr = sale.customer_cpr || '56247-13';
    let description = sale.description || `Advance Payment for ${make} ${model}`;

    let payMode = 'BENIFIT';
    if (rec && rec.payment_mode) {
        payMode = rec.payment_mode.toUpperCase();
    } else if (paymentHistory.length > 0 && paymentHistory[0].payment_mode) {
        payMode = paymentHistory[0].payment_mode.toUpperCase();
    } else if (sale.payment_mode) {
        payMode = sale.payment_mode.toUpperCase();
    }
    if (payMode.includes('BENEFIT')) payMode = 'BENIFIT';

    const isAr = isInvoiceArabic();
    const arBhdMoney = (n) => {
        const val = parseFloat(n) || 0;
        return val.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + ' د.ب';
    };
    const payModeArMap = { 'BENIFIT': 'بنفت باي', 'BENEFIT': 'بنفت باي', 'CASH': 'نقداً', 'BANK TRANSFER': 'تحويل بنكي', 'CHEQUE': 'شيك بنكي', 'CREDIT CARD': 'بطاقة ائتمان', 'LOAN': 'تمويل بنكي' };
    const payModeDisplay = isAr ? (payModeArMap[payMode] || payMode) : payMode;
    const receiptDesc = sale.description || (isAr ? `دفعة مقدمة لمركبة ${make} ${model}` : description);

    return `
        <div class="sahara-receipt-doc position-relative" dir="${isAr ? 'rtl' : 'ltr'}" style="max-width: 820px; margin: 0 auto; background: #ffffff; border: 1.5px solid #bfdbfe; border-radius: 12px; padding: 32px 30px; box-shadow: 0 4px 15px rgba(0,0,0,0.04); position: relative; overflow: hidden;">
            <!-- Geometric Corner Accent -->
            <div style="position: absolute; top: 0; ${isAr ? 'left: 0; clip-path: polygon(0 0, 100% 0, 0 100%);' : 'right: 0; clip-path: polygon(100% 0, 0 0, 100% 100%);'} width: 85px; height: 85px; background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); pointer-events: none;"></div>

            <!-- Header: Logo | Payment Receipt + Arabic Pill -->
            <div class="d-flex align-items-center mb-4 pb-2" style="border-bottom: 2px solid #f1f5f9;">
                <div class="text-center" style="min-width: 175px;">
                    <img src="${getOriginalLogoUrl()}" alt="Sahara Motors W.L.L." style="max-height: 52px; max-width: 195px; object-fit: contain;">
                </div>

                <div style="width: 1.8px; height: 68px; background-color: #cbd5e1; margin: 0 28px;"></div>

                <div>
                    <div style="font-size: 30px; font-weight: 800; color: #0b254d; letter-spacing: ${isAr ? '0' : '-0.5px'}; line-height: 1.15;">
                        ${isAr ? 'إيصال دفع رسمي' : 'Payment Receipt'}
                    </div>
                    <div class="mt-1">
                        <span style="display: inline-block; background-color: #e0f2fe; color: #0284c7; padding: 3px 20px; border-radius: 20px; font-weight: 800; font-size: 14px; font-family: Tahoma, 'Segoe UI', sans-serif;" dir="${isAr ? 'ltr' : 'rtl'}">
                            ${isAr ? 'PAYMENT RECEIPT' : 'إيصال دفع'}
                        </span>
                    </div>
                </div>
            </div>

            <!-- Metadata Row: Receipt No & Date -->
            <div class="d-flex justify-content-between align-items-center mb-3 px-1">
                <div class="d-flex align-items-center gap-2">
                    <i class="far fa-file-alt text-primary fs-5"></i>
                    <span style="color: #0b254d; font-weight: 700; font-size: 15px;">${isAr ? 'رقم الإيصال:' : 'Receipt No.'}</span>
                    <span class="font-monospace fw-bold text-dark fs-5 ms-1" dir="ltr">${recNo}</span>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <i class="far fa-calendar-alt text-primary fs-5"></i>
                    <span style="color: #0b254d; font-weight: 700; font-size: 15px;">${isAr ? 'التاريخ:' : 'Date:'}</span>
                    <span class="font-monospace fw-bold text-dark fs-5 ms-1" dir="ltr">${docDate}</span>
                </div>
            </div>

            <!-- Buyer Details Box -->
            <div class="sahara-box-card mb-3">
                <table class="sahara-table-white" style="margin: 0 !important;">
                    <tbody>
                        <tr>
                            <th style="width: 280px; font-size: 14.5px; font-weight: 700; color: #0b254d; padding: 10px 16px;">
                                <i class="fas fa-user me-2 text-dark"></i> ${isAr ? 'اسم المشتري' : 'Buyer Name'}
                            </th>
                            <td style="font-size: 14.5px; font-weight: 800; color: #0f172a; padding: 10px 16px; text-transform: uppercase;">
                                ${buyerName}
                            </td>
                        </tr>
                        <tr>
                            <th style="font-size: 14.5px; font-weight: 700; color: #0b254d; padding: 10px 16px;">
                                <i class="far fa-id-card me-2 text-dark"></i> ${isAr ? 'رقم البطاقة الذكية للمشتري' : 'Buyer CPR Number'}
                            </th>
                            <td class="font-monospace" style="font-size: 14.5px; font-weight: 800; color: #0f172a; padding: 10px 16px;">
                                ${buyerCpr}
                            </td>
                        </tr>
                        <tr>
                            <th style="font-size: 14.5px; font-weight: 700; color: #0b254d; padding: 10px 16px;">
                                <i class="far fa-file-alt me-2 text-dark"></i> ${isAr ? 'البيان / الوصف' : 'Description'}
                            </th>
                            <td style="font-size: 14.5px; font-weight: 600; color: #0f172a; padding: 10px 16px;">
                                ${receiptDesc}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <!-- Payment Details Table -->
            <div class="sahara-box-card mb-3">
                <div class="d-flex justify-content-between align-items-center px-3 py-2" style="background-color: #0b254d; color: #ffffff;">
                    <span style="font-size: 16px; font-weight: 800; letter-spacing: 0.3px;">${isAr ? 'تفاصيل الدفع' : 'Payment Details'}</span>
                    <span style="font-size: 15px; font-weight: 800; font-family: Tahoma, 'Segoe UI', sans-serif;">${isAr ? 'PAYMENT DETAILS' : 'تفاصيل الدفع'}</span>
                </div>
                <table class="sahara-table-white" style="margin: 0 !important;">
                    <tbody>
                        <tr>
                            <th style="width: 50%; font-size: 15px; font-weight: 700; color: #0b254d; padding: 11px 18px;">
                                ${isAr ? 'إجمالي المبلغ' : 'Total Amount'}
                            </th>
                            <td class="font-monospace text-end" style="font-size: 15.5px; font-weight: 800; color: #0f172a; padding: 11px 18px;">
                                ${isAr ? arBhdMoney(totalAmount) : fmtBhdMoney(totalAmount)}
                            </td>
                        </tr>
                        <tr>
                            <th style="font-size: 15px; font-weight: 700; color: #0b254d; padding: 11px 18px;">
                                ${isAr ? 'الدفعة المقدمة (المستلمة)' : 'Advance Payment (Received)'}
                            </th>
                            <td class="font-monospace text-end" style="font-size: 15.5px; font-weight: 800; color: #0f172a; padding: 11px 18px;">
                                ${isAr ? arBhdMoney(advanceAmt) : fmtBhdMoney(advanceAmt)}
                            </td>
                        </tr>
                        <tr class="${isFullyPaidDoc ? 'row-settled-green' : 'row-advance'}">
                            <th style="font-size: 16px; font-weight: 900; padding: 12px 18px;">
                                ${isAr ? (isFullyPaidDoc ? 'الرصيد المتبقي (مسدد بالكامل)' : 'الرصيد المتبقي') : (isFullyPaidDoc ? 'Balance Payment (Settled)' : 'Balance Payment')}
                            </th>
                            <td class="font-monospace text-end" style="font-size: 16px; font-weight: 900; padding: 12px 18px;">
                                ${isFullyPaidDoc ? (isAr ? '0.000 د.ب (مسدد)' : 'BHD 0.000 (SETTLED)') : (isAr ? arBhdMoney(balanceAmt) : fmtBhdMoney(balanceAmt))}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <!-- Payment Mode Box -->
            <div class="sahara-box-card p-3 mb-3 d-flex justify-content-between align-items-center">
                <div class="d-flex align-items-center gap-3">
                    <i class="far fa-credit-card text-primary fs-3"></i>
                    <span style="font-size: 16px; color: #0b254d; font-weight: 700;">
                        ${isAr ? 'طريقة الدفع:' : 'Payment Mode :'} <strong class="ms-1" style="font-size: 17px; color: #0b254d; letter-spacing: 0.5px;">${payModeDisplay}</strong>
                    </span>
                </div>
                <div style="width: 1.5px; height: 30px; background-color: #cbd5e1;"></div>
                <div class="d-flex align-items-center gap-2" style="background-color: #dcfce7; border: 1.5px solid #86efac; color: #15803d; padding: 6px 20px; border-radius: 24px; font-weight: 800; font-size: 14.5px;">
                    <i class="fas fa-check-circle fs-5" style="color: #16a34a;"></i>
                    <span>${isAr ? 'تم استلام المبلغ' : 'Payment Received'}</span>
                </div>
            </div>

            <!-- Courtesy Message -->
            <div class="text-center my-4" style="line-height: 1.65;">
                <div style="font-style: italic; color: #1e293b; font-size: 14px; font-weight: 700; font-family: Tahoma, 'Segoe UI', sans-serif;" dir="rtl">
                    تم استلام المبلغ المذكور أعلاه مع الشكر.
                </div>
                ${isAr ? '' : '<div style="font-style: italic; color: #1e293b; font-size: 14px; font-weight: 600;">Received the above-mentioned amount with thanks.</div>'}
            </div>

            <!-- Signatures & Stamp -->
            <div class="d-flex justify-content-between align-items-center my-4 px-2" style="page-break-inside: avoid;">
                <!-- Dealer Signature -->
                <div class="text-center" style="width: 220px;">
                    <div style="border-bottom: 1.8px solid #0b254d; width: 100%; margin-bottom: 10px;"></div>
                    <div style="font-weight: 800; font-size: 14px; color: #0b254d;">${isAr ? 'توقيع الوكيل' : 'Dealer Signature'}</div>
                    ${isAr ? '' : '<div style="font-weight: 700; font-size: 13px; color: #0b254d; font-family: Tahoma, \'Segoe UI\', sans-serif;" dir="rtl">توقيع الوكيل</div>'}
                </div>

                <!-- Circular Official Stamp -->
                <div class="text-center" style="width: 140px;">
                    <div style="width: 110px; height: 110px; border: 2.2px solid #0b3a82; border-radius: 50%; margin: 0 auto; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 6px; background: #ffffff; box-shadow: 0 2px 6px rgba(11,58,130,0.08);">
                        <svg width="65" height="16" viewBox="0 0 145 34" style="display: block; margin-bottom: 2px;">
                            <path d="M6 26 C18 26 28 23 42 16 C56 9 80 7 104 7 C118 7 128 13 138 26" fill="none" stroke="#0b3a82" stroke-width="3" stroke-linecap="round"/>
                            <path d="M38 16 L52 7 L90 7 L104 16" fill="none" stroke="#0b3a82" stroke-width="2.4" stroke-linecap="round"/>
                            <path d="M118 8 L134 5" fill="none" stroke="#dc2626" stroke-width="3.5" stroke-linecap="round"/>
                            <circle cx="32" cy="26" r="4.2" fill="#0b3a82"/>
                            <circle cx="114" cy="26" r="4.2" fill="#0b3a82"/>
                        </svg>
                        <div style="font-size: 12px; font-weight: 900; color: #0b254d; letter-spacing: 0.5px; line-height: 1;">SAHARA</div>
                        <div style="font-size: 7.5px; font-weight: 800; color: #0b254d; letter-spacing: 0.5px; line-height: 1.2;">MOTORS W.L.L.</div>
                        <div style="color: #0b3a82; font-size: 9px; letter-spacing: 2px; margin-top: 2px;">★★★</div>
                    </div>
                </div>

                <!-- Buyer Signature -->
                <div class="text-center" style="width: 220px;">
                    <div style="border-bottom: 1.8px solid #0b254d; width: 100%; margin-bottom: 10px;"></div>
                    <div style="font-weight: 800; font-size: 14px; color: #0b254d;">${isAr ? 'توقيع المشتري' : 'Buyer Signature'}</div>
                    ${isAr ? '' : '<div style="font-weight: 700; font-size: 13px; color: #0b254d; font-family: Tahoma, \'Segoe UI\', sans-serif;" dir="rtl">توقيع المشتري</div>'}
                </div>
            </div>

            <!-- Footer Bar -->
            <div class="sahara-footer-bar mt-4 text-center" style="background-color: #081a36; color: #ffffff; padding: 11px 16px; border-radius: 4px; font-weight: 700; font-size: 11px; letter-spacing: 0.3px;">
                <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <span><i class="far fa-id-card me-1 text-info"></i> ${isAr ? 'السجل التجاري: 139456-3' : 'CR: 139456-3'}</span>
                    <span class="text-secondary">|</span>
                    <span><i class="fas fa-phone-alt me-1 text-info"></i> ${isAr ? 'هاتف: 17553868' : 'TEL: 17553868'}</span>
                    <span class="text-secondary">|</span>
                    <span><i class="fas fa-map-marker-alt me-1 text-info"></i> ${isAr ? 'الموقع: السلمانية، البحرين' : 'LOC: SALMANIYA, BAHRAIN'}</span>
                    <span class="text-secondary">|</span>
                    <span><i class="far fa-envelope me-1 text-info"></i> ${isAr ? 'البريد: SAHARAMOTORS.BH@GMAIL.COM' : 'E-MAIL: SAHARAMOTORS.BH@GMAIL.COM'}</span>
                </div>
            </div>
        </div>
    `;
}

function getSaharaInvoiceCss() {
    return 'body { font-family: Segoe UI, Tahoma, sans-serif; background: #ffffff; color: #0f172a; margin: 0; padding: 20px; } ' +
           '.sahara-invoice-doc { max-width: 860px; margin: 0 auto; background: #ffffff; border: 1.5px solid #bfdbfe; border-radius: 12px; padding: 26px 24px; box-shadow: 0 4px 15px rgba(0,0,0,0.04); } ' +
           '.sahara-ribbon { background: linear-gradient(90deg, #0b3c8c 0%, #1565c0 100%); color: #ffffff; font-weight: 800; font-size: 13px; letter-spacing: 0.8px; padding: 6px 26px 6px 14px; clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 100%, 0 100%); border-radius: 4px 0 0 0; display: inline-flex; align-items: center; gap: 8px; margin-bottom: 0; } ' +
           '.sahara-table { width: 100%; border-collapse: collapse; border: 1.5px solid #93c5fd; border-radius: 0 6px 6px 6px; overflow: hidden; font-size: 12.5px; background: #ffffff; } ' +
           '.sahara-table th { background-color: #0b3a82; color: #ffffff; font-weight: 800; padding: 6px 14px; text-transform: uppercase; font-size: 11.5px; letter-spacing: 0.5px; border-bottom: 1px solid #bfdbfe; border-right: 1.5px solid #93c5fd; vertical-align: middle; } ' +
           '.sahara-table td { padding: 6px 14px; color: #0f172a; font-weight: 600; border-bottom: 1px solid #e2e8f0; background-color: #ffffff; vertical-align: middle; } ' +
           '.sahara-table tr:last-child th, .sahara-table tr:last-child td { border-bottom: none; } ' +
           '.sahara-table tr.row-total-dark th, .sahara-table tr.row-total-dark td { background-color: #0c254d !important; color: #ffffff !important; font-weight: 900 !important; font-size: 13.5px !important; border-color: #0c254d !important; } ' +
           '.sahara-table tr.row-advance th, .sahara-table tr.row-advance td { background-color: #e0f2fe !important; color: #0369a1 !important; font-weight: 800 !important; border-color: #bae6fd !important; } ' +
           '.sahara-table tr.row-balance th, .sahara-table tr.row-balance td { background-color: #fee2e2 !important; color: #b91c1c !important; font-weight: 900 !important; border-color: #fecaca !important; } ' +
           '.terms-table { width: 100%; border-collapse: collapse; border: 1.5px solid #93c5fd; border-radius: 0 6px 6px 6px; overflow: hidden; font-size: 11px; background: #ffffff; } ' +
           '.terms-table td { padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; line-height: 1.45; } ' +
           '.terms-en { direction: ltr; text-align: left; color: #1e293b; } ' +
           '.terms-ar { direction: rtl; text-align: right; color: #1e293b; font-family: Tahoma, Segoe UI, "Noto Sans Arabic", sans-serif; } ' +
           '.term-badge { width: 20px; height: 20px; min-width: 20px; border-radius: 50%; background-color: #0d47a1; color: #ffffff; display: inline-flex; align-items: center; justify-content: center; font-weight: 800; font-size: 11px; margin-top: 1px; flex-shrink: 0; } ' +
           '.sahara-footer-bar { background-color: #081a36; color: #ffffff; padding: 10px 16px; border-radius: 4px; font-weight: 700; font-size: 11px; letter-spacing: 0.3px; } ' +
           'html[dir="rtl"] body, [dir="rtl"] .sahara-invoice-doc, [dir="rtl"] .sahara-receipt-doc { direction: rtl; text-align: right; font-family: "Cairo", Tahoma, "Segoe UI", sans-serif; } ' +
           '[dir="rtl"] .sahara-ribbon { padding: 6px 14px 6px 26px; clip-path: polygon(18px 0, 100% 0, 100% 100%, 0 100%); border-radius: 0 4px 0 0; } ' +
           '[dir="rtl"] .sahara-table th { border-right: none; border-left: 1.5px solid #93c5fd; text-align: right; } ' +
           '@media print { body { padding: 0 !important; background: #ffffff !important; } .sahara-invoice-doc { border: none !important; box-shadow: none !important; padding: 0 !important; max-width: 100% !important; } .no-print { display: none !important; } }';
}

function getSaharaTemplateHtml(sale, options = {}) {
    const docType = options.docType || 'INVOICE';
    const rec = options.receipt || null;
    const isParkAndSale = (sale.sale_type === 'park_and_sale') || (!sale.sale_type && !sale.purchase_price);

    let make = sale.vehicle_make || '';
    let model = sale.vehicle_model || '';
    let year = sale.vehicle_year || '';
    const details = sale.vehicle_details || '';

    if (!make && details) {
        const parts = details.split(' ');
        make = parts[0] || 'NISSAN';
        const yearMatch = details.match(/\b(19\d\d|20\d\d)\b/);
        if (yearMatch) {
            year = yearMatch[0];
        }
        model = parts.slice(1).filter(p => !p.match(/\b(19\d\d|20\d\d)\b/) && !p.startsWith('(') && !p.endsWith(')')).join(' ') || 'URVAN';
    }
    if (!make) make = 'NISSAN';
    if (!model) model = 'URVAN';
    if (!year) year = '2022';

    const regNo = (sale.vehicle_reg_no || sale.plate_no || '9092').toString().toUpperCase();
    const isAr = isInvoiceArabic();
    const saleMode = isAr
        ? (isParkAndSale ? 'عرض وبيع (سيارة عميل)' : 'مخزون المعرض')
        : (isParkAndSale ? 'PARK AND SALE (CUSTOMER CAR)' : 'OWN INVENTORY');

    const salePrice = parseFloat(sale.sale_price || sale.sold_price) || 0;
    const taxableAmount = parseFloat(sale.taxable_amount) || 0;
    const vatAmount = parseFloat(sale.vat_amount) || 0;
    const transferFee = parseFloat(sale.ownership_transfer_fee || sale.transfer_fee) || 0;
    const totalAmount = parseFloat(sale.total_amount) || (salePrice + vatAmount + transferFee);

    const paymentHistory = sale.payment_history || [];
    const totalPaid = paymentHistory.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    const balanceDue = Math.max(0, totalAmount - totalPaid);

    const chk = (typeof window.getSaleDeliveryChecklist === 'function')
        ? window.getSaleDeliveryChecklist(sale)
        : (sale.delivery_checklist || {});

    let docNo = sale.invoice_number || sale.sale_id || 'INV-000001';
    let docDate = sale.sale_date || '';
    if (rec) {
        docNo = rec.receipt_no || options.receiptNo || 'REC-000001';
        if (rec.date) docDate = rec.date;
    }
    if (docDate && docDate.includes('-')) {
        docDate = docDate.split('-').reverse().join('/');
    }
    if (!docDate) {
        const today = new Date();
        docDate = String(today.getDate()).padStart(2, '0') + '/' + String(today.getMonth() + 1).padStart(2, '0') + '/' + today.getFullYear();
    }

    const buyerName = (sale.customer_name || 'SOFT TOUCH PAPER PRODUCTS FACTORY').toUpperCase();
    const buyerCpr = sale.customer_cpr || '56247-13';
    let description = sale.description || '';
    if (!description) {
        if (docType === 'RECEIPT') {
            description = isAr ? `دفعة مقدمة لمركبة ${make} ${model}` : `ADVANCE PAYMENT FOR ${make} ${model}`;
        } else {
            description = isAr ? `فاتورة ضريبية لمركبة ${make} ${model} (${year})` : `TAX INVOICE FOR ${make} ${model} (${year})`;
        }
    }

    const fmtBhd = (num) => {
        const val = parseFloat(num) || 0;
        return (val % 1 === 0 ? val.toFixed(0) : val.toFixed(3)) + (isAr ? ' د.ب' : '/-BHD');
    };

    let payMode = 'BENIFIT';
    if (rec && rec.payment_mode) {
        payMode = rec.payment_mode.toUpperCase();
    } else if (paymentHistory.length > 0 && paymentHistory[0].payment_mode) {
        payMode = paymentHistory[0].payment_mode.toUpperCase();
    } else if (sale.payment_mode) {
        payMode = sale.payment_mode.toUpperCase();
    }
    if (payMode.includes('BENEFIT')) payMode = 'BENIFIT';
    const payModeArMap = { 'BENIFIT': 'بنفت باي', 'BENEFIT': 'بنفت باي', 'CASH': 'نقداً', 'BANK TRANSFER': 'تحويل بنكي', 'CHEQUE': 'شيك بنكي', 'CREDIT CARD': 'بطاقة ائتمان', 'LOAN': 'تمويل بنكي' };
    const payModeDisp = isAr ? (payModeArMap[payMode] || payMode) : payMode;
    const docBadgeText = isAr ? (docType === 'RECEIPT' ? 'سند قبض' : 'فاتورة ضريبية') : docType;

    let advanceAmt = totalPaid;
    let balanceAmt = balanceDue;
    if (rec) {
        advanceAmt = parseFloat(rec.amount) || 0;
        balanceAmt = parseFloat(rec.balance_after) !== undefined ? parseFloat(rec.balance_after) : balanceDue;
    }

    return `
        <div class="sahara-invoice-doc" dir="${isAr ? 'rtl' : 'ltr'}">
            <div class="sahara-header d-flex justify-content-between align-items-center mb-3">
                <div class="sahara-header-logo" style="min-width: 200px;">
                    <img src="${getOriginalLogoUrl()}" alt="Sahara Motors W.L.L." style="max-height: 58px; max-width: 220px; object-fit: contain;">
                </div>

                <div class="sahara-badge-wrapper text-center">
                    <div class="d-inline-flex align-items-center justify-content-center">
                        <span style="color: #dc2626; font-size: 26px; font-weight: 900; letter-spacing: -2px; font-style: italic; margin-right: 4px;">//</span>
                        <div style="background-color: #0b2347; color: #ffffff; padding: 7px 32px; border-radius: 6px; font-weight: 900; font-size: 20px; letter-spacing: ${isAr ? '0' : '2.5px'}; text-transform: uppercase; box-shadow: 0 2px 6px rgba(11,35,71,0.25);">
                            ${docBadgeText}
                        </div>
                        <span style="color: #dc2626; font-size: 26px; font-weight: 900; letter-spacing: -2px; font-style: italic; margin-left: 4px;">\\\\</span>
                    </div>
                </div>

                <div class="${isAr ? 'text-start' : 'text-end'}" style="min-width: 200px;">
                    <div class="fw-bold" style="color: #0b2347; font-size: 13.5px;">${isAr ? 'شركة سيارات الصحراء ذ.م.م' : 'SAHARA MOTORS W.L.L.'}</div>
                    <div class="text-muted" style="font-size: 11.5px;">${isAr ? 'مملكة البحرين • سجل تجاري: 139456-3' : 'Kingdom of Bahrain &bull; CR: 98214-1'}</div>
                </div>
            </div>

            <div class="sahara-meta-bar d-flex justify-content-between align-items-center pb-2 mb-3" style="border-bottom: 2px solid #e2e8f0;">
                <div class="fw-bold" style="color: #0b2347; font-size: 13px;">
                    <i class="far fa-calendar-alt text-primary me-1"></i> ${isAr ? 'التاريخ:' : 'DATE:'} <span class="font-monospace text-dark" dir="ltr">${docDate}</span>
                </div>
                <div class="sahara-vat-pill text-center" style="background: #ffffff; border: 1.5px solid #0284c7; color: #0b2347; padding: 4px 22px; border-radius: 30px; font-weight: 800; font-size: 12.5px; letter-spacing: ${isAr ? '0' : '0.5px'};">
                    ${isAr ? 'الرقم الضريبي: 220016566000002' : 'VAT ACCOUNT NO: 220016566000002'}
                </div>
                <div class="fw-bold ${isAr ? 'text-start' : 'text-end'}" style="color: #0b2347; font-size: 13px;">
                    <i class="far fa-file-alt text-primary me-1"></i> ${isAr ? (docType === 'RECEIPT' ? 'رقم الإيصال:' : 'رقم الفاتورة:') : (docType === 'RECEIPT' ? 'RECEIPT NO:' : 'INVOICE NO:')} <span class="font-monospace text-dark" dir="ltr">${docNo}</span>
                </div>
            </div>

            <div class="sahara-section mb-3">
                <div class="sahara-ribbon">
                    <i class="fas fa-user"></i> ${isAr ? 'بيانات المشتري' : 'BUYER DETAILS'}
                </div>
                <table class="sahara-table">
                    <tr>
                        <th style="width: 250px;">${isAr ? 'اسم المشتري' : 'BUYER NAME'}</th>
                        <td>${buyerName}</td>
                    </tr>
                    <tr>
                        <th>${isAr ? 'رقم البطاقة الذكية' : 'BUYER CPR NUMBER'}</th>
                        <td class="font-monospace" dir="ltr">${buyerCpr}</td>
                    </tr>
                    <tr>
                        <th>${isAr ? 'البيان / الوصف' : 'DESCRIPTION'}</th>
                        <td>${description}</td>
                    </tr>
                </table>
            </div>

            <div class="sahara-section mb-3">
                <div class="sahara-ribbon">
                    <i class="fas fa-car"></i> ${isAr ? 'بيانات المركبة' : 'VEHICLE DETAILS'}
                </div>
                <table class="sahara-table">
                    <tr>
                        <th style="width: 250px;">${isAr ? 'الشركة المصنعة' : 'MAKE'}</th>
                        <td>${make}</td>
                    </tr>
                    <tr>
                        <th>${isAr ? 'الموديل' : 'MODEL'}</th>
                        <td>${model}</td>
                    </tr>
                    <tr>
                        <th>${isAr ? 'سنة الصنع' : 'YEAR'}</th>
                        <td class="font-monospace" dir="ltr">${year}</td>
                    </tr>
                    <tr>
                        <th>${isAr ? 'رقم اللوحة' : 'REG NO'}</th>
                        <td class="font-monospace fw-bold" dir="ltr">${regNo}</td>
                    </tr>
                    <tr>
                        <th>${isAr ? 'نوع البيع' : 'SALE MODE'}</th>
                        <td class="fw-bold">${saleMode}</td>
                    </tr>
                </table>
            </div>

            <div class="sahara-section mb-3">
                <div class="sahara-ribbon">
                    <i class="fas fa-coins"></i> ${isAr ? 'تفاصيل الدفع' : 'PAYMENT DETAILS'}
                </div>
                <table class="sahara-table">
                    <tr>
                        <th style="width: 280px;">${isAr ? 'مبلغ البيع المتفق عليه' : 'SOLD AMOUNT'}</th>
                        <td class="font-monospace">${fmtBhd(salePrice)}</td>
                    </tr>
                    <tr>
                        <th>${isAr ? 'المبلغ الخاضع للضريبة' : 'TAXABLE AMOUNT'}</th>
                        <td class="font-monospace">${fmtBhd(taxableAmount)} ${isAr ? '(آلية هامش الربح)' : '(PROFIT MARGIN MECHANISM)'}</td>
                    </tr>
                    <tr>
                        <th>${isAr ? 'ضريبة القيمة المضافة 10% على الهامش' : 'VAT @ 10% ON TAXABLE AMOUNT'}</th>
                        <td class="font-monospace">${fmtBhd(vatAmount)} ${isAr ? '(آلية هامش الربح)' : '(PROFIT MARGIN MECHANISM)'}</td>
                    </tr>
                    <tr>
                        <th>${isAr ? 'رسوم نقل الملكية' : 'OWNERSHIP TRANSFER FEE'}</th>
                        <td class="font-monospace">${fmtBhd(transferFee)}</td>
                    </tr>
                    <tr class="row-total-dark">
                        <th>${isAr ? 'الإجمالي شاملاً الضريبة' : 'TOTAL AMOUNT INCLUDE VAT'}</th>
                        <td class="font-monospace">${fmtBhd(totalAmount)}</td>
                    </tr>
                    <tr class="row-advance">
                        <th>${isAr ? 'الدفعة المقدمة' : 'ADVANCE PAYMENT'}</th>
                        <td class="font-monospace">${fmtBhd(advanceAmt)}</td>
                    </tr>
                    <tr class="row-balance">
                        <th>${isAr ? 'المتبقي للدفع' : 'BALANCE PAYMENT'}</th>
                        <td class="font-monospace">${balanceAmt <= 0 ? (isAr ? '0 د.ب (مسدد)' : '0/BHD (SETTLED)') : fmtBhd(balanceAmt)}</td>
                    </tr>
                    <tr>
                        <th>${isAr ? 'طريقة الدفع' : 'PAYMENT MODE'}</th>
                        <td class="fw-bold">${payModeDisp}</td>
                    </tr>
                </table>
            </div>

            <div class="sahara-section mb-3">
                <div class="sahara-ribbon">
                    <i class="fas fa-clipboard-list"></i> ${isAr ? 'الشروط والأحكام' : 'TERMS &amp; CONDITIONS'}
                </div>
                <table class="terms-table">
                    <thead>
                        <tr style="background: #e0f2fe; color: #0369a1; font-weight: 800; font-size: 11.5px; border-bottom: 2px solid #0284c7;">
                            <th style="width: 50%; padding: 6px 12px; text-align: left;">
                                <i class="fas fa-globe me-1"></i> ENGLISH
                            </th>
                            <th style="width: 50%; padding: 6px 12px; text-align: right; font-family: Tahoma, 'Segoe UI', 'Noto Sans Arabic', sans-serif;" dir="rtl">
                                العربية <i class="fas fa-language ms-1"></i>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td class="terms-en" style="width: 50%; padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; font-size: 11px; line-height: 1.45;">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">1</span>
                                    <div>The Person Buying The Vehicle Has Personally And Mechanically Checked The Vehicle And Made The Decision To Buy The Vehicle After Understanding The Current Condition Of The Vehicle And Given The Payment.</div>
                                </div>
                            </td>
                            <td class="terms-ar" style="width: 50%; padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; font-size: 11px; line-height: 1.45;" dir="rtl">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">1</span>
                                    <div>قام مشتري المركبة بفحصها شخصياً وفنياً وميكانيكياً، واتخذ قرار الشراء بعد علمه التام بالحالة الراهنة للمركبة وقام بدفع المبلغ.</div>
                                </div>
                            </td>
                        </tr>

                        <tr>
                            <td class="terms-en" style="width: 50%; padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; font-size: 11px; line-height: 1.45;">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">2</span>
                                    <div>The Amount Paid Is Non-Refundable If The Buyer Withdraws From The Sale After Paying The Advance Payment Or The Full Amount - In Used Car. Alternatively, You Can Trade In Any Other Vehicle Currently Available At SAHARA MOTORS WLL For The Same Price Or Equivalent Value Within 10 Days. This Condition Will Not Be Valid After 10 Days.</div>
                                </div>
                            </td>
                            <td class="terms-ar" style="width: 50%; padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; font-size: 11px; line-height: 1.45;" dir="rtl">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">2</span>
                                    <div>المبلغ المدفوع غير قابل للاسترداد في حال تراجع المشتري عن الشراء بعد دفع العربون أو كامل المبلغ في السيارات المستعملة. كبديل، يمكن استبدالها بأي سيارة أخرى متوفرة لدى صحارى موتورز بنفس السعر أو القيمة المعادلة خلال 10 أيام، ولا يسري هذا الشرط بعد انقضاء 10 أيام.</div>
                                </div>
                            </td>
                        </tr>

                        <tr>
                            <td class="terms-en" style="width: 50%; padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; font-size: 11px; line-height: 1.45;">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">3</span>
                                    <div>The Vehicle Buyer Has To Pay The Full Amount Within 3 Working Days After The Advance Payment Is Made And The Vehicle Is Reserved. Otherwise SAHARA MOTORS WLL Can Sell The Vehicle To Other Customers.</div>
                                </div>
                            </td>
                            <td class="terms-ar" style="width: 50%; padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; font-size: 11px; line-height: 1.45;" dir="rtl">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">3</span>
                                    <div>يلتزم مشتري المركبة بسداد كامل المبلغ خلال 3 أيام عمل من تاريخ دفع العربون وحجز المركبة، وبخلاف ذلك يحق لشركة صحارى موتورز بيع المركبة لعميل آخر.</div>
                                </div>
                            </td>
                        </tr>

                        <tr>
                            <td class="terms-en" style="width: 50%; padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; font-size: 11px; line-height: 1.45;">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">4</span>
                                    <div>SAHARA MOTORS WLL Shall Transfer The Ownership Within Three Working Days Of Receipt Of The Full Sale Amount. If There Is Any Kind Of Traffic Case Or Criminal Case In The Name Of The Person Buying The Vehicle, He Has To Solve It And SAHARA MOTORS WLL Will Not Be Responsible For This.</div>
                                </div>
                            </td>
                            <td class="terms-ar" style="width: 50%; padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; font-size: 11px; line-height: 1.45;" dir="rtl">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">4</span>
                                    <div>تقوم شركة صحارى موتورز بنقل الملكية خلال ثلاثة أيام عمل من استلام كامل مبلغ البيع. وإذا كان هناك أي قضية مرورية أو جنائية باسم المشتري فعليه حلها دون أدنى مسؤولية على صحارى موتورز.</div>
                                </div>
                            </td>
                        </tr>

                        <tr>
                            <td class="terms-en" style="width: 50%; padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; font-size: 11px; line-height: 1.45;">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">5</span>
                                    <div>SAHARA MOTORS WLL Does Not Take Responsibility For Any Mechanical Or Technical Problems That Arise On The Vehicle After The Sale.</div>
                                </div>
                            </td>
                            <td class="terms-ar" style="width: 50%; padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; font-size: 11px; line-height: 1.45;" dir="rtl">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">5</span>
                                    <div>لا تتحمل شركة صحارى موتورز أي مسؤولية عن أية أعطال ميكانيكية أو فنية قد تطرأ على المركبة بعد إتمام عملية البيع.</div>
                                </div>
                            </td>
                        </tr>

                        <tr>
                            <td class="terms-en" style="width: 50%; padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; font-size: 11px; line-height: 1.45;">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">6</span>
                                    <div>Buyer Has To Pay For Vehicle Ownership Transfer Fees Include 10.BD Documents Clearance Fees.</div>
                                </div>
                            </td>
                            <td class="terms-ar" style="width: 50%; padding: 8px 12px; vertical-align: top; border-bottom: 1px solid #e2e8f0; font-size: 11px; line-height: 1.45;" dir="rtl">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">6</span>
                                    <div>يلتزم المشتري بدفع رسوم نقل ملكية المركبة متضمنة 10 دنانير بحرينية رسوم تخليص المعاملات.</div>
                                </div>
                            </td>
                        </tr>

                        <tr>
                            <td class="terms-en" style="width: 50%; padding: 8px 12px; vertical-align: top; font-size: 11px; line-height: 1.45;">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">7</span>
                                    <div class="fw-bold">Both Parties Read And Agreed The Terms &amp; Conditions.</div>
                                </div>
                            </td>
                            <td class="terms-ar" style="width: 50%; padding: 8px 12px; vertical-align: top; font-size: 11px; line-height: 1.45;" dir="rtl">
                                <div class="d-flex gap-2 align-items-start">
                                    <span class="term-badge">7</span>
                                    <div class="fw-bold">أقر الطرفان بقراءة كافة الشروط والأحكام المذكورة أعلاه والموافقة عليها والتوقيع بموجبها.</div>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <!-- DELIVERY & CLIENT HANDOVER CHECKLIST / قائمة تسليم المستندات والمركبة -->
            <div class="sahara-delivery-checklist mt-3 mb-3" style="border: 1.5px solid #081a36; border-radius: 4px; overflow: hidden; page-break-inside: avoid;">
                <div class="d-flex justify-content-between align-items-center px-3 py-1.5" style="background-color: #081a36; color: #ffffff;">
                    <span style="font-size: 11px; font-weight: 800; letter-spacing: 0.5px;">
                        <i class="fas fa-clipboard-check me-1.5 text-warning"></i> DELIVERY &amp; CLIENT HANDOVER CHECKLIST
                    </span>
                    <span style="font-size: 10.5px; font-weight: 700;" dir="rtl">
                        قائمة تسليم المستندات والمركبة للمشتري
                    </span>
                </div>
                <div style="background-color: #f8fafc; padding: 8px 12px;">
                    <table style="width: 100%; border-collapse: separate; border-spacing: 6px;">
                        <tbody>
                            <tr>
                                ${(typeof window.renderInvoiceChecklistItem === 'function' ? window.renderInvoiceChecklistItem : renderInvoiceChecklistItem)('Invoice Signed', 'فاتورة موقعة', chk.invoice_signed)}
                                ${(typeof window.renderInvoiceChecklistItem === 'function' ? window.renderInvoiceChecklistItem : renderInvoiceChecklistItem)('Payment Cleared', 'سداد كامل المبلغ', chk.payment_cleared)}
                                ${(typeof window.renderInvoiceChecklistItem === 'function' ? window.renderInvoiceChecklistItem : renderInvoiceChecklistItem)('Insurance Issued', 'وثيقة التأمين', chk.insurance_issued)}
                                ${(typeof window.renderInvoiceChecklistItem === 'function' ? window.renderInvoiceChecklistItem : renderInvoiceChecklistItem)('RC Transfer Initiated', 'نقل الملكية بالمرور', chk.rc_transfer)}
                            </tr>
                            <tr>
                                ${(typeof window.renderInvoiceChecklistItem === 'function' ? window.renderInvoiceChecklistItem : renderInvoiceChecklistItem)('Agreement', 'عقد البيع والاتفاقية', chk.agreement)}
                                ${(typeof window.renderInvoiceChecklistItem === 'function' ? window.renderInvoiceChecklistItem : renderInvoiceChecklistItem)('Delivery Note', 'سند استلام المركبة', chk.delivery_note)}
                                ${(typeof window.renderInvoiceChecklistItem === 'function' ? window.renderInvoiceChecklistItem : renderInvoiceChecklistItem)('Vehicle Condition Certificate', 'شهادة فحص الحالة', chk.condition_cert, 'colspan="2"')}
                            </tr>
                        </tbody>
                    </table>
                    <div class="mt-2 pt-1 border-top text-center" style="font-size: 9.5px; color: #475569; border-color: #cbd5e1 !important;">
                        <span>The undersigned Payee / Buyer hereby confirms receiving all verified items, official documents, and the vehicle in satisfactory condition.</span>
                        <span class="mx-2 text-muted">|</span>
                        <span dir="rtl" style="font-weight: 600;">يقر المشتري أدناه باستلام كافة المستندات والبنود المحددة أعلاه واستلام المركبة بحالة مطابقة للشروط والمواصفات.</span>
                    </div>
                </div>
            </div>

            <div class="d-flex justify-content-between align-items-end mt-4 mb-3 px-3" style="page-break-inside: avoid;">
                <div class="text-center" style="width: 250px;">
                    <div style="font-weight: 800; font-size: 13.5px; color: #0b2347; letter-spacing: ${isAr ? '0' : '1px'}; margin-bottom: 50px;">${isAr ? 'توقيع المعرض / البائع' : 'DEALER'}</div>
                    <div style="border-bottom: 1.8px solid #0b2347; width: 100%;"></div>
                </div>
                <div class="text-center" style="width: 250px;">
                    <div style="font-weight: 800; font-size: 13.5px; color: #0b2347; letter-spacing: ${isAr ? '0' : '1px'}; margin-bottom: 50px;">${isAr ? 'توقيع المشتري / المستلم' : 'PAYEE'}</div>
                    <div style="border-bottom: 1.8px solid #0b2347; width: 100%;"></div>
                </div>
            </div>

            <div class="sahara-footer-bar mt-3 text-center" style="background-color: #081a36; color: #ffffff; padding: 10px 16px; border-radius: 4px; font-weight: 700; font-size: 11px; letter-spacing: 0.3px;">
                <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <span><i class="far fa-id-card me-1 text-info"></i> ${isAr ? 'السجل التجاري: 139456-3' : 'CR: 139456-3'}</span>
                    <span class="text-secondary">|</span>
                    <span><i class="fas fa-phone-alt me-1 text-info"></i> ${isAr ? 'هاتف: 17553868' : 'TEL: 17553868'}</span>
                    <span class="text-secondary">|</span>
                    <span><i class="fas fa-map-marker-alt me-1 text-info"></i> ${isAr ? 'الموقع: سلماباد، البحرين' : 'LOC: SALMABAD, BAHRAIN'}</span>
                    <span class="text-secondary">|</span>
                    <span><i class="far fa-envelope me-1 text-info"></i> ${isAr ? 'البريد: SAHARAMOTORS.BH@GMAIL.COM' : 'E-MAIL: SAHARAMOTORS.BH@GMAIL.COM'}</span>
                </div>
            </div>
        </div>
    `;
}


    window.printActiveInvoice = function (saleId) {
        const isAr = isInvoiceArabic();
        const sale = findSaleRecord(saleId);
        if (!sale) {
            if (window.Swal) Swal.fire({
                icon: 'warning',
                title: isAr ? 'لم يتم العثور على سجل البيع' : 'Sale Record Not Found',
                text: isAr ? 'تعذر العثور على عملية البيع للطباعة.' : 'Could not find the sale entry to print.'
            });
            return;
        }

        const invoiceContent = getSaharaTemplateHtml(sale, { docType: 'INVOICE' });
        const invoiceCss = typeof getSaharaInvoiceCss === 'function' ? getSaharaInvoiceCss() : '';

        const printWin = window.open('', '_blank', 'width=980,height=900');
        if (!printWin) {
            alert(isAr ? 'يرجى السماح بالنوافذ المنبثقة لطباعة الفاتورة.' : 'Please allow popups in your browser to print the invoice.');
            return;
        }
        printWin.document.write(`<!DOCTYPE html>
<html lang="${isAr ? 'ar' : 'en'}" dir="${isAr ? 'rtl' : 'ltr'}">
<head>
    <meta charset="utf-8">
    <title>${isAr ? 'فاتورة ضريبية رسمية - ' : 'Official Tax Invoice - '}${sale.invoice_number || 'INV'}</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        ${invoiceCss}
        @media print {
            body { padding: 0 !important; background: #ffffff !important; }
            .sahara-invoice-doc { border: none !important; box-shadow: none !important; padding: 0 !important; max-width: 100% !important; }
            .no-print { display: none !important; }
        }
    </style>
</head>
<body>
    <div class="no-print p-3 bg-light border-bottom d-flex justify-content-between align-items-center mb-3">
        <div>
            <strong class="text-dark">${isAr ? 'فاتورة ضريبية رسمية - سيارات الصحراء' : 'Official Sahara Motors Tax Invoice'}</strong> — <span class="font-monospace text-primary fw-bold" dir="ltr">#${sale.invoice_number || sale.sale_id}</span>
        </div>
        <div>
            <button class="btn btn-primary btn-sm px-3 fw-bold" onclick="window.print()"><i class="fas fa-print me-1"></i> ${isAr ? 'طباعة الفاتورة' : 'Print Invoice'}</button>
            <button class="btn btn-outline-secondary btn-sm px-3 ms-2" onclick="window.close()">${isAr ? 'إغلاق' : 'Close'}</button>
        </div>
    </div>
    ${invoiceContent}
</body>
</html>`);
        printWin.document.close();
        printWin.focus();
        setTimeout(() => {
            try { printWin.print(); } catch (e) {}
        }, 400);
    };

    window.printPaymentReceipt = function (saleId, paymentIdx) {
        const isAr = isInvoiceArabic();
        const sale = findSaleRecord(saleId);
        if (!sale) {
            if (window.Swal) Swal.fire({
                icon: 'warning',
                title: isAr ? 'لم يتم العثور على سجل البيع' : 'Sale Record Not Found',
                text: isAr ? 'تعذر العثور على عملية البيع لطباعة الإيصال.' : 'Could not find the sale entry to print receipt.'
            });
            return;
        }

        const paymentHistory = getNormalizedPaymentHistory(sale);
        const idx = (typeof paymentIdx === 'number' && paymentIdx >= 0) ? paymentIdx : (paymentHistory.length - 1);
        const rec = paymentHistory[idx] || (paymentHistory.length > 0 ? paymentHistory[0] : null);
        if (!rec) {
            if (window.Swal) Swal.fire({
                icon: 'info',
                title: isAr ? 'لا يوجد إيصال' : 'No Receipt Found',
                text: isAr ? 'لا توجد معاملة دفع مسجلة لهذه الفاتورة بعد.' : 'No payment transaction registered yet for this invoice.'
            });
            return;
        }

        const receiptContent = getSaharaReceiptTemplateHtml(sale, { receipt: rec });
        const invoiceCss = typeof getSaharaInvoiceCss === 'function' ? getSaharaInvoiceCss() : '';

        const printWin = window.open('', '_blank', 'width=900,height=800');
        if (!printWin) {
            alert(isAr ? 'يرجى السماح بالنوافذ المنبثقة لطباعة الإيصال.' : 'Please allow popups to print the receipt.');
            return;
        }
        printWin.document.write(`<!DOCTYPE html>
<html lang="${isAr ? 'ar' : 'en'}" dir="${isAr ? 'rtl' : 'ltr'}">
<head>
    <meta charset="utf-8">
    <title>${isAr ? 'إيصال دفع رسمي - ' : 'Official Payment Receipt - '}${rec.receipt_no}</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        ${invoiceCss}
        @media print {
            body { padding: 0 !important; background: #ffffff !important; }
            .sahara-receipt-doc { border: none !important; box-shadow: none !important; padding: 0 !important; max-width: 100% !important; }
            .no-print { display: none !important; }
        }
    </style>
</head>
<body>
    <div class="no-print p-3 bg-light border-bottom d-flex justify-content-between align-items-center mb-3">
        <div>
            <strong class="text-dark">${isAr ? 'سند قبض رسمي - سيارات الصحراء' : 'Official Payment Voucher Receipt'}</strong> — <span class="font-monospace text-success fw-bold" dir="ltr">#${rec.receipt_no}</span>
        </div>
        <div>
            <button class="btn btn-success btn-sm px-3 fw-bold" onclick="window.print()"><i class="fas fa-print me-1"></i> ${isAr ? 'طباعة الإيصال' : 'Print Receipt'}</button>
            <button class="btn btn-outline-secondary btn-sm px-3 ms-2" onclick="window.close()">${isAr ? 'إغلاق' : 'Close'}</button>
        </div>
    </div>
    ${receiptContent}
</body>
</html>`);
        printWin.document.close();
        printWin.focus();
        setTimeout(() => {
            try { printWin.print(); } catch (e) {}
        }, 400);
    };

    // Open Bahrain Official Receipt Voucher Modal (Legacy fallback)
    window.openSaleReceipt = function (saleId) {
        if (window.SaharaERP && window.SaharaERP.showSaleReceiptModal) {
            window.SaharaERP.showSaleReceiptModal(saleId);
        } else {
            selectSaleForSplit(saleId);
        }
    };

window.getSaharaInvoiceCss = getSaharaInvoiceCss;
window.getSaharaReceiptTemplateHtml = getSaharaReceiptTemplateHtml;
window.getSaharaTemplateHtml = getSaharaTemplateHtml;
window.generateSaharaTaxInvoiceHtml = function(sale) { return getSaharaTemplateHtml(sale, { docType: 'INVOICE' }); };
window.generateSaharaReceiptHtml = function(sale, rec) { return getSaharaReceiptTemplateHtml(sale, { receipt: rec }); };
window.printActiveInvoice = printActiveInvoice;
window.printPaymentReceipt = printPaymentReceipt;
window.openSaleReceipt = openSaleReceipt;
