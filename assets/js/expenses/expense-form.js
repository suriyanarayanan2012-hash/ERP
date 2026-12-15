/**
 * Sahara Motors ERP - Daily Expense & Multi-Installment Payout Engine
 * Handles Vehicle Direct Costs, Showroom Operating Overheads, and Direct Payouts/Advances
 * Supports Bahrain NBR 10% VAT, BHD 3-decimal precision, and multiple installment tracking.
 */
(function (window, document) {
    'use strict';

    // 1. Currency & Date Formatters
    function formatBhd(val) {
        const num = parseFloat(val);
        return isNaN(num) ? '0.000' : num.toFixed(3);
    }

    function getTodayIso() {
        return new Date().toISOString().slice(0, 10);
    }

    // 2. Default Initial Seed Vehicles (disabled: strictly reflects clean database)
    const DEFAULT_VEHICLES = [];

    // Category mappings per type
    const CATEGORIES = {
        vehicle: [
            "Mechanical Repair & Overhaul",
            "Denting & Painting",
            "Detailing, Polishing & Car Wash",
            "Traffic Passing & Technical Inspection",
            "Towing & Recovery Transport",
            "Spare Parts & Batteries",
            "Smart Key Duplication & Programming",
            "Consignment Preparation Deduction"
        ],
        overhead: [
            "Showroom & Office Rent",
            "Utilities (EWA: Electricity & Water)",
            "Fuel for Showroom & Test Drives",
            "Staff Refreshments & Pantry Supplies",
            "Marketing, Social Media & Photography",
            "Government / CR / LMRA / Municipal Fees",
            "Stationery & Office IT Supplies",
            "Accounting & Audit Legal Fees",
            "Showroom Maintenance & Repairs"
        ],
        payout: [
            "Payout to Vehicle Owner / Consignor",
            "Staff Commission / Salary Advance",
            "Contractor / Technician Payout",
            "Customer Deposit Refund",
            "Insurance Settlement Payout",
            "Other Direct Cash/Bank Disbursement"
        ]
    };

    // 3. Generate Sequential Voucher ID
    function generateNextVoucherId() {
        const expenses = JSON.parse(localStorage.getItem('expense_data')) || [];
        const year = new Date().getFullYear();
        let maxSeq = 0;
        expenses.forEach(e => {
            if (e.expense_id && e.expense_id.startsWith(`EXP-${year}-`)) {
                const seq = parseInt(e.expense_id.replace(`EXP-${year}-`, ''), 10);
                if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
            }
        });
        const nextSeq = String(maxSeq + 1).padStart(4, '0');
        return `EXP-${year}-${nextSeq}`;
    }

    // 4. Initialize Form Logic
    document.addEventListener('DOMContentLoaded', function () {
        const form = document.getElementById('expenseForm');
        if (!form) return;

        // Set voucher ID & date
        const voucherIdInput = document.getElementById('expenseVoucherId');
        if (voucherIdInput) voucherIdInput.value = generateNextVoucherId();

        const expenseDateInput = document.getElementById('expenseDate');
        if (expenseDateInput && !expenseDateInput.value) expenseDateInput.value = getTodayIso();

        // Load Vehicles into selector
        populateVehicleDropdown();

        // Setup Event Listeners
        setupTypeSwitching();
        setupVatAndAmounts();
        setupPaymentAndInstallments();
        setupPreviewAndSubmit();
    });

    // Populate Vehicle Dropdown
    function populateVehicleDropdown() {
        const vehicleSelect = document.getElementById('linkedVehicle');
        if (!vehicleSelect) return;

        let vehicles = JSON.parse(localStorage.getItem('vehicle_data')) || [];

        vehicleSelect.innerHTML = '<option value="">-- Select Target Stock Vehicle --</option>';
        vehicles.forEach(v => {
            const stockNo = v.stock_no || v.vehicle_id || 'N/A';
            const make = v.make || '';
            const model = v.model || '';
            const year = v.year || '';
            const regNo = v.registration_no || v.plate_no || 'Unregistered';
            const typeLabel = v.ownership_type === 'park_and_sale' ? '[Consignment]' : '[Dealership Stock]';

            const opt = document.createElement('option');
            opt.value = stockNo;
            opt.textContent = `${stockNo} - ${make} ${model} ${year} (Plate: ${regNo}) ${typeLabel}`;
            opt.dataset.ownership = v.ownership_type || 'own_inventory';
            opt.dataset.title = `${make} ${model} (${year})`;
            vehicleSelect.appendChild(opt);
        });

        vehicleSelect.addEventListener('change', function () {
            const selectedOpt = vehicleSelect.options[vehicleSelect.selectedIndex];
            const costAlloc = document.getElementById('costAllocation');
            if (costAlloc && selectedOpt && selectedOpt.dataset.ownership) {
                if (selectedOpt.dataset.ownership === 'park_and_sale') {
                    costAlloc.value = 'consignor_deduction';
                } else {
                    costAlloc.value = 'own_stock';
                }
            }
        });
    }

    // Setup Type Switching (Vehicle vs Overhead vs Payout)
    function setupTypeSwitching() {
        const typeInputs = document.querySelectorAll('input[name="expense_type"]');
        const vehicleSection = document.getElementById('vehicleSection');
        const categorySelect = document.getElementById('expenseCategory');
        const payeeLabel = document.getElementById('payeeLabel');
        const payeeInput = document.getElementById('payeeName');

        function updateCategoryOptions(type) {
            if (!categorySelect) return;
            categorySelect.innerHTML = '';
            const list = CATEGORIES[type] || CATEGORIES.vehicle;
            list.forEach(cat => {
                const opt = document.createElement('option');
                opt.value = cat;
                opt.textContent = cat;
                categorySelect.appendChild(opt);
            });
        }

        function onTypeChange() {
            let selectedType = 'vehicle';
            typeInputs.forEach(r => { if (r.checked) selectedType = r.value; });

            if (vehicleSection) {
                if (selectedType === 'vehicle') {
                    vehicleSection.style.display = 'block';
                    const linkedVehicle = document.getElementById('linkedVehicle');
                    if (linkedVehicle) linkedVehicle.required = true;
                } else {
                    vehicleSection.style.display = 'none';
                    const linkedVehicle = document.getElementById('linkedVehicle');
                    if (linkedVehicle) linkedVehicle.required = false;
                }
            }

            if (payeeLabel) {
                if (selectedType === 'payout') {
                    payeeLabel.innerHTML = 'Beneficiary / Paid To Person <span class="text-danger">*</span>';
                    if (payeeInput) payeeInput.placeholder = 'e.g. Khalid Bu-Hasan (Owner) / Staff Name';
                } else if (selectedType === 'vehicle') {
                    payeeLabel.innerHTML = 'Workshop / Garage / Vendor Name <span class="text-danger">*</span>';
                    if (payeeInput) payeeInput.placeholder = 'e.g. Al-Doy Mechanical Workshop / Spare Parts Store';
                } else {
                    payeeLabel.innerHTML = 'Supplier / Utility / Landlord Name <span class="text-danger">*</span>';
                    if (payeeInput) payeeInput.placeholder = 'e.g. Electricity & Water Authority (EWA) / Showroom Landlord';
                }
            }

            updateCategoryOptions(selectedType);
        }

        typeInputs.forEach(r => r.addEventListener('change', onTypeChange));
        onTypeChange();
    }

    // Setup VAT & Amount Calculations (BHD 3 Decimals)
    function setupVatAndAmounts() {
        const netInput = document.getElementById('netAmount');
        const vatTreatmentSelect = document.getElementById('vatTreatment');
        const vatAmountInput = document.getElementById('vatAmount');
        const totalAmountInput = document.getElementById('totalBillAmount');

        function calculate() {
            const net = parseFloat(netInput.value) || 0;
            const vatRate = vatTreatmentSelect.value === 'standard_10' ? 0.10 : 0.00;
            const vat = net * vatRate;
            const total = net + vat;

            if (vatAmountInput) vatAmountInput.value = formatBhd(vat);
            if (totalAmountInput) totalAmountInput.value = formatBhd(total);

            // Re-sync payment installment amount
            syncPaymentStatusAmounts();
        }

        if (netInput) {
            netInput.addEventListener('input', calculate);
            netInput.addEventListener('blur', function () {
                if (this.value) this.value = formatBhd(this.value);
                calculate();
            });
        }
        if (vatTreatmentSelect) vatTreatmentSelect.addEventListener('change', calculate);
    }

    // Setup Payment Status & Installment Tracking (User Requirement: Sahara paid someone, multiple times)
    function setupPaymentAndInstallments() {
        const paymentStatusSelect = document.getElementById('paymentStatus');
        const amountPaidNowInput = document.getElementById('amountPaidNow');
        const balanceDueInput = document.getElementById('balanceDue');
        const paymentDetailsCard = document.getElementById('paymentDetailsCard');
        const paymentMethodSelect = document.getElementById('paymentMethod');
        const bankAccountCol = document.getElementById('bankAccountCol');
        const paymentRefCol = document.getElementById('paymentRefCol');

        if (paymentStatusSelect) {
            paymentStatusSelect.addEventListener('change', syncPaymentStatusAmounts);
        }

        if (amountPaidNowInput) {
            amountPaidNowInput.addEventListener('input', function () {
                const total = parseFloat(document.getElementById('totalBillAmount').value) || 0;
                let paid = parseFloat(this.value) || 0;

                if (paid > total) {
                    paid = total;
                    this.value = formatBhd(paid);
                }
                const due = Math.max(0, total - paid);
                if (balanceDueInput) balanceDueInput.value = formatBhd(due);
            });

            amountPaidNowInput.addEventListener('blur', function () {
                if (this.value) this.value = formatBhd(this.value);
            });
        }

        if (paymentMethodSelect) {
            paymentMethodSelect.addEventListener('change', function () {
                const isBank = ['Bank Transfer', 'BenefitPay', 'Cheque', 'Corporate Card'].includes(this.value);
                if (bankAccountCol) bankAccountCol.style.display = isBank ? 'block' : 'none';
                if (paymentRefCol) {
                    const label = paymentRefCol.querySelector('label');
                    if (label) {
                        label.textContent = this.value === 'Cheque' ? 'Cheque No. & Date' : 'Bank Reference / Trans. ID';
                    }
                }
            });
        }
    }

    function syncPaymentStatusAmounts() {
        const paymentStatusSelect = document.getElementById('paymentStatus');
        const totalAmountInput = document.getElementById('totalBillAmount');
        const amountPaidNowInput = document.getElementById('amountPaidNow');
        const balanceDueInput = document.getElementById('balanceDue');
        const paymentDetailsCard = document.getElementById('paymentDetailsCard');

        if (!paymentStatusSelect || !totalAmountInput) return;
        const total = parseFloat(totalAmountInput.value) || 0;
        const status = paymentStatusSelect.value;

        if (status === 'full') {
            if (amountPaidNowInput) {
                amountPaidNowInput.value = formatBhd(total);
                amountPaidNowInput.readOnly = true;
                amountPaidNowInput.classList.add('bg-light');
            }
            if (balanceDueInput) balanceDueInput.value = '0.000';
            if (paymentDetailsCard) paymentDetailsCard.style.display = 'block';
        } else if (status === 'partial') {
            if (amountPaidNowInput) {
                amountPaidNowInput.readOnly = false;
                amountPaidNowInput.classList.remove('bg-light');
                // Default initial advance = 50% or current value
                if (!amountPaidNowInput.value || parseFloat(amountPaidNowInput.value) >= total || parseFloat(amountPaidNowInput.value) === 0) {
                    const half = Math.round((total / 2) * 1000) / 1000;
                    amountPaidNowInput.value = formatBhd(half);
                }
                const paid = parseFloat(amountPaidNowInput.value) || 0;
                if (balanceDueInput) balanceDueInput.value = formatBhd(Math.max(0, total - paid));
            }
            if (paymentDetailsCard) paymentDetailsCard.style.display = 'block';
        } else if (status === 'due') {
            if (amountPaidNowInput) {
                amountPaidNowInput.value = '0.000';
                amountPaidNowInput.readOnly = true;
                amountPaidNowInput.classList.add('bg-light');
            }
            if (balanceDueInput) balanceDueInput.value = formatBhd(total);
            if (paymentDetailsCard) paymentDetailsCard.style.display = 'none';
        }
    }

    // 5. Setup Preview Modal & Final Commit
    function setupPreviewAndSubmit() {
        const btnPreview = document.getElementById('btnPreviewExpense');
        const btnConfirm = document.getElementById('btnConfirmSaveExpense');
        const modalEl = document.getElementById('expensePreviewModal');
        let previewModal = null;

        if (btnPreview && modalEl) {
            btnPreview.addEventListener('click', function () {
                const form = document.getElementById('expenseForm');
                if (!form.checkValidity()) {
                    form.reportValidity();
                    return;
                }

                const payeeVal = (document.getElementById('payeeName')?.value || '').trim();
                const descVal = (document.getElementById('expenseDescription')?.value || '').trim();
                const paidByVal = (document.getElementById('paidBy')?.value || '').trim();
                if (!payeeVal || !descVal || !paidByVal) {
                    if (window.Swal) {
                        Swal.fire('Missing Information', 'Please fill in Payee Name, Paid By, and Expense Description.', 'warning');
                    } else {
                        alert('Please fill in Payee Name, Paid By, and Expense Description.');
                    }
                    return;
                }

                let selectedType = 'vehicle';
                document.querySelectorAll('input[name="expense_type"]').forEach(r => { if (r.checked) selectedType = r.value; });
                if (selectedType === 'vehicle' && !(document.getElementById('linkedVehicle')?.value || '').trim()) {
                    if (window.Swal) {
                        Swal.fire('Vehicle Required', 'Please select a Linked Vehicle for a Vehicle Direct Inventory Cost.', 'warning');
                    } else {
                        alert('Please select a Linked Vehicle.');
                    }
                    return;
                }

                const net = parseFloat(document.getElementById('netAmount').value) || 0;
                if (net <= 0) {
                    if (window.Swal) {
                        Swal.fire('Invalid Amount', 'Please enter a valid expense amount greater than 0.000 BHD.', 'warning');
                    } else {
                        alert('Please enter a valid expense amount greater than 0.000 BHD.');
                    }
                    return;
                }

                const payStatus = document.getElementById('paymentStatus')?.value || 'full';
                if (payStatus !== 'due') {
                    const pMethod = (document.getElementById('paymentMethod')?.value || '').trim();
                    const pBank = (document.getElementById('bankAccount')?.value || '').trim();
                    if (!pMethod || !pBank) {
                        if (window.Swal) {
                            Swal.fire('Payment Details Required', 'Please select Payment Method and Source Bank/Cash Account.', 'warning');
                        } else {
                            alert('Please select Payment Method and Source Account.');
                        }
                        return;
                    }
                }
                if (payStatus === 'partial') {
                    const paidNow = parseFloat(document.getElementById('amountPaidNow')?.value) || 0;
                    const totalBill = parseFloat(document.getElementById('totalBillAmount')?.value) || 0;
                    if (paidNow <= 0 || paidNow >= totalBill) {
                        if (window.Swal) {
                            Swal.fire('Invalid Partial Payment', 'Partial payment amount must be greater than 0 and less than total bill amount.', 'warning');
                        } else {
                            alert('Partial payment amount must be greater than 0 and less than total bill amount.');
                        }
                        return;
                    }
                }

                renderPreviewModal();
                previewModal = new bootstrap.Modal(modalEl);
                previewModal.show();
            });
        }

        if (btnConfirm) {
            btnConfirm.addEventListener('click', function () {
                btnConfirm.disabled = true;
                btnConfirm.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Saving Voucher...';
                commitExpenseRecord();
            });
        }
    }

    // Render Preview Modal Content
    function renderPreviewModal() {
        const bodyEl = document.getElementById('expensePreviewModalBody');
        if (!bodyEl) return;

        let selectedType = 'vehicle';
        document.querySelectorAll('input[name="expense_type"]').forEach(r => { if (r.checked) selectedType = r.value; });

        const typeLabels = {
            vehicle: '🚗 Vehicle Direct Inventory Cost',
            overhead: '🏢 Showroom Operating Overhead',
            payout: '🤝 Direct Person / Vendor Payout'
        };

        const voucherId = document.getElementById('expenseVoucherId').value;
        const date = document.getElementById('expenseDate').value;
        const category = document.getElementById('expenseCategory').value;
        const payeeName = document.getElementById('payeeName').value;
        const payeePhone = document.getElementById('payeePhone').value || '-';
        const payeeCpr = document.getElementById('payeeCprCr').value || '-';
        const invoiceRef = document.getElementById('vendorInvoiceRef').value || '-';

        const linkedVehicleSelect = document.getElementById('linkedVehicle');
        const linkedVehicleText = (selectedType === 'vehicle' && linkedVehicleSelect.selectedIndex > 0)
            ? linkedVehicleSelect.options[linkedVehicleSelect.selectedIndex].text
            : '-';

        const costAlloc = (selectedType === 'vehicle')
            ? (document.getElementById('costAllocation').value === 'consignor_deduction' ? 'Consignor Payout Deduction' : 'Dealership Inventory Landed Cost')
            : 'Operational Expense (Dealership P&L)';

        const vatTreatment = document.getElementById('vatTreatment').value === 'standard_10' ? 'Standard 10% (Taxable)' : '0% Zero-Rated / Exempt';
        const netAmount = formatBhd(document.getElementById('netAmount').value);
        const vatAmount = formatBhd(document.getElementById('vatAmount').value);
        const totalAmount = formatBhd(document.getElementById('totalBillAmount').value);

        const paymentStatus = document.getElementById('paymentStatus').value;
        const paidNow = formatBhd(document.getElementById('amountPaidNow').value);
        const balanceDue = formatBhd(document.getElementById('balanceDue').value);

        const statusBadges = {
            full: '<span class="badge bg-success px-3 py-1.5 fs-7">Paid in Full (0.000 Due)</span>',
            partial: `<span class="badge bg-warning text-dark px-3 py-1.5 fs-7">Partial Payment (BHD ${balanceDue} Remaining)</span>`,
            due: '<span class="badge bg-danger px-3 py-1.5 fs-7">Unpaid / Full Balance Due</span>'
        };

        const paymentMethod = paymentStatus !== 'due' ? document.getElementById('paymentMethod').value : 'N/A (Unpaid)';
        const bankAccount = (paymentStatus !== 'due' && document.getElementById('bankAccount')) ? document.getElementById('bankAccount').value : '-';
        const paymentRef = (paymentStatus !== 'due' && document.getElementById('paymentRef')) ? document.getElementById('paymentRef').value : '-';
        const paidBy = (paymentStatus !== 'due' && document.getElementById('paidBy')) ? document.getElementById('paidBy').value : '-';
        const description = document.getElementById('expenseDescription').value || '-';

        const fileInput = document.getElementById('receiptAttachment');
        const fileName = (fileInput && fileInput.files && fileInput.files.length > 0) ? fileInput.files[0].name : 'No file attached';

        bodyEl.innerHTML = `
            <div class="row g-3">
                <!-- Top Summary Banner -->
                <div class="col-12">
                    <div class="p-3 rounded-3 d-flex justify-content-between align-items-center flex-wrap gap-2" style="background: #f8fafc; border: 1.5px solid #e2e8f0;">
                        <div>
                            <span class="text-muted small text-uppercase fw-bold">Voucher Number</span>
                            <h5 class="mb-0 fw-bold font-monospace text-primary">${voucherId}</h5>
                        </div>
                        <div class="text-center">
                            <span class="text-muted small text-uppercase fw-bold">Expense Date</span>
                            <div class="fw-bold text-dark">${date}</div>
                        </div>
                        <div class="text-center">
                            <span class="text-muted small text-uppercase fw-bold">Payment Status</span>
                            <div>${statusBadges[paymentStatus]}</div>
                        </div>
                        <div class="text-end">
                            <span class="text-muted small text-uppercase fw-bold">Total Bill Amount</span>
                            <h4 class="mb-0 fw-bold text-dark">BHD ${totalAmount}</h4>
                        </div>
                    </div>
                </div>

                <!-- 1. Classification & Payee Details -->
                <div class="col-md-6">
                    <div class="card h-100 border shadow-xs" style="border-radius: 10px;">
                        <div class="card-header bg-white py-2.5 px-3 border-bottom">
                            <span class="fw-bold text-dark"><i class="fas fa-tag text-primary me-2"></i>Classification & Payee</span>
                        </div>
                        <div class="card-body p-3">
                            <table class="table table-sm table-borderless mb-0">
                                <tr><th class="text-muted w-45">Expense Type:</th><td class="fw-bold">${typeLabels[selectedType]}</td></tr>
                                <tr><th class="text-muted">Category:</th><td class="fw-bold text-dark">${category}</td></tr>
                                <tr><th class="text-muted">Payee / Vendor:</th><td class="fw-bold text-primary">${payeeName}</td></tr>
                                <tr><th class="text-muted">Payee Contact:</th><td>${payeePhone}</td></tr>
                                <tr><th class="text-muted">Payee CPR/CR:</th><td class="font-monospace">${payeeCpr}</td></tr>
                                <tr><th class="text-muted">Vendor Bill No:</th><td class="font-monospace">${invoiceRef}</td></tr>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- 2. Vehicle Association & Financials -->
                <div class="col-md-6">
                    <div class="card h-100 border shadow-xs" style="border-radius: 10px;">
                        <div class="card-header bg-white py-2.5 px-3 border-bottom">
                            <span class="fw-bold text-dark"><i class="fas fa-coins text-success me-2"></i>Financial & VAT Audit</span>
                        </div>
                        <div class="card-body p-3">
                            <table class="table table-sm table-borderless mb-0">
                                ${selectedType === 'vehicle' ? `
                                <tr><th class="text-muted w-45">Linked Vehicle:</th><td class="fw-bold text-dark">${linkedVehicleText}</td></tr>
                                <tr><th class="text-muted">Cost Allocation:</th><td class="badge bg-light text-dark border">${costAlloc}</td></tr>
                                ` : ''}
                                <tr><th class="text-muted">VAT Treatment:</th><td>${vatTreatment}</td></tr>
                                <tr><th class="text-muted">Net Amount:</th><td class="font-monospace">BHD ${netAmount}</td></tr>
                                <tr><th class="text-muted">Input VAT (10%):</th><td class="font-monospace text-info">+ BHD ${vatAmount}</td></tr>
                                <tr class="border-top"><th class="fw-bold text-dark">Gross Total Bill:</th><td class="fw-bold text-dark font-monospace">BHD ${totalAmount}</td></tr>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- 3. Payment Disbursement & Multiple Installment Schedule -->
                <div class="col-12">
                    <div class="card border shadow-xs" style="border-radius: 10px;">
                        <div class="card-header bg-white py-2.5 px-3 border-bottom d-flex justify-content-between align-items-center">
                            <span class="fw-bold text-dark"><i class="fas fa-money-check-alt text-warning me-2"></i>Disbursement & Installment Audit</span>
                            <span class="badge ${balanceDue === '0.000' ? 'bg-success' : 'bg-warning text-dark'}">
                                ${balanceDue === '0.000' ? 'Fully Settled' : 'Installment Active'}
                            </span>
                        </div>
                        <div class="card-body p-3">
                            <div class="row g-3">
                                <div class="col-md-4">
                                    <div class="p-2.5 rounded bg-light border text-center">
                                        <small class="text-muted d-block fw-semibold">Amount Disbursed Now</small>
                                        <span class="fs-5 fw-bold text-success font-monospace">BHD ${paidNow}</span>
                                    </div>
                                </div>
                                <div class="col-md-4">
                                    <div class="p-2.5 rounded bg-light border text-center">
                                        <small class="text-muted d-block fw-semibold">Remaining Due Balance</small>
                                        <span class="fs-5 fw-bold ${balanceDue !== '0.000' ? 'text-danger' : 'text-muted'} font-monospace">BHD ${balanceDue}</span>
                                    </div>
                                </div>
                                <div class="col-md-4">
                                    <div class="p-2.5 rounded bg-light border text-center">
                                        <small class="text-muted d-block fw-semibold">Payment Method</small>
                                        <span class="fw-bold text-dark">${paymentMethod}</span>
                                    </div>
                                </div>
                                ${paymentStatus !== 'due' ? `
                                <div class="col-md-4">
                                    <small class="text-muted d-block">Bank / Account:</small>
                                    <span class="fw-bold text-dark">${bankAccount}</span>
                                </div>
                                <div class="col-md-4">
                                    <small class="text-muted d-block">Cheque / Trans Ref:</small>
                                    <span class="font-monospace text-dark">${paymentRef}</span>
                                </div>
                                <div class="col-md-4">
                                    <small class="text-muted d-block">Disbursed By:</small>
                                    <span class="fw-bold text-dark">${paidBy}</span>
                                </div>
                                ` : ''}
                                <div class="col-12 mt-2">
                                    <small class="text-muted d-block">Description & Remarks:</small>
                                    <p class="mb-0 text-dark">${description}</p>
                                </div>
                                <div class="col-12 mt-1">
                                    <small class="text-muted d-block">Attached Document / Proof:</small>
                                    <span class="text-primary font-monospace"><i class="fas fa-paperclip me-1"></i>${fileName}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // 6. Commit Expense Record to LocalStorage & Sync Modules
    async function commitExpenseRecord() {
        const voucherId = document.getElementById('expenseVoucherId').value;
        const date = document.getElementById('expenseDate').value;

        let selectedType = 'vehicle';
        document.querySelectorAll('input[name="expense_type"]').forEach(r => { if (r.checked) selectedType = r.value; });

        const typeLabels = {
            vehicle: 'Vehicle Direct Cost',
            overhead: 'Showroom Overhead',
            payout: 'Direct Payout'
        };

        const category = document.getElementById('expenseCategory').value;
        const payeeName = document.getElementById('payeeName').value.trim();
        const payeePhone = document.getElementById('payeePhone').value.trim();
        const payeeCpr = document.getElementById('payeeCprCr').value.trim();
        const invoiceRef = document.getElementById('vendorInvoiceRef').value.trim();

        const linkedVehicleSelect = document.getElementById('linkedVehicle');
        let vehicleId = '';
        let vehicleTitle = '';
        if (selectedType === 'vehicle' && linkedVehicleSelect.selectedIndex > 0) {
            vehicleId = linkedVehicleSelect.value;
            vehicleTitle = linkedVehicleSelect.options[linkedVehicleSelect.selectedIndex].dataset.title || vehicleId;
        }

        const costAllocation = (selectedType === 'vehicle') ? document.getElementById('costAllocation').value : 'dealership_overhead';
        const vatTreatment = document.getElementById('vatTreatment').value;
        const netAmount = parseFloat(document.getElementById('netAmount').value) || 0;
        const vatAmount = parseFloat(document.getElementById('vatAmount').value) || 0;
        const totalAmount = parseFloat(document.getElementById('totalBillAmount').value) || 0;

        const paymentStatusVal = document.getElementById('paymentStatus').value;
        const paidNow = parseFloat(document.getElementById('amountPaidNow').value) || 0;
        const balanceDue = Math.max(0, totalAmount - paidNow);

        let statusText = 'Full Payment';
        if (paymentStatusVal === 'partial') statusText = 'Partial Payment';
        else if (paymentStatusVal === 'due' || paidNow === 0) statusText = 'Due / Unpaid';

        // Payment installment object
        const paymentsList = [];
        if (paidNow > 0) {
            paymentsList.push({
                payment_id: "PAY-1",
                date: date,
                amount: paidNow,
                method: document.getElementById('paymentMethod').value,
                bank: document.getElementById('bankAccount') ? document.getElementById('bankAccount').value : '',
                reference: document.getElementById('paymentRef') ? document.getElementById('paymentRef').value : '',
                paid_by: document.getElementById('paidBy') ? document.getElementById('paidBy').value : 'Admin',
                note: paymentStatusVal === 'partial' ? '1st Installment / Advance' : 'Full Payment Disbursed'
            });
        }

        const fileInput = document.getElementById('receiptAttachment');
        const attachedFile = (fileInput && fileInput.files && fileInput.files.length > 0) ? fileInput.files[0] : null;
        const fileName = attachedFile ? attachedFile.name : '';
        const uploadedReceipt = (attachedFile && window.SaharaAPI?.uploadFile)
            ? await window.SaharaAPI.uploadFile(attachedFile, 'expenses').catch(() => null) : null;
        const storedReceipt = uploadedReceipt ? { data: uploadedReceipt.url } : null;

        const expenseRecord = {
            expense_id: voucherId,
            date: date,
            type: selectedType,
            type_label: typeLabels[selectedType] || 'Expense',
            category: category,
            payee_name: payeeName,
            payee_phone: payeePhone,
            payee_cpr_cr: payeeCpr,
            invoice_ref: invoiceRef,
            vehicle_id: vehicleId,
            vehicle_title: vehicleTitle,
            allocation: costAllocation,
            vat_treatment: vatTreatment,
            net_amount: netAmount,
            vat_amount: vatAmount,
            total_amount: totalAmount,
            paid_amount: paidNow,
            balance_due: balanceDue,
            payment_status: statusText,
            payments: paymentsList,
            description: document.getElementById('expenseDescription').value.trim(),
            receipt_file: fileName,
            receipt_file_data: storedReceipt ? storedReceipt.data : null,
            created_at: new Date().toISOString()
        };

        // 1. Save to expense_data
        const expenses = JSON.parse(localStorage.getItem('expense_data')) || [];
        expenses.unshift(expenseRecord);
        localStorage.setItem('expense_data', JSON.stringify(expenses));

        // ── Async backend sync ──────────────────────────────────────────────
        if (window.ErpApi || window.SaharaAPI) {
            const _api = window.ErpApi || window.SaharaAPI;
            if (selectedType === 'vehicle' && vehicleId) {
                // Vehicle expense → vehicle_expenses table
                const vehList = JSON.parse(localStorage.getItem('vehicle_data')) || [];
                const veh = vehList.find(v => v.stock_no === vehicleId || v.vehicle_id === vehicleId);
                if (veh && veh.id) {
                    _api.vehicles.addExpense(veh.id, {
                        expense_category: category,
                        amount:           totalAmount,
                        vendor_name:      payeeName || null,
                        invoice_ref:      invoiceRef || voucherId || null,
                        description:      expenseRecord.description || payeeName,
                        expense_date:     date
                    }).catch(e => console.warn('[Expense] Backend vehicle expense sync failed:', e.message));
                }
            } else if (selectedType === 'overhead' || selectedType === 'payout') {
                // Overhead / payout → operating_overheads table
                _api.accounting.recordOverhead({
                    month:           (date || new Date().toISOString().slice(0, 10)).slice(0, 7),
                    expense_name:    `${category}: ${payeeName}`.slice(0, 120),
                    budgeted_amount: totalAmount,
                    actual_paid:     paidNow,
                    status:          balanceDue <= 0.001 ? 'Paid' : (paidNow > 0.001 ? 'Partial' : 'Unpaid')
                }).catch(e => console.warn('[Expense] Backend overhead sync failed:', e.message));
            }
            // Petty cash sync
            if (paidNow > 0 && document.getElementById('paymentMethod').value === 'Petty Cash Till') {
                _api.accounting.recordPettyCash({
                    type:        'out',
                    amount:      paidNow,
                    purpose:     `Expense Payout: ${payeeName} - ${category} (${voucherId})`,
                    person_name: document.getElementById('paidBy') ? document.getElementById('paidBy').value : 'Cashier',
                    entry_date:  date
                }).catch(e => console.warn('[Expense] Backend petty cash sync failed:', e.message));
            }
        }

        // 2. If paid via Petty Cash Till, sync with Accounting Dashboard Tab 4 (Petty Cash)
        if (paidNow > 0 && document.getElementById('paymentMethod').value === 'Petty Cash Till') {
            const pettyList = JSON.parse(localStorage.getItem('petty_cash_data')) || [];
            const curBal = pettyList.length > 0 ? (parseFloat(pettyList[0].running_balance) || 0) : 0;
            pettyList.unshift({
                entry_id: "PC-" + Date.now().toString().slice(-6),
                date: date,
                cash_in: 0,
                cash_out: paidNow,
                purpose: `Expense Payout: ${payeeName} - ${category} (${voucherId})`,
                person: document.getElementById('paidBy') ? document.getElementById('paidBy').value : 'Cashier',
                running_balance: curBal - paidNow
            });
            localStorage.setItem('petty_cash_data', JSON.stringify(pettyList));
        }

        // 3. If Vehicle Direct Cost and own inventory, update vehicle's total_expenses in vehicle_data
        if (selectedType === 'vehicle' && vehicleId && costAllocation === 'own_stock') {
            const vehicles = JSON.parse(localStorage.getItem('vehicle_data')) || [];
            const targetVehicle = vehicles.find(v => (v.stock_no === vehicleId || v.vehicle_id === vehicleId));
            if (targetVehicle) {
                targetVehicle.total_expenses = (parseFloat(targetVehicle.total_expenses) || 0) + totalAmount;
                targetVehicle.total_landed_cost = (parseFloat(targetVehicle.purchase_price) || 0) + targetVehicle.total_expenses;
                localStorage.setItem('vehicle_data', JSON.stringify(vehicles));
            }
        }

        // Close modal and redirect or show success
        setTimeout(() => {
            const modalEl = document.getElementById('expensePreviewModal');
            if (modalEl) {
                const modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();
            }

            if (window.Swal) {
                Swal.fire({
                    icon: 'success',
                    title: 'Expense Voucher Recorded!',
                    text: `Voucher ${voucherId} for BHD ${formatBhd(totalAmount)} successfully saved.`,
                    confirmButtonText: 'View Expense Ledger',
                    showCancelButton: true,
                    cancelButtonText: 'Record Another'
                }).then((result) => {
                    if (result.isConfirmed) {
                        window.location.href = 'tables/expense-tables.html';
                    } else {
                        window.location.reload();
                    }
                });
            } else {
                alert(`Expense voucher ${voucherId} successfully recorded!`);
                window.location.href = 'tables/expense-tables.html';
            }
        }, 400);
    }

    // Export functions
    window.ExpenseForm = {
        formatBhd: formatBhd,
        generateNextVoucherId: generateNextVoucherId
    };

})(window, document);
