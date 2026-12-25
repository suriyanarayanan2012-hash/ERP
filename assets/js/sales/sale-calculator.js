/**
 * Sahara Motors ERP - Sale VAT & Financial Calculation Engine
 * Implements Bahrain NBR 10% VAT on Profit Margin Mechanism & Dual Accounting Scenarios.
 */
(function (window, document) {
    'use strict';

        function isParkScenarioSelected() {
            const el = document.getElementById('typeParkAndSale');
            return el ? el.checked : false;
        }

        function updateScenarioUI() {
            const cardPark = document.getElementById('cardParkAndSale');
            const cardOwn = document.getElementById('cardOwnSale');
            const radioPark = document.getElementById('typeParkAndSale');
            const parkFields = document.querySelectorAll('.park-and-sale-fields');
            const ownFields = document.querySelectorAll('.own-vehicle-fields');
            const sourcingTitle = document.getElementById('sourcingTitle');
            const sec4OwnerLabel = document.getElementById('sec4ForOwnerLabel');
            const sec4OwnerHint = document.getElementById('sec4ForOwnerHint');
            const sec4Owner = document.getElementById('agreedOwnerSec4');
            const sec2Owner = document.getElementById('agreedOwnerAmount');
            const sec2Purchase = document.getElementById('purchasePrice');

            const isPark = radioPark ? radioPark.checked : isParkScenarioSelected();

            if (cardPark && cardOwn) {
                cardPark.classList.toggle('is-selected', isPark);
                cardOwn.classList.toggle('is-selected', !isPark);
            }

            if (isPark) {
                parkFields.forEach(el => el.classList.remove('d-none'));
                ownFields.forEach(el => el.classList.add('d-none'));
                if (sourcingTitle) sourcingTitle.innerHTML = '<i class="fas fa-search me-2"></i>2. Selection Lookups & Vehicle Consignor Information';
                if (sec4OwnerLabel) sec4OwnerLabel.innerHTML = '<i class="fas fa-hand-holding-usd me-1"></i>For Owner (Reserve) (BHD) <span class="text-danger">*</span>';
                if (sec4OwnerHint) sec4OwnerHint.textContent = 'Net reserve payout owed to vehicle owner.';
                if (sec4Owner && sec2Owner) sec4Owner.value = sec2Owner.value || '0.000';
            } else {
                parkFields.forEach(el => el.classList.add('d-none'));
                ownFields.forEach(el => el.classList.add('d-none'));
                if (sourcingTitle) sourcingTitle.innerHTML = '<i class="fas fa-search me-2"></i>2. Selection Lookups &amp; Customer Information';
                if (sec4OwnerLabel) sec4OwnerLabel.innerHTML = '<i class="fas fa-warehouse me-1"></i>Company Purchase Cost (BHD) <span class="text-danger">*</span>';
                if (sec4OwnerHint) sec4OwnerHint.textContent = 'Acquisition cost recorded in company purchase ledger.';
                if (sec4Owner && sec2Purchase) sec4Owner.value = sec2Purchase.value || '0.000';
            }

            // Filter vehicles in Step 2 strictly based on Step 1 selection
            if (typeof window.applyVehicleFilter === 'function') {
                window.applyVehicleFilter();
            }

            // If currently selected vehicle does not match the newly selected scenario, clear it
            const curStock = document.getElementById('vehicleStockNo')?.value;
            const vehCache = window.allVehiclesCache || [];
            if (curStock && vehCache.length) {
                const matchedVeh = vehCache.find(v => (v.stock_no || v.vehicle_id) === curStock);
                if (matchedVeh) {
                    const vehIsPark = (
                        (matchedVeh.ownership_type && matchedVeh.ownership_type.toLowerCase() === 'park_and_sale') ||
                        (matchedVeh.purchase_source && matchedVeh.purchase_source.toLowerCase() === 'park_and_sale') ||
                        (matchedVeh.status && matchedVeh.status.toLowerCase() === 'park_and_sell') ||
                        Boolean(matchedVeh.consignor_name || matchedVeh.seller_name)
                    );
                    if (vehIsPark !== isPark && typeof window.clearSelectedVehicle === 'function') {
                        window.clearSelectedVehicle();
                    }
                }
            } else if (!curStock && typeof window.updateVehicleDropdownPlaceholder === 'function') {
                window.updateVehicleDropdownPlaceholder();
            }

            if (typeof window.calculateTotals === 'function') {
                window.calculateTotals();
            }
        }
        window.updateScenarioUI = updateScenarioUI;

        function initScenarioAndCalculatorBindings() {
            const cardPark = document.getElementById('cardParkAndSale');
            const cardOwn = document.getElementById('cardOwnSale');
            const radioPark = document.getElementById('typeParkAndSale');
            const radioOwn = document.getElementById('typeOwnSale');
            const sec4Owner = document.getElementById('agreedOwnerSec4');
            const sec2Owner = document.getElementById('agreedOwnerAmount');
            const sec2Purchase = document.getElementById('purchasePrice');

            if (sec4Owner && !sec4Owner._bound) {
                sec4Owner._bound = true;
                sec4Owner.addEventListener('input', function() {
                    const isPark = radioPark ? radioPark.checked : true;
                    if (isPark && sec2Owner) sec2Owner.value = this.value;
                    else if (!isPark && sec2Purchase) sec2Purchase.value = this.value;
                    if (typeof window.calculateTotals === 'function') window.calculateTotals();
                });
            }
            if (sec2Owner && !sec2Owner._bound) {
                sec2Owner._bound = true;
                sec2Owner.addEventListener('input', function() {
                    if (radioPark && radioPark.checked && sec4Owner) sec4Owner.value = this.value;
                    if (typeof window.calculateTotals === 'function') window.calculateTotals();
                });
            }
            if (sec2Purchase && !sec2Purchase._bound) {
                sec2Purchase._bound = true;
                sec2Purchase.addEventListener('input', function() {
                    if (radioPark && !radioPark.checked && sec4Owner) sec4Owner.value = this.value;
                    if (typeof window.calculateTotals === 'function') window.calculateTotals();
                });
            }

            if (cardPark && radioPark && !cardPark._calcBound) {
                cardPark._calcBound = true;
                cardPark.addEventListener('click', function() { radioPark.checked = true; updateScenarioUI(); });
            }
            if (cardOwn && radioOwn && !cardOwn._calcBound) {
                cardOwn._calcBound = true;
                cardOwn.addEventListener('click', function() { radioOwn.checked = true; updateScenarioUI(); });
            }
            if (radioPark && !radioPark._calcBound) {
                radioPark._calcBound = true;
                radioPark.addEventListener('change', updateScenarioUI);
            }
            if (radioOwn && !radioOwn._calcBound) {
                radioOwn._calcBound = true;
                radioOwn.addEventListener('change', updateScenarioUI);
            }

            updateScenarioUI();
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initScenarioAndCalculatorBindings);
        } else {
            initScenarioAndCalculatorBindings();
        }

        // Quick Fill Excel Row 1: Toyota Corolla 2020 (Sarath / Shine)
        window.loadToyotaCorollaExcelSample = function() {
            const radioPark = document.getElementById('typeParkAndSale');
            const sec4Owner = document.getElementById('agreedOwnerSec4');
            if (radioPark) radioPark.checked = true;
            updateScenarioUI();

                document.getElementById('saleDate').value = '2026-10-25';
                document.getElementById('ownerName').value = 'Sarath';
                document.getElementById('ownerCpr').value = '880123456';
                document.getElementById('ownerPhone').value = '+973 3911 2233';
                document.getElementById('agreedOwnerAmount').value = '6500.000';
                if (sec4Owner) sec4Owner.value = '6500.000';

                document.getElementById('vehicleStockNo').value = 'STK-2020-001';
                document.getElementById('vehicleDetails').value = 'Toyota Corolla 2020';
                document.getElementById('vehicleRegNo').value = '123456';
                document.getElementById('chassisNo').value = 'JTDBR32E200123456';

                document.getElementById('customerName').value = 'Shine';
                document.getElementById('customerCpr').value = '920654321';
                document.getElementById('customerPhone').value = '+973 3844 5566';

                document.getElementById('salePrice').value = '7000.000';
                document.getElementById('taxableAmount').value = '150.000';
                document.getElementById('ownershipTransferFee').value = '35.000';
                document.getElementById('vehicleExpenses').value = '31.000';
                document.getElementById('advanceReceived').value = '7050.000';
                document.getElementById('paymentMode').value = 'Benefit';
                document.getElementById('receiptType').value = 'Full Payment';

                calculateTotals();

                if (window.notyf) {
                    window.notyf.success('Loaded Excel Row 1: Toyota Corolla 2020 (Sarath / Shine)!');
                }
            };

            // Quick Fill Excel Row 2: Nissan Altima 2021 (Pradeesh / Tayyib)
            window.loadNissanAltimaExcelSample = function() {
                radioPark.checked = true;
                updateScenarioUI();

                document.getElementById('saleDate').value = '2026-10-26';
                document.getElementById('ownerName').value = 'Pradeesh';
                document.getElementById('ownerCpr').value = '850789123';
                document.getElementById('ownerPhone').value = '+973 3922 3344';
                document.getElementById('agreedOwnerAmount').value = '6250.000';
                if (sec4Owner) sec4Owner.value = '6250.000';

                document.getElementById('vehicleStockNo').value = 'STK-2021-002';
                document.getElementById('vehicleDetails').value = 'Nissan Altima 2021';
                document.getElementById('vehicleRegNo').value = '123457';
                document.getElementById('chassisNo').value = '1N4BL4DV120123457';

                document.getElementById('customerName').value = 'Tayyib';
                document.getElementById('customerCpr').value = '900321456';
                document.getElementById('customerPhone').value = '+973 3655 7788';

                document.getElementById('salePrice').value = '6500.000';
                document.getElementById('taxableAmount').value = '100.000';
                document.getElementById('ownershipTransferFee').value = '35.000';
                document.getElementById('vehicleExpenses').value = '35.000';
                document.getElementById('advanceReceived').value = '6545.000';
                document.getElementById('paymentMode').value = 'Benefit';
                document.getElementById('receiptType').value = 'Full Payment';

                calculateTotals();

                if (window.notyf) {
                    window.notyf.success('Loaded Excel Row 2: Nissan Altima 2021 (Pradeesh / Tayyib)!');
                }
            };

            // Quick Fill Benchmark from 56247-13.docx
            window.loadNissanUrvanSample = function() {
                radioPark.checked = true;
                updateScenarioUI();
                const ownerNameEl = document.getElementById('ownerName');
                const ownerCprEl = document.getElementById('ownerCpr');
                const ownerPhoneEl = document.getElementById('ownerPhone');
                const agreedOwnerEl = document.getElementById('agreedOwnerAmount');
                const vehicleDetailsEl = document.getElementById('vehicleDetails');
                const vehicleRegNoEl = document.getElementById('vehicleRegNo');
                const chassisNoEl = document.getElementById('chassisNo');
                const customerNameEl = document.getElementById('customerName');
                const customerCprEl = document.getElementById('customerCpr');
                const customerPhoneEl = document.getElementById('customerPhone');
                const salePriceEl = document.getElementById('salePrice');
                const taxableAmountEl = document.getElementById('taxableAmount');
                const ownershipTransferFeeEl = document.getElementById('ownershipTransferFee');
                const vehicleExpensesEl = document.getElementById('vehicleExpenses');
                const advanceReceivedEl = document.getElementById('advanceReceived');
                const paymentModeEl = document.getElementById('paymentMode');
                const receiptTypeEl = document.getElementById('receiptType');

                if (ownerNameEl) ownerNameEl.value = 'Khalid Bu-Hasan';
                if (ownerCprEl) ownerCprEl.value = '780123456';
                if (ownerPhoneEl) ownerPhoneEl.value = '+973 3911 2233';
                if (agreedOwnerEl) agreedOwnerEl.value = '5700.000';
                if (sec4Owner) sec4Owner.value = '5700.000';
                if (vehicleDetailsEl) vehicleDetailsEl.value = 'Nissan Urvan 2022 (White)';
                if (vehicleRegNoEl) vehicleRegNoEl.value = '330092';
                if (chassisNoEl) chassisNoEl.value = 'JN1TD2E26Z00330092';
                if (customerNameEl) customerNameEl.value = 'Soft Touch Paper Products Factory';
                if (customerCprEl) customerCprEl.value = 'CR-12345678';
                if (customerPhoneEl) customerPhoneEl.value = '+973 1788 9900';
                if (salePriceEl) salePriceEl.value = '6100.000';
                if (taxableAmountEl) taxableAmountEl.value = '150.000';
                if (ownershipTransferFeeEl) ownershipTransferFeeEl.value = '37.000';
                if (vehicleExpensesEl) vehicleExpensesEl.value = '45.000';
                if (advanceReceivedEl) advanceReceivedEl.value = '152.000';
                if (paymentModeEl) paymentModeEl.value = 'Benefit';
                if (receiptTypeEl) receiptTypeEl.value = 'Advance';

                calculateTotals();

                if (window.notyf) {
                    window.notyf.success('Loaded benchmark: Nissan Urvan 2022 (Docx 56247-13)!');
                }
            };

            // Synchronize Advance Payment, Receipt Type, and Sale Status (Auto-Locked Default)

            function syncPaymentReceiptAndStatus(totalAmount, advance, balanceDue) {
                totalAmount = (totalAmount !== undefined && totalAmount !== null) ? Number(totalAmount) || 0 : (parseFloat(document.getElementById('totalAmount')?.value) || 0);
                advance = (advance !== undefined && advance !== null) ? Number(advance) || 0 : (parseFloat(document.getElementById('advanceReceived')?.value) || 0);
                balanceDue = (balanceDue !== undefined && balanceDue !== null) ? Number(balanceDue) || 0 : Math.max(0, totalAmount - advance);
                const receiptTypeEl = document.getElementById('receiptType');
                const receiptTypeHidden = document.getElementById('receiptTypeHidden');
                const statusEl = document.getElementById('status');
                const statusHidden = document.getElementById('statusHidden');
                const receiptBadgeEl = document.getElementById('receiptTypeBadge');
                const statusBadgeEl = document.getElementById('saleStatusBadge');
                const checkPaymentCleared = document.getElementById('checkPaymentCleared') || document.getElementById('chk_payment_cleared');

                if (!receiptTypeEl || !statusEl) return;

                if (totalAmount <= 0) {
                    receiptTypeEl.value = 'Advance';
                    if (receiptTypeHidden) receiptTypeHidden.value = 'Advance';
                    statusEl.value = 'pending';
                    if (statusHidden) statusHidden.value = 'pending';

                    if (receiptBadgeEl) {
                        receiptBadgeEl.className = 'badge bg-light text-muted border small';
                        receiptBadgeEl.innerHTML = '<i class="fas fa-lock me-1 text-secondary"></i>Default: Advance (Deposit)';
                    }
                    if (statusBadgeEl) {
                        statusBadgeEl.className = 'badge bg-light text-muted border small';
                        statusBadgeEl.innerHTML = '<i class="fas fa-clock me-1"></i>Default: Pending';
                    }
                    return;
                }

                const isFullyPaid = advance >= (totalAmount - 0.001);
                const hasPartialAdvance = advance > 0 && !isFullyPaid;

                if (isFullyPaid) {
                    // Full Settlement
                    receiptTypeEl.value = 'Full Payment';
                    if (receiptTypeHidden) receiptTypeHidden.value = 'Full Payment';
                    statusEl.value = 'completed';
                    if (statusHidden) statusHidden.value = 'completed';
                    if (checkPaymentCleared) checkPaymentCleared.checked = true;

                    if (receiptBadgeEl) {
                        receiptBadgeEl.className = 'badge bg-success-subtle text-success border border-success small';
                        receiptBadgeEl.innerHTML = '<i class="fas fa-check-circle me-1"></i>Full Payment (Settled)';
                    }
                    if (statusBadgeEl) {
                        statusBadgeEl.className = 'badge bg-success-subtle text-success border border-success small';
                        statusBadgeEl.innerHTML = '<i class="fas fa-check-double me-1"></i>Completed (Ready for Delivery)';
                    }
                } else if (hasPartialAdvance) {
                    // Partial / Booking Advance
                    receiptTypeEl.value = 'Advance';
                    if (receiptTypeHidden) receiptTypeHidden.value = 'Advance';
                    statusEl.value = 'pending';
                    if (statusHidden) statusHidden.value = 'pending';
                    if (checkPaymentCleared) checkPaymentCleared.checked = false;

                    if (receiptBadgeEl) {
                        receiptBadgeEl.className = 'badge bg-primary-subtle text-primary border border-primary small';
                        receiptBadgeEl.innerHTML = `<i class="fas fa-file-invoice-dollar me-1"></i>Advance Deposit (${advance.toFixed(3)} BHD)`;
                    }
                    if (statusBadgeEl) {
                        statusBadgeEl.className = 'badge bg-warning-subtle text-warning-emphasis border border-warning small';
                        statusBadgeEl.innerHTML = `<i class="fas fa-hourglass-half me-1"></i>Pending Balance (${balanceDue.toFixed(3)} BHD)`;
                    }
                } else {
                    // Zero Advance / Unpaid
                    receiptTypeEl.value = 'Advance';
                    if (receiptTypeHidden) receiptTypeHidden.value = 'Advance';
                    statusEl.value = 'pending';
                    if (statusHidden) statusHidden.value = 'pending';
                    if (checkPaymentCleared) checkPaymentCleared.checked = false;

                    if (receiptBadgeEl) {
                        receiptBadgeEl.className = 'badge bg-danger-subtle text-danger border border-danger small';
                        receiptBadgeEl.innerHTML = '<i class="fas fa-exclamation-circle me-1"></i>Payment Required (0.000 BHD)';
                    }
                    if (statusBadgeEl) {
                        statusBadgeEl.className = 'badge bg-danger-subtle text-danger border border-danger small';
                        statusBadgeEl.innerHTML = `<i class="fas fa-hand-holding-usd me-1"></i>Unpaid / Full Balance (${balanceDue.toFixed(3)} BHD)`;
                    }
                }
            }

            // Auto-calculate total amount and profit with live Dual-Accounting Preview

            function syncFinanceAndTradeInUI(totalAmount) {
                const hasTradeInEl = document.getElementById('hasTradeIn');
                const tradeBox = document.getElementById('tradeInDetailsBox');
                const isTradeIn = Boolean(hasTradeInEl && hasTradeInEl.checked);
                if (tradeBox) tradeBox.style.display = isTradeIn ? '' : 'none';
                const tradeAllowance = isTradeIn ? (parseFloat(document.getElementById('tradeInAllowance')?.value) || 0) : 0;
                const netPayable = Math.max(0, +(totalAmount - tradeAllowance).toFixed(3));
                const netPayDisplay = document.getElementById('netPayableAfterTradeIn');
                if (netPayDisplay) netPayDisplay.value = netPayable.toFixed(3) + ' BHD';
                const badgeEl = document.getElementById('tradeInSummaryBadge');
                if (badgeEl) {
                    badgeEl.textContent = isTradeIn
                        ? `Trade-In Applied: -BHD ${tradeAllowance.toFixed(3)} • Net Payable: BHD ${netPayable.toFixed(3)}`
                        : 'Enable if buyer is trading in an existing car toward this purchase';
                }

                // Auto Finance / EMI Panel visibility & calculation
                const payMode = document.getElementById('paymentMode')?.value || '';
                const finPanel = document.getElementById('autoFinancePanel');
                const isLoan = payMode.toLowerCase() === 'loan';
                if (finPanel) finPanel.style.display = isLoan ? '' : 'none';
                if (isLoan) {
                    const downPay = parseFloat(document.getElementById('financeDownPayment')?.value) || 0;
                    const tenure = Math.max(1, parseInt(document.getElementById('financeTenureMonths')?.value || '60', 10));
                    const ratePa = Math.max(0, parseFloat(document.getElementById('financeRatePercent')?.value) || 0);
                    const principal = Math.max(0, +(netPayable - downPay).toFixed(3));
                    const totalInterest = principal * (ratePa / 100) * (tenure / 12);
                    const emi = tenure > 0 ? +((principal + totalInterest) / tenure).toFixed(3) : 0;
                    const prinEl = document.getElementById('financePrincipalDisplay');
                    const emiEl = document.getElementById('financeMonthlyEmi');
                    if (prinEl) prinEl.value = principal.toFixed(3) + ' BHD';
                    if (emiEl) emiEl.value = emi.toFixed(3);
                }
                return { isTradeIn, tradeAllowance, netPayable };
            }

            function calculateTotals(manualTaxableEdit) {
                const isParkAndSale = isParkScenarioSelected();
                const soldPriceEl = document.getElementById('salePrice');
                const taxableEl = document.getElementById('taxableAmount');
                const soldPrice = parseFloat(soldPriceEl?.value) || 0;
                const transferFee = parseFloat(document.getElementById('ownershipTransferFee')?.value) || 0;
                const expenses = parseFloat(document.getElementById('vehicleExpenses')?.value) || 0;
                const agreedOwner = parseFloat(document.getElementById('agreedOwnerAmount')?.value) || 0;
                const purchasePrice = parseFloat(document.getElementById('purchasePrice')?.value) || 0;
                const advance = parseFloat(document.getElementById('advanceReceived')?.value) || 0;

                const ourCost = isParkAndSale ? agreedOwner : purchasePrice;

                if (manualTaxableEdit === true && taxableEl) {
                    taxableEl.dataset.manualOverride = '1';
                } else if (taxableEl && !taxableEl.dataset.manualOverride) {
                    const grossMargin = soldPrice > 0 ? Math.max(0, soldPrice - ourCost) : 0;
                    const autoTaxable = grossMargin > 0 ? +(grossMargin / 1.10).toFixed(3) : 0;
                    taxableEl.value = autoTaxable.toFixed(3);
                }

                const taxableAmount = soldPrice > 0 ? (parseFloat(taxableEl?.value) || 0) : 0;
                const vatAmount = +(taxableAmount * 0.10).toFixed(3); // 10% on taxable margin
                // Matches 56247-13 (1).docx: Total Amount Include VAT = Sold Amount + VAT + Transfer Fee
                const totalAmount = soldPrice > 0 ? +(soldPrice + vatAmount + transferFee).toFixed(3) : 0;
                const { tradeAllowance, netPayable } = syncFinanceAndTradeInUI(totalAmount);
                const balanceDue = Math.max(0, +(netPayable - advance).toFixed(3));

                document.getElementById('vatAmount').value = vatAmount.toFixed(3);
                document.getElementById('totalAmount').value = totalAmount.toFixed(3);
                document.getElementById('balanceDue').value = balanceDue.toFixed(3);

                // Live Sync: Advance Payment Received <-> Receipt Type <-> Sale Status
                syncPaymentReceiptAndStatus(netPayable, advance, balanceDue);

                // Our Account Preview
                const transferMargin = transferFee - expenses;
                const ourNetProfit = (soldPrice - ourCost) + transferMargin;
                const ourNetProfitInclVat = ourNetProfit + vatAmount;

                document.getElementById('previewOurSold').textContent = soldPrice.toFixed(3) + ' BHD';
                document.getElementById('previewOurCost').textContent = '-' + ourCost.toFixed(3) + ' BHD';
                document.getElementById('previewOurCostLabel').textContent = isParkAndSale ? 'Less Agreed for Owner:' : 'Less Company Purchase Cost:';
                document.getElementById('previewOurExpenses').textContent = '-' + expenses.toFixed(3) + ' BHD';
                const transferDiffEl = document.getElementById('previewOurTransferDiff');
                if (transferDiffEl) {
                    transferDiffEl.textContent = (transferMargin >= 0 ? '+' : '') + transferMargin.toFixed(3) + ' BHD';
                }
                const profitEl = document.getElementById('previewOurProfit');
                profitEl.textContent = (ourNetProfit >= 0 ? '+' : '') + ourNetProfit.toFixed(3) + ' BHD';
                profitEl.className = 'fw-bold fs-6 ' + (ourNetProfit >= 0 ? 'text-success' : 'text-danger');
                const profitInclEl = document.getElementById('previewOurProfitInclVat');
                if (profitInclEl) {
                    profitInclEl.textContent = (ourNetProfitInclVat >= 0 ? '+' : '') + ourNetProfitInclVat.toFixed(3) + ' BHD';
                }

                // Government VAT Preview
                const additionEx = isParkAndSale ? Math.max(0, soldPrice - agreedOwner - taxableAmount) : 0;
                const additionExRow = document.getElementById('previewGovAdditionExRow');
                if (additionExRow) additionExRow.style.display = isParkAndSale ? '' : 'none';
                document.getElementById('previewGovTaxable').textContent = taxableAmount.toFixed(3) + ' BHD';
                document.getElementById('previewGovVat').textContent = vatAmount.toFixed(3) + ' BHD';
                document.getElementById('previewGovAdditionEx').textContent = additionEx.toFixed(3) + ' BHD';
                document.getElementById('previewGovMargin').textContent = taxableAmount.toFixed(3) + ' BHD';

                return { soldPrice, taxableAmount, vatAmount, transferFee, totalAmount, tradeAllowance, netPayable, advance, balanceDue, ourNetProfit, additionEx };
            }

            // Add event listeners for auto-calculation
            ['salePrice', 'ownershipTransferFee', 'vehicleExpenses', 'agreedOwnerAmount', 'agreedOwnerSec4', 'purchasePrice', 'advanceReceived', 'tradeInAllowance', 'financeDownPayment', 'financeTenureMonths', 'financeRatePercent', 'paymentMode'].forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    el.addEventListener('input', () => calculateTotals(false));
                    el.addEventListener('change', () => calculateTotals(false));
                }
            });
            const hasTradeEl = document.getElementById('hasTradeIn');
            if (hasTradeEl) {
                hasTradeEl.addEventListener('change', () => calculateTotals(false));
            }
            const taxableInputEl = document.getElementById('taxableAmount');
            if (taxableInputEl) {
                taxableInputEl.addEventListener('input', () => calculateTotals(true));
                taxableInputEl.addEventListener('change', () => calculateTotals(true));
            }

            // Quick Button: Pay in Full
            const btnPayFull = document.getElementById('btnPayFull');
            if (btnPayFull) {
                btnPayFull.addEventListener('click', function() {
                    const totalAmount = parseFloat(document.getElementById('totalAmount').value) || 0;
                    const hasTrade = document.getElementById('hasTradeIn')?.checked;
                    const tradeVal = hasTrade ? (parseFloat(document.getElementById('tradeInAllowance')?.value) || 0) : 0;
                    const netDue = Math.max(0, +(totalAmount - tradeVal).toFixed(3));
                    const advanceEl = document.getElementById('advanceReceived');
                    if (totalAmount > 0) {
                        if (advanceEl) advanceEl.value = netDue.toFixed(3);
                        calculateTotals();
                        if (window.notyf) window.notyf.success('Full payment auto-settled: ' + netDue.toFixed(3) + ' BHD');
                    } else {
                        if (window.notyf) window.notyf.warning('Please enter vehicle selling price first.');
                    }
                });
            }

            // Export immediately so downstream scripts (sale-lookup-engine.js) can safely reference them
            window.isParkScenarioSelected = isParkScenarioSelected;
            window.updateScenarioUI = updateScenarioUI;
            window.syncPaymentReceiptAndStatus = syncPaymentReceiptAndStatus;
            window.calculateTotals = calculateTotals;

            // Searchable Vehicle Dropdown Listeners
            const vehicleSearchInput = document.getElementById('vehicleSearchInput');
            if (vehicleSearchInput) {
                vehicleSearchInput.addEventListener('click', (e) => e.stopPropagation());
                vehicleSearchInput.addEventListener('input', function () {
                    if (typeof window.applyVehicleFilter === 'function') window.applyVehicleFilter();
                });
            }

            const manualTrigger = document.getElementById('manualEntryTrigger');
            if (manualTrigger) {
                manualTrigger.addEventListener('click', function() {
                    const searchVal = (document.getElementById('vehicleSearchInput')?.value || '').trim();
                    const stockNo = searchVal || 'MANUAL-' + Date.now();
                    const manualVehicle = { stock_no: stockNo, make: '', model: '', variant: '', year: '', purchase_price: 0, vat_amount: 0, selling_price: 0 };
                    if (typeof window.selectVehicle === 'function') window.selectVehicle(manualVehicle);
                });
            }

            const customerRecSelect = document.getElementById('customerRecordSelect');
            if (customerRecSelect) {
                customerRecSelect.addEventListener('change', function (e) {
                    if (typeof window.handleCustomerSelection === 'function') window.handleCustomerSelection(e);
                });
            }

            // Auto-check and link insurance on vehicle specification blur / change
            ['vehicleStockNo', 'vehicleRegNo', 'chassisNo'].forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    el.addEventListener('blur', () => {
                        if (typeof window.autoLinkInsuranceToSale === 'function') window.autoLinkInsuranceToSale();
                    });
                    el.addEventListener('change', () => {
                        if (typeof window.autoLinkInsuranceToSale === 'function') window.autoLinkInsuranceToSale();
                    });
                }
            });

            // Form submit — blocked; "Next" button handles the 2-step flow

})(window, document);
