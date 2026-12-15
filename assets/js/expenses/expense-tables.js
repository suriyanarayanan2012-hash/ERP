/**
 * Sahara Motors ERP - Expense Ledger & Multi-Installment Management Engine
 * Features live search, scenario filtering, KPI aggregations, installment tracking,
 * and voucher audit modals.
 */
(function (window, document) {
    'use strict';

    // Format currency with standard 3 decimals and thousands separators (e.g., BHD 2,405.000)
    function formatBhd(val) {
        const num = parseFloat(val);
        if (isNaN(num)) return '0.000';
        return new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(num);
    }

    // Default Seed Expenses showcasing multiple installments, vehicle repairs, and person payouts
    const SEED_EXPENSES = [];

    let allExpenses = [];
    let currentFilterExpenses = [];
    let activeTypeFilter = '';

    // Initialize Page
    document.addEventListener('DOMContentLoaded', function () {
        loadExpenseData();
        setupFilters();
        setupInstallmentModal();
        window.addEventListener('sahara:data-synced', function () {
            loadExpenseData();
        });
        const apiClient = window.SaharaAPI || window.ErpApi;
        if (apiClient && typeof apiClient.syncVehicles === 'function') {
            apiClient.syncVehicles(true).then(function () {
                loadExpenseData();
            }).catch(function () {});
        }
    });

    // 1. Load Data & Ensure Seeds
    function loadExpenseData() {
        const stored = localStorage.getItem('expense_data');
        allExpenses = stored ? JSON.parse(stored) : [];

        // Backfill / Sync Own Stock Vehicle Purchases from vehicle_data
        const vehicles = JSON.parse(localStorage.getItem('vehicle_data') || '[]');
        let addedFromVehicles = false;
        vehicles.forEach(v => {
            const pSource = String(v.purchase_source || v.ownership_type || '').toLowerCase();
            const vStatus = String(v.status || '').toLowerCase();
            const pPrice = parseFloat(v.purchase_price || 0) || 0;
            const vVat = parseFloat(v.vat_amount || 0) || 0;
            const stock = String(v.stock_no || v.vehicle_id || '').trim();
            if (!stock || pSource === 'consignment' || pSource === 'park_and_sale' || vStatus === 'park_and_sell' || pPrice <= 0) return;

            const expId = 'EXP-VEH-' + stock;
            const totalPurchase = +(pPrice + vVat).toFixed(3);
            const pStatus = String(v.purchase_payment_status || 'Paid');
            let paidAmt = (v.purchase_paid_amount !== undefined && v.purchase_paid_amount !== null && v.purchase_paid_amount !== '')
                ? parseFloat(v.purchase_paid_amount)
                : (pStatus === 'Unpaid' ? 0 : totalPurchase);
            if (Number.isNaN(paidAmt)) paidAmt = totalPurchase;
            paidAmt = Math.max(0, Math.min(totalPurchase, +paidAmt.toFixed(3)));
            const balDue = +(totalPurchase - paidAmt).toFixed(3);
            const resolvedStatus = balDue <= 0.001 ? 'Paid' : (paidAmt > 0.001 ? 'Partial' : 'Unpaid');
            const purDate = v.purchase_date ? String(v.purchase_date).split('T')[0] : (v.created_at ? String(v.created_at).split('T')[0] : new Date().toISOString().split('T')[0]);
            const vehTitle = `${v.make || ''} ${v.model || ''}${v.year ? ' (' + v.year + ')' : ''}`.trim();

            const existingIdx = allExpenses.findIndex(e => e.expense_id === expId || (e.vehicle_stock_no === stock && e.category === 'Vehicle Purchase'));
            if (existingIdx === -1) {
                allExpenses.unshift({
                    expense_id: expId,
                    type: 'vehicle',
                    expense_type: 'vehicle_direct',
                    type_label: 'Vehicle Direct Purchase',
                    date: purDate,
                    category: 'Vehicle Purchase',
                    vehicle_id: stock,
                    vehicle_stock_no: stock,
                    vehicle_title: vehTitle,
                    vehicle_label: `${stock} — ${vehTitle}`.trim(),
                    payee_name: v.supplier_name || 'Vehicle Purchase',
                    payee_phone: v.supplier_phone || '',
                    payee_cpr_cr: v.supplier_cr || '',
                    vendor_invoice_ref: v.invoice_number || '',
                    allocation: 'own_stock',
                    net_amount: pPrice,
                    vat_amount: vVat,
                    total_amount: totalPurchase,
                    paid_amount: paidAmt,
                    balance_due: balDue,
                    payment_status: resolvedStatus,
                    payment_method: 'Bank Transfer',
                    payments: paidAmt > 0.001 ? [{
                        payment_id: 'PAY-1',
                        date: purDate,
                        amount: paidAmt,
                        method: 'Bank Transfer',
                        note: 'Initial Vehicle Purchase Payment'
                    }] : [],
                    description: `Own Stock Vehicle Purchase: ${v.make || ''} ${v.model || ''} (${stock})`,
                    created_at: v.created_at || new Date().toISOString()
                });
                addedFromVehicles = true;
            } else {
                const cur = allExpenses[existingIdx];
                const curPaid = +(parseFloat(cur.paid_amount) || 0).toFixed(3);
                const curDue = +(parseFloat(cur.balance_due) || 0).toFixed(3);
                const curTotal = +(parseFloat(cur.total_amount) || 0).toFixed(3);
                const needsUpdate = cur.payment_status !== resolvedStatus
                    || Math.abs(curPaid - paidAmt) > 0.001
                    || Math.abs(curDue - balDue) > 0.001
                    || Math.abs(curTotal - totalPurchase) > 0.001
                    || cur.type !== 'vehicle'
                    || cur.vehicle_id !== stock
                    || (v.supplier_name && cur.payee_name !== v.supplier_name)
                    || (v.supplier_phone && cur.payee_phone !== v.supplier_phone);

                if (needsUpdate) {
                    cur.type = 'vehicle';
                    cur.expense_type = 'vehicle_direct';
                    cur.type_label = 'Vehicle Direct Purchase';
                    cur.vehicle_id = stock;
                    cur.vehicle_stock_no = stock;
                    cur.vehicle_title = vehTitle;
                    cur.vehicle_label = `${stock} — ${vehTitle}`.trim();
                    cur.allocation = 'own_stock';
                    cur.net_amount = pPrice;
                    cur.vat_amount = vVat;
                    cur.total_amount = totalPurchase;
                    cur.paid_amount = paidAmt;
                    cur.balance_due = balDue;
                    cur.payment_status = resolvedStatus;
                    if (v.supplier_name) cur.payee_name = v.supplier_name;
                    if (v.supplier_phone) cur.payee_phone = v.supplier_phone;
                    if (v.supplier_cr) cur.payee_cpr_cr = v.supplier_cr;
                    if (!Array.isArray(cur.payments) || cur.payments.length === 0) {
                        cur.payments = paidAmt > 0.001 ? [{
                            payment_id: 'PAY-1',
                            date: purDate,
                            amount: paidAmt,
                            method: 'Bank Transfer',
                            note: 'Initial Vehicle Purchase Payment'
                        }] : [];
                    } else if (cur.payments.length === 1) {
                        cur.payments[0].amount = paidAmt;
                    }
                    addedFromVehicles = true;
                }
            }
        });
        // Remove legacy timestamped EXP-VEH-<timestamp> duplicates, orphan EXP-VEH-* (deleted vehicles), and deduplicate by expense_id
        const validVehicleStocks = new Set(vehicles.map(v => String(v.stock_no || v.vehicle_id || '').trim()).filter(Boolean));
        const seenExpIds = new Set();
        allExpenses = allExpenses.filter(e => {
            const id = String(e.expense_id || '');
            if (/^EXP-VEH-\d{10,}$/.test(id)) {
                addedFromVehicles = true;
                return false;
            }
            if (id.startsWith('EXP-VEH-') && e.category === 'Vehicle Purchase' && e.vehicle_stock_no && !validVehicleStocks.has(String(e.vehicle_stock_no).trim())) {
                addedFromVehicles = true;
                return false;
            }
            if (id && seenExpIds.has(id)) {
                addedFromVehicles = true;
                return false;
            }
            if (id) seenExpIds.add(id);
            return true;
        });

        if (addedFromVehicles) {
            localStorage.setItem('expense_data', JSON.stringify(allExpenses));
        }

        // Normalize any ISO timestamps in date and ensure vehicle expense fields are uniform
        allExpenses.forEach(e => {
            if (e.date && String(e.date).includes('T')) {
                e.date = String(e.date).split('T')[0];
            }
            if (!e.type && e.expense_type === 'vehicle_direct') e.type = 'vehicle';
            if (!e.vehicle_id && e.vehicle_stock_no) e.vehicle_id = e.vehicle_stock_no;
            if (!e.vehicle_title && e.vehicle_label) e.vehicle_title = e.vehicle_label;
        });

        currentFilterExpenses = [...allExpenses];
        renderTable();
        updateKpiCards();
    }

    // 2. Update KPI Stat Cards
    function updateKpiCards() {
        let totalBill = 0;
        let totalPaid = 0;
        let totalDue = 0;
        let totalVat = 0;

        currentFilterExpenses.forEach(e => {
            totalBill += (parseFloat(e.total_amount) || 0);
            totalPaid += (parseFloat(e.paid_amount) || 0);
            totalDue += (parseFloat(e.balance_due) || 0);
            totalVat += (parseFloat(e.vat_amount) || 0);
        });

        const kpiBill = document.getElementById('kpiTotalBill');
        const kpiPaid = document.getElementById('kpiTotalPaid');
        const kpiDue = document.getElementById('kpiTotalDue');
        const kpiVat = document.getElementById('kpiTotalVat');
        const badgeCount = document.getElementById('expenseCountBadge');

        if (kpiBill) kpiBill.textContent = `BHD ${formatBhd(totalBill)}`;
        if (kpiPaid) kpiPaid.textContent = `BHD ${formatBhd(totalPaid)}`;
        if (kpiDue) kpiDue.textContent = `BHD ${formatBhd(totalDue)}`;
        if (kpiVat) kpiVat.textContent = `BHD ${formatBhd(totalVat)}`;
        if (badgeCount) badgeCount.textContent = `${currentFilterExpenses.length} Vouchers`;
    }

    // 3. Render Table Rows with Perfect Alignment
    function renderTable() {
        const tbody = document.getElementById('expenseTableBody');
        if (!tbody) return;

        if (currentFilterExpenses.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="10" class="text-center py-5">
                        <div class="text-muted">
                            <i class="fas fa-folder-open fs-2 mb-3 text-secondary opacity-50"></i>
                            <h6 class="fw-bold">No Expense or Payout Records Found</h6>
                            <p class="small mb-0">Try adjusting your search criteria, type scenario, or date filters.</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        let html = '';
        currentFilterExpenses.forEach((item) => {
            const isVehicle = item.type === 'vehicle';
            const isPayout = item.type === 'payout';
            const typeBadgeClass = isVehicle ? 'bg-primary text-white' : (isPayout ? 'bg-success text-white' : 'bg-info text-dark');
            const typeIcon = isVehicle ? 'fa-car' : (isPayout ? 'fa-handshake' : 'fa-building');

            let statusBadge = '<span class="badge bg-success px-2.5 py-1.5 fs-8 fw-bold text-nowrap"><i class="fas fa-check-circle me-1"></i>Paid in Full</span>';
            const dueAmount = parseFloat(item.balance_due) || 0;
            const paidAmount = parseFloat(item.paid_amount) || 0;

            if (dueAmount > 0.001) {
                if (paidAmount > 0.001) {
                    statusBadge = `<span class="badge bg-warning text-dark px-2.5 py-1.5 fs-8 fw-bold text-nowrap"><i class="fas fa-clock me-1"></i>Partial (${formatBhd(dueAmount)} Due)</span>`;
                } else {
                    statusBadge = `<span class="badge bg-danger text-white px-2.5 py-1.5 fs-8 fw-bold text-nowrap"><i class="fas fa-exclamation-circle me-1"></i>Unpaid (Due)</span>`;
                }
            }

            const paymentCount = (item.payments && item.payments.length) ? item.payments.length : 0;
            const installmentTag = paymentCount > 1 
                ? `<span class="badge bg-light text-dark border ms-1 fw-bold" style="font-size: 10px;" title="${paymentCount} Installments Recorded">${paymentCount} Inst.</span>` 
                : '';

            // Clean Vehicle Representation (No blank hole for rent or payouts!)
            let vehicleCellHtml = '';
            if (item.vehicle_id) {
                vehicleCellHtml = `
                    <div class="fw-bold text-dark font-monospace" style="font-size: 13.5px;">${item.vehicle_id}</div>
                    <div class="text-muted small text-truncate" style="max-width: 170px;" title="${item.vehicle_title || ''}">
                        ${item.vehicle_title || ''}
                    </div>
                `;
            } else if (item.type === 'overhead') {
                vehicleCellHtml = `<span class="badge bg-light text-secondary border px-2 py-1" style="font-size: 11px;"><i class="fas fa-building me-1 text-info"></i>Showroom Overhead</span>`;
            } else {
                vehicleCellHtml = `<span class="badge bg-light text-secondary border px-2 py-1" style="font-size: 11px;"><i class="fas fa-handshake me-1 text-success"></i>Consignor Payout</span>`;
            }

            html += `
                <tr class="align-middle">
                    <td class="text-center" style="width: 38px;">
                        <input type="checkbox" class="form-check-input row-cb" value="${item.expense_id}">
                    </td>
                    <td class="ps-3 text-nowrap" style="width: 140px;">
                        <a href="javascript:void(0)" onclick="viewExpenseDetails('${item.expense_id}')" class="fw-bold text-primary font-monospace text-decoration-none d-block">
                            ${item.expense_id}
                        </a>
                        <div class="text-muted small font-monospace">${item.date}</div>
                    </td>
                    <td style="min-width: 170px;">
                        <div class="fw-bold text-dark text-truncate" style="max-width: 200px;" title="${item.payee_name}">
                            ${item.payee_name}
                        </div>
                        <div class="text-muted small font-monospace">${item.invoice_ref || item.payee_cpr_cr || '-'}</div>
                    </td>
                    <td style="min-width: 160px;">
                        <span class="badge ${typeBadgeClass} px-2.5 py-1 fs-8 text-nowrap">
                            <i class="fas ${typeIcon} me-1"></i>${item.category}
                        </span>
                    </td>
                    <td style="min-width: 170px;">
                        ${vehicleCellHtml}
                    </td>
                    <td class="text-end pe-3 font-monospace fw-bold text-dark text-nowrap" style="width: 130px;">
                        BHD ${formatBhd(item.total_amount)}
                    </td>
                    <td class="text-end pe-3 font-monospace text-success fw-bold text-nowrap" style="width: 140px;">
                        BHD ${formatBhd(item.paid_amount)} ${installmentTag}
                    </td>
                    <td class="text-end pe-3 font-monospace fw-bold text-nowrap ${dueAmount > 0.001 ? 'text-danger' : 'text-muted'}" style="width: 130px;">
                        BHD ${formatBhd(item.balance_due)}
                    </td>
                    <td class="text-center text-nowrap" style="width: 150px;">
                        ${statusBadge}
                    </td>
                    <td class="text-center text-nowrap" style="width: 110px;">
                        <button type="button" class="btn btn-sm btn-white border px-2.5 py-1 text-primary shadow-xs me-1" onclick="viewExpenseDetails('${item.expense_id}')" title="View Full Voucher & Installments">
                            <i class="fas fa-eye"></i>
                        </button>
                        ${dueAmount > 0.001 ? `
                        <button type="button" class="btn btn-sm btn-success px-2.5 py-1 text-white fw-bold shadow-xs" onclick="openAddInstallmentModal('${item.expense_id}')" title="Pay Next Installment / Settle Balance">
                            <i class="fas fa-hand-holding-usd me-1"></i>Pay
                        </button>
                        ` : ''}
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
        attachSelectAll();
    }

    // 4. Attach Select-All Checkbox
    function attachSelectAll() {
        const selectAllCb = document.querySelector('.select-all-cb');
        if (!selectAllCb) return;

        selectAllCb.checked = false;
        selectAllCb.onclick = function () {
            document.querySelectorAll('.row-cb').forEach(cb => cb.checked = selectAllCb.checked);
        };
    }

    // 5. Search, Scenario Buttons & Filter Handlers
    function setupFilters() {
        const searchInput = document.getElementById('tableSearch');
        const filterStatus = document.getElementById('filterStatus');
        const dateFrom = document.getElementById('tableDateFrom');
        const dateTo = document.getElementById('tableDateTo');
        const btnReset = document.getElementById('tableDateReset');
        const scenarioBtns = document.querySelectorAll('.scenario-btn[data-expense-type]');

        function applyFilter() {
            const query = (searchInput ? searchInput.value : '').toLowerCase().trim();
            const statusVal = filterStatus ? filterStatus.value : '';
            const from = dateFrom ? dateFrom.value : '';
            const to = dateTo ? dateTo.value : '';

            currentFilterExpenses = allExpenses.filter(e => {
                // Search query match
                if (query) {
                    const matchId = (e.expense_id || '').toLowerCase().includes(query);
                    const matchPayee = (e.payee_name || '').toLowerCase().includes(query);
                    const matchCat = (e.category || '').toLowerCase().includes(query);
                    const matchVeh = (e.vehicle_id || '').toLowerCase().includes(query) || (e.vehicle_title || '').toLowerCase().includes(query);
                    const matchInv = (e.invoice_ref || '').toLowerCase().includes(query);
                    const matchDesc = (e.description || '').toLowerCase().includes(query);
                    if (!matchId && !matchPayee && !matchCat && !matchVeh && !matchInv && !matchDesc) return false;
                }

                // Scenario Type filter
                if (activeTypeFilter && e.type !== activeTypeFilter) return false;

                // Status filter
                if (statusVal) {
                    const due = parseFloat(e.balance_due) || 0;
                    const paid = parseFloat(e.paid_amount) || 0;
                    if (statusVal === 'Full Payment' && due > 0.001) return false;
                    if (statusVal === 'Partial Payment' && (due <= 0.001 || paid <= 0.001)) return false;
                    if (statusVal === 'Due / Unpaid' && paid > 0.001) return false;
                }

                // Date filter
                if (from && e.date < from) return false;
                if (to && e.date > to) return false;

                return true;
            });

            renderTable();
            updateKpiCards();
        }

        // Scenario Button Clicks
        scenarioBtns.forEach(btn => {
            btn.addEventListener('click', function () {
                scenarioBtns.forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                activeTypeFilter = this.getAttribute('data-expense-type') || '';
                applyFilter();
            });
        });

        if (searchInput) searchInput.addEventListener('input', applyFilter);
        if (filterStatus) filterStatus.addEventListener('change', applyFilter);
        if (dateFrom) dateFrom.addEventListener('change', applyFilter);
        if (dateTo) dateTo.addEventListener('change', applyFilter);

        if (btnReset) {
            btnReset.addEventListener('click', function () {
                if (searchInput) searchInput.value = '';
                if (filterStatus) filterStatus.value = '';
                if (dateFrom) dateFrom.value = '';
                if (dateTo) dateTo.value = '';
                activeTypeFilter = '';
                scenarioBtns.forEach(b => {
                    if (!b.getAttribute('data-expense-type')) b.classList.add('active');
                    else b.classList.remove('active');
                });
                currentFilterExpenses = [...allExpenses];
                renderTable();
                updateKpiCards();
            });
        }
    }

    // 6. View Details on Dedicated Record Page
    window.viewExpenseDetails = function (expenseId) {
        try {
            sessionStorage.setItem('sahara_record_return_url', window.location.href);
        } catch (e) {}
        window.location.href = `../record-detail.html?type=expense&id=${encodeURIComponent(expenseId)}`;
    };

    // 7. Record Subsequent Installment Payment
    let activeInstallmentExpenseId = null;

    window.openAddInstallmentModal = function (expenseId) {
        const item = allExpenses.find(e => e.expense_id === expenseId);
        if (!item) return;

        activeInstallmentExpenseId = expenseId;
        const modalEl = document.getElementById('addInstallmentModal');
        if (!modalEl) return;

        document.getElementById('instVoucherId').textContent = item.expense_id;
        document.getElementById('instPayee').textContent = item.payee_name;
        document.getElementById('instTotalBill').textContent = `BHD ${formatBhd(item.total_amount)}`;
        document.getElementById('instPaidSoFar').textContent = `BHD ${formatBhd(item.paid_amount)}`;
        document.getElementById('instDueBalance').textContent = `BHD ${formatBhd(item.balance_due)}`;

        const instAmountInput = document.getElementById('instAmount');
        if (instAmountInput) {
            instAmountInput.value = formatBhd(item.balance_due);
            instAmountInput.max = item.balance_due;
        }

        const instDateInput = document.getElementById('instDate');
        if (instDateInput) instDateInput.value = new Date().toISOString().slice(0, 10);

        const instMethodSelect = document.getElementById('instMethod');
        const instBankCol = document.getElementById('instBankCol');
        if (instMethodSelect && instBankCol) {
            instMethodSelect.onchange = function () {
                const isBank = ['Bank Transfer', 'BenefitPay', 'Cheque', 'Corporate Card'].includes(this.value);
                instBankCol.style.display = isBank ? 'block' : 'none';
            };
        }

        const modal = new bootstrap.Modal(modalEl);
        modal.show();
    };

    function setupInstallmentModal() {
        const btnSave = document.getElementById('btnSaveInstallment');
        if (!btnSave) return;

        btnSave.addEventListener('click', function () {
            if (!activeInstallmentExpenseId) return;
            const item = allExpenses.find(e => e.expense_id === activeInstallmentExpenseId);
            if (!item) return;

            const amountInput = document.getElementById('instAmount');
            const newAmount = parseFloat(amountInput.value) || 0;
            const currentDue = parseFloat(item.balance_due) || 0;

            if (newAmount <= 0 || newAmount > currentDue + 0.001) {
                if (window.Swal) {
                    Swal.fire('Invalid Amount', `Payment amount must be between 0.001 and ${formatBhd(currentDue)} BHD.`, 'warning');
                } else {
                    alert(`Payment amount must be between 0.001 and ${formatBhd(currentDue)} BHD.`);
                }
                return;
            }

            const instDate = document.getElementById('instDate').value;
            const instMethod = document.getElementById('instMethod').value;
            const instBank = document.getElementById('instBank') ? document.getElementById('instBank').value : '';
            const instRef = document.getElementById('instRef') ? document.getElementById('instRef').value.trim() : '';
            const instDisbursedBy = document.getElementById('instDisbursedBy') ? document.getElementById('instDisbursedBy').value : 'Admin';
            const instNote = document.getElementById('instNote') ? document.getElementById('instNote').value.trim() : 'Installment Payment';

            if (!item.payments) item.payments = [];
            const nextIdx = item.payments.length + 1;

            const newPaymentEntry = {
                payment_id: `PAY-${nextIdx}`,
                date: instDate,
                amount: newAmount,
                method: instMethod,
                bank: instBank,
                reference: instRef,
                paid_by: instDisbursedBy,
                note: instNote || `${nextIdx}th Installment Payment`
            };

            item.payments.push(newPaymentEntry);
            item.paid_amount = (parseFloat(item.paid_amount) || 0) + newAmount;
            item.balance_due = Math.max(0, (parseFloat(item.total_amount) || 0) - item.paid_amount);

            if (item.balance_due <= 0.001) {
                item.payment_status = "Full Payment";
            } else {
                item.payment_status = "Partial Payment";
            }

            // If paid via Petty Cash Till, sync with Accounting Dashboard Tab 4 (Petty Cash)
            if (instMethod === 'Petty Cash Till') {
                const pettyList = JSON.parse(localStorage.getItem('petty_cash_data')) || [];
                const curBal = pettyList.length > 0 ? (parseFloat(pettyList[0].running_balance) || 0) : 0;
                pettyList.unshift({
                    entry_id: "PC-" + Date.now().toString().slice(-6),
                    date: instDate,
                    cash_in: 0,
                    cash_out: newAmount,
                    purpose: `Installment Disbursement: ${item.payee_name} (${item.expense_id})`,
                    person: instDisbursedBy,
                    running_balance: curBal - newAmount
                });
                localStorage.setItem('petty_cash_data', JSON.stringify(pettyList));
            }

            // Save updated allExpenses
            localStorage.setItem('expense_data', JSON.stringify(allExpenses));

            // If this is a Vehicle Purchase voucher, sync partial/full payment back to vehicle_data & MySQL
            if (item.category === 'Vehicle Purchase' && (item.vehicle_stock_no || item.vehicle_id || String(item.expense_id).startsWith('EXP-VEH-'))) {
                const stockKey = String(item.vehicle_stock_no || item.vehicle_id || String(item.expense_id).replace(/^EXP-VEH-/, '')).trim();
                const vehicles = JSON.parse(localStorage.getItem('vehicle_data') || '[]');
                const vIdx = vehicles.findIndex(v => String(v.stock_no || '').trim() === stockKey || String(v.vehicle_id || '').trim() === stockKey);
                const vehStatus = item.balance_due <= 0.001 ? 'Paid' : (item.paid_amount > 0.001 ? 'Partial' : 'Unpaid');
                const paidFixed = +Number(item.paid_amount || 0).toFixed(3);
                const dueFixed = +Number(item.balance_due || 0).toFixed(3);

                if (vIdx !== -1) {
                    vehicles[vIdx].purchase_paid_amount = paidFixed;
                    vehicles[vIdx].purchase_balance_due = dueFixed;
                    vehicles[vIdx].purchase_payment_status = vehStatus;
                    localStorage.setItem('vehicle_data', JSON.stringify(vehicles));

                    const apiClient = window.SaharaAPI || window.ErpApi;
                    const targetId = vehicles[vIdx].id || vehicles[vIdx].vehicle_id || stockKey;
                    if (apiClient && typeof apiClient.vehicles?.update === 'function') {
                        apiClient.vehicles.update(targetId, {
                            purchase_paid_amount: paidFixed,
                            purchase_balance_due: dueFixed,
                            purchase_payment_status: vehStatus
                        }).catch(err => console.warn('Failed to sync vehicle partial payment to backend:', err));
                    }
                }
            }

            // Hide modal
            const modalEl = document.getElementById('addInstallmentModal');
            if (modalEl) {
                const modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();
            }

            renderTable();
            updateKpiCards();

            if (window.Swal) {
                Swal.fire({
                    icon: 'success',
                    title: 'Installment Recorded!',
                    text: `Successfully disbursed BHD ${formatBhd(newAmount)} for voucher ${item.expense_id}. Remaining balance: BHD ${formatBhd(item.balance_due)}.`,
                    confirmButtonText: 'OK'
                });
            } else {
                alert(`Installment of BHD ${formatBhd(newAmount)} recorded! Remaining due: BHD ${formatBhd(item.balance_due)}.`);
            }
        });
    }

    // 8. Export to Excel (CSV)
    window.exportExpensesToExcel = function () {
        if (!currentFilterExpenses || !currentFilterExpenses.length) {
            if (window.Swal) Swal.fire('No Records', 'No expense records available to export.', 'info');
            return;
        }

        const headers = ["Voucher ID", "Date", "Payee / Vendor", "Type", "Category", "Vehicle ID", "Total Bill (BHD)", "Paid Amount (BHD)", "Balance Due (BHD)", "Status"];
        const rows = currentFilterExpenses.map(e => [
            e.expense_id,
            e.date,
            `"${(e.payee_name || '').replace(/"/g, '""')}"`,
            `"${(e.type_label || e.type || '').replace(/"/g, '""')}"`,
            `"${(e.category || '').replace(/"/g, '""')}"`,
            e.vehicle_id || 'N/A',
            formatBhd(e.total_amount),
            formatBhd(e.paid_amount),
            formatBhd(e.balance_due),
            e.payment_status
        ]);

        const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `SaharaMotors_Expense_Ledger_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Export functions
    window.ExpenseTables = {
        loadExpenseData: loadExpenseData,
        formatBhd: formatBhd
    };

})(window, document);
