/**
 * Sahara Motors ERP - Sale Form Wizard & Submission Controller
 * Handles ID generation, edit mode initialization, checklist collection, validation, and document dispatch.
 */
(function (window, document) {
    'use strict';

            function generateSaleId() {
                let saleList = JSON.parse(localStorage.getItem('sale_data')) || [];
                let maxNum = 0;
                saleList.forEach(s => {
                    if (s.sale_id && s.sale_id.startsWith('SALE')) {
                        let parts = s.sale_id.split('-');
                        if (parts.length >= 3) {
                            let num = parseInt(parts[2]);
                            if (!isNaN(num) && num > maxNum) maxNum = num;
                        }
                    }
                });
                let newNum = maxNum + 1;
                let year = new Date().getFullYear();
                return `SALE-${year}-${String(newNum).padStart(4, '0')}`;
            }

            // Generate sequential Invoice Number (INV-YYYY-NNNNN)
            function generateInvoiceNumber() {
                let saleList = JSON.parse(localStorage.getItem('sale_data')) || [];
                const year = new Date().getFullYear();
                let maxNum = 0;
                saleList.forEach(s => {
                    const inv = String(s.invoice_number || '');
                    const m = inv.match(/(\d+)$/);
                    if (m) {
                        const num = parseInt(m[1], 10);
                        if (!isNaN(num) && num > maxNum) maxNum = num;
                    }
                });
                let newNum = maxNum + 1;
                let candidate = `INV-${year}-${String(newNum).padStart(5, '0')}`;
                while (saleList.some(s => s.invoice_number === candidate)) {
                    newNum++;
                    candidate = `INV-${year}-${String(newNum).padStart(5, '0')}`;
                }
                return candidate;
            }

            const urlParams = new URLSearchParams(window.location.search);
            const editSaleId = urlParams.get('edit_id') || urlParams.get('sale_id');

            // Set generated values if not editing
            if (!editSaleId) {
                document.getElementById('saleId').value = generateSaleId();
                document.getElementById('invoiceNumber').value = generateInvoiceNumber();
            }

            loadVehicleRecordOptions();
            loadCustomerRecordOptions();

            // Get comprehensive staff data with fallback

            function initEditSaleMode(editId) {
                if (!editId) return;

                let saleList = JSON.parse(localStorage.getItem('sale_data')) || [];
                let sale = saleList.find(s => 
                    (s.sale_id && s.sale_id.toLowerCase() === editId.toLowerCase()) || 
                    (s.invoice_number && s.invoice_number.toLowerCase() === editId.toLowerCase())
                );
                if (!sale) return;

                const nextBtn = document.getElementById('btnNextPreview');
                if (nextBtn) {
                    nextBtn.innerHTML = '<i class="fas fa-arrow-right me-1"></i> Review Update';
                }
                const createBtn = document.getElementById('btnCreateSale');
                if (createBtn) {
                    createBtn.innerHTML = '<i class="fas fa-save me-1"></i> Update Sale Record';
                    createBtn.className = 'btn btn-warning text-dark px-5 py-2.5 fw-bold shadow-sm';
                }

                const setVal = (id, val) => {
                    const el = document.getElementById(id);
                    if (el && val !== undefined && val !== null) el.value = val;
                };

                setVal('saleId', sale.sale_id || editId);
                setVal('invoiceNumber', sale.invoice_number || '');
                if (sale.sale_date) {
                    let sDate = String(sale.sale_date);
                    if (sDate.length > 10) sDate = sDate.slice(0, 10);
                    setVal('saleDate', sDate);
                }

                // Ensure staff & delivery dropdowns are populated before selecting values
                if (typeof populateSalespersonOptions === 'function') populateSalespersonOptions();
                if (typeof populateDeliveryInchargeOptions === 'function') populateDeliveryInchargeOptions();

                // Select salesperson by ID, DB ID, or Name
                const spEl = document.getElementById('salespersonSelect');
                if (spEl) {
                    const staffList = JSON.parse(localStorage.getItem('staff_data') || '[]');
                    const matchedStaff = staffList.find(st =>
                        (sale.salesperson_id && (String(st.staff_id) === String(sale.salesperson_id) || String(st.id) === String(sale.salesperson_id))) ||
                        (sale.salesperson_name && (st.name === sale.salesperson_name || st.full_name === sale.salesperson_name))
                    );
                    const targetSpVal = matchedStaff ? (matchedStaff.staff_id || matchedStaff.staff_code || '') : (sale.salesperson_id || '');
                    const targetSpName = sale.salesperson_name || sale.salesperson?.full_name || matchedStaff?.name || matchedStaff?.full_name || '';
                    if (targetSpVal) spEl.value = targetSpVal;
                    if (!spEl.value && targetSpName) {
                        for (let opt of spEl.options) {
                            if (opt.textContent.toLowerCase().includes(targetSpName.toLowerCase())) {
                                spEl.value = opt.value;
                                break;
                            }
                        }
                        if (!spEl.value) {
                            spEl.add(new Option(targetSpName, targetSpVal || targetSpName, true, true));
                        }
                    }
                    window._lockedSaleSalesperson = {
                        id: spEl.value || sale.salesperson_id || '',
                        name: targetSpName || sale.salesperson_name || ''
                    };
                    const canReassignSaleStaff = Boolean(window.ErpAuth && typeof window.ErpAuth.canAssignSalesExecutive === 'function' && window.ErpAuth.canAssignSalesExecutive());
                    if (!canReassignSaleStaff) {
                        spEl.disabled = true;
                        spEl.style.backgroundColor = '#f1f5f9';
                        spEl.title = 'Reassignment after creation is restricted to Super Admin (or delegated users).';
                    }
                }

                // Look up matching vehicle record for any missing consignor/owner/purchase fields
                const allVehs = JSON.parse(localStorage.getItem('vehicle_data') || '[]');
                const matchedVeh = allVehs.find(v =>
                    (sale.vehicle_stock_no && (v.stock_no === sale.vehicle_stock_no || v.vehicle_id === sale.vehicle_stock_no)) ||
                    (sale.vehicle_id && (String(v.id) === String(sale.vehicle_id) || v.vehicle_id === sale.vehicle_id))
                ) || {};

                const isPark = (sale.sale_type === 'park_and_sale') || (!sale.sale_type && !(parseFloat(sale.purchase_price) > 0));
                const radioPark = document.getElementById('typeParkAndSale');
                const radioOwn = document.getElementById('typeOwnSale');
                const resolvedOwnerAmt = sale.agreed_owner_amount ?? sale.for_owner ?? sale.agreed_reserve_price ?? matchedVeh.agreed_owner_reserve ?? '0.000';
                const resolvedPurchasePrice = sale.purchase_price ?? matchedVeh.purchase_price ?? '0.000';
                if (isPark) {
                    if (radioPark) radioPark.checked = true;
                    if (radioOwn) radioOwn.checked = false;
                    setVal('ownerName', sale.owner_name || sale.consignor_name || matchedVeh.consignor_name || matchedVeh.seller_name || '');
                    setVal('ownerCpr', sale.owner_cpr || sale.consignor_cpr || matchedVeh.consignor_cpr || '');
                    setVal('ownerPhone', sale.owner_phone || sale.consignor_phone || matchedVeh.consignor_phone || '');
                    setVal('agreedOwnerAmount', resolvedOwnerAmt);
                } else {
                    if (radioOwn) radioOwn.checked = true;
                    if (radioPark) radioPark.checked = false;
                    setVal('supplierName', sale.supplier_name || matchedVeh.supplier_name || '');
                    setVal('purchasePrice', resolvedPurchasePrice);
                }

                setVal('vehicleStockNo', sale.vehicle_stock_no || '');
                setVal('vehicleDetails', sale.vehicle_details || [sale.vehicle_make, sale.vehicle_model, sale.vehicle_year].filter(Boolean).join(' '));
                setVal('vehicleRegNo', sale.vehicle_reg_no || sale.plate_number || '');
                setVal('chassisNo', sale.chassis_no || sale.vin || '');

                const vLbl = document.getElementById('selectedVehicleLabel');
                if (vLbl && (sale.vehicle_stock_no || sale.vehicle_details)) {
                    vLbl.innerHTML = `<strong>${sale.vehicle_stock_no || ''}</strong> &bull; ${sale.vehicle_details || ''}`;
                    vLbl.classList.remove('text-muted');
                }

                // Select customer record dropdown by ID or Name
                const custSel = document.getElementById('customerRecordSelect');
                if (custSel) {
                    if (sale.customer_id) custSel.value = sale.customer_id;
                    if (!custSel.value && (sale.customer_name || sale.buyer_name)) {
                        const targetCName = (sale.customer_name || sale.buyer_name).toLowerCase();
                        for (let opt of custSel.options) {
                            if (opt.textContent.toLowerCase().includes(targetCName)) {
                                custSel.value = opt.value;
                                break;
                            }
                        }
                    }
                }
                setVal('customerId', sale.customer_id || '');
                setVal('customerName', sale.customer_name || sale.buyer_name || '');
                setVal('customerCpr', sale.customer_cpr || sale.buyer_cpr || '');
                setVal('customerPhone', sale.customer_phone || sale.buyer_phone || '');
                setVal('customerNationality', sale.customer_nationality || 'Bahraini');

                setVal('salePrice', sale.sale_price ?? sale.sold_price ?? '0.000');
                const taxEl = document.getElementById('taxableAmount');
                if (taxEl) taxEl.dataset.manualOverride = '1';
                setVal('taxableAmount', sale.taxable_amount ?? '0.000');
                setVal('vatAmount', sale.vat_amount ?? '0.000');
                setVal('ownershipTransferFee', sale.ownership_transfer_fee ?? '0.000');
                setVal('agreedOwnerSec4', isPark ? resolvedOwnerAmt : resolvedPurchasePrice);
                setVal('vehicleExpenses', sale.vehicle_expenses ?? sale.prep_expenses ?? '0.000');
                if (sale.has_trade_in) {
                    const hti = document.getElementById('hasTradeIn');
                    if (hti) hti.checked = true;
                    setVal('tradeInVehicleDetails', sale.trade_in_vehicle_details || '');
                    setVal('tradeInPlate', sale.trade_in_plate || '');
                    setVal('tradeInVin', sale.trade_in_vin || '');
                    setVal('tradeInMileage', sale.trade_in_mileage || '');
                    setVal('tradeInCondition', sale.trade_in_condition || 'Good');
                    setVal('tradeInAllowance', sale.trade_in_allowance || '0.000');
                }
                setVal('paymentMode', sale.payment_mode || sale.payment_type || 'Benefit');
                if (sale.finance_bank) setVal('financeBank', sale.finance_bank);
                if (sale.finance_status) setVal('financeStatus', sale.finance_status);
                if (sale.finance_approval_ref) setVal('financeApprovalRef', sale.finance_approval_ref);
                if (sale.finance_down_payment !== undefined) setVal('financeDownPayment', sale.finance_down_payment);
                if (sale.finance_tenure_months) setVal('financeTenureMonths', sale.finance_tenure_months);
                if (sale.finance_monthly_emi !== undefined) setVal('financeMonthlyEmi', sale.finance_monthly_emi);
                setVal('advanceReceived', sale.advance_received ?? '0.000');
                setVal('deliveryIncharge', sale.delivery_incharge || '');
                const delInEl = document.getElementById('deliveryIncharge');
                if (delInEl && !delInEl.value && sale.delivery_incharge) {
                    delInEl.add(new Option(sale.delivery_incharge, sale.delivery_incharge, true, true));
                }
                setVal('deliveryStatus', sale.delivery_status || 'pending');
                setVal('deliveryDate', sale.delivery_date ? String(sale.delivery_date).slice(0, 10) : '');
                setVal('remarks', sale.remarks || sale.notes || '');

                // Populate Insurance & Delivery Documentation
                if (sale.insurance_company) {
                    const insSel = document.querySelector('select[name="insurance_company"]');
                    if (insSel) {
                        let matched = false;
                        for (let opt of insSel.options) {
                            if (opt.value && (opt.value.toLowerCase() === sale.insurance_company.toLowerCase() || sale.insurance_company.toLowerCase().includes(opt.value.toLowerCase()))) {
                                insSel.value = opt.value;
                                matched = true;
                                break;
                            }
                        }
                        if (!matched) {
                            insSel.add(new Option(sale.insurance_company, sale.insurance_company, true, true));
                        }
                    }
                }
                const polNumEl = document.querySelector('input[name="policy_number"]');
                if (polNumEl && sale.policy_number) polNumEl.value = sale.policy_number;
                const polExpEl = document.querySelector('input[name="policy_expiry_date"]');
                if (polExpEl && sale.policy_expiry_date) polExpEl.value = sale.policy_expiry_date.split('T')[0];

                if (!sale.insurance_company && typeof autoLinkInsuranceToSale === 'function') {
                    autoLinkInsuranceToSale(sale);
                }

                // Restore Delivery Checklist
                const dcl = sale.delivery_checklist || {};
                const setChkVal = (id, val) => {
                    const el = document.getElementById(id);
                    if (el) el.checked = Boolean(val);
                };
                setChkVal('chk_invoice_signed', dcl.invoice_signed ?? (sale.check_invoice_signed === 'yes'));
                setChkVal('chk_payment_cleared', dcl.payment_cleared ?? (sale.check_payment_cleared === 'yes' || (parseFloat(sale.balance_due) || 0) <= 0.001));
                setChkVal('chk_insurance_issued', dcl.insurance_issued ?? (sale.check_insurance_issued === 'yes' || Boolean(sale.policy_number)));
                setChkVal('chk_rc_transfer', dcl.rc_transfer ?? (sale.check_rc_transfer === 'yes'));
                setChkVal('chk_agreement', dcl.agreement ?? (sale.check_agreement === 'yes'));
                setChkVal('chk_delivery_note', dcl.delivery_note ?? (sale.check_delivery_note === 'yes'));
                setChkVal('chk_condition_cert', dcl.condition_cert ?? (sale.check_condition_cert === 'yes'));

                updateScenarioUI();
                calculateTotals();

                // Lock already-paid Advance Paid field; only allow collecting Balance if balanceDue > 0
                const advInput = document.getElementById('advanceReceived');
                const btnPayFull = document.getElementById('btnPayFull');
                const collectWrap = document.getElementById('collectBalanceWrapper');
                const collectInput = document.getElementById('collectBalanceAmount');
                const btnSettleRem = document.getElementById('btnSettleRemainingBalance');

                const paidAlready = parseFloat(sale.advance_received ?? 0) || 0;
                window._editSalePaidAdvance = paidAlready;
                if (advInput) {
                    advInput.readOnly = true;
                    advInput.style.backgroundColor = '#f1f5f9';
                    advInput.tabIndex = -1;
                }
                if (btnPayFull) btnPayFull.style.display = 'none';

                const currentTotal = parseFloat(document.getElementById('totalAmount')?.value || 0) || 0;
                const remainingBefore = Math.max(0, currentTotal - paidAlready);

                if (collectWrap && collectInput) {
                    if (remainingBefore > 0.001) {
                        collectWrap.style.display = '';
                        collectInput.value = '';
                        collectInput.max = remainingBefore.toFixed(3);
                        if (!collectInput.dataset.boundEdit) {
                            collectInput.dataset.boundEdit = '1';
                            collectInput.addEventListener('input', function () {
                                const totNow = parseFloat(document.getElementById('totalAmount')?.value || 0) || 0;
                                const maxAllowed = Math.max(0, totNow - (window._editSalePaidAdvance || 0));
                                let addAmt = parseFloat(this.value) || 0;
                                if (addAmt < 0) addAmt = 0;
                                if (addAmt > maxAllowed) {
                                    addAmt = maxAllowed;
                                    this.value = addAmt.toFixed(3);
                                }
                                if (advInput) advInput.value = ((window._editSalePaidAdvance || 0) + addAmt).toFixed(3);
                                calculateTotals();
                            });
                        }
                        if (btnSettleRem && !btnSettleRem.dataset.boundEdit) {
                            btnSettleRem.dataset.boundEdit = '1';
                            btnSettleRem.addEventListener('click', function () {
                                const totNow = parseFloat(document.getElementById('totalAmount')?.value || 0) || 0;
                                const rem = Math.max(0, totNow - (window._editSalePaidAdvance || 0));
                                collectInput.value = rem.toFixed(3);
                                collectInput.dispatchEvent(new Event('input'));
                            });
                        }
                    } else {
                        collectWrap.style.display = 'none';
                        collectInput.value = '';
                    }
                }

                // Lock immutable identity & scenario fields during Edit Mode
                ['cardParkAndSale', 'cardOwnSale', 'vehicleDropdownBtn', 'vehicleSearchTrigger', 'customerRecordSelect'].forEach(elId => {
                    const el = document.getElementById(elId);
                    if (el) {
                        el.style.pointerEvents = 'none';
                        el.style.backgroundColor = '#f1f5f9';
                        el.tabIndex = -1;
                    }
                });
                ['vehicleStockNo', 'vehicleDetails', 'vehicleRegNo', 'chassisNo', 'customerName', 'customerCpr', 'customerPhone'].forEach(elId => {
                    const el = document.getElementById(elId);
                    if (el) {
                        el.readOnly = true;
                        el.style.backgroundColor = '#f1f5f9';
                    }
                });

                // Add banner indication
                const formCard = document.getElementById('saleForm');
                if (formCard) {
                    let banner = document.getElementById('editSaleBanner');
                    if (!banner) {
                        banner = document.createElement('div');
                        banner.id = 'editSaleBanner';
                        banner.className = 'alert alert-info d-flex align-items-center justify-content-between mb-4 shadow-sm';
                        banner.style.borderRadius = '8px';
                        formCard.parentNode.insertBefore(banner, formCard);
                    }
                    banner.innerHTML = `
                        <div class="d-flex align-items-center">
                            <i class="fas fa-edit fs-4 text-primary me-3"></i>
                            <div>
                                <h6 class="mb-0 fw-bold">Editing Sales Record: <span class="text-primary">${sale.sale_id || editId}</span> (Invoice: ${sale.invoice_number || '-'})</h6>
                                <small class="text-muted">Modify sale transaction specifications and click "Update Sale Record" to commit changes.</small>
                            </div>
                        </div>
                        <a href="tables/sale-tables.html" class="btn btn-sm btn-outline-secondary">
                            <i class="fas fa-arrow-left me-1"></i> Back to Sales Directory
                        </a>
                    `;
                }
            }
            populateSalespersonOptions();
            if (editSaleId) {
                setTimeout(() => initEditSaleMode(editSaleId), 150);
                window.addEventListener('sahara:data-synced', () => {
                    if (!window._saleEditSyncedOnce) {
                        window._saleEditSyncedOnce = true;
                        initEditSaleMode(editSaleId);
                    }
                });
            }

            // Scenario Switcher Handling
            const cardPark = document.getElementById('cardParkAndSale');
            const cardOwn = document.getElementById('cardOwnSale');
            const radioPark = document.getElementById('typeParkAndSale');
            const radioOwn = document.getElementById('typeOwnSale');
            const parkFields = document.querySelectorAll('.park-and-sale-fields');
            const ownFields = document.querySelectorAll('.own-vehicle-fields');
            const sourcingTitle = document.getElementById('sourcingTitle');
            const sec2Owner = document.getElementById('agreedOwnerAmount');
            const sec4Owner = document.getElementById('agreedOwnerSec4');
            const sec2Purchase = document.getElementById('purchasePrice');
            const sec4OwnerLabel = document.getElementById('sec4ForOwnerLabel');
            const sec4OwnerHint = document.getElementById('sec4ForOwnerHint');


            function collectSaleEntry() {
                const totals = calculateTotals();
                const form = document.getElementById('saleForm');
                const formData = new FormData(form);
                const saleEntry = Object.fromEntries(formData.entries());

                // 1. Transaction Identity
                saleEntry.sale_id = document.getElementById('saleId')?.value || '';
                saleEntry.invoice_number = document.getElementById('invoiceNumber')?.value || '';
                saleEntry.sale_date = document.getElementById('saleDate')?.value || '';

                // 2. Sales Executive (preserve original on edit if user lacks reassignment delegation)
                const spSelect = document.getElementById('salespersonSelect');
                const canReassignSaleStaff = Boolean(window.ErpAuth && typeof window.ErpAuth.canAssignSalesExecutive === 'function' && window.ErpAuth.canAssignSalesExecutive());
                if (editSaleId && !canReassignSaleStaff && window._lockedSaleSalesperson) {
                    saleEntry.salesperson_id = window._lockedSaleSalesperson.id;
                    saleEntry.salesperson_name = window._lockedSaleSalesperson.name;
                } else {
                    saleEntry.salesperson_id = spSelect?.value || '';
                    const spOpt = spSelect?.selectedOptions[0];
                    saleEntry.salesperson_name = (spOpt && spOpt.value) ? spOpt.textContent.split(' (')[0].trim() : '';
                }

                // 3. Scenario
                saleEntry.sale_type = isParkScenarioSelected() ? 'park_and_sale' : 'own_vehicle_sale';

                // 4. Vehicle Specifications
                const selV = window._selectedVehicle || {};
                saleEntry.vehicle_stock_no = document.getElementById('vehicleStockNo')?.value || selV.stock_no || selV.vehicle_id || '';
                saleEntry.vehicle_details = document.getElementById('vehicleDetails')?.value || [selV.make, selV.model, selV.variant, selV.year].filter(Boolean).join(' ');
                saleEntry.vehicle_reg_no = document.getElementById('vehicleRegNo')?.value || selV.registration_no || selV.plate_number || selV.plate_no || '';
                saleEntry.chassis_no = document.getElementById('chassisNo')?.value || selV.vin || selV.chassis_no || '';

                // Decomposed vehicle attributes for full compatibility
                saleEntry.vehicle_make = selV.make || (saleEntry.vehicle_details ? saleEntry.vehicle_details.split(' ')[0] : '');
                saleEntry.vehicle_model = selV.model || (saleEntry.vehicle_details ? saleEntry.vehicle_details.split(' ').slice(1).join(' ') : '');
                saleEntry.vehicle_variant = selV.variant || '';
                saleEntry.vehicle_year = selV.year || (saleEntry.vehicle_details ? (saleEntry.vehicle_details.match(/\b(19\d\d|20\d\d)\b/)?.[0] || '') : '');
                saleEntry.vehicle_plate = saleEntry.vehicle_reg_no;
                saleEntry.plate_number = saleEntry.vehicle_reg_no;
                saleEntry.vehicle_vin = saleEntry.chassis_no;
                saleEntry.vin = saleEntry.chassis_no;

                // 5. Customer / Buyer
                saleEntry.customer_id = document.getElementById('customerId')?.value || '';
                saleEntry.customer_name = document.getElementById('customerName')?.value || '';
                saleEntry.customer_cpr = document.getElementById('customerCpr')?.value || '';
                saleEntry.customer_phone = document.getElementById('customerPhone')?.value || '';
                saleEntry.customer_nationality = document.getElementById('customerNationality')?.value || window._selectedCustomer?.nationality || 'Bahraini';

                // 6. Sourcing & Purchase
                if (isParkScenarioSelected()) {
                    saleEntry.owner_name = document.getElementById('ownerName')?.value || '';
                    saleEntry.owner_cpr = document.getElementById('ownerCpr')?.value || '';
                    saleEntry.owner_phone = document.getElementById('ownerPhone')?.value || '';
                    saleEntry.agreed_owner_amount = parseFloat(document.getElementById('agreedOwnerAmount')?.value || 0);
                } else {
                    saleEntry.supplier_name = document.getElementById('supplierName')?.value || '';
                    saleEntry.purchase_price = parseFloat(document.getElementById('purchasePrice')?.value || 0);
                }

                // 7. Pricing & Breakdown
                saleEntry.sale_price = parseFloat(document.getElementById('salePrice')?.value || 0);
                saleEntry.taxable_amount = totals.taxableAmount;
                saleEntry.vat_amount = totals.vatAmount;
                saleEntry.ownership_transfer_fee = totals.transferFee;
                saleEntry.vehicle_expenses = totals.expenses;
                saleEntry.advance_received = totals.advance;
                saleEntry.total_amount = totals.totalAmount;
                saleEntry.balance_due = totals.balanceDue;
                saleEntry.profit = totals.ourNetProfit;
                saleEntry.net_profit = totals.ourNetProfit;

                // 7b. Part-Exchange / Trade-In & Auto Finance
                const isTradeIn = Boolean(document.getElementById('hasTradeIn')?.checked);
                saleEntry.has_trade_in = isTradeIn;
                saleEntry.trade_in_vehicle_details = isTradeIn ? (document.getElementById('tradeInVehicleDetails')?.value?.trim() || '') : '';
                saleEntry.trade_in_plate = isTradeIn ? (document.getElementById('tradeInPlate')?.value?.trim() || '') : '';
                saleEntry.trade_in_vin = isTradeIn ? (document.getElementById('tradeInVin')?.value?.trim().toUpperCase() || '') : '';
                saleEntry.trade_in_mileage = isTradeIn ? (parseInt(document.getElementById('tradeInMileage')?.value || '0', 10) || null) : null;
                saleEntry.trade_in_condition = isTradeIn ? (document.getElementById('tradeInCondition')?.value || 'Good') : '';
                saleEntry.trade_in_allowance = isTradeIn ? (parseFloat(document.getElementById('tradeInAllowance')?.value || 0) || 0) : 0;
                saleEntry.trade_in_add_to_stock = isTradeIn ? Boolean(document.getElementById('tradeInAddToStock')?.checked) : false;

                // 8. Payment, Auto Finance & Status
                saleEntry.payment_mode = document.getElementById('paymentMode')?.value || 'Benefit';
                const isLoanMode = saleEntry.payment_mode.toLowerCase() === 'loan';
                saleEntry.finance_bank = isLoanMode ? (document.getElementById('financeBank')?.value || '') : '';
                saleEntry.finance_status = isLoanMode ? (document.getElementById('financeStatus')?.value || 'Pending') : '';
                saleEntry.finance_approval_ref = isLoanMode ? (document.getElementById('financeApprovalRef')?.value?.trim() || '') : '';
                saleEntry.finance_down_payment = isLoanMode ? (parseFloat(document.getElementById('financeDownPayment')?.value || 0) || 0) : 0;
                saleEntry.finance_tenure_months = isLoanMode ? (parseInt(document.getElementById('financeTenureMonths')?.value || '60', 10) || null) : null;
                saleEntry.finance_monthly_emi = isLoanMode ? (parseFloat(document.getElementById('financeMonthlyEmi')?.value || 0) || 0) : 0;
                saleEntry.receipt_type = document.getElementById('receiptTypeHidden')?.value || document.getElementById('receiptType')?.value || 'Advance';
                saleEntry.status = document.getElementById('statusHidden')?.value || document.getElementById('status')?.value || 'pending';
                saleEntry.payment_status = totals.balanceDue <= 0.001 ? 'Full Payment' : ((totals.advance > 0 || saleEntry.trade_in_allowance > 0) ? 'Partially Paid' : 'Pending');

                // 9. Delivery Logistics
                saleEntry.delivery_status = document.getElementById('deliveryStatus')?.value || 'pending';
                saleEntry.delivery_date = document.getElementById('deliveryDate')?.value || '';
                const diSelect = document.getElementById('deliveryIncharge');
                saleEntry.delivery_incharge = diSelect?.value || '';
                const diOpt = diSelect?.selectedOptions[0];
                saleEntry.delivery_incharge_name = (diOpt && diOpt.value && diOpt.value !== '') ? diOpt.textContent.trim() : '';

                // 10. Remarks
                saleEntry.remarks = document.getElementById('remarks')?.value?.trim() || '';

                // 11. Insurance Details
                saleEntry.insurance_company = form.querySelector('[name="insurance_company"]')?.value || '';
                saleEntry.policy_number = form.querySelector('[name="policy_number"]')?.value || '';
                saleEntry.policy_expiry_date = form.querySelector('[name="policy_expiry_date"]')?.value || '';

                // 12. Delivery & Handover Checklist
                const chkInvoice = form.querySelector('#chk_invoice_signed')?.checked || false;
                const chkPayment = form.querySelector('#chk_payment_cleared')?.checked || (totals.balanceDue <= 0.001);
                const chkInsurance = form.querySelector('#chk_insurance_issued')?.checked || Boolean(saleEntry.policy_number);
                const chkRc = form.querySelector('#chk_rc_transfer')?.checked || false;
                const chkAgree = form.querySelector('#chk_agreement')?.checked || false;
                const chkDelivery = form.querySelector('#chk_delivery_note')?.checked || false;
                const chkCond = form.querySelector('#chk_condition_cert')?.checked || false;

                saleEntry.delivery_checklist = {
                    invoice_signed: chkInvoice,
                    payment_cleared: chkPayment,
                    insurance_issued: chkInsurance,
                    rc_transfer: chkRc,
                    agreement: chkAgree,
                    delivery_note: chkDelivery,
                    condition_cert: chkCond
                };

                // Checklist flags (sync with legacy fields)
                saleEntry.check_invoice_signed = chkInvoice ? 'yes' : 'no';
                saleEntry.check_payment_cleared = chkPayment ? 'yes' : 'no';
                saleEntry.check_insurance_issued = chkInsurance ? 'yes' : 'no';
                saleEntry.check_rc_transfer = chkRc ? 'yes' : 'no';
                saleEntry.check_agreement = chkAgree ? 'yes' : 'no';
                saleEntry.check_delivery_note = chkDelivery ? 'yes' : 'no';
                saleEntry.check_condition_cert = chkCond ? 'yes' : 'no';

                // Initial payment entry in payment history
                const initialAdv = parseFloat(saleEntry.advance_received) || 0;
                saleEntry.payment_history = [
                    {
                        receipt_no: "REC-" + (saleEntry.invoice_number ? saleEntry.invoice_number.replace('INV-', '') : String(Date.now()).slice(-6)) + "-01",
                        date: saleEntry.sale_date || new Date().toISOString().slice(0, 10),
                        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        type: totals.balanceDue <= 0.001 ? "Full Settlement" : "Initial Advance / Booking Deposit",
                        amount: initialAdv,
                        payment_mode: saleEntry.payment_mode || "Benefit",
                        reference: "Sale Registration Initial Payment",
                        recorded_by: saleEntry.salesperson_name || "Sales Executive",
                        balance_after: totals.balanceDue,
                        notes: "Recorded at vehicle sale entry"
                    }
                ];

                saleEntry.created_at = new Date().toISOString();
                saleEntry.updated_at = new Date().toISOString();

                return saleEntry;
            }


            function validateSaleEntry(saleEntry) {
                function showWarn(title, text, elementId) {
                    Swal.fire({
                        icon: 'warning',
                        title: title,
                        text: text,
                        confirmButtonColor: '#2563eb'
                    }).then(() => {
                        if (elementId) {
                            const el = document.getElementById(elementId);
                            if (el) {
                                el.focus();
                                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }
                        }
                    });
                    return false;
                }

                if (!saleEntry.sale_date) {
                    return showWarn('Sale Date Required', 'Please select or confirm the sale date!', 'saleDate');
                }

                if (!saleEntry.salesperson_id) {
                    return showWarn('Sales Executive Required', 'Please assign an Executive Salesperson for this sale transaction!', 'salespersonSelect');
                }

                if (!saleEntry.vehicle_stock_no) {
                    return showWarn('Vehicle Required', 'Please choose an existing vehicle from Quick Lookup or provide a stock number!', 'vehicleStockNo');
                }

                if (!saleEntry.vehicle_details || saleEntry.vehicle_details.trim() === '') {
                    return showWarn('Make & Model Required', 'Please provide vehicle Make & Model specifications!', 'vehicleDetails');
                }

                if (!saleEntry.vehicle_reg_no || saleEntry.vehicle_reg_no.trim() === '') {
                    return showWarn('Plate Number Required', 'Please provide vehicle plate / registration number!', 'vehicleRegNo');
                }

                if (!saleEntry.chassis_no || saleEntry.chassis_no.trim() === '') {
                    return showWarn('Chassis / VIN Required', 'Please provide vehicle chassis number (VIN)!', 'chassisNo');
                }

                if (isParkScenarioSelected()) {
                    if (!saleEntry.owner_name || saleEntry.owner_name.trim() === '') {
                        return showWarn('Owner Name Required', 'Please provide the vehicle owner / consignor name for Park & Sale transactions.', 'ownerName');
                    }
                    if (!saleEntry.agreed_owner_amount || parseFloat(saleEntry.agreed_owner_amount) <= 0) {
                        return showWarn('Agreed Reserve Required', 'Please specify the agreed owner reserve payout (BHD) for Park & Sale transactions.', 'agreedOwnerAmount');
                    }
                } else {
                    if (!saleEntry.supplier_name || saleEntry.supplier_name.trim() === '') {
                        saleEntry.supplier_name = 'Sahara Motors Inventory Stock';
                    }
                }

                if (!saleEntry.customer_name || saleEntry.customer_name.trim() === '') {
                    return showWarn('Buyer Name Required', 'Please choose an existing customer or enter buyer / customer name!', 'customerName');
                }

                if (!saleEntry.customer_cpr || saleEntry.customer_cpr.trim() === '') {
                    return showWarn('Buyer CPR / ID Required', 'Please provide buyer CPR or Commercial Registration number!', 'customerCpr');
                }

                if (!saleEntry.customer_phone || saleEntry.customer_phone.trim() === '') {
                    return showWarn('Buyer Phone Required', 'Please provide buyer contact phone number!', 'customerPhone');
                }

                if (isParkScenarioSelected()) {
                    const norm = v => String(v || '').trim().toLowerCase();
                    const normPhone = v => String(v || '').replace(/[\s\-+]/g, '').replace(/^973/, '').replace(/^00973/, '');
                    const sameCpr = norm(saleEntry.customer_cpr) && norm(saleEntry.owner_cpr) && norm(saleEntry.customer_cpr) === norm(saleEntry.owner_cpr);
                    const samePhone = normPhone(saleEntry.customer_phone) && normPhone(saleEntry.owner_phone) && normPhone(saleEntry.customer_phone) === normPhone(saleEntry.owner_phone);
                    const sameName = norm(saleEntry.customer_name) && norm(saleEntry.owner_name) && norm(saleEntry.customer_name) === norm(saleEntry.owner_name);
                    if (sameCpr || samePhone || sameName) {
                        return showWarn('Buyer & Owner Conflict', 'The Buyer cannot be the same person as the Vehicle Owner / Consignor.', 'customerRecordSelect');
                    }
                }

                if (!saleEntry.sale_price || parseFloat(saleEntry.sale_price) <= 0) {
                    return showWarn('Sold Price Required', 'Please enter a valid sold price in BHD!', 'salePrice');
                }

                const advanceRaw = document.getElementById('advanceReceived')?.value.trim();
                const advanceVal = parseFloat(saleEntry.advance_received);
                const tradeAllowanceVal = saleEntry.has_trade_in ? (parseFloat(saleEntry.trade_in_allowance) || 0) : 0;
                const netPayableLimit = Math.max(0, (parseFloat(saleEntry.total_amount) || 0) - tradeAllowanceVal);

                if (saleEntry.has_trade_in) {
                    if (!saleEntry.trade_in_vehicle_details) {
                        return showWarn('Trade-In Vehicle Required', 'Please enter Make / Model / Year for the part-exchange trade-in car.', 'tradeInVehicleDetails');
                    }
                    if (tradeAllowanceVal <= 0) {
                        return showWarn('Trade-In Allowance Required', 'Please enter the agreed Trade-In Allowance (BHD).', 'tradeInAllowance');
                    }
                }
                if (saleEntry.payment_mode === 'Loan' && !saleEntry.finance_bank) {
                    return showWarn('Finance Bank Required', 'Please select the financing bank for Auto Financing / Loan.', 'financeBank');
                }

                if ((!advanceRaw || isNaN(advanceVal) || advanceVal <= 0) && tradeAllowanceVal <= 0 && saleEntry.payment_mode !== 'Loan') {
                    return showWarn('Advance Payment Required', 'Please enter the Advance Payment Received (BHD) or click the "Pay Full" button to record payment!', 'advanceReceived');
                }

                if (advanceVal > netPayableLimit + 0.001) {
                    return showWarn('Invalid Payment Amount', `Advance payment (${advanceVal.toFixed(3)} BHD) cannot exceed Net Payable After Trade-In (${netPayableLimit.toFixed(3)} BHD)!`, 'advanceReceived');
                }

                if (!saleEntry.delivery_date) {
                    return showWarn('Delivery Date Required', 'Please specify the scheduled vehicle handover / delivery date!', 'deliveryDate');
                }

                if (!saleEntry.delivery_incharge) {
                    return showWarn('Delivery Incharge Required', 'Please assign a Delivery Incharge Staff member for handover inspection!', 'deliveryIncharge');
                }

                return true;
            }


            function buildPreview(saleEntry) {
                const bhd = v => parseFloat(v || 0).toFixed(3) + ' BHD';
                const dash = v => (v && String(v).trim()) ? v : '—';

                document.getElementById('pvSaleId').textContent = dash(saleEntry.sale_id);
                document.getElementById('pvInvoiceNumber').textContent = dash(saleEntry.invoice_number);
                document.getElementById('pvSaleDate').textContent = dash(saleEntry.sale_date);

                const isPark = saleEntry.sale_type === 'park_and_sale';
                document.getElementById('pvSaleScenarioBadge').innerHTML = isPark
                    ? '<span class="badge bg-warning text-dark px-3 py-2"><i class="fas fa-parking me-1"></i>Park &amp; Sale</span>'
                    : '<span class="badge bg-info text-white px-3 py-2"><i class="fas fa-warehouse me-1"></i>Own Vehicle Sale</span>';

                // Vehicle
                document.getElementById('pvStockNo').textContent = dash(saleEntry.vehicle_stock_no);
                const makeModelText = [saleEntry.vehicle_make, saleEntry.vehicle_model, saleEntry.vehicle_variant].filter(Boolean).join(' ') || saleEntry.vehicle_details || '—';
                document.getElementById('pvMakeModel').textContent = makeModelText;
                document.getElementById('pvYear').textContent = dash(saleEntry.vehicle_year);
                document.getElementById('pvPlate').textContent = dash(saleEntry.vehicle_reg_no || saleEntry.vehicle_plate || saleEntry.plate_number);
                document.getElementById('pvVin').textContent = dash(saleEntry.chassis_no || saleEntry.vehicle_vin || saleEntry.vin);

                if (isPark) {
                    document.getElementById('pvAcqLabel').textContent = 'Agreed Owner Reserve';
                    document.getElementById('pvAcqCost').textContent = bhd(saleEntry.agreed_owner_amount);
                    document.getElementById('pvOwnerSectionLabel').textContent = 'Consignor / Owner';
                    document.getElementById('pvOwnerAmtLabel').textContent = 'Agreed Payout (BHD)';
                    document.getElementById('pvOwnerName').textContent = dash(saleEntry.owner_name);
                    document.getElementById('pvOwnerAmt').textContent = bhd(saleEntry.agreed_owner_amount);
                    document.getElementById('pvOwnerTable').style.display = '';
                    document.getElementById('pvOwnerSection').style.display = '';
                } else {
                    document.getElementById('pvAcqLabel').textContent = 'Company Purchase Cost';
                    document.getElementById('pvAcqCost').textContent = bhd(saleEntry.purchase_price);
                    document.getElementById('pvOwnerSectionLabel').textContent = 'Supplier / Purchased From';
                    document.getElementById('pvOwnerAmtLabel').textContent = 'Purchase Cost (BHD)';
                    document.getElementById('pvOwnerName').textContent = dash(saleEntry.supplier_name || saleEntry.purchased_from);
                    document.getElementById('pvOwnerAmt').textContent = bhd(saleEntry.purchase_price);
                    document.getElementById('pvOwnerTable').style.display = '';
                    document.getElementById('pvOwnerSection').style.display = '';
                }

                // Buyer
                document.getElementById('pvBuyerName').textContent = dash(saleEntry.customer_name);
                document.getElementById('pvBuyerCpr').textContent = dash(saleEntry.customer_cpr || saleEntry.cpr_number);
                document.getElementById('pvBuyerPhone').textContent = dash(saleEntry.customer_phone || saleEntry.phone);
                document.getElementById('pvBuyerNat').textContent = dash(saleEntry.customer_nationality || 'Bahraini');

                // Pricing
                document.getElementById('pvSalePrice').textContent = bhd(saleEntry.sale_price);
                document.getElementById('pvTaxable').textContent = bhd(saleEntry.taxable_amount);
                document.getElementById('pvVat').textContent = bhd(saleEntry.vat_amount);
                document.getElementById('pvTransfer').textContent = bhd(saleEntry.ownership_transfer_fee);
                const pvTradeRow = document.getElementById('pvTradeInRow');
                const pvNetRow = document.getElementById('pvNetPayableRow');
                if (saleEntry.has_trade_in && parseFloat(saleEntry.trade_in_allowance) > 0) {
                    if (pvTradeRow) pvTradeRow.style.display = '';
                    if (pvNetRow) pvNetRow.style.display = '';
                    document.getElementById('pvTradeIn').textContent = `-${bhd(saleEntry.trade_in_allowance)} (${saleEntry.trade_in_vehicle_details})`;
                    document.getElementById('pvNetPayable').textContent = bhd(Math.max(0, (parseFloat(saleEntry.total_amount) || 0) - (parseFloat(saleEntry.trade_in_allowance) || 0)));
                } else {
                    if (pvTradeRow) pvTradeRow.style.display = 'none';
                    if (pvNetRow) pvNetRow.style.display = 'none';
                }
                document.getElementById('pvTotal').textContent = bhd(saleEntry.total_amount);

                // Payment
                document.getElementById('pvAdvance').textContent = bhd(saleEntry.advance_received);
                document.getElementById('pvBalance').textContent = bhd(saleEntry.balance_due);
                const pvFinRow = document.getElementById('pvFinanceRow');
                if (pvFinRow) {
                    if (saleEntry.payment_mode === 'Loan' && saleEntry.finance_bank) {
                        pvFinRow.style.display = '';
                        document.getElementById('pvFinanceSummary').textContent = `${saleEntry.finance_bank} (${saleEntry.finance_status || 'Pending'}) • EMI BHD ${parseFloat(saleEntry.finance_monthly_emi || 0).toFixed(3)} x ${saleEntry.finance_tenure_months || 60}m`;
                    } else {
                        pvFinRow.style.display = 'none';
                    }
                }

                const rtMap = { 'Full': 'bg-success', 'Advance': 'bg-warning text-dark', 'Credit': 'bg-primary', 'Cheque': 'bg-secondary' };
                const rt = saleEntry.receipt_type || 'Advance';
                const rtClass = Object.entries(rtMap).find(([k]) => rt.includes(k))?.[1] || 'bg-secondary';
                document.getElementById('pvReceiptBadge').innerHTML = `<span class="badge ${rtClass} px-2">${rt}</span>`;

                const stMap = { 'completed': 'bg-success', 'pending': 'bg-warning text-dark', 'cancelled': 'bg-danger' };
                const st = saleEntry.status || 'pending';
                const stClass = stMap[st.toLowerCase()] || 'bg-secondary';
                const stLabel = st.charAt(0).toUpperCase() + st.slice(1);
                document.getElementById('pvStatusBadge').innerHTML = `<span class="badge ${stClass} px-2">${stLabel}</span>`;

                // Delivery
                document.getElementById('pvDeliveryDate').textContent = dash(saleEntry.delivery_date);
                document.getElementById('pvDeliveryIncharge').textContent = dash(saleEntry.delivery_incharge_name || saleEntry.delivery_incharge);
                document.getElementById('pvSalesperson').textContent = dash(saleEntry.salesperson_name);
                document.getElementById('pvRemarks').textContent = saleEntry.remarks && saleEntry.remarks.trim() ? saleEntry.remarks : 'None';
            }

        function getSaleFormData() {
            const form = document.getElementById('saleForm');
            const data = Object.fromEntries(new FormData(form).entries());
            data.sale_id = document.getElementById('saleId').value;
            data.invoice_number = document.getElementById('invoiceNumber').value;
            data.sale_price = parseFloat(data.sale_price) || 0;
            data.taxable_amount = parseFloat(data.taxable_amount) || 0;
            data.ownership_transfer_fee = parseFloat(data.ownership_transfer_fee) || 0;
            data.vat_amount = parseFloat(data.vat_amount) || 0;
            data.purchase_price = parseFloat(data.purchase_price) || 0;
            data.total_amount = parseFloat(data.total_amount) || 0;
            data.profit = parseFloat(data.profit) || 0;
            data.sale_date = data.sale_date || new Date().toISOString().slice(0, 10);
            data.delivery_date = data.delivery_date || '-';
            data.customer_phone = data.customer_phone || '-';
            data.delivery_incharge = data.delivery_incharge || '-';
            data.remarks = data.remarks || '-';
            data.payment_type = data.payment_type || '-';
            data.delivery_status = data.delivery_status || 'pending';
            data.policy_number = data.policy_number || '-';
            data.policy_expiry_date = data.policy_expiry_date || '-';
            data.vehicle_reg_no = data.vehicle_reg_no || '-';
            data.receipt_type = data.receipt_type || '-';
            return data;
        }

        function renderDocumentHtml(sale, type) {
            const isAr = (window.SaharaI18n && typeof window.SaharaI18n.isArabic === 'function')
                ? window.SaharaI18n.isArabic()
                : (localStorage.getItem('erp_lang') === 'ar');

            const titleMap = isAr ? {
                invoice: 'فاتورة بيع مركبة',
                receipt: 'إيصال دفع رسمي',
                delivery: 'مذكرة تسليم مركبة',
                agreement: 'اتفاقية وعقد بيع مركبة',
                condition: 'تقرير فحص حالة المركبة',
                quotation: 'عرض سعر للتمويل البنكي'
            } : {
                invoice: 'Sales Invoice',
                receipt: 'Payment Receipt',
                delivery: 'Delivery Note',
                agreement: 'Sale Agreement',
                condition: 'Vehicle Condition Report',
                quotation: 'Bank Loan Quotation'
            };

            const title = titleMap[type] || (isAr ? 'مستند مبيعات' : 'Sales Document');
            const date = new Date().toLocaleDateString('en-GB');
            const details = isAr ? {
                invoice: `رقم الفاتورة: ${sale.invoice_number}`,
                receipt: `رقم الإيصال: ${sale.invoice_number.replace('INV', 'RCT')}`,
                delivery: `مذكرة التسليم: ${sale.sale_id}`,
                agreement: `مرجع الاتفاقية: ${sale.sale_id}`,
                condition: `تقرير الحالة: ${sale.vehicle_stock_no}`,
                quotation: `مرجع عرض التمويل: ${sale.invoice_number.replace('INV', 'LQ')}`
            } : {
                invoice: `Invoice Number: ${sale.invoice_number}`,
                receipt: `Receipt Number: ${sale.invoice_number.replace('INV', 'RCT')}`,
                delivery: `Delivery Note: ${sale.sale_id}`,
                agreement: `Agreement Ref: ${sale.sale_id}`,
                condition: `Condition Report: ${sale.vehicle_stock_no}`,
                quotation: `Loan Quote Ref: ${sale.invoice_number.replace('INV', 'LQ')}`
            };

            const amtFmt = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + (isAr ? ' د.ب' : ' BHD');
            const tr = (txt) => (isAr && window.SaharaI18n && typeof window.SaharaI18n.t === 'function') ? window.SaharaI18n.t(txt) : txt;

            return `
            <div dir="${isAr ? 'rtl' : 'ltr'}" style="font-family: ${isAr ? '"Cairo", Tahoma, Arial, sans-serif' : 'Arial, sans-serif'}; padding: 20px; text-align: ${isAr ? 'right' : 'left'};">
                <div style="text-align: center; margin-bottom: 25px;">
                    <h2 style="margin: 0;">${isAr ? 'سيارات الصحراء ذ.م.م' : 'Sahara Motors'}</h2>
                    <p style="margin: 0;">${isAr ? 'مملكة البحرين • سجل تجاري: 139456-3 • الضريبي: 220016566000002' : 'Sales Document Automation'}</p>
                    <h3 style="margin-top: 10px;">${title}</h3>
                </div>
                <div style="margin-bottom: 20px; font-size: 14px;">
                    <strong>${isAr ? 'التاريخ:' : 'Date:'}</strong> <span dir="ltr">${date}</span><br>
                    <strong>${details[type] || ''}</strong>
                </div>
                <div style="margin-bottom: 20px;">
                    <h4 style="margin-bottom: 10px;">${isAr ? 'بيانات العميل والمركبة' : 'Customer & Vehicle Details'}</h4>
                    <table style="width:100%; border-collapse: collapse; font-size: 13px;">
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'العميل' : 'Customer'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;">${sale.customer_name}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'الهاتف' : 'Phone'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;" dir="ltr">${sale.customer_phone}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'المركبة' : 'Vehicle'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;">${sale.vehicle_details}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'رقم المخزون' : 'Stock No'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;" dir="ltr">${sale.vehicle_stock_no}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'رقم اللوحة' : 'Reg No'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;" dir="ltr">${sale.vehicle_reg_no}</td></tr>
                    </table>
                </div>
                <div style="margin-bottom: 20px;">
                    <h4 style="margin-bottom: 10px;">${isAr ? 'ملخص البيع والدفع' : 'Sale & Payment Summary'}</h4>
                    <table style="width:100%; border-collapse: collapse; font-size: 13px;">
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'الهامش الخاضع للضريبة' : 'Taxable Margin'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;">${amtFmt(sale.taxable_amount)}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'رسوم نقل الملكية' : 'Ownership Transfer Fee'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;">${amtFmt(sale.ownership_transfer_fee)}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'سعر البيع' : 'Sold Price'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;">${amtFmt(sale.sale_price)}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'ضريبة المخرجات (10%)' : 'Output VAT (10%)'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;">${amtFmt(sale.vat_amount)}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'إجمالي قيمة العقد' : 'Total Contract Value'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;">${amtFmt(sale.total_amount)}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'طريقة الدفع' : 'Payment Type'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;">${tr(sale.payment_type)}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'نوع الإيصال' : 'Receipt Payment'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;">${tr(sale.receipt_type)}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'حالة التسليم' : 'Delivery Status'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;">${tr(sale.delivery_status)}</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #ddd;"><strong>${isAr ? 'تاريخ التسليم' : 'Delivery Date'}</strong></td><td style="padding: 6px; border: 1px solid #ddd;" dir="ltr">${sale.delivery_date}</td></tr>
                    </table>
                </div>
                <div style="margin-bottom: 20px;">
                    <h4 style="margin-bottom: 10px;">${isAr ? 'المستندات والتأمين' : 'Documentation'}</h4>
                    <p style="margin: 0;">${isAr ? 'رقم البوليصة:' : 'Policy Number:'} <span dir="ltr">${sale.policy_number}</span></p>
                    <p style="margin: 0;">${isAr ? 'انتهاء البوليصة:' : 'Policy Expiry:'} <span dir="ltr">${sale.policy_expiry_date}</span></p>
                </div>
                <div style="margin-top: 30px; font-size: 14px; color: #555;">
                    <p>${isAr ? 'تم إنشاء المستند عبر نظام سيارات الصحراء ERP.' : 'Generated by Sahara Motors ERP.'}</p>
                    <p>${isAr ? 'ملاحظات:' : 'Remarks:'} ${sale.remarks}</p>
                </div>
            </div>
        `;
        }

        function generateSaleDocument(type) {
            const sale = getSaleFormData();
            const content = renderDocumentHtml(sale, type);
            const fileName = `${type}-${sale.sale_id || 'SALE'}-${new Date().toISOString().slice(0, 10)}.pdf`;
            const element = document.createElement('div');
            element.innerHTML = content;
            document.body.appendChild(element);

            html2pdf().from(element).set({
                margin: 10,
                filename: fileName,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            }).save().then(() => {
                element.remove();
            }).catch(() => {
                element.remove();
                Swal.fire({ icon: 'error', title: 'Export failed', text: 'Unable to generate PDF document.' });
            });
        }

        async function shareSaleDocument(type) {
            if (!navigator.share) {
                Swal.fire({ icon: 'warning', title: 'Share Not Supported', text: 'Your browser does not support native share. Please use the download button instead.' });
                return;
            }

            const sale = getSaleFormData();
            const content = renderDocumentHtml(sale, type);
            const element = document.createElement('div');
            element.innerHTML = content;
            document.body.appendChild(element);

            try {
                const pdfBlob = await html2pdf().from(element).set({
                    margin: 10,
                    filename: 'share.pdf',
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 2, useCORS: true },
                    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
                }).outputPdf('blob');

                const file = new File([pdfBlob], `share-${sale.sale_id || 'SALE'}.pdf`, { type: 'application/pdf' });
                await navigator.share({
                    files: [file],
                    title: 'Sales Document',
                    text: `Sharing ${type} for sale ${sale.sale_id}`
                });
            } catch (error) {
                Swal.fire({ icon: 'error', title: 'Share failed', text: 'Unable to share document.' });
            } finally {
                element.remove();
            }
        }

    // Form Event Listeners Initialization
    function initSaleFormListeners() {
        const saleForm = document.getElementById('saleForm');
        if (saleForm) {
            document.getElementById('saleForm').addEventListener('submit', function (e) {
                e.preventDefault();
            });

            // Form reset handler
            document.getElementById('saleForm').addEventListener('reset', function () {
                window._selectedVehicle = null;
                window._selectedCustomer = null;
                window._pendingSaleEntry = null;
                setTimeout(() => {
                    const saleDateEl = document.getElementById('saleDate');
                    if (saleDateEl) saleDateEl.valueAsDate = new Date();
                    const saleIdEl = document.getElementById('saleId');
                    if (saleIdEl) saleIdEl.value = generateSaleId();
                    const invEl = document.getElementById('invoiceNumber');
                    if (invEl) invEl.value = generateInvoiceNumber();
                    const label = document.getElementById('selectedVehicleLabel');
                    if (label) {
                        label.textContent = 'Choose existing vehicle...';
                        label.classList.add('text-muted');
                    }
                    const resetRadioPark = document.getElementById('typeParkAndSale');
                    if (resetRadioPark) resetRadioPark.checked = true;
                    const advanceEl = document.getElementById('advanceReceived');
                    if (advanceEl) advanceEl.value = '';
                    updateScenarioUI();
                    loadVehicleRecordOptions();
                    calculateTotals();
                }, 50);
            });

            // ── STEP 2 helpers ────────────────────────────────────────────

        }

            // ── "Next: Review & Confirm" button ───────────────────────────
            document.getElementById('btnNextPreview').addEventListener('click', function () {
                const saleEntry = collectSaleEntry();
                if (!validateSaleEntry(saleEntry)) return;
                buildPreview(saleEntry);
                document.getElementById('saleForm').style.display = 'none';
                document.getElementById('salePreviewPanel').style.display = '';
                window.scrollTo({ top: 0, behavior: 'smooth' });
                window._pendingSaleEntry = saleEntry;
            });

            // ── "Back to Edit" button ─────────────────────────────────────
            document.getElementById('btnBackToEdit').addEventListener('click', function () {
                document.getElementById('salePreviewPanel').style.display = 'none';
                document.getElementById('saleForm').style.display = '';
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });

            // ── "Create / Update Sale Record" button ──────────────────────
            document.getElementById('btnCreateSale').addEventListener('click', function () {
                const saleEntry = window._pendingSaleEntry || collectSaleEntry();
                try {
                    if (editSaleId) {
                        const saleList = JSON.parse(localStorage.getItem('sale_data')) || [];
                        const existingIdx = saleList.findIndex(s =>
                            (s.sale_id && s.sale_id.toLowerCase() === editSaleId.toLowerCase()) ||
                            (s.invoice_number && s.invoice_number.toLowerCase() === editSaleId.toLowerCase())
                        );
                        if (existingIdx !== -1) {
                            const prev = saleList[existingIdx];
                            saleEntry.id = prev.id;
                            saleEntry.sale_id = prev.sale_id;
                            saleEntry.invoice_number = prev.invoice_number;
                            saleEntry.created_at = prev.created_at || new Date().toISOString();
                            saleEntry.updated_at = new Date().toISOString();
                            const addedBalPay = parseFloat(document.getElementById('collectBalanceAmount')?.value || 0) || 0;
                            const prevHistory = Array.isArray(prev.payment_history) ? prev.payment_history.slice() : [];
                            if (addedBalPay > 0) {
                                prevHistory.push({
                                    receipt_no: "REC-" + (prev.invoice_number ? prev.invoice_number.replace('INV-', '') : String(Date.now()).slice(-6)) + "-" + String(prevHistory.length + 1).padStart(2, '0'),
                                    date: new Date().toISOString().slice(0, 10),
                                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                                    type: (parseFloat(saleEntry.balance_due) || 0) <= 0.001 ? "Balance Settlement" : "Installment Payment",
                                    amount: addedBalPay,
                                    payment_mode: saleEntry.payment_mode || "Benefit",
                                    reference: "Balance Collection on Sale Edit",
                                    recorded_by: saleEntry.salesperson_name || "Sales Executive",
                                    balance_after: parseFloat(saleEntry.balance_due) || 0,
                                    notes: "Recorded via Sale Edit"
                                });
                            }
                            saleEntry.payment_history = prevHistory;
                            const updatedRecord = Object.assign({}, prev, saleEntry);
                            saleList[existingIdx] = updatedRecord;
                            localStorage.setItem('sale_data', JSON.stringify(saleList));

                            if ((window.ErpApi || window.SaharaAPI) && prev.id && typeof (window.ErpApi || window.SaharaAPI).sales?.update === 'function') {
                                const _api = window.ErpApi || window.SaharaAPI;
                                const staffList = JSON.parse(localStorage.getItem('staff_data') || '[]');
                                const spDb = staffList.find(st => String(st.staff_id) === String(updatedRecord.salesperson_id) || String(st.id) === String(updatedRecord.salesperson_id));
                                _api.sales.update(prev.id, {
                                    sale_date: updatedRecord.sale_date,
                                    salesperson_id: spDb?.id || null,
                                    sold_price: updatedRecord.sale_price,
                                    taxable_amount: updatedRecord.taxable_amount,
                                    vat_amount: updatedRecord.vat_amount,
                                    ownership_transfer_fee: updatedRecord.ownership_transfer_fee,
                                    total_amount: updatedRecord.total_amount,
                                    advance_received: updatedRecord.advance_received,
                                    balance_due: updatedRecord.balance_due,
                                    has_trade_in: Boolean(updatedRecord.has_trade_in),
                                    trade_in_vehicle_details: updatedRecord.trade_in_vehicle_details || null,
                                    trade_in_plate: updatedRecord.trade_in_plate || null,
                                    trade_in_vin: updatedRecord.trade_in_vin || null,
                                    trade_in_mileage: updatedRecord.trade_in_mileage || null,
                                    trade_in_condition: updatedRecord.trade_in_condition || null,
                                    trade_in_allowance: updatedRecord.trade_in_allowance || 0,
                                    finance_bank: updatedRecord.finance_bank || null,
                                    finance_status: updatedRecord.finance_status || null,
                                    finance_approval_ref: updatedRecord.finance_approval_ref || null,
                                    finance_down_payment: updatedRecord.finance_down_payment || 0,
                                    finance_tenure_months: updatedRecord.finance_tenure_months || null,
                                    finance_monthly_emi: updatedRecord.finance_monthly_emi || 0,
                                    payment_method: updatedRecord.payment_mode,
                                    payment_status: updatedRecord.payment_status || (updatedRecord.status === 'completed' ? 'Full Payment' : 'Pending Balance'),
                                    receipt_type: updatedRecord.receipt_type || 'Standard Tax Invoice',
                                    status: updatedRecord.status || 'completed',
                                    delivery_status: updatedRecord.delivery_status || 'Pending',
                                    delivery_date: updatedRecord.delivery_date || null,
                                    delivery_incharge: updatedRecord.delivery_incharge || null,
                                    insurance_company: updatedRecord.insurance_company || null,
                                    policy_number: updatedRecord.policy_number || null,
                                    policy_expiry_date: updatedRecord.policy_expiry_date || null,
                                    checklist: updatedRecord.checklist || {},
                                    payment_history: updatedRecord.payment_history || [],
                                    remarks: updatedRecord.remarks || ''
                                }).catch(e => console.warn('[SaleForm] Backend update failed:', e.message));
                            }

                            if (window.SaharaERP && typeof SaharaERP.upsertAutoNotifications === 'function') {
                                SaharaERP.upsertAutoNotifications();
                            }

                            Swal.fire({
                                icon: 'success',
                                title: 'Sale Record Updated Successfully!',
                                text: `Invoice #${updatedRecord.invoice_number} has been updated.`,
                                timer: 1400,
                                showConfirmButton: false
                            }).then(() => {
                                window.location.href = 'tables/sale-tables.html';
                            });
                            return;
                        }
                    }

                    const savedSale = SaharaERP.createVehicleSale(saleEntry);

                    // ── Async backend sync ───────────────────────────────────
                    if (window.SaharaAPI || window.ErpApi) {
                        const _api = window.SaharaAPI || window.ErpApi;
                        const vehList  = JSON.parse(localStorage.getItem('vehicle_data'))  || [];
                        const custList = JSON.parse(localStorage.getItem('customer_data')) || [];
                        const staffList = JSON.parse(localStorage.getItem('staff_data')) || [];
                        const veh  = vehList.find(v  => v.stock_no  === saleEntry.vehicle_stock_no || v.vehicle_id === saleEntry.vehicle_stock_no);
                        const cust = custList.find(c => c.name      === saleEntry.customer_name   || c.customer_id === saleEntry.customer_id);
                        const spDb = staffList.find(st => String(st.staff_id) === String(saleEntry.salesperson_id) || String(st.id) === String(saleEntry.salesperson_id));
                        if (veh && veh.id) {
                            _api.sales.create({
                                vehicle_id:             veh.id,
                                customer_id:            cust?.id || null,
                                customer_name:          saleEntry.customer_name,
                                customer_cpr:           saleEntry.customer_cpr,
                                customer_phone:         saleEntry.customer_phone,
                                customer_nationality:   saleEntry.customer_nationality || 'Bahraini',
                                salesperson_id:         spDb?.id || saleEntry.salesperson_db_id || null,
                                sale_date:              saleEntry.sale_date,
                                sold_price:             saleEntry.sale_price,
                                taxable_amount:         saleEntry.taxable_amount,
                                payment_method:         saleEntry.payment_mode || 'Bank Transfer',
                                advance_received:       saleEntry.advance_received || 0,
                                ownership_transfer_fee: saleEntry.ownership_transfer_fee || 0,
                                has_trade_in:           Boolean(saleEntry.has_trade_in),
                                trade_in_vehicle_details: saleEntry.trade_in_vehicle_details || null,
                                trade_in_plate:         saleEntry.trade_in_plate || null,
                                trade_in_vin:           saleEntry.trade_in_vin || null,
                                trade_in_mileage:       saleEntry.trade_in_mileage || null,
                                trade_in_condition:     saleEntry.trade_in_condition || null,
                                trade_in_allowance:     saleEntry.trade_in_allowance || 0,
                                trade_in_add_to_stock:  Boolean(saleEntry.trade_in_add_to_stock),
                                finance_bank:           saleEntry.finance_bank || null,
                                finance_status:         saleEntry.finance_status || null,
                                finance_approval_ref:   saleEntry.finance_approval_ref || null,
                                finance_down_payment:   saleEntry.finance_down_payment || 0,
                                finance_tenure_months:  saleEntry.finance_tenure_months || null,
                                finance_monthly_emi:    saleEntry.finance_monthly_emi || 0,
                                receipt_type:           saleEntry.receipt_type || 'Standard Tax Invoice',
                                status:                 saleEntry.status || 'completed',
                                delivery_status:        saleEntry.delivery_status || 'Pending',
                                delivery_date:          saleEntry.delivery_date || null,
                                delivery_incharge:      saleEntry.delivery_incharge || null,
                                insurance_company:      saleEntry.insurance_company || null,
                                policy_number:          saleEntry.policy_number || null,
                                policy_expiry_date:     saleEntry.policy_expiry_date || null,
                                checklist:              saleEntry.checklist || {},
                                payment_history:        saleEntry.payment_history || [],
                                remarks:                saleEntry.remarks || '',
                                notes:                  saleEntry.remarks || saleEntry.notes || ''
                            }).then(() => {
                                if (window.ErpApi && typeof window.ErpApi.invalidateCache === 'function') {
                                    window.ErpApi.invalidateCache('sales');
                                }
                            }).catch(e => console.warn('[SaleForm] Backend sync failed:', e.message));
                        }
                    }

                    Swal.fire({
                        icon: 'success',
                        title: 'Sale Record Created Successfully!',
                        text: `Invoice #${savedSale.invoice_number} has been recorded in all ledgers.`,
                        timer: 1400,
                        showConfirmButton: false
                    }).then(() => {
                        window.location.href = 'tables/sale-tables.html?new=' + encodeURIComponent(savedSale.sale_id || '');
                    });
                } catch (err) {
                    Swal.fire({ icon: 'error', title: 'Save Failed', text: err.message || 'Could not save the sale record. Please try again.' });
                }
            });
    }

    // Attach to global window scope
    window.generateSaleId = generateSaleId;
    window.generateInvoiceNumber = generateInvoiceNumber;
    window.initEditSaleMode = initEditSaleMode;
    window.collectSaleEntry = collectSaleEntry;
    window.validateSaleEntry = validateSaleEntry;
    window.buildPreview = buildPreview;
    window.getSaleFormData = getSaleFormData;
    window.renderDocumentHtml = renderDocumentHtml;
    window.generateSaleDocument = generateSaleDocument;
    window.shareSaleDocument = shareSaleDocument;
    window.initSaleFormListeners = initSaleFormListeners;

})(window, document);
