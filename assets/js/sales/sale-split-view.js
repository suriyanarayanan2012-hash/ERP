/**
 * Sahara Motors ERP - Sale Split-Screen & Payment History Controller
 * Manages responsive split-mode view, active selection, and live payment processing.
 */
(function (window, document) {
    'use strict';

    // Sidebar toggle (mobile drawer support only, desktop fixed 260px)
    window.toggleSplitSidebar = function () {
        var sidebar = document.getElementById('sidebarMenu');
        if (sidebar && window.innerWidth < 992) {
            sidebar.classList.toggle('show');
        }
    };


    // ========== SIDEBAR AUTO-COLLAPSE & HOVER-EXPAND CONTROLLER ==========
    function attachSidebarHoverEvents() {
        if (typeof document === 'undefined') return;
        var sidebar = document.getElementById('sidebarMenu');
        if (!sidebar || sidebar._splitHoverAttached) return;
        sidebar._splitHoverAttached = true;

        sidebar.addEventListener('mouseenter', function () {
            if (document.body && document.body.classList.contains('split-sidebar-collapsed')) {
                sidebar.classList.add('sidebar-hover-expanded');
            }
        });

        sidebar.addEventListener('mouseleave', function () {
            sidebar.classList.remove('sidebar-hover-expanded');
        });
    }

    // ========== SPLIT-SCREEN CONTROLLER ==========
    window.selectSaleForSplit = function (saleId, event) {
        if (event && event.stopPropagation) {
            // keep default behavior
        }
        window.currentSelectedSaleId = saleId;
        const saleList = JSON.parse(localStorage.getItem('sale_data')) || [];
        const sale = (typeof window.findSaleRecord === 'function')
            ? window.findSaleRecord(saleId)
            : saleList.find(s => 
                s.sale_id === saleId || 
                s.invoice_number === saleId ||
                (s.sale_id && saleId && s.sale_id.toLowerCase() === String(saleId).toLowerCase()) ||
                (s.invoice_number && saleId && s.invoice_number.toLowerCase() === String(saleId).toLowerCase())
            );
        if (!sale) return;
        window.activeSelectedSale = sale;
        window.currentSelectedSaleId = sale.sale_id || sale.invoice_number;

        const tableCol = document.getElementById('salesTableCol');
        const detailCol = document.getElementById('salesDetailCol');
        const btnExitSplit = document.getElementById('btnExitSplit');

        const wasSplitActive = Boolean(window.isSplitModeActive);
        window.isSplitModeActive = true;

        // Auto-collapse sidebar to maximize split screen workspace
        if (typeof document !== 'undefined' && document.body) {
            document.body.classList.add('split-sidebar-collapsed');
            attachSidebarHoverEvents();
        }

        if (tableCol && detailCol) {
            tableCol.classList.remove('col-12', 'col-lg-3', 'col-xl-3', 'col-lg-5', 'col-xl-5');
            tableCol.classList.add('is-split', 'col-lg-4', 'col-xl-4');
            detailCol.classList.remove('d-none', 'col-lg-7', 'col-xl-7', 'col-lg-9', 'col-xl-9');
            detailCol.classList.add('col-lg-8', 'col-xl-8');
        }

        // If split view was just activated, re-render left directory table with ONLY Invoice No, Customer Name & Mobile No
        if (!wasSplitActive) {
            if (typeof loadSales === 'function') loadSales();
        } else {
            // Highlight active row in table
            document.querySelectorAll('#saleTableBody tr').forEach(tr => {
                if (tr.getAttribute('data-sale-id') === saleId || tr.getAttribute('data-sale-id') === sale.sale_id) {
                    tr.classList.add('sale-row-active');
                } else {
                    tr.classList.remove('sale-row-active');
                }
            });
        }

        // Render Invoice & Payment History in Right Panel
        renderSaleDetail(sale);
    };

    window.closeSplitScreen = function () {
        window.currentSelectedSaleId = null;
        window.activeSelectedSale = null;
        window.isSplitModeActive = false;

        // Restore normal expanded sidebar when split screen is closed
        if (typeof document !== 'undefined' && document.body) {
            document.body.classList.remove('split-sidebar-collapsed');
            const sidebar = document.getElementById('sidebarMenu');
            if (sidebar) sidebar.classList.remove('sidebar-hover-expanded');
        }

        const tableCol = document.getElementById('salesTableCol');
        const detailCol = document.getElementById('salesDetailCol');
        const btnExitSplit = document.getElementById('btnExitSplit');

        if (tableCol && detailCol) {
            tableCol.classList.remove('is-split', 'col-lg-3', 'col-xl-3', 'col-lg-4', 'col-xl-4', 'col-lg-5', 'col-xl-5');
            tableCol.classList.add('col-12');
            detailCol.classList.remove('col-lg-7', 'col-xl-7', 'col-lg-8', 'col-xl-8', 'col-lg-9', 'col-xl-9');
            detailCol.classList.add('d-none');
        }

        document.querySelectorAll('#saleTableBody tr').forEach(tr => tr.classList.remove('sale-row-active'));

        // Restore full 15-column table
        if (typeof loadSales === 'function') loadSales();
    };

    // ========== RENDER INVOICE & PAYMENT HISTORY (Matches User Sample Design) ==========

    window.renderSaleDetail = function (sale) {
        if (!sale) return;
        window.activeSelectedSale = sale;
        window.currentSelectedSaleId = sale.sale_id || sale.invoice_number;

        const isParkAndSale = (sale.sale_type === 'park_and_sale') || (!sale.sale_type && !sale.purchase_price);
        const salePrice = parseFloat(sale.sale_price || sale.sold_price) || 0;
        const vatAmount = parseFloat(sale.vat_amount) || 0;
        const transferFee = parseFloat(sale.ownership_transfer_fee || sale.transfer_fee) || 0;
        const totalAmount = parseFloat(sale.total_amount) || (salePrice + vatAmount + transferFee);
        const taxableAmount = parseFloat(sale.taxable_amount) || 0;

        // Payment History Array
        const paymentHistory = getNormalizedPaymentHistory(sale);
        const totalPaid = paymentHistory.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
        const balanceDue = Math.max(0, totalAmount - totalPaid);
        const isFullyPaid = balanceDue <= 0.001;
        const chk = (typeof getSaleDeliveryChecklist === 'function') ? getSaleDeliveryChecklist(sale) : {};
        const completedChecklistCount = Object.values(chk).filter(Boolean).length;
        const isChecklistComplete = completedChecklistCount === 7;

        const container = document.getElementById('salesDetailContent');
        if (!container) return;

        let historyRowsHtml = '';
        if (paymentHistory.length === 0) {
            historyRowsHtml = `
                <tr>
                    <td colspan="7" class="text-center py-4 text-muted">
                        <i class="fas fa-clock fa-2x mb-2 text-secondary"></i><br>
                        No payments recorded yet. Click <strong>Record Payment</strong> above to record the initial deposit.
                    </td>
                </tr>
            `;
        } else {
            paymentHistory.forEach((rec, idx) => {
                const pAmt = parseFloat(rec.amount) || 0;
                historyRowsHtml += `
                    <tr>
                        <td class="fw-bold text-muted ps-3">${idx + 1}</td>
                        <td>
                            <strong class="text-primary font-monospace">${rec.receipt_no || ('REC-' + (idx + 1))}</strong>
                        </td>
                        <td>
                            <small class="fw-semibold text-dark">${rec.date || '-'}</small>
                            ${rec.time ? `<br><small class="text-muted" style="font-size: 11px;">${rec.time}</small>` : ''}
                        </td>
                        <td>
                            <span class="badge bg-light text-dark border px-2 py-1" style="font-size: 11px;">${rec.type || 'Payment'}</span>
                        </td>
                        <td>
                            <span class="badge bg-secondary px-2 py-1" style="font-size: 11px;">${(rec.payment_mode || 'BenefitPay').toUpperCase()}</span>
                            ${rec.reference ? `<br><small class="text-muted font-monospace" style="font-size: 10px;">Ref: ${rec.reference}</small>` : ''}
                        </td>
                        <td class="text-end fw-bold text-success font-monospace">BHD ${pAmt.toFixed(3)}</td>
                        <td class="text-end pe-3">
                            <button class="btn btn-xs btn-outline-primary" onclick="printPaymentReceipt('${sale.sale_id || sale.invoice_number}', ${idx})" title="Print Receipt Voucher" style="padding: 3px 8px; font-size: 11.5px; border-radius: 4px;">
                                <i class="fas fa-print me-1"></i> Receipt
                            </button>
                        </td>
                    </tr>
                `;
            });
        }

        container.innerHTML = `
            <!-- TOP ACTION BAR & INVOICE TITLE (Matches Sample Design) -->
            <div class="d-flex justify-content-between align-items-start flex-wrap gap-3 pb-3 mb-3 border-bottom">
                <div>
                    <div class="d-flex align-items-center gap-2 mb-1">
                        <span class="badge px-2.5 py-1.5 fw-bold text-uppercase" style="background-color: #e0f2fe; color: #0284c7; border: 1px solid #bae6fd; font-size: 11.5px; border-radius: 6px;">
                            <i class="fas fa-car me-1"></i> ${isParkAndSale ? 'PARK & SALE' : 'OWN VEHICLE'}
                        </span>
                        <span class="fw-bolder text-dark font-monospace" style="font-size: 26px; letter-spacing: -0.5px;">${sale.invoice_number || sale.sale_id || 'INV-000001'}</span>
                    </div>
                    <div class="text-secondary fw-semibold ms-1" style="font-size: 15px;">${sale.customer_name || 'Customer'}</div>
                </div>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <button type="button" class="btn btn-sm btn-outline-secondary px-3 py-2 fw-semibold shadow-sm bg-white" onclick="printActiveInvoice('${sale.sale_id || sale.invoice_number}')" title="Print Bahrain Tax Invoice">
                        <i class="fas fa-print me-1.5 text-muted"></i> Print Invoice
                    </button>
                    <button type="button" class="btn btn-sm btn-success px-3.5 py-2 fw-bold shadow-sm" style="background-color: #10b981; border-color: #10b981;" onclick="openRecordPaymentModal('${sale.sale_id || sale.invoice_number}')" ${isFullyPaid ? 'disabled' : ''} title="Record Payment">
                        <i class="fas fa-credit-card me-1.5"></i> Record Payment <span class="fw-normal">(${isFullyPaid ? 'Settled' : 'BHD ' + balanceDue.toFixed(3)})</span>
                    </button>
                    <div class="dropdown">
                        <button class="btn btn-sm btn-outline-secondary px-2.5 py-2 shadow-sm bg-white dropdown-toggle" type="button" id="splitMoreDropdown" data-bs-toggle="dropdown" aria-expanded="false">
                            <i class="fas fa-ellipsis-h me-1 text-muted"></i> More
                        </button>
                        <ul class="dropdown-menu dropdown-menu-end shadow border-0" aria-labelledby="splitMoreDropdown" style="border-radius: 8px;">
                            <li><a class="dropdown-item py-2" href="../sale.html?edit_id=${encodeURIComponent(sale.sale_id || '')}"><i class="fas fa-edit me-2 text-primary"></i> Edit Sale</a></li>
                            <li><a class="dropdown-item py-2" href="javascript:void(0)" onclick="shareInvoiceWhatsApp('${sale.invoice_number || sale.sale_id}', '${(sale.customer_name || '').replace(/'/g, "\\'")}', '${balanceDue.toFixed(3)}')"><i class="fab fa-whatsapp me-2 text-success"></i> Share via WhatsApp</a></li>
                            <li><a class="dropdown-item py-2" href="javascript:void(0)" onclick="printActiveDeliveryNote('${sale.sale_id || sale.invoice_number}')"><i class="fas fa-truck me-2 text-primary"></i> Print Delivery Note</a></li>
                            <li><hr class="dropdown-divider"></li>
                            <li><a class="dropdown-item py-2 text-danger" href="javascript:void(0)" onclick="if(typeof deleteSaleById==='function'){deleteSaleById('${sale.sale_id || ''}', event);}"><i class="fas fa-trash me-2"></i> Delete Sale Record</a></li>
                            <li><hr class="dropdown-divider"></li>
                            <li><a class="dropdown-item py-2 text-secondary" href="javascript:void(0)" onclick="closeSplitScreen()"><i class="fas fa-times me-2"></i> Close Split View</a></li>
                        </ul>
                    </div>
                </div>
            </div>

            <!-- PENDING BALANCE DUE BANNER (Matches Sample Design) -->
            <div class="d-flex align-items-center justify-content-between p-3 mb-4 rounded-3" style="background-color: ${isFullyPaid ? '#ecfdf5' : '#fffbeb'}; border: 1px solid ${isFullyPaid ? '#bbf7d0' : '#fef3c7'};">
                <div class="d-flex align-items-center gap-3">
                    <div class="rounded-circle d-flex align-items-center justify-content-center shadow-sm" style="width: 44px; height: 44px; background-color: ${isFullyPaid ? '#10b981' : '#f59e0b'}; color: #ffffff; font-size: 18px; flex-shrink: 0;">
                        <i class="fas ${isFullyPaid ? 'fa-check' : 'fa-hourglass-half'}"></i>
                    </div>
                    <div>
                        <div class="fw-bold text-dark" style="font-size: 15px;">${isFullyPaid ? 'Payment Complete (No Balance Due)' : 'Pending Balance Due'}</div>
                        <div class="small text-muted mt-0.5">Sale Date: <strong>${sale.sale_date || '-'}</strong> <span class="mx-1.5 text-secondary">|</span> Salesperson: <strong>${sale.salesperson_id || sale.salesperson_name || 'STF-1001'}</strong></div>
                    </div>
                </div>
                <div class="d-flex align-items-center gap-4 text-end">
                    <div>
                        <div class="text-muted text-uppercase fw-semibold" style="font-size: 10.5px; letter-spacing: 0.5px;">Total Invoice</div>
                        <div class="fw-bold fs-6 text-dark font-monospace">BHD ${totalAmount.toFixed(3)}</div>
                    </div>
                    <div>
                        <div class="text-muted text-uppercase fw-semibold" style="font-size: 10.5px; letter-spacing: 0.5px;">Balance Due</div>
                        <div class="fw-bold fs-6 ${isFullyPaid ? 'text-success' : 'text-danger'} font-monospace">BHD ${balanceDue.toFixed(3)}</div>
                    </div>
                    <div>
                        <span class="badge px-2.5 py-1.5 fw-bold text-uppercase" style="background-color: ${isFullyPaid ? '#dcfce7' : '#fef3c7'}; color: ${isFullyPaid ? '#15803d' : '#d97706'}; border: 1px solid ${isFullyPaid ? '#bbf7d0' : '#fde68a'}; font-size: 11px; border-radius: 6px;">
                            ${isFullyPaid ? 'SETTLED' : 'PARTIAL / PENDING'}
                        </span>
                    </div>
                </div>
            </div>

            <!-- INTERACTIVE DELIVERY & CLIENT HANDOVER CHECKLIST CARD -->
            <div class="card mb-4 shadow-sm" style="border: 1.5px solid ${isChecklistComplete ? '#10b981' : '#cbd5e1'}; border-radius: 10px; overflow: hidden; background-color: ${isChecklistComplete ? '#f0fdf4' : '#ffffff'};">
                <div class="card-header py-2.5 px-3 d-flex justify-content-between align-items-center flex-wrap gap-2" style="background-color: ${isChecklistComplete ? '#dcfce7' : '#f8fafc'}; border-bottom: 1px solid ${isChecklistComplete ? '#86efac' : '#e2e8f0'};">
                    <div class="d-flex align-items-center gap-2">
                        <span class="d-flex align-items-center justify-content-center rounded-circle" style="width: 28px; height: 28px; background-color: ${isChecklistComplete ? '#10b981' : '#2563eb'}; color: #fff; font-size: 13px;">
                            <i class="fas ${isChecklistComplete ? 'fa-check-double' : 'fa-clipboard-check'}"></i>
                        </span>
                        <div>
                            <span class="fw-bold text-dark" style="font-size: 14.5px;">Delivery &amp; Client Handover Checklist</span>
                            <span class="text-muted ms-1 small d-none d-md-inline">(Click items to confirm issued to client)</span>
                        </div>
                        <span class="badge ${isChecklistComplete ? 'bg-success' : 'bg-primary'} rounded-pill px-2.5 py-1 ms-1" style="font-size: 11.5px;">
                            ${completedChecklistCount} / 7 Issued ${isChecklistComplete ? '• Ready for Handover' : ''}
                        </span>
                    </div>
                    <div class="d-flex align-items-center gap-2">
                        <button type="button" class="btn btn-xs ${isChecklistComplete ? 'btn-outline-secondary' : 'btn-outline-primary'} fw-semibold px-2.5 py-1" onclick="toggleAllDeliveryChecklist('${sale.sale_id}')" style="font-size: 11.5px; border-radius: 5px;">
                            <i class="fas ${isChecklistComplete ? 'fa-undo' : 'fa-check-double'} me-1"></i> ${isChecklistComplete ? 'Reset All' : 'Mark All Issued'}
                        </button>
                    </div>
                </div>
                <div class="card-body p-3">
                    <div class="row g-2">
                        <div class="col-12 col-sm-6 col-md-4 col-lg-auto">
                            <div class="d-flex align-items-center gap-2 p-2 rounded border" style="background: ${chk.invoice_signed ? '#f0fdf4' : '#ffffff'}; border-color: ${chk.invoice_signed ? '#86efac' : '#e2e8f0'} !important; cursor: pointer;" onclick="document.getElementById('chk_split_invoice_signed').click()">
                                <input class="form-check-input mt-0" type="checkbox" id="chk_split_invoice_signed" ${chk.invoice_signed ? 'checked' : ''} onclick="event.stopPropagation(); toggleDeliveryChecklistItem('${sale.sale_id}', 'invoice_signed', this.checked)">
                                <label class="form-check-label mb-0 fw-semibold text-dark" style="font-size: 12.5px; cursor: pointer;" onclick="event.stopPropagation(); document.getElementById('chk_split_invoice_signed').click();">
                                    Invoice Signed
                                </label>
                            </div>
                        </div>
                        <div class="col-12 col-sm-6 col-md-4 col-lg-auto">
                            <div class="d-flex align-items-center gap-2 p-2 rounded border" style="background: ${chk.payment_cleared ? '#f0fdf4' : '#ffffff'}; border-color: ${chk.payment_cleared ? '#86efac' : '#e2e8f0'} !important; cursor: pointer;" onclick="document.getElementById('chk_split_payment_cleared').click()">
                                <input class="form-check-input mt-0" type="checkbox" id="chk_split_payment_cleared" ${chk.payment_cleared ? 'checked' : ''} onclick="event.stopPropagation(); toggleDeliveryChecklistItem('${sale.sale_id}', 'payment_cleared', this.checked)">
                                <label class="form-check-label mb-0 fw-semibold text-dark" style="font-size: 12.5px; cursor: pointer;" onclick="event.stopPropagation(); document.getElementById('chk_split_payment_cleared').click();">
                                    Payment Cleared ${isFullyPaid ? '<i class="fas fa-magic text-muted ms-1" title="Auto-detected: Zero balance"></i>' : ''}
                                </label>
                            </div>
                        </div>
                        <div class="col-12 col-sm-6 col-md-4 col-lg-auto">
                            <div class="d-flex align-items-center gap-2 p-2 rounded border" style="background: ${chk.insurance_issued ? '#f0fdf4' : '#ffffff'}; border-color: ${chk.insurance_issued ? '#86efac' : '#e2e8f0'} !important; cursor: pointer;" onclick="document.getElementById('chk_split_insurance_issued').click()">
                                <input class="form-check-input mt-0" type="checkbox" id="chk_split_insurance_issued" ${chk.insurance_issued ? 'checked' : ''} onclick="event.stopPropagation(); toggleDeliveryChecklistItem('${sale.sale_id}', 'insurance_issued', this.checked)">
                                <label class="form-check-label mb-0 fw-semibold text-dark" style="font-size: 12.5px; cursor: pointer;" onclick="event.stopPropagation(); document.getElementById('chk_split_insurance_issued').click();">
                                    Insurance Issued ${sale.policy_number ? '<i class="fas fa-magic text-muted ms-1" title="Auto-detected: Policy on file"></i>' : ''}
                                </label>
                            </div>
                        </div>
                        <div class="col-12 col-sm-6 col-md-4 col-lg-auto">
                            <div class="d-flex align-items-center gap-2 p-2 rounded border" style="background: ${chk.rc_transfer ? '#f0fdf4' : '#ffffff'}; border-color: ${chk.rc_transfer ? '#86efac' : '#e2e8f0'} !important; cursor: pointer;" onclick="document.getElementById('chk_split_rc_transfer').click()">
                                <input class="form-check-input mt-0" type="checkbox" id="chk_split_rc_transfer" ${chk.rc_transfer ? 'checked' : ''} onclick="event.stopPropagation(); toggleDeliveryChecklistItem('${sale.sale_id}', 'rc_transfer', this.checked)">
                                <label class="form-check-label mb-0 fw-semibold text-dark" style="font-size: 12.5px; cursor: pointer;" onclick="event.stopPropagation(); document.getElementById('chk_split_rc_transfer').click();">
                                    RC Transfer Initiated
                                </label>
                            </div>
                        </div>
                        <div class="col-12 col-sm-6 col-md-4 col-lg-auto">
                            <div class="d-flex align-items-center gap-2 p-2 rounded border" style="background: ${chk.agreement ? '#f0fdf4' : '#ffffff'}; border-color: ${chk.agreement ? '#86efac' : '#e2e8f0'} !important; cursor: pointer;" onclick="document.getElementById('chk_split_agreement').click()">
                                <input class="form-check-input mt-0" type="checkbox" id="chk_split_agreement" ${chk.agreement ? 'checked' : ''} onclick="event.stopPropagation(); toggleDeliveryChecklistItem('${sale.sale_id}', 'agreement', this.checked)">
                                <label class="form-check-label mb-0 fw-semibold text-dark" style="font-size: 12.5px; cursor: pointer;" onclick="event.stopPropagation(); document.getElementById('chk_split_agreement').click();">
                                    Agreement
                                </label>
                            </div>
                        </div>
                        <div class="col-12 col-sm-6 col-md-4 col-lg-auto">
                            <div class="d-flex align-items-center gap-2 p-2 rounded border" style="background: ${chk.delivery_note ? '#f0fdf4' : '#ffffff'}; border-color: ${chk.delivery_note ? '#86efac' : '#e2e8f0'} !important; cursor: pointer;" onclick="document.getElementById('chk_split_delivery_note').click()">
                                <input class="form-check-input mt-0" type="checkbox" id="chk_split_delivery_note" ${chk.delivery_note ? 'checked' : ''} onclick="event.stopPropagation(); toggleDeliveryChecklistItem('${sale.sale_id}', 'delivery_note', this.checked)">
                                <label class="form-check-label mb-0 fw-semibold text-dark" style="font-size: 12.5px; cursor: pointer;" onclick="event.stopPropagation(); document.getElementById('chk_split_delivery_note').click();">
                                    Delivery Note
                                </label>
                            </div>
                        </div>
                        <div class="col-12 col-sm-6 col-md-6 col-lg-auto">
                            <div class="d-flex align-items-center gap-2 p-2 rounded border" style="background: ${chk.condition_cert ? '#f0fdf4' : '#ffffff'}; border-color: ${chk.condition_cert ? '#86efac' : '#e2e8f0'} !important; cursor: pointer;" onclick="document.getElementById('chk_split_condition_cert').click()">
                                <input class="form-check-input mt-0" type="checkbox" id="chk_split_condition_cert" ${chk.condition_cert ? 'checked' : ''} onclick="event.stopPropagation(); toggleDeliveryChecklistItem('${sale.sale_id}', 'condition_cert', this.checked)">
                                <label class="form-check-label mb-0 fw-semibold text-dark" style="font-size: 12.5px; cursor: pointer;" onclick="event.stopPropagation(); document.getElementById('chk_split_condition_cert').click();">
                                    Vehicle Condition Certificate
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- OFFICIAL SAHARA MOTORS TAX INVOICE DOCUMENT -->
            <div class="mb-4">
                ${(typeof window.getSaharaTemplateHtml === 'function')
                    ? window.getSaharaTemplateHtml(sale, { docType: 'INVOICE' })
                    : (typeof window.generateSaharaTaxInvoiceHtml === 'function')
                        ? window.generateSaharaTaxInvoiceHtml(sale)
                        : ''}
            </div>

            <!-- PAYMENT TRANSACTION HISTORY SECTION (Below invoice) -->
            <div class="card border border-1 shadow-sm mt-4" style="border-radius: 10px; overflow: hidden; border-color: #e2e8f0 !important;">
                <div class="card-header bg-light py-2.5 px-3 border-bottom d-flex justify-content-between align-items-center">
                    <div class="d-flex align-items-center gap-2">
                        <i class="fas fa-history text-primary"></i>
                        <span class="fw-bold text-dark fs-6">Payment Transaction History</span>
                        <span class="badge bg-secondary rounded-pill">${paymentHistory.length} Transaction${paymentHistory.length === 1 ? '' : 's'}</span>
                    </div>
                    ${!isFullyPaid ? `
                    <button class="btn btn-xs btn-outline-success fw-bold" onclick="openRecordPaymentModal()">
                        <i class="fas fa-plus me-1"></i> Add Payment
                    </button>` : ''}
                </div>
                <div class="card-body p-0">
                    <div class="table-responsive">
                        <table class="table table-hover align-middle mb-0" style="font-size: 13px;">
                            <thead class="table-light" style="font-size: 11.5px; color: #475569;">
                                <tr>
                                    <th class="ps-3" style="width: 40px;">#</th>
                                    <th>RECEIPT NO</th>
                                    <th>DATE &amp; TIME</th>
                                    <th>TYPE</th>
                                    <th>PAYMENT MODE</th>
                                    <th class="text-end">AMOUNT PAID</th>
                                    <th class="text-end pe-3">ACTION</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${historyRowsHtml}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div class="card-footer bg-light py-2 px-3 border-top d-flex justify-content-between align-items-center flex-wrap small">
                    <div>
                        <span class="text-muted">Total Paid:</span> <strong class="text-success font-monospace">BHD ${totalPaid.toFixed(3)}</strong>
                        <span class="mx-2 text-muted">&bull;</span>
                        <span class="text-muted">Balance Due:</span> <strong class="${isFullyPaid ? 'text-success' : 'text-danger'} font-monospace">BHD ${balanceDue.toFixed(3)}</strong>
                    </div>
                    <div>
                        ${isFullyPaid 
                            ? '<span class="text-success fw-bold"><i class="fas fa-check-circle me-1"></i> All installments settled</span>' 
                            : `<span class="text-danger fw-semibold"><i class="fas fa-clock me-1"></i> Pending settlement</span>`}
                    </div>
                </div>
            </div>
        `;
    };


window.swalSetPayment = function (amount, type) {
    const amtEl = document.getElementById('swalPaymentAmount');
    const typeEl = document.getElementById('swalPaymentType');
    if (amtEl) amtEl.value = amount;
    if (typeEl) typeEl.value = type;
};


    window.openRecordPaymentModal = function (saleId) {
        const sale = (typeof window.findSaleRecord === 'function')
            ? window.findSaleRecord(saleId)
            : (function() {
                const targetId = saleId || window.currentSelectedSaleId || (typeof currentSelectedSaleId !== 'undefined' ? currentSelectedSaleId : null);
                const saleList = JSON.parse(localStorage.getItem('sale_data')) || [];
                if (targetId) {
                    const s = saleList.find(x => x.sale_id === targetId || x.invoice_number === targetId || (x.sale_id && String(targetId).toLowerCase() === x.sale_id.toLowerCase()));
                    if (s) return s;
                }
                return window.activeSelectedSale || (saleList.length > 0 ? saleList[0] : null);
            })();
        if (!sale) {
            Swal.fire('Error', 'Please select a sale transaction first.', 'warning');
            return;
        }

        const salePrice = parseFloat(sale.sale_price || sale.sold_price) || 0;
        const vatAmount = parseFloat(sale.vat_amount) || 0;
        const transferFee = parseFloat(sale.ownership_transfer_fee || sale.transfer_fee) || 0;
        const totalAmount = parseFloat(sale.total_amount) || (salePrice + vatAmount + transferFee);

        const paymentHistory = getNormalizedPaymentHistory(sale);
        const totalPaid = paymentHistory.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
        const balanceDue = Math.max(0, totalAmount - totalPaid);

        if (balanceDue <= 0.001) {
            Swal.fire({
                icon: 'info',
                title: 'Invoice Fully Paid',
                text: 'This sale has already been paid in full (0.000 BHD balance remaining).'
            });
            return;
        }

        const todayStr = new Date().toISOString().split('T')[0];
        const nextReceiptSeq = String(paymentHistory.length + 1).padStart(2, '0');
        const cleanInv = String(sale.invoice_number || '000001').replace(/[^0-9]/g, '').padStart(6, '0');
        const defaultReceiptNo = `REC-${cleanInv}-${nextReceiptSeq}`;

        Swal.fire({
            title: `<div class="d-flex align-items-center gap-2 text-start"><i class="fas fa-cash-register text-success"></i> <span>Record Customer Payment</span></div>`,
            width: 620,
            html: `
                <div class="text-start">
                    <div class="alert alert-light border p-2.5 mb-3" style="font-size: 13.5px;">
                        <div class="row g-2">
                            <div class="col-4">
                                <span class="text-muted d-block small">Total Invoiced</span>
                                <strong>BHD ${totalAmount.toFixed(3)}</strong>
                            </div>
                            <div class="col-4">
                                <span class="text-muted d-block small">Already Paid</span>
                                <strong class="text-success">BHD ${totalPaid.toFixed(3)}</strong>
                            </div>
                            <div class="col-4">
                                <span class="text-muted d-block small">Balance Due</span>
                                <strong class="text-danger">BHD ${balanceDue.toFixed(3)}</strong>
                            </div>
                        </div>
                    </div>

                    <form id="recordPaymentForm">
                        <div class="row g-3">
                            <div class="col-md-6">
                                <label class="form-label fw-bold small text-dark mb-1">Receipt Number</label>
                                <input type="text" class="form-control form-control-sm bg-light" id="swalReceiptNo" value="${defaultReceiptNo}" readonly>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-bold small text-dark mb-1">Payment Date *</label>
                                <input type="date" class="form-control form-control-sm" id="swalPaymentDate" value="${todayStr}">
                            </div>

                            <div class="col-md-6">
                                <label class="form-label fw-bold small text-dark mb-1">Payment Amount (BHD) *</label>
                                <div class="input-group input-group-sm">
                                    <span class="input-group-text bg-light fw-bold">BHD</span>
                                    <input type="number" step="0.001" min="0.001" max="${balanceDue.toFixed(3)}" class="form-control fw-bold fs-6 text-success" id="swalPaymentAmount" value="${balanceDue.toFixed(3)}">
                                </div>
                                <div class="d-flex gap-1 mt-1">
                                    <button type="button" class="btn btn-xs btn-outline-secondary py-0 px-1" style="font-size: 11px;" onclick="document.getElementById('swalPaymentAmount').value='${balanceDue.toFixed(3)}'; document.getElementById('swalPaymentType').value='Final Settlement';">Pay Full Balance</button>
                                    <button type="button" class="btn btn-xs btn-outline-secondary py-0 px-1" style="font-size: 11px;" onclick="document.getElementById('swalPaymentAmount').value='${(balanceDue / 2).toFixed(3)}'; document.getElementById('swalPaymentType').value='Installment Payment';">50%</button>
                                </div>
                            </div>

                            <div class="col-md-6">
                                <label class="form-label fw-bold small text-dark mb-1">Payment Mode *</label>
                                <select class="form-select form-select-sm" id="swalPaymentMode">
                                    <option value="BenefitPay" selected>BenefitPay</option>
                                    <option value="Cash">Cash</option>
                                    <option value="Bank Transfer">Bank Transfer</option>
                                    <option value="Credit Card">Credit Card</option>
                                    <option value="Cheque">Cheque</option>
                                </select>
                            </div>

                            <div class="col-md-6">
                                <label class="form-label fw-bold small text-dark mb-1">Receipt Type</label>
                                <select class="form-select form-select-sm" id="swalPaymentType">
                                    <option value="Final Settlement" selected>Final Settlement</option>
                                    <option value="Installment Payment">Installment Payment</option>
                                    <option value="Part Payment">Part Payment</option>
                                </select>
                            </div>

                            <div class="col-md-6">
                                <label class="form-label fw-bold small text-dark mb-1">Transaction Ref / Cheque No</label>
                                <input type="text" class="form-control form-control-sm" id="swalPaymentRef" placeholder="e.g. BENEFIT-94821">
                            </div>

                            <div class="col-12">
                                <label class="form-label fw-bold small text-dark mb-1">Notes / Remarks</label>
                                <input type="text" class="form-control form-control-sm" id="swalPaymentNotes" placeholder="Received payment against vehicle sale balance">
                            </div>
                        </div>
                    </form>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: '<i class="fas fa-check-circle me-1"></i> Save &amp; Update Invoice',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#10b981',
            preConfirm: () => {
                const amt = parseFloat(document.getElementById('swalPaymentAmount').value);
                const pDate = document.getElementById('swalPaymentDate').value;
                const pMode = document.getElementById('swalPaymentMode').value;
                const pType = document.getElementById('swalPaymentType').value;
                const pRef = document.getElementById('swalPaymentRef').value.trim();
                const pNotes = document.getElementById('swalPaymentNotes').value.trim();
                const rNo = document.getElementById('swalReceiptNo').value.trim();

                if (!amt || amt <= 0) {
                    Swal.showValidationMessage('Please enter a valid payment amount greater than 0.');
                    return false;
                }
                if (amt > (balanceDue + 0.001)) {
                    Swal.showValidationMessage(`Payment cannot exceed outstanding balance of BHD ${balanceDue.toFixed(3)}.`);
                    return false;
                }
                if (!pDate) {
                    Swal.showValidationMessage('Please select the payment date.');
                    return false;
                }

                return { amt, pDate, pMode, pType, pRef, pNotes, rNo };
            }
        }).then((result) => {
            if (result.isConfirmed && result.value) {
                const { amt, pDate, pMode, pType, pRef, pNotes, rNo } = result.value;
                const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                const newBal = Math.max(0, balanceDue - amt);

                const newReceipt = {
                    receipt_no: rNo,
                    date: pDate,
                    time: nowTime,
                    type: pType,
                    amount: amt,
                    payment_mode: pMode,
                    reference: pRef || ('TXN-' + Date.now().toString().slice(-6)),
                    recorded_by: sale.delivery_incharge || sale.salesperson_id || 'Cashier',
                    balance_after: newBal,
                    notes: pNotes
                };

                // Append payment history
                paymentHistory.push(newReceipt);
                sale.payment_history = paymentHistory;
                sale.advance_received = totalPaid + amt;
                sale.balance_due = newBal;

                // Update sale status
                if (newBal <= 0.001) {
                    sale.status = 'completed';
                    sale.sale_status = 'completed';
                    sale.receipt_type = 'full';
                } else {
                    sale.status = 'pending';
                    sale.sale_status = 'pending';
                    sale.receipt_type = 'advance';
                }

                // Save to localStorage
                localStorage.setItem('sale_data', JSON.stringify(saleList));

                // Dispatch to ERP Core Ledger if available
                if (window.SaharaERP && typeof window.SaharaERP.recordSalePayment === 'function') {
                    window.SaharaERP.recordSalePayment(sale.sale_id, newReceipt);
                }

                // Refresh table and live detail panel
                loadSales();
                renderSaleDetail(sale);

                // Prompt user to print payment receipt
                Swal.fire({
                    icon: 'success',
                    title: 'Payment Recorded!',
                    html: `
                        <div class="text-center py-2">
                            <p class="mb-1">Amount <strong>BHD ${amt.toFixed(3)}</strong> registered under Receipt <strong>${newReceipt.receipt_no}</strong>.</p>
                            <p class="mb-0 text-muted">Remaining Balance: <strong class="${newBal <= 0.001 ? 'text-success' : 'text-danger'}">BHD ${newBal.toFixed(3)}</strong></p>
                        </div>
                    `,
                    showCancelButton: true,
                    confirmButtonText: '<i class="fas fa-print me-1"></i> Print Receipt Voucher',
                    cancelButtonText: 'Done',
                    confirmButtonColor: '#10b981'
                }).then((r) => {
                    if (r.isConfirmed) {
                        printPaymentReceipt(sale.sale_id, paymentHistory.length - 1);
                    }
                });
            }
        });
    };

    // ========== PRINT INVOICE & RECEIPT ENGINES ==========

    window.deleteSale = function(index) {
        Swal.fire({
            title: 'Are you sure?',
            text: "This sale record will be deleted permanently!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Yes, Delete',
            cancelButtonText: 'Cancel'
        }).then((result) => {
            if (result.isConfirmed) {
                let saleList = JSON.parse(localStorage.getItem('sale_data')) || [];
                const deleted = saleList.splice(index, 1)[0];
                localStorage.setItem('sale_data', JSON.stringify(saleList));
                if (deleted && deleted.sale_id === window.currentSelectedSaleId) {
                    closeSplitScreen();
                }
                loadSales();
                Swal.fire('Deleted!', 'Sale record removed successfully.', 'success');
            }
        });
    };

    window.selectSaleForSplit = selectSaleForSplit;
    window.closeSplitScreen = closeSplitScreen;
    window.renderSaleDetail = renderSaleDetail;
    window.openRecordPaymentModal = openRecordPaymentModal;
    window.deleteSale = deleteSale;
})(typeof window !== 'undefined' ? window : this, typeof document !== 'undefined' ? document : null);
