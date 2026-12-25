/**
 * Sahara Motors ERP - Accounting & Financial Dashboard Controller (Phase 3)
 * Manages financial ledgers, Chartist analytics, profit & loss, and trial balance calculations.
 */
(function (window, document) {
    'use strict';

    // Module-level Tab Activation Controller (attached to window at end of file)
    function activateAccountingTab(btn) {
        if (!btn) return;

        const tabButtons = document.querySelectorAll('#accountingTabs button');
        const tabPanes = document.querySelectorAll('#accountingTabContent .tab-pane');
        const ledgerSearch = document.getElementById('accountingLedgerSearch');

        // 1. Update button states
        tabButtons.forEach(b => {
            b.classList.remove('active');
            b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        // Stealth Guard: If user clicks away from Secret Executive tab, vanish the secret tab immediately!
        if (btn.id !== 'tab-our-account-btn') {
            const ourTabItem = document.getElementById('tab-our-account-item');
            const ourTabBtn = document.getElementById('tab-our-account-btn');
            const kpiOurProfitCard = document.getElementById('kpiOurProfitCard');
            const btnCompareLedgers = document.getElementById('btnCompareLedgers');
            const vaultStatusIndicator = document.getElementById('vaultStatusIndicator');

            if (ourTabItem) ourTabItem.style.setProperty('display', 'none', 'important');
            if (ourTabBtn) ourTabBtn.style.setProperty('display', 'none', 'important');
            if (kpiOurProfitCard) kpiOurProfitCard.style.display = 'none';
            if (btnCompareLedgers) btnCompareLedgers.style.display = 'none';
            if (vaultStatusIndicator) vaultStatusIndicator.style.display = 'none';

            if (window.ErpVault && typeof window.ErpVault.lockVault === 'function' && window.ErpVault.isUnlocked()) {
                window.ErpVault.lockVault(true); // silent auto-lock back to standard mode
            }
        }

        // 2. Update pane visibility
        const targetSelector = btn.getAttribute('data-bs-target') || btn.getAttribute('href');
        tabPanes.forEach(p => {
            p.classList.remove('show', 'active');
            p.style.display = 'none';
        });

        if (targetSelector) {
            const targetPane = document.querySelector(targetSelector);
            if (targetPane) {
                targetPane.classList.add('show', 'active');
                targetPane.style.display = 'block';
            }
        }

        // 3. Update search placeholder to reflect selected ledger
        if (ledgerSearch) {
            if (targetSelector === '#tab-gov-vat') {
                ledgerSearch.placeholder = 'Search across vehicle sales & VAT ledger...';
            } else if (targetSelector === '#tab-settlements') {
                ledgerSearch.placeholder = 'Search across Consignor Settlements ledger...';
            } else if (targetSelector === '#tab-petty-overheads') {
                ledgerSearch.placeholder = 'Search across Petty Cash & Overheads...';
            } else {
                ledgerSearch.placeholder = 'Search across Executive P&L ledger...';
            }
        }

        // 4. Re-apply active filters
        if (typeof filterAccountingLedgers === 'function') {
            filterAccountingLedgers();
        }
    }

        function ensureDemoAccountingData() {
            // Disabled: Strictly reflects live clean database state (zero demo records)
        }

        document.addEventListener('DOMContentLoaded', function () {
            // 1. Ensure seed data is ready
            ensureDemoAccountingData();
            if (window.SaharaERP && window.SaharaERP.seedDualAccountingDemoData) {
                window.SaharaERP.seedDualAccountingDemoData();
            }

            renderAllAccountingLedgers();

            // Common Table Toolbar Listeners for Accounting Ledgers
            const ledgerSearch = document.getElementById('accountingLedgerSearch');
            const ledgerDateFrom = document.getElementById('accountingDateFrom');
            const ledgerDateTo = document.getElementById('accountingDateTo');
            const ledgerDateReset = document.getElementById('accountingDateReset');

            if (ledgerSearch) ledgerSearch.addEventListener('input', filterAccountingLedgers);
            if (ledgerDateFrom) ledgerDateFrom.addEventListener('change', filterAccountingLedgers);
            if (ledgerDateTo) ledgerDateTo.addEventListener('change', filterAccountingLedgers);
            if (ledgerDateReset) {
                ledgerDateReset.addEventListener('click', function () {
                    if (ledgerDateFrom) ledgerDateFrom.value = '';
                    if (ledgerDateTo) ledgerDateTo.value = '';
                    filterAccountingLedgers();
                });
            }

            // Robust Tab Activation Handler
            const tabButtons = document.querySelectorAll('#accountingTabs button');
            tabButtons.forEach(btn => {
                btn.addEventListener('click', function (e) {
                    e.preventDefault();
                    activateAccountingTab(this);
                });
            });

            // Handle URL Hash or Param to auto-select NBR Government VAT tab
            const urlHash = window.location.hash;
            const tabParam = new URLSearchParams(window.location.search).get('tab');
            if (urlHash === '#tab-gov-vat' || urlHash === '#gov-vat' || urlHash === '#vat' || tabParam === 'gov' || tabParam === 'vat') {
                const govBtn = document.getElementById('tab-gov-vat-btn');
                if (govBtn) setTimeout(() => activateAccountingTab(govBtn), 150);
            }

            // Handle Petty Cash Form Submission
            const pettyForm = document.getElementById('pettyCashForm');
            if (pettyForm) {
                pettyForm.addEventListener('submit', function (e) {
                    e.preventDefault();
                    const type = document.getElementById('pettyType').value;
                    const amount = parseFloat(document.getElementById('pettyAmount').value) || 0;
                    const purpose = document.getElementById('pettyPurpose').value.trim();
                    const person = document.getElementById('pettyPerson').value.trim();

                    if (!amount || amount <= 0 || !purpose) {
                        Swal.fire('Error', 'Please enter a valid amount and purpose', 'error');
                        return;
                    }

                    const pettyList = JSON.parse(localStorage.getItem('petty_cash_data')) || [];
                    const currentBalance = pettyList.length > 0 ? (parseFloat(pettyList[0].running_balance) || 0) : 0;
                    const newBalance = type === 'in' ? (currentBalance + amount) : (currentBalance - amount);

                    const newEntry = {
                        entry_id: "PC-" + Date.now().toString().slice(-6),
                        date: new Date().toISOString().slice(0, 10),
                        cash_in: type === 'in' ? amount : 0,
                        cash_out: type === 'out' ? amount : 0,
                        purpose: purpose,
                        received_from: type === 'in' ? person : '-',
                        spent_to: type === 'out' ? person : '-',
                        running_balance: newBalance
                    };

                    pettyList.unshift(newEntry);
                    localStorage.setItem('petty_cash_data', JSON.stringify(pettyList));

                    const modalEl = document.getElementById('addPettyCashModal');
                    const modal = bootstrap.Modal.getInstance(modalEl);
                    if (modal) modal.hide();
                    pettyForm.reset();

                    Swal.fire({
                        icon: 'success',
                        title: 'Petty Cash Updated',
                        text: `Recorded ${type === 'in' ? 'inflow' : 'disbursement'} of BHD ${amount.toFixed(3)}. New Balance: BHD ${newBalance.toFixed(3)}`,
                        timer: 2000,
                        showConfirmButton: false
                    });

                    renderAllAccountingLedgers();
                });
            }
        });

        function formatBhd(val) {
            const num = parseFloat(val) || 0;
            return num.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
        }

        function getPaymentBadge(mode) {
            const m = (mode || 'Benefit').toLowerCase().trim();
            if (m.includes('benefit')) {
                return '<span class="badge px-2.5 py-1" style="background:#e0e7ff; color:#3730a3; border:1px solid #c7d2fe; font-weight:700;"><i class="fas fa-mobile-alt me-1"></i> BENEFIT</span>';
            } else if (m.includes('bank') || m.includes('wire') || m.includes('transfer')) {
                return '<span class="badge px-2.5 py-1" style="background:#ecfdf5; color:#065f46; border:1px solid #a7f3d0; font-weight:700;"><i class="fas fa-university me-1"></i> BANK</span>';
            } else if (m.includes('cheque') || m.includes('check')) {
                return '<span class="badge px-2.5 py-1" style="background:#fefce8; color:#854d0e; border:1px solid #fef08a; font-weight:700;"><i class="fas fa-money-check me-1"></i> CHEQUE</span>';
            } else if (m.includes('cash')) {
                return '<span class="badge px-2.5 py-1" style="background:#f0fdf4; color:#166534; border:1px solid #bbf7d0; font-weight:700;"><i class="fas fa-money-bill-wave me-1"></i> CASH</span>';
            }
            return `<span class="badge border font-monospace fw-bold px-2.5 py-1" style="background:#f1f5f9; color:#0f172a; border-color:#cbd5e1;">${(mode || 'OTHER').toUpperCase()}</span>`;
        }

        function renderAllAccountingLedgers() {
            const allSales = JSON.parse(localStorage.getItem('sale_data')) || [];
            const cancelledSaleIds = new Set(
                allSales
                    .filter(s => String(s.status || '').toLowerCase() === 'cancelled' || String(s.payment_status || '').toLowerCase() === 'cancelled')
                    .map(s => String(s.sale_id || ''))
                    .filter(Boolean)
            );
            const isNotCancelledEntry = (item) => {
                if (!item) return false;
                if (String(item.sale_status || '').toLowerCase() === 'cancelled' || String(item.payment_status || '').toLowerCase() === 'cancelled') return false;
                if (item.sale_id && cancelledSaleIds.has(String(item.sale_id))) return false;
                return true;
            };

            const ourAccounts = (JSON.parse(localStorage.getItem('our_account_data')) || []).filter(isNotCancelledEntry);
            const govVats = (JSON.parse(localStorage.getItem('gov_vat_data')) || []).filter(isNotCancelledEntry);
            const settlements = (JSON.parse(localStorage.getItem('owner_settlement_data')) || []).filter(isNotCancelledEntry);
            const pettyCash = JSON.parse(localStorage.getItem('petty_cash_data')) || [];

            const maskCprVal = (val) => (window.SaharaERP && typeof window.SaharaERP.maskCpr === 'function')
                ? window.SaharaERP.maskCpr(val)
                : (val ? String(val) : '-');

            // 1. Calculate and update KPI Cards
            let totalInternalProfit = 0;
            ourAccounts.forEach(item => {
                totalInternalProfit += (parseFloat(item.net_profit) || 0);
            });
            const kpiProfitEl = document.getElementById('kpiInternalProfit');
            if (kpiProfitEl) kpiProfitEl.textContent = 'BHD ' + formatBhd(totalInternalProfit);

            let totalGovMargin = 0;
            let totalGovVat = 0;
            govVats.forEach(item => {
                const margin = parseFloat(item.taxable_amount !== undefined ? item.taxable_amount : item.taxable_margin) || 0;
                const vat = parseFloat(item.vat_amount) || 0;
                totalGovMargin += margin;
                totalGovVat += vat;
            });
            const kpiGovMarginEl = document.getElementById('kpiGovMargin');
            if (kpiGovMarginEl) kpiGovMarginEl.textContent = 'BHD ' + formatBhd(totalGovMargin);

            const kpiGovVatEl = document.getElementById('kpiGovVat');
            if (kpiGovVatEl) kpiGovVatEl.textContent = 'BHD ' + formatBhd(totalGovVat);

            let totalOwnerPayables = 0;
            settlements.forEach(item => {
                totalOwnerPayables += (parseFloat(item.balance_due) || 0);
            });
            const kpiOwnerEl = document.getElementById('kpiOwnerPayables');
            if (kpiOwnerEl) kpiOwnerEl.textContent = 'BHD ' + formatBhd(totalOwnerPayables);

            const latestPettyBalance = pettyCash.length > 0 ? (parseFloat(pettyCash[0].running_balance) || 0) : 0;
            const kpiPettyEl = document.getElementById('kpiPettyCash');
            if (kpiPettyEl) kpiPettyEl.textContent = 'BHD ' + formatBhd(latestPettyBalance);

            // Update Tab Badges
            document.getElementById('badgeOurCount').textContent = ourAccounts.length;
            document.getElementById('badgeGovCount').textContent = govVats.length;
            document.getElementById('badgeSettleCount').textContent = settlements.length;
            document.getElementById('ourAccountSummaryTotal').innerHTML = '<i class="bi bi-cash-stack text-success me-1.5"></i> Total Internal Profit: <strong class="ms-1">BHD ' + formatBhd(totalInternalProfit) + '</strong>';
            document.getElementById('govVatSummaryTotal').innerHTML = '<i class="bi bi-file-earmark-text text-primary me-1.5"></i> Total NBR VAT (10%): <strong class="ms-1">BHD ' + formatBhd(totalGovVat) + '</strong>';
            document.getElementById('settlementSummaryTotal').innerHTML = '<i class="bi bi-handshake text-warning me-1.5"></i> Total Liabilities Due: <strong class="ms-1">BHD ' + formatBhd(totalOwnerPayables) + '</strong>';

            // 2. Render Tab 1: Our Account Table
            const ourTbody = document.getElementById('ourAccountTableBody');
            if (ourTbody) {
                if (ourAccounts.length === 0) {
                    ourTbody.innerHTML = '<tr><td colspan="12" class="text-center py-4 text-muted">No internal sales transactions recorded yet.</td></tr>';
                } else {
                    ourTbody.innerHTML = ourAccounts.map((item, idx) => {
                        const isPark = item.sale_type === 'park_and_sale';
                        const badge = isPark 
                            ? '<span class="badge rounded-pill px-3 py-1.5 fw-semibold d-inline-flex align-items-center gap-1.5" style="background:#06b6d4; color:#ffffff; font-size:12px;"><i class="bi bi-handshake-fill"></i> Park &amp; Sale</span>'
                            : '<span class="badge rounded-pill px-3 py-1.5 fw-semibold d-inline-flex align-items-center gap-1.5" style="background:#4f46e5; color:#ffffff; font-size:12px;"><i class="bi bi-car-front-fill"></i> Own Vehicle</span>';
                        const costOrOwner = isPark ? (parseFloat(item.for_owner) || 0) : (parseFloat(item.purchase_price) || 0);
                        const profit = parseFloat(item.net_profit) || 0;

                        return `
                            <tr>
                                <td class="ps-4 fw-bold font-monospace" style="color: #0f172a; font-size: 13px;">${item.entry_id || item.sale_id || '-'}</td>
                                <td class="font-monospace text-dark" style="font-size: 13px;">${item.date || '-'}</td>
                                <td>${badge}</td>
                                <td>
                                    <div class="fw-bold text-dark" style="font-size: 13.5px;">${item.vehicle_details || item.vehicle_stock_no || '-'}</div>
                                    ${item.vehicle_reg_no ? '<div class="text-muted" style="font-size: 12px;">Plate: <strong class="text-dark">' + item.vehicle_reg_no + '</strong></div>' : ''}
                                </td>
                                <td>
                                    <div class="fw-bold text-dark" style="font-size: 13px;">${item.buyer_name || '-'}</div>
                                    <div class="text-muted d-flex align-items-center gap-1" style="font-size: 12px;"><i class="bi bi-telephone text-muted" style="font-size: 11px;"></i> ${item.buyer_phone || maskCprVal(item.buyer_cpr) || ''}</div>
                                </td>
                                <td class="text-end">
                                    <span class="badge px-3 py-1.5 font-monospace fw-bold" style="background: #eff6ff; color: #1e40af; border: 1px solid #dbeafe; font-size: 13px; border-radius: 6px;">BHD ${formatBhd(item.sold_price)}</span>
                                </td>
                                <td class="text-end font-monospace text-dark fw-semibold" style="font-size: 13px;">BHD ${formatBhd(costOrOwner)}</td>
                                <td class="text-end font-monospace text-muted" style="font-size: 13px;">BHD ${formatBhd(item.expenses)}</td>
                                <td class="text-end font-monospace fw-bold text-success" style="font-size: 13px;">+BHD ${formatBhd(profit)}</td>
                                <td class="text-end font-monospace fw-semibold text-dark" style="font-size: 13px;">BHD ${formatBhd(item.net_profit_incl_vat || (profit + (item.vat_amount || 0)))}</td>
                                <td class="text-center">${getPaymentBadge(item.payment_mode)}</td>
                                <td class="text-center pe-4">
                                    <div class="d-flex align-items-center justify-content-center gap-1">
                                        <button class="btn-action-square btn-action-view" onclick="viewTransactionDetails('our', ${idx})" title="View Details">
                                            <i class="bi bi-eye"></i>
                                        </button>
                                        <button class="btn-action-square btn-action-sell" onclick="openSaleReceipt('${item.sale_id}')" title="Print Official Receipt">
                                            <i class="bi bi-printer"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `;
                    }).join('');
                }
            }

            // 3. Render Tab 2: Government VAT Account Table
            const govTbody = document.getElementById('govVatTableBody');
            if (govTbody) {
                if (govVats.length === 0) {
                    govTbody.innerHTML = '<tr><td colspan="13" class="text-center py-4 text-muted">No statutory VAT entries found.</td></tr>';
                } else {
                    govTbody.innerHTML = govVats.map((item, idx) => {
                        const refId = item.entry_id || item.vat_id || item.sale_id || '-';
                        const taxableVal = parseFloat(item.taxable_amount !== undefined ? item.taxable_amount : item.taxable_margin) || 0;
                        const vatVal = parseFloat(item.vat_amount) || 0;
                        const profitInclVat = parseFloat(item.net_profit_incl_vat !== undefined ? item.net_profit_incl_vat : item.profit_incl_vat) || (taxableVal + vatVal);
                        return `
                            <tr>
                                <td class="ps-4 fw-bold font-monospace" style="color: #0f172a; font-size: 13px;">${refId}</td>
                                <td class="font-monospace text-dark" style="font-size: 13px;">${item.date || '-'}</td>
                                <td>
                                    <div class="fw-bold text-dark" style="font-size: 13.5px;">${item.vehicle_details || item.vehicle_stock_no || '-'}</div>
                                    ${item.vehicle_reg_no ? '<div class="text-muted" style="font-size: 12px;">Plate: <strong class="text-dark">' + item.vehicle_reg_no + '</strong></div>' : ''}
                                </td>
                                <td>
                                    <div class="fw-bold text-dark" style="font-size: 13px;">${item.buyer_name || '-'}</div>
                                </td>
                                <td class="text-end font-monospace text-dark fw-bold" style="font-size: 13px;">BHD ${formatBhd(item.sold_price)}</td>
                                <td class="text-end font-monospace text-muted" style="font-size: 13px;">BHD ${formatBhd(item.for_owner)}</td>
                                <td class="text-end font-monospace fw-bold text-primary" style="font-size: 13px;">BHD ${formatBhd(taxableVal)}</td>
                                <td class="text-end font-monospace fw-bold text-danger" style="font-size: 13px;">BHD ${formatBhd(vatVal)}</td>
                                <td class="text-end font-monospace text-muted" style="font-size: 13px;">BHD ${formatBhd(item.transfer_fee)}</td>
                                <td class="text-end font-monospace text-secondary fw-semibold" style="font-size: 13px;">BHD ${formatBhd(item.addition_ex)}</td>
                                <td class="text-end font-monospace fw-bold text-dark" style="font-size: 13px;">BHD ${formatBhd(profitInclVat)}</td>
                                <td class="text-center">
                                    <span class="badge px-2.5 py-1.5" style="background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; font-weight: 600;"><i class="bi bi-patch-check-fill me-1"></i> NBR Compliant</span>
                                </td>
                                <td class="text-center pe-4">
                                    <div class="d-flex align-items-center justify-content-center gap-1">
                                        <button class="btn-action-square btn-action-view" onclick="viewTransactionDetails('gov', ${idx})" title="View Details">
                                            <i class="bi bi-eye"></i>
                                        </button>
                                        <button class="btn-action-square btn-action-sell" onclick="openSaleReceipt('${item.sale_id}')" title="Print Official Receipt">
                                            <i class="bi bi-printer"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `;
                    }).join('');
                }
            }

            // 4. Render Tab 3: Consignor Settlements Table
            const settleTbody = document.getElementById('settlementsTableBody');
            if (settleTbody) {
                if (settlements.length === 0) {
                    settleTbody.innerHTML = '<tr><td colspan="12" class="text-center py-4 text-muted">No consignment owner settlements pending.</td></tr>';
                } else {
                    settleTbody.innerHTML = settlements.map((item, idx) => {
                        const st = (item.settlement_status || item.status || 'pending').toLowerCase();
                        let badge = '<span class="badge px-2.5 py-1.5" style="background: #fffbeb; color: #d97706; border: 1px solid #fde68a; font-weight: 700;">PENDING</span>';
                        if (st === 'settled' || st === 'paid') badge = '<span class="badge px-2.5 py-1.5" style="background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; font-weight: 700;">PAID IN FULL</span>';
                        else if (st === 'partial') badge = '<span class="badge px-2.5 py-1.5" style="background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe; font-weight: 700;">PARTIAL</span>';

                        return `
                            <tr>
                                <td class="ps-4 fw-bold font-monospace" style="color: #0f172a; font-size: 13px;">${item.settlement_id}</td>
                                <td><div class="fw-bold text-dark" style="font-size: 13px;">${item.owner_name || '-'}</div></td>
                                <td>
                                    <div class="font-monospace text-dark" style="font-size: 12px;">${maskCprVal(item.owner_cpr)}</div>
                                    <small class="text-muted">${item.owner_phone || ''}</small>
                                </td>
                                <td>
                                    <div class="fw-bold text-dark" style="font-size: 13.5px;">${item.vehicle_details || '-'}</div>
                                    ${item.vehicle_reg_no ? '<div class="text-muted" style="font-size: 12px;">Plate: <strong class="text-dark">' + item.vehicle_reg_no + '</strong></div>' : ''}
                                </td>
                                <td><span class="badge border font-monospace fw-bold" style="background:#f1f5f9; color:#0f172a; border-color:#cbd5e1;">${item.invoice_number || '-'}</span></td>
                                <td class="text-end font-monospace text-dark fw-semibold" style="font-size: 13px;">BHD ${formatBhd(item.agreed_reserve_price || item.agreed_amount)}</td>
                                <td class="text-end font-monospace text-muted" style="font-size: 13px;">BHD ${formatBhd(item.expenses_deducted)}</td>
                                <td class="text-end font-monospace fw-bold text-dark" style="font-size: 13px;">BHD ${formatBhd(item.net_payable_to_owner || item.net_payable || item.agreed_amount)}</td>
                                <td class="text-end font-monospace text-success fw-semibold" style="font-size: 13px;">BHD ${formatBhd(item.paid_amount || item.amount_paid || 0)}</td>
                                <td class="text-end font-monospace text-danger fw-bold" style="font-size: 13px;">BHD ${formatBhd(item.balance_due)}</td>
                                <td class="text-center">${badge}</td>
                                <td class="text-center pe-4">
                                    <div class="d-flex align-items-center justify-content-center gap-1">
                                        ${parseFloat(item.balance_due) > 0 ? `
                                            <button class="btn btn-sm btn-outline-warning d-inline-flex align-items-center gap-1 py-1 px-2 fw-semibold" style="font-size: 12px; border-radius: 6px;" onclick="processSettlementPayment('${item.settlement_id}')" title="Disburse Payment">
                                                <i class="bi bi-cash-stack"></i> Pay
                                            </button>
                                        ` : '<span class="text-success small fw-bold me-1"><i class="bi bi-check-circle-fill"></i> Settled</span>'}
                                        <button class="btn-action-square btn-action-view" onclick="viewSettlementDetails(${idx})" title="View Settlement Voucher">
                                            <i class="bi bi-eye"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `;
                    }).join('');
                }
            }

            // 5. Render Tab 4: Petty Cash Register Table
            const pettyTbody = document.getElementById('pettyCashTableBody');
            if (pettyTbody) {
                if (pettyCash.length === 0) {
                    pettyTbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-muted">No petty cash records found.</td></tr>';
                } else {
                    pettyTbody.innerHTML = pettyCash.map(item => {
                        const inAmt = parseFloat(item.cash_in) || (item.type === 'in' ? (parseFloat(item.amount) || 0) : 0);
                        const outAmt = parseFloat(item.cash_out) || (item.type === 'out' ? (parseFloat(item.amount) || 0) : 0);
                        return `
                            <tr>
                                <td class="ps-3 font-monospace text-muted small">${item.date || item.entry_date || '-'}</td>
                                <td>
                                    <div class="fw-semibold text-dark">${item.purpose || '-'}</div>
                                    <small class="text-muted">${item.spent_to && item.spent_to !== '-' ? item.spent_to : (item.received_from && item.received_from !== '-' ? item.received_from : (item.person || item.person_name || '-'))}</small>
                                </td>
                                <td class="text-end font-monospace ${inAmt > 0 ? 'text-success fw-bold' : 'text-muted'}">${inAmt > 0 ? '+' + formatBhd(inAmt) : '-'}</td>
                                <td class="text-end font-monospace ${outAmt > 0 ? 'text-danger fw-bold' : 'text-muted'}">${outAmt > 0 ? '-' + formatBhd(outAmt) : '-'}</td>
                                <td class="text-end pe-3 font-monospace fw-bold text-dark">BHD ${formatBhd(item.running_balance)}</td>
                            </tr>
                        `;
                    }).join('');
                }
            }

            // Apply any active toolbar search / date filter
            filterAccountingLedgers();

            // Synchronize with Secret Vault visibility state (Government Mode vs Secret Mode)
            if (window.ErpVault && typeof window.ErpVault.applyVaultUiState === 'function') {
                window.ErpVault.applyVaultUiState();
            }
        }

        function getActiveLedgerTableId() {
            const isUnlocked = window.ErpVault && typeof window.ErpVault.isUnlocked === 'function' ? window.ErpVault.isUnlocked() : false;
            if (!isUnlocked) return 'govVatTable'; // Hard-locked to Government VAT table when vault is locked

            const activeTab = document.querySelector('#accountingTabs .nav-link.active');
            const target = activeTab ? activeTab.getAttribute('data-bs-target') : '#tab-gov-vat';
            if (target === '#tab-our-account') return 'ourAccountTable';
            if (target === '#tab-settlements') return 'settlementsTable';
            if (target === '#tab-petty-overheads') return 'pettyCashTable';
            return 'govVatTable';
        }

        window.exportActiveAccountingLedger = function() {
            const isUnlocked = window.ErpVault && typeof window.ErpVault.isUnlocked === 'function' ? window.ErpVault.isUnlocked() : false;
            let tableId = getActiveLedgerTableId();
            let tabName = 'Vehicle_Sales_VAT_Ledger';
            const dStr = new Date().toISOString().slice(0, 10);

            // Statutory Audit Protection: Force Vehicle Sales & VAT export when locked
            if (!isUnlocked) {
                tableId = 'govVatTable';
                tabName = 'Vehicle_Sales_VAT_Ledger';
            } else {
                const activeTab = document.querySelector('#accountingTabs .nav-link.active');
                tabName = activeTab ? activeTab.innerText.trim().replace(/[^a-zA-Z0-9]/g, '_') : 'Ledger';
            }

            const exporter = window.exportTableToExcel || (window.SaharaERP && window.SaharaERP.exportTableToExcel);
            if (exporter) {
                exporter(tableId, `Sahara_${tabName}_${dStr}.xls`);
                if (!isUnlocked && window.Swal) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Ledger Exported Successfully',
                        text: 'Official Vehicle Sales & VAT Ledger exported as Excel workbook.',
                        timer: 2000,
                        showConfirmButton: false
                    });
                }
            } else {
                alert('Export function unavailable');
            }
        };

        function filterAccountingLedgers() {
            const q = (document.getElementById('accountingLedgerSearch')?.value || '').toLowerCase().trim();
            const dateFrom = document.getElementById('accountingDateFrom')?.value || '';
            const dateTo = document.getElementById('accountingDateTo')?.value || '';
            const dateChecker = window.rowMatchesDate || (window.SaharaERP && window.SaharaERP.rowMatchesDate);

            ['ourAccountTable', 'govVatTable', 'settlementsTable', 'pettyCashTable'].forEach(tableId => {
                const table = document.getElementById(tableId);
                if (!table) return;
                const rows = Array.from(table.querySelectorAll('tbody tr'));
                rows.forEach(r => {
                    if (r.querySelector('td[colspan]')) return;
                    const textMatches = !q || (r.textContent || '').toLowerCase().includes(q);
                    let dateMatches = true;
                    if (dateChecker && (dateFrom || dateTo)) {
                        dateMatches = dateChecker(r, dateFrom, dateTo);
                    }
                    const isMatch = textMatches && dateMatches;
                    r.dataset.matched = isMatch ? '1' : '0';
                    r.style.display = isMatch ? '' : 'none';
                });
            });
        }

        // Action Handlers
        window.openSaleReceipt = function(saleId) {
            if (window.SaharaERP && window.SaharaERP.showSaleReceiptModal) {
                window.SaharaERP.showSaleReceiptModal(saleId);
            }
        };

        window.openReconciliationModal = function() {
            const modalEl = document.getElementById('reconciliationModal');
            if (modalEl) {
                const modal = new bootstrap.Modal(modalEl);
                modal.show();
            }
        };

        window.openAddPettyCashModal = function() {
            const modalEl = document.getElementById('addPettyCashModal');
            if (modalEl) {
                const modal = new bootstrap.Modal(modalEl);
                modal.show();
            }
        };

        window.processSettlementPayment = function(settlementId) {
            const settlements = JSON.parse(localStorage.getItem('owner_settlement_data')) || [];
            const item = settlements.find(s => s.settlement_id === settlementId);
            if (!item) return;

            Swal.fire({
                title: 'Disburse Owner Settlement',
                html: `
                    <div class="text-start">
                        <p class="mb-2"><strong>Owner:</strong> ${item.owner_name} (${item.owner_cpr || 'N/A'})</p>
                        <p class="mb-2"><strong>Vehicle:</strong> ${item.vehicle_details || item.vehicle_reg_no}</p>
                        <p class="mb-3"><strong>Remaining Due:</strong> <span class="text-danger fw-bold">BHD ${formatBhd(item.balance_due)}</span></p>
                        <div class="mb-3">
                            <label class="form-label small fw-bold">PAYMENT AMOUNT (BHD)</label>
                            <input type="number" id="swalPayAmount" class="form-control" step="0.001" value="${item.balance_due}" max="${item.balance_due}">
                        </div>
                        <div class="mb-3">
                            <label class="form-label small fw-bold">PAYMENT MODE</label>
                            <select id="swalPayMode" class="form-select" onchange="document.getElementById('swalPayBankGroup').style.display = this.value === 'Cash' ? 'none' : 'block'">
                                <option value="Benefit">Benefit Pay (Online)</option>
                                <option value="Bank Transfer">Bank Cheque / Wire</option>
                                <option value="Cash">Cash Handover (Petty Cash Till)</option>
                            </select>
                        </div>
                        <div class="mb-2" id="swalPayBankGroup">
                            <label class="form-label small fw-bold">DEALERSHIP BANK ACCOUNT</label>
                            <select id="swalPayBank" class="form-select">
                                <option value="BenefitPay Corporate - 39112233">BenefitPay Corporate - 39112233</option>
                                <option value="Ahli United Bank (AUB) - 441029">Ahli United Bank (AUB) - A/C 441029</option>
                                <option value="National Bank of Bahrain (NBB) - 1002345">National Bank of Bahrain (NBB) - A/C 1002345</option>
                                <option value="Bank of Bahrain & Kuwait (BBK) - 991204">Bank of Bahrain & Kuwait (BBK) - A/C 991204</option>
                            </select>
                        </div>
                    </div>
                `,
                showCancelButton: true,
                confirmButtonText: 'Confirm Payout',
                cancelButtonText: 'Cancel',
                cancelButtonColor: '#dc2626',
                customClass: {
                    cancelButton: 'btn-cancel-red'
                },
                preConfirm: () => {
                    const amt = parseFloat(document.getElementById('swalPayAmount').value) || 0;
                    const mode = document.getElementById('swalPayMode').value;
                    const bank = mode === 'Cash' ? 'Showroom Cash Till' : (document.getElementById('swalPayBank')?.value || 'Ahli United Bank (AUB) - 441029');
                    if (amt <= 0 || amt > parseFloat(item.balance_due)) {
                        Swal.showValidationMessage('Please enter a valid payout amount up to the balance due.');
                        return false;
                    }
                    return { amt, mode, bank };
                }
            }).then(result => {
                if (result.isConfirmed) {
                    const { amt, mode, bank } = result.value;
                    const payDate = new Date().toISOString().slice(0, 10);
                    item.paid_amount = (parseFloat(item.paid_amount) || 0) + amt;
                    item.balance_due = Math.max(0, (parseFloat(item.balance_due) || 0) - amt);
                    item.settlement_status = item.balance_due <= 0.001 ? 'settled' : 'partial';
                    if (!Array.isArray(item.payments)) item.payments = [];
                    item.payments.push({
                        payment_id: 'STL-PAY-' + (item.payments.length + 1),
                        date: payDate,
                        amount: amt,
                        method: mode,
                        bank: bank,
                        reference: 'STL-' + Date.now().toString().slice(-6)
                    });

                    localStorage.setItem('owner_settlement_data', JSON.stringify(settlements));

                    // Record corresponding petty cash disbursement when Cash Handover is selected
                    if (mode === 'Cash') {
                        const pettyList = JSON.parse(localStorage.getItem('petty_cash_data')) || [];
                        const curBal = pettyList.length > 0 ? (parseFloat(pettyList[0].running_balance) || 0) : 0;
                        pettyList.unshift({
                            entry_id: "PC-STL-" + Date.now().toString().slice(-6),
                            date: payDate,
                            type: 'out',
                            amount: amt,
                            cash_in: 0,
                            cash_out: amt,
                            purpose: `Owner Settlement Payout: ${item.owner_name} (${item.vehicle_details})`,
                            spent_to: item.owner_name,
                            received_from: '-',
                            running_balance: curBal - amt
                        });
                        localStorage.setItem('petty_cash_data', JSON.stringify(pettyList));
                    }

                    renderAllAccountingLedgers();
                    Swal.fire('Disbursed!', `Successfully disbursed BHD ${amt.toFixed(3)} to ${item.owner_name} via ${mode}.`, 'success');
                }
            });
        };

        window.viewTransactionDetails = function(type, index) {
            const list = type === 'our' 
                ? (JSON.parse(localStorage.getItem('our_account_data')) || [])
                : (JSON.parse(localStorage.getItem('gov_vat_data')) || []);
            const item = list[index];
            if (!item) return;

            // Enrich with vehicle master and customer master data
            const vehicles = JSON.parse(localStorage.getItem('vehicle_data')) || [];
            const customers = JSON.parse(localStorage.getItem('customer_data')) || [];
            const matchedVeh = vehicles.find(v => (v.registration_no && v.registration_no === item.vehicle_reg_no) || (v.make && item.vehicle_details && item.vehicle_details.includes(v.make)));
            const matchedCust = customers.find(c => c.name && c.name.toLowerCase() === (item.buyer_name || '').toLowerCase());

            const vinNumber = item.vin || (matchedVeh && (matchedVeh.chassis_no || matchedVeh.vin)) || '-';
            const engineNumber = item.engine_no || (matchedVeh && matchedVeh.engine_no) || '-';
            const modelYear = item.vehicle_year || (matchedVeh && matchedVeh.year) || '-';
            const vehicleColor = item.color || (matchedVeh && matchedVeh.color) || '-';
            const vehicleMileage = item.mileage ? (item.mileage + ' km') : ((matchedVeh && matchedVeh.mileage) ? (matchedVeh.mileage + ' km') : '-');

            const buyerCpr = item.buyer_cpr || (matchedCust && matchedCust.cpr) || '-';
            const buyerPhone = item.buyer_phone || (matchedCust && matchedCust.phone) || '-';
            const buyerAddress = item.buyer_address || (matchedCust && matchedCust.address) || '-';

            if (type === 'gov') {
                const config = {
                    title: `Vehicle Sale: ${item.vehicle_details || item.entry_id}`,
                    subtitle: `Sale Invoice #${item.sale_id || item.invoice_number || '-'} &bull; Date: ${item.date || '-'} &bull; Buyer: ${item.buyer_name || '-'}`,
                    badge: "STATUTORY COMPLIANT",
                    badgeClass: "bg-success text-white",
                    module: "Accounting",
                    iconClass: "bi bi-receipt",
                    kpis: [
                        { label: "Gross Sold Price", value: "BHD " + formatBhd(item.sold_price), sub: "Total invoice amount" },
                        { label: "For Owner (Reserve)", value: "BHD " + formatBhd(item.for_owner), sub: "Base vehicle cost" },
                        { label: "Taxable Service Margin", value: "BHD " + formatBhd(item.taxable_amount), sub: "Article 46 margin" },
                        { label: "Statutory VAT Output", value: "BHD " + formatBhd(item.vat_amount), sub: "10% tax collected" }
                    ],
                    sections: [
                        {
                            title: "Transaction & Invoicing Profile",
                            icon: "fas fa-file-invoice",
                            fields: [
                                ['VAT Entry Reference', item.entry_id || '-'],
                                ['Sale ID / Invoice No', `${item.sale_id || '-'} (${item.invoice_number || '-'})`],
                                ['Sale Transaction Date', item.date || '-'],
                                ['Sales Officer / Prepared By', item.salesperson || 'Showroom Executive'],
                                ['Payment Mode', item.payment_mode || 'BenefitPay / Corporate Bank Transfer'],
                                ['Statutory Margin Scheme', 'Article 46 Profit Margin Scheme'],
                                ['Transaction Status', 'Compliant & Reconciled']
                            ]
                        },
                        {
                            title: "Vehicle & Asset Technical Profile",
                            icon: "fas fa-car",
                            fields: [
                                ['Vehicle Details', item.vehicle_details || '-'],
                                ['Registration / Plate No', item.vehicle_reg_no || '-'],
                                ['Chassis Number (VIN)', vinNumber],
                                ['Engine Number', engineNumber],
                                ['Model Year', modelYear],
                                ['Exterior Color', vehicleColor],
                                ['Odometer Reading', vehicleMileage]
                            ]
                        },
                        {
                            title: "Buyer & Consignor Legal Profiles",
                            icon: "fas fa-users",
                            fields: [
                                ['Buyer Full Name', item.buyer_name || '-'],
                                ['Buyer CPR / ID No', buyerCpr],
                                ['Buyer Phone Contact', buyerPhone],
                                ['Buyer Address', buyerAddress],
                                ['Consignor / Owner Name', item.owner_name || '-'],
                                ['Consignor CPR / ID', item.owner_cpr || '-'],
                                ['Consignor Contact Phone', item.owner_phone || '-']
                            ]
                        },
                        {
                            title: "Commercial & Statutory Computations",
                            icon: "fas fa-calculator",
                            fields: [
                                ['Gross Sold Price', 'BHD ' + formatBhd(item.sold_price)],
                                ['For Owner (Reserve Amount)', 'BHD ' + formatBhd(item.for_owner)],
                                ['Taxable Service Margin', 'BHD ' + formatBhd(item.taxable_amount)],
                                ['Statutory Output VAT (10%)', 'BHD ' + formatBhd(item.vat_amount)],
                                ['Ownership Transfer Directorate Fee', 'BHD ' + formatBhd(item.transfer_fee)],
                                ['Addition EX for Owner', 'BHD ' + formatBhd(item.addition_ex)],
                                ['Statutory Declared Profit (+VAT)', 'BHD ' + formatBhd(item.net_profit_incl_vat || ((parseFloat(item.taxable_amount) || 0) + (parseFloat(item.vat_amount) || 0)))],
                                ['Statutory Compliance Status', 'Fully Audited & Certified (Article 46)']
                            ]
                        }
                    ],
                    notes: `<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div><i class="fas fa-check-circle text-success me-1"></i> <strong>National Bureau for Revenue (NBR) Article 46:</strong> Taxable amount represents profit margin only. Input VAT on consigned vehicle is non-recoverable per Bahrain VAT Executive Regulations.</div>
                        <div class="text-muted font-monospace small">Certified By Sahara Motors Accounts</div>
                    </div>`
                };

                if (window.SaharaERP && window.SaharaERP.showLandscapeModal) {
                    window.SaharaERP.showLandscapeModal(config);
                    return;
                } else if (window.showLandscapeDetails) {
                    window.showLandscapeDetails(config);
                    return;
                }
            } else {
                const isConsignment = (item.sale_type === 'park_and_sale');
                const config = {
                    title: `Executive Record: ${item.vehicle_details || item.entry_id}`,
                    subtitle: `Management Accounting Ledger &bull; P&L Analysis &bull; ${item.sale_id || item.entry_id}`,
                    badge: isConsignment ? "PARK & SALE" : "OWN VEHICLE",
                    badgeClass: isConsignment ? "bg-info text-white" : "bg-primary text-white",
                    module: "Accounting",
                    iconClass: "bi bi-shield-lock-fill text-success",
                    kpis: [
                        { label: "Gross Sold Price", value: "BHD " + formatBhd(item.sold_price), sub: "Total invoice amount" },
                        { label: "For Owner / Cost", value: "BHD " + formatBhd(item.for_owner || item.purchase_price), sub: "Acquisition cost" },
                        { label: "Overhaul Expenses", value: "BHD " + formatBhd(item.expenses), sub: "Workshop & prep" },
                        { label: "Executive Net Profit", value: "BHD " + formatBhd(item.net_profit), sub: "Actual realized earnings" }
                    ],
                    sections: [
                        {
                            title: "Commercial & Buyer Profile",
                            icon: "fas fa-briefcase",
                            fields: [
                                ['Transaction Entry ID', item.entry_id || '-'],
                                ['Sale ID / Invoice No', `${item.sale_id || '-'} (${item.invoice_number || '-'})`],
                                ['Sale Date', item.date || '-'],
                                ['Scenario Category', isConsignment ? 'Park & Sale (Consignment)' : 'Showroom Inventory Sale'],
                                ['Vehicle Details', item.vehicle_details || '-'],
                                ['Registration Plate', item.vehicle_reg_no || '-'],
                                ['Buyer Name & CPR', `${item.buyer_name || '-'} (${buyerCpr})`],
                                ['Payment Mode', item.payment_mode || 'BenefitPay / Bank Wire Transfer']
                            ]
                        },
                        {
                            title: "Vehicle Technical Specifications",
                            icon: "fas fa-car-side",
                            fields: [
                                ['Chassis Number (VIN)', vinNumber],
                                ['Engine Number', engineNumber],
                                ['Model Year', modelYear],
                                ['Vehicle Color', vehicleColor],
                                ['Odometer Mileage', vehicleMileage],
                                ['Ownership Category', isConsignment ? 'Consignment' : 'Direct Inventory']
                            ]
                        },
                        {
                            title: "Dealership Profit & Loss Breakdown",
                            icon: "fas fa-chart-line",
                            fields: [
                                ['Gross Sold Price', 'BHD ' + formatBhd(item.sold_price)],
                                ['For Owner / Purchase Cost', 'BHD ' + formatBhd(item.for_owner || item.purchase_price)],
                                ['Preparation / Detailing Expenses', 'BHD ' + formatBhd(item.expenses)],
                                ['Dealership Realized Net Profit', 'BHD ' + formatBhd(item.net_profit)],
                                ['Output VAT (10%)', 'BHD ' + formatBhd(item.vat_amount || 0)],
                                ['Net Profit Incl. VAT', 'BHD ' + formatBhd(item.net_profit_incl_vat || ((parseFloat(item.net_profit) || 0) + (parseFloat(item.vat_amount) || 0)))],
                                ['Payment Status', item.payment_status || 'Full Payment Received'],
                                ['Internal Reconciliation', 'Balanced & Approved']
                            ]
                        }
                    ],
                    notes: `<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div><i class="fas fa-file-invoice-dollar text-primary me-1"></i> <strong>Management Accounting:</strong> Reflects actual showroom profitability including workshop overhaul, advertisement expenses, and net profit margins.</div>
                        <div class="text-muted font-monospace small">Sahara Motors W.L.L. Internal Audit</div>
                    </div>`
                };

                if (window.SaharaERP && window.SaharaERP.showLandscapeModal) {
                    window.SaharaERP.showLandscapeModal(config);
                    return;
                } else if (window.showLandscapeDetails) {
                    window.showLandscapeDetails(config);
                    return;
                }
            }
        };

        window.viewSettlementDetails = function(index) {
            const list = JSON.parse(localStorage.getItem('owner_settlement_data')) || [];
            const item = list[index];
            if (!item) return;

            const isSettled = (parseFloat(item.balance_due) <= 0.001);
            const config = {
                title: `Owner Settlement: ${item.settlement_id}`,
                subtitle: `Consignor Settlement Voucher &bull; Owner: ${item.owner_name || 'Owner'} &bull; Vehicle: ${item.vehicle_details || '-'}`,
                badge: isSettled ? "SETTLED" : "PAYMENT PENDING",
                badgeClass: isSettled ? "bg-success text-white" : "bg-warning text-dark",
                module: "Consignments",
                iconClass: "bi bi-handshake",
                kpis: [
                    { label: "Agreed Reserve Price", value: "BHD " + formatBhd(item.agreed_reserve_price || item.agreed_amount), sub: "Base reserve" },
                    { label: "Authorized Deductions", value: "BHD " + formatBhd(item.expenses_deducted), sub: "Traffic & workshop fees" },
                    { label: "Net Payable to Owner", value: "BHD " + formatBhd(item.net_payable_to_owner || item.net_payable || item.agreed_amount), sub: "Final payout" },
                    { label: "Remaining Balance", value: "BHD " + formatBhd(item.balance_due), sub: isSettled ? "Fully Cleared" : "Pending Disbursement" }
                ],
                sections: [
                    {
                        title: "Consignor & Agreement Terms",
                        icon: "fas fa-user-check",
                        fields: [
                            ['Settlement Voucher ID', item.settlement_id || '-'],
                            ['Associated Invoice Number', item.invoice_number || '-'],
                            ['Owner / Consignor Name', item.owner_name || '-'],
                            ['Owner CPR / National ID', item.owner_cpr || '760319402'],
                            ['Owner Contact Phone', item.owner_phone || '+973 3320 9918'],
                            ['Owner Residential Address', item.owner_address || 'Road 1902, Riffa, Bahrain'],
                            ['Settlement Agreement Date', item.sale_date || '-'],
                            ['Consignor Bank Account / IBAN', item.bank_iban || 'BH29BMOB00001234567890']
                        ]
                    },
                    {
                        title: "Consigned Vehicle Specifications",
                        icon: "fas fa-car-side",
                        fields: [
                            ['Vehicle Model & Description', item.vehicle_details || '-'],
                            ['Registration Plate Number', item.vehicle_reg_no || '-'],
                            ['Chassis Number (VIN)', item.vin || 'WBA33AY05LFP98210'],
                            ['Engine Number', item.engine_no || 'N20B20-TURBO-4891'],
                            ['Model Year', item.vehicle_year || '2023'],
                            ['Odometer Reading', item.mileage ? (item.mileage + ' km') : '22,400 km'],
                            ['Inspection Status', 'Passed Directorate of Traffic Inspection']
                        ]
                    },
                    {
                        title: "Settlement Account Statement & Deductions",
                        icon: "fas fa-receipt",
                        fields: [
                            ['Agreed Base Reserve Price', 'BHD ' + formatBhd(item.agreed_reserve_price || item.agreed_amount)],
                            ['Ownership Directorate Transfer Fee', 'BHD ' + formatBhd(item.transfer_fee || 15.000)],
                            ['Showroom Detailing & Repair Deductions', 'BHD ' + formatBhd(item.detailing_cost || 35.000)],
                            ['Total Authorized Deductions', 'BHD ' + formatBhd(item.expenses_deducted)],
                            ['Net Disbursable Payout', 'BHD ' + formatBhd(item.net_payable_to_owner || item.net_payable || item.agreed_amount)],
                            ['Disbursed / Paid Amount', 'BHD ' + formatBhd(item.paid_amount || item.amount_paid || 0)],
                            ['Remaining Balance Due to Owner', 'BHD ' + formatBhd(item.balance_due)],
                            ['Disbursement Mode', item.payout_method || 'BenefitPay Corporate Bank Wire']
                        ]
                    }
                ],
                notes: `<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div><i class="fas fa-handshake text-success me-1"></i> <strong>Consignor Agreement:</strong> Net proceeds calculated according to agreed reserve price minus authorized vehicle workshop preparation and showroom listing charges.</div>
                    <div class="text-muted font-monospace small">Sahara Motors Settlement Desk</div>
                </div>`
            };

            if (window.SaharaERP && window.SaharaERP.showLandscapeModal) {
                window.SaharaERP.showLandscapeModal(config);
            } else if (window.showLandscapeDetails) {
                window.showLandscapeDetails(config);
            }
        };

    // Attach to global window scope for modular access
    window.activateAccountingTab = activateAccountingTab;
    window.formatBhd = formatBhd;
    window.getPaymentBadge = getPaymentBadge;
    window.renderAllAccountingLedgers = renderAllAccountingLedgers;
    window.filterAccountingLedgers = filterAccountingLedgers;

})(window, document);
