/**
 * Sahara Motors ERP - Vehicle, Customer & Insurance Lookup Engine
 * Manages live stock lookups, customer auto-population, and insurance policy sync.
 */
var allVehiclesCache = [];
window.allVehiclesCache = allVehiclesCache;

(function (window, document) {
    'use strict';

        function getSoldVehicleKeys() {
            const sales = JSON.parse(localStorage.getItem('sale_data') || '[]') || [];
            const keys = new Set();
            sales.forEach(s => {
                [s.vehicle_stock_no, s.vehicle_id, s.chassis_no, s.vin, s.vehicle_reg_no, s.plate_number].forEach(val => {
                    const k = String(val || '').trim().toLowerCase();
                    if (k) keys.add(k);
                });
            });
            return keys;
        }

        function isVehicleAvailableForSale(v, soldKeys) {
            if (!v) return false;
            const st = String(v.status || '').trim().toLowerCase();
            const sst = String(v.stock_status || '').trim().toLowerCase();
            if (st === 'sold' || st === 'returned' || sst === 'sold') return false;
            const keys = soldKeys || getSoldVehicleKeys();
            const candidates = [v.stock_no, v.vehicle_id, v.chassis_no, v.vin, v.plate_number, v.plate_no, v.registration_no];
            return !candidates.some(val => {
                const k = String(val || '').trim().toLowerCase();
                return k && keys.has(k);
            });
        }

        function updateVehicleDropdownPlaceholder() {
            const label = document.getElementById('selectedVehicleLabel');
            if (!label) return;
            const isPark = (typeof window.isParkScenarioSelected === 'function')
                ? window.isParkScenarioSelected()
                : (document.getElementById('typeParkAndSale')?.checked ?? true);
            const soldKeys = getSoldVehicleKeys();
            const count = allVehiclesCache.filter(v => {
                if (!isVehicleAvailableForSale(v, soldKeys)) return false;
                const vIsPark = (
                    (v.ownership_type && v.ownership_type.toLowerCase() === 'park_and_sale') ||
                    (v.purchase_source && v.purchase_source.toLowerCase() === 'park_and_sale') ||
                    (v.status && v.status.toLowerCase() === 'park_and_sell') ||
                    Boolean(v.consignor_name || v.seller_name)
                );
                return isPark ? vIsPark : !vIsPark;
            }).length;
            label.textContent = isPark 
                ? `Choose consignment vehicle (${count} available)...` 
                : `Choose inventory vehicle (${count} available)...`;
            label.classList.add('text-muted');
        }


        function clearSelectedVehicle() {
            ['vehicleStockNo', 'vehicleDetails', 'vehicleRegNo', 'chassisNo', 'salePrice'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            const sec2Owner = document.getElementById('agreedOwnerAmount');
            const sec2Purchase = document.getElementById('purchasePrice');
            const sec4Owner = document.getElementById('agreedOwnerSec4');
            if (sec2Owner) sec2Owner.value = '0.000';
            if (sec2Purchase) sec2Purchase.value = '0.000';
            if (sec4Owner) sec4Owner.value = '0.000';
            updateVehicleDropdownPlaceholder();
        }

            function getAvailableStaffList() {
                return JSON.parse(localStorage.getItem('staff_data')) || [];
            }

            // Populate Salesperson options for auto-commission dispatch
            function populateSalespersonOptions() {
                const select = document.getElementById('salespersonSelect');
                if (!select) return;
                const staffList = getAvailableStaffList();
                const curVal = select.value;
                select.innerHTML = '<option value="">-- Select Salesperson --</option>';
                staffList.forEach(s => {
                    const st = String(s.status || 'Active').trim().toLowerCase();
                    if (st === 'terminated' || st === 'runaway' || st === 'inactive') return;
                    const opt = document.createElement('option');
                    opt.value = s.staff_id;
                    opt.textContent = `${s.name} (${s.staff_id} - ${s.role || 'Sales'})`;
                    select.appendChild(opt);
                });
                if (curVal) select.value = curVal;
            }

            // Populate Delivery Incharge options (Showing Sales and Delivery role persons)
            function populateDeliveryInchargeOptions() {
                const select = document.getElementById('deliveryIncharge');
                if (!select) return;
                const staffList = getAvailableStaffList();
                const curVal = select.value;
                select.innerHTML = '<option value="">-- Select Delivery Incharge --</option>';

                const deliveryGroup = document.createElement('optgroup');
                deliveryGroup.label = '🚚 Delivery & Logistics Staff';

                const salesGroup = document.createElement('optgroup');
                salesGroup.label = '👔 Sales & Showroom Staff';

                let hasDelivery = false;
                let hasSales = false;

                staffList.forEach(s => {
                    const st = String((s && s.status) || 'Active').trim().toLowerCase();
                    if (!s || st === 'terminated' || st === 'runaway' || st === 'inactive') return;
                    const staffName = s.name || s.full_name || 'Staff';
                    const role = s.role || 'Staff';
                    const roleLower = role.toLowerCase();
                    const staffCode = s.staff_id || s.staff_code || '';

                    // Match sales or delivery roles
                    const isDelivery = roleLower.includes('delivery') || 
                                       roleLower.includes('driver') || 
                                       roleLower.includes('logistics') || 
                                       roleLower.includes('dispatch') || 
                                       roleLower.includes('handover');

                    const isSales = roleLower.includes('sale') || 
                                    roleLower.includes('showroom') || 
                                    roleLower.includes('executive') || 
                                    roleLower.includes('consultant') || 
                                    roleLower.includes('advisor') || 
                                    roleLower.includes('manager') || 
                                    roleLower.includes('director') || 
                                    roleLower.includes('crm');

                    if (!isDelivery && !isSales) return;

                    const opt = document.createElement('option');
                    opt.value = staffName;
                    opt.dataset.staffId = staffCode;
                    opt.dataset.role = role;
                    opt.textContent = `${staffName} (${role}${staffCode ? ' - ' + staffCode : ''})`;

                    if (isDelivery) {
                        deliveryGroup.appendChild(opt);
                        hasDelivery = true;
                    } else {
                        salesGroup.appendChild(opt);
                        hasSales = true;
                    }
                });

                if (hasDelivery) select.appendChild(deliveryGroup);
                if (hasSales) select.appendChild(salesGroup);

                if (curVal) select.value = curVal;
            }

            populateSalespersonOptions();
            populateDeliveryInchargeOptions();

            // Re-populate when backend syncs
            window.addEventListener('sahara:data-synced', () => {
                populateSalespersonOptions();
                populateDeliveryInchargeOptions();
            });

            // Edit Sale Mode Initialization

        function applyVehicleFilter() {
            const isPark = (typeof window.isParkScenarioSelected === 'function')
                ? window.isParkScenarioSelected()
                : (document.getElementById('typeParkAndSale')?.checked ?? true);
            const query = (document.getElementById('vehicleSearchInput')?.value || '').toLowerCase().trim();

            const soldKeys = getSoldVehicleKeys();
            const filtered = allVehiclesCache.filter(v => {
                if (!isVehicleAvailableForSale(v, soldKeys)) return false;
                const vIsPark = (
                    (v.ownership_type && v.ownership_type.toLowerCase() === 'park_and_sale') ||
                    (v.purchase_source && v.purchase_source.toLowerCase() === 'park_and_sale') ||
                    (v.status && v.status.toLowerCase() === 'park_and_sell') ||
                    Boolean(v.consignor_name || v.seller_name)
                );

                // Strictly filter based on Step 1 selection:
                if (isPark && !vIsPark) return false;
                if (!isPark && vIsPark) return false;

                if (!query) return true;
                return (
                    (v.stock_no || '').toLowerCase().includes(query) ||
                    (v.vehicle_id || '').toLowerCase().includes(query) ||
                    (v.plate_number || v.plate_no || v.registration_no || '').toLowerCase().includes(query) ||
                    (v.make || '').toLowerCase().includes(query) ||
                    (v.model || '').toLowerCase().includes(query) ||
                    (v.variant || '').toLowerCase().includes(query) ||
                    (v.consignor_name || '').toLowerCase().includes(query)
                );
            });

            renderVehicleDropdown(filtered);
        }

        function loadVehicleRecordOptions() {
            const allVehicles = JSON.parse(localStorage.getItem('vehicle_data')) || [];
            allVehiclesCache = allVehicles;
            applyVehicleFilter();
            updateVehicleDropdownPlaceholder();
            checkUrlPreselectedVehicle();
        }

        function checkUrlPreselectedVehicle() {
            const urlParams = new URLSearchParams(window.location.search);
            const targetVehicleId = urlParams.get('vehicle_id') || urlParams.get('stock_no') || urlParams.get('id');
            if (!targetVehicleId) return;

            const allVehicles = JSON.parse(localStorage.getItem('vehicle_data')) || [];
            let found = allVehicles.find(v => 
                (v.vehicle_id && v.vehicle_id.toLowerCase() === targetVehicleId.toLowerCase()) ||
                (v.stock_no && v.stock_no.toLowerCase() === targetVehicleId.toLowerCase()) ||
                (v.id && String(v.id) === String(targetVehicleId))
            );

            if (found) {
                setTimeout(() => selectVehicle(found), 150);
            } else if (window.SaharaAPI && typeof window.SaharaAPI.vehicles?.get === 'function') {
                window.SaharaAPI.vehicles.get(targetVehicleId).then(res => {
                    if (res && res.success && res.data) {
                        selectVehicle(res.data);
                    }
                }).catch(e => console.warn('Could not fetch vehicle for sale:', e));
            }
        }

        function renderVehicleDropdown(vehicles) {
            const list = document.getElementById('vehicleRecordList');
            if (!list) return;

            list.innerHTML = '';
            const isPark = isParkScenarioSelected();

            if (vehicles.length === 0) {
                list.innerHTML = `<li class="no-results px-3 py-3 text-muted small text-center"><i class="fas fa-search me-1"></i> No matching ${isPark ? 'consignment' : 'inventory'} vehicles found</li>`;
            } else {
                vehicles.forEach(vehicle => {
                    const stock = (vehicle.stock_no || vehicle.vehicle_id || '').trim();
                    const makeModel = `${(vehicle.make || '')} ${(vehicle.model || '')} ${(vehicle.variant || '')}`.trim();
                    const year = vehicle.year || '';
                    const status = vehicle.status || 'available';
                    const targetPrice = parseFloat(vehicle.target_selling_price || vehicle.selling_price || vehicle.price || 0);
                    const ownerReserve = parseFloat(vehicle.agreed_owner_reserve || vehicle.agreed_reserve || 0);
                    const purchaseCost = parseFloat(vehicle.purchase_price || 0);

                    const item = document.createElement('li');
                    item.className = 'dropdown-item cursor-pointer border-bottom py-2 px-3';
                    item.innerHTML = `
                        <div class="d-flex justify-content-between align-items-center">
                            <div>
                                <div class="stock-id fw-bold text-dark d-flex align-items-center">
                                    <span>${stock}</span>
                                </div>
                                <div class="details fw-semibold text-dark small mt-0.5">${makeModel} | ${year}</div>
                                <div class="text-muted" style="font-size: 11px;">
                                    ${isPark ? `<i class="fas fa-user me-1 text-primary"></i>Owner: <strong>${vehicle.consignor_name || vehicle.seller_name || 'Consignor'}</strong> &bull; Reserve: BHD ${ownerReserve.toFixed(3)}` : `<i class="fas fa-building me-1 text-primary"></i>Cost: BHD ${purchaseCost.toFixed(3)}`}
                                </div>
                            </div>
                            <div class="text-end">
                                <span class="fw-bold text-success d-block" style="font-size: 13px;">BHD ${targetPrice.toFixed(3)}</span>
                                <span class="badge rounded-pill bg-${status === 'available' || status === 'park_and_sell' ? 'success' : 'secondary'} text-white small" style="font-size: 10.5px;">${status}</span>
                            </div>
                        </div>
                    `;
                    item.addEventListener('click', (e) => {
                        e.preventDefault();
                        selectVehicle(vehicle);
                    });
                    list.appendChild(item);
                });
            }
        }

        function selectVehicle(vehicle) {
            if (!vehicle) return;
            window._selectedVehicle = vehicle;

            const isParkAndSale = (
                (vehicle.ownership_type && vehicle.ownership_type.toLowerCase() === 'park_and_sale') ||
                (vehicle.purchase_source && vehicle.purchase_source.toLowerCase() === 'park_and_sale') ||
                (vehicle.status && vehicle.status.toLowerCase() === 'park_and_sell') ||
                Boolean(vehicle.consignor_name || vehicle.seller_name)
            );

            // Populate Vehicle Specifications (Section 3)
            const vehicleStockNo = document.getElementById('vehicleStockNo');
            const vehicleDetails = document.getElementById('vehicleDetails');
            const vehicleRegNo = document.getElementById('vehicleRegNo');
            const chassisNo = document.getElementById('chassisNo');
            const purchasePrice = document.getElementById('purchasePrice');
            const salePrice = document.getElementById('salePrice');

            if (vehicleStockNo) vehicleStockNo.value = vehicle.stock_no || vehicle.vehicle_id || '';
            const makeModelStr = [vehicle.make, vehicle.model, vehicle.variant].filter(Boolean).join(' ');
            const yearStr = vehicle.year ? `(${vehicle.year})` : '';
            if (vehicleDetails) vehicleDetails.value = makeModelStr ? `${makeModelStr} ${yearStr}`.trim() : (vehicle.vehicle_details || '');
            if (vehicleRegNo) vehicleRegNo.value = vehicle.registration_no || vehicle.plate_number || vehicle.plate_no || vehicle.reg_no || '';
            if (chassisNo) chassisNo.value = vehicle.vin || vehicle.chassis_no || '';

            // Populate Sourcing Data (Section 2)
            const ownerName = document.getElementById('ownerName');
            const ownerCpr = document.getElementById('ownerCpr');
            const ownerPhone = document.getElementById('ownerPhone');
            const agreedOwnerAmount = document.getElementById('agreedOwnerAmount');
            const supplierName = document.getElementById('supplierName');
            const sec4Owner = document.getElementById('agreedOwnerSec4');

            if (isParkAndSale) {
                const oName = vehicle.consignor_name || vehicle.seller_name || (vehicle.consignment_details && vehicle.consignment_details.customer_id) || '';
                if (ownerName) ownerName.value = oName;
                if (ownerCpr) ownerCpr.value = vehicle.consignor_cpr || '';
                if (ownerPhone) ownerPhone.value = vehicle.consignor_phone || '';
                const reserve = parseFloat(vehicle.agreed_owner_reserve || vehicle.purchase_price || 0);
                if (agreedOwnerAmount) agreedOwnerAmount.value = reserve.toFixed(3);
                if (sec4Owner) sec4Owner.value = reserve.toFixed(3);
            } else {
                if (supplierName) supplierName.value = vehicle.supplier_name || vehicle.purchase_source || 'Sahara Motors Inventory Stock';
                const cost = parseFloat(vehicle.purchase_price || 0);
                if (purchasePrice) purchasePrice.value = cost.toFixed(3);
                if (sec4Owner) sec4Owner.value = cost.toFixed(3);
            }

            // Populate Target Selling Price
            const targetPrice = parseFloat(vehicle.target_selling_price || vehicle.selling_price || 0);
            if (salePrice && (!salePrice.value || parseFloat(salePrice.value) === 0 || targetPrice > 0)) {
                salePrice.value = targetPrice > 0 ? targetPrice.toFixed(3) : '';
            }

            // Update Dropdown Button Text
            const label = document.getElementById('selectedVehicleLabel');
            if (label) {
                label.innerHTML = `<strong>${vehicle.stock_no || vehicle.vehicle_id}</strong> &bull; ${vehicle.make || ''} ${vehicle.model || ''} (${vehicle.year || ''})`;
                label.classList.remove('text-muted');
            }

            // Clean up any residual banner
            const oldBanner = document.getElementById('autoDetectVehicleBanner');
            if (oldBanner) oldBanner.remove();

            // Recalculate totals
            calculateTotals();

            // Exclude Vehicle Owner / Consignor from Buyer dropdown when Park & Sale vehicle is selected
            if (typeof loadCustomerRecordOptions === 'function') {
                loadCustomerRecordOptions();
            }
            const curBuyerObj = {
                customer_id: document.getElementById('customerId')?.value || '',
                cpr: document.getElementById('customerCpr')?.value || '',
                phone: document.getElementById('customerPhone')?.value || '',
                name: document.getElementById('customerName')?.value || ''
            };
            if (isPark && isSameAsVehicleOwner(curBuyerObj, vehicle)) {
                const custSel = document.getElementById('customerRecordSelect');
                if (custSel) custSel.value = '';
                if (typeof handleCustomerSelection === 'function') handleCustomerSelection();
                if (window.notyf) {
                    window.notyf.warning('Vehicle owner excluded from Buyer selection — a customer cannot buy their own vehicle.');
                }
            }

            // Auto-populate Insurance & Delivery Documentation (Section 6)
            autoLinkInsuranceToSale(vehicle, window._selectedCustomer);

            // Hide dropdown
            const dropdownElement = document.getElementById('vehicleSelectBtn');
            if (dropdownElement && window.bootstrap && bootstrap.Dropdown) {
                const dropdown = bootstrap.Dropdown.getInstance(dropdownElement) || new bootstrap.Dropdown(dropdownElement);
                dropdown.hide();
            }
        }

        // Global Auto-Link Insurance to Sale
        window.autoLinkInsuranceToSale = function (vehicleOverride, customerOverride) {
            try {
                const insCompanySelect = document.getElementById('insuranceCompanySelect') || document.querySelector('select[name="insurance_company"]');
                const policyNumberInput = document.getElementById('policyNumberInput') || document.querySelector('input[name="policy_number"]');
                const policyExpiryInput = document.getElementById('policyExpiryDateInput') || document.querySelector('input[name="policy_expiry_date"]');

                if (!insCompanySelect || !policyNumberInput || !policyExpiryInput) return;

                // Screen values or overrides
                const vStock = (document.getElementById('vehicleStockNo')?.value || (vehicleOverride && (vehicleOverride.stock_no || vehicleOverride.vehicle_id)) || '').trim().toUpperCase();
                const vChassis = (document.getElementById('chassisNo')?.value || (vehicleOverride && (vehicleOverride.chassis_no || vehicleOverride.vin)) || '').trim().toUpperCase();
                const vReg = (document.getElementById('vehicleRegNo')?.value || (vehicleOverride && (vehicleOverride.plate_number || vehicleOverride.registration_no || vehicleOverride.plate_no || vehicleOverride.reg_no)) || '').trim().toUpperCase();
                const vDetails = (document.getElementById('vehicleDetails')?.value || (vehicleOverride && (vehicleOverride.vehicle_details || `${vehicleOverride.make || ''} ${vehicleOverride.model || ''}`)) || '').trim().toUpperCase();

                const custCpr = (document.getElementById('customerCpr')?.value || (customerOverride && (customerOverride.cpr || customerOverride.cpr_no || customerOverride.cpr_number)) || '').trim().toUpperCase();
                const custName = (document.getElementById('customerName')?.value || (customerOverride && (customerOverride.name || customerOverride.full_name)) || '').trim().toUpperCase();

                // Direct attributes on vehicle object if already recorded
                let insCo = (vehicleOverride && (vehicleOverride.insurance_provider || vehicleOverride.insurance_company || (vehicleOverride.insurance && vehicleOverride.insurance.provider))) || '';
                let polNum = (vehicleOverride && (vehicleOverride.policy_number || (vehicleOverride.insurance && vehicleOverride.insurance.policy_number))) || '';
                let polExp = (vehicleOverride && (vehicleOverride.insurance_expiry_date || (vehicleOverride.insurance && vehicleOverride.insurance.expiry_date))) || '';

                // Search master insurance_data registry
                const allInsurances = JSON.parse(localStorage.getItem('insurance_data')) || [];
                let foundPolicy = null;

                if (allInsurances.length > 0) {
                    // Match 1: Chassis / VIN match
                    if (vChassis) {
                        foundPolicy = allInsurances.find(ins => {
                            const iChassis = (ins.chassis_number || ins.vin || ins.chassis_no || '').trim().toUpperCase();
                            return iChassis && (iChassis === vChassis || iChassis.includes(vChassis) || vChassis.includes(iChassis));
                        });
                    }

                    // Match 2: Stock Number (e.g. STK-1009) or Plate Number
                    if (!foundPolicy && (vStock || vReg)) {
                        foundPolicy = allInsurances.find(ins => {
                            const iReg = (ins.reg_number || ins.plate_number || ins.plate_no || '').trim().toUpperCase();
                            const iId = (ins.insurance_id || '').trim().toUpperCase();
                            return (vStock && iReg && (vStock === iReg || vStock.includes(iReg) || iReg.includes(vStock))) ||
                                   (vReg && iReg && vReg === iReg) ||
                                   (vStock && iId && iId.includes(vStock));
                        });
                    }

                    // Match 3: Customer CPR + Make / Model
                    if (!foundPolicy && custCpr && vDetails) {
                        foundPolicy = allInsurances.find(ins => {
                            const iCpr = (ins.cpr_number || ins.cpr_no || '').trim().toUpperCase();
                            const iMake = (ins.make || '').trim().toUpperCase();
                            const iModel = (ins.model || '').trim().toUpperCase();
                            const cprMatches = iCpr && (iCpr === custCpr || custCpr.includes(iCpr));
                            const vehMatches = (iMake && vDetails.includes(iMake)) || (iModel && vDetails.includes(iModel));
                            return cprMatches && vehMatches;
                        });
                    }

                    // Match 4: Make & Model keyword match
                    if (!foundPolicy && vDetails) {
                        foundPolicy = allInsurances.find(ins => {
                            const iMake = (ins.make || '').trim().toUpperCase();
                            const iModel = (ins.model || '').trim().toUpperCase();
                            return iMake && iModel && vDetails.includes(iMake) && vDetails.includes(iModel);
                        });
                    }
                }

                if (foundPolicy) {
                    insCo = foundPolicy.insurance_co || foundPolicy.insurance_company || insCo;
                    polNum = foundPolicy.policy_number || foundPolicy.insurance_id || polNum;
                    polExp = foundPolicy.end_date || foundPolicy.expiry_date || polExp;
                }

                const setInsuranceLock = (locked) => {
                    if (locked) {
                        insCompanySelect.style.pointerEvents = 'none';
                        insCompanySelect.style.backgroundColor = '#f1f5f9';
                        insCompanySelect.style.color = '#0f172a';
                        insCompanySelect.tabIndex = -1;
                        insCompanySelect.setAttribute('aria-readonly', 'true');

                        policyNumberInput.readOnly = true;
                        policyNumberInput.style.backgroundColor = '#f1f5f9';

                        policyExpiryInput.readOnly = true;
                        policyExpiryInput.style.backgroundColor = '#f1f5f9';
                    } else {
                        insCompanySelect.style.pointerEvents = '';
                        insCompanySelect.style.backgroundColor = '';
                        insCompanySelect.style.color = '';
                        insCompanySelect.tabIndex = 0;
                        insCompanySelect.removeAttribute('aria-readonly');

                        policyNumberInput.readOnly = false;
                        policyNumberInput.style.backgroundColor = '';

                        policyExpiryInput.readOnly = false;
                        policyExpiryInput.style.backgroundColor = '';
                    }
                };

                if (insCo) {
                    let matched = false;
                    for (let opt of insCompanySelect.options) {
                        if (opt.value && (opt.value.toLowerCase() === insCo.toLowerCase() || insCo.toLowerCase().includes(opt.value.toLowerCase()) || opt.value.toLowerCase().includes(insCo.toLowerCase()))) {
                            insCompanySelect.value = opt.value;
                            matched = true;
                            break;
                        }
                    }
                    if (!matched) {
                        const opt = new Option(insCo, insCo, true, true);
                        insCompanySelect.add(opt);
                    }
                } else {
                    insCompanySelect.value = '';
                }

                policyNumberInput.value = polNum || '';
                policyExpiryInput.value = polExp ? String(polExp).split('T')[0] : '';

                const hasExistingInsurance = Boolean(foundPolicy || insCo || polNum);
                setInsuranceLock(hasExistingInsurance);

                if (hasExistingInsurance) {
                    const chkIns = document.getElementById('chk_insurance_issued');
                    if (chkIns) chkIns.checked = true;
                }

                if ((foundPolicy || insCo) && typeof Swal !== 'undefined' && Swal.mixin) {
                    const Toast = Swal.mixin({
                        toast: true,
                        position: 'top-end',
                        showConfirmButton: false,
                        timer: 2500,
                        timerProgressBar: true
                    });
                    Toast.fire({
                        icon: 'info',
                        title: `Insurance auto-linked: ${insCo || 'Active Policy'} (${polNum || 'Verified'})`
                    });
                }
            } catch (err) {
                console.warn('Auto-link insurance error:', err);
            }
        };


        function isSameAsVehicleOwner(customer, vehicle) {
            if (!customer || !vehicle) return false;
            const norm = v => String(v || '').trim().toLowerCase();
            const normNum = v => String(v || '').replace(/[\s\-+]/g, '').replace(/^973/, '').replace(/^00973/, '');

            const isPark = (vehicle.ownership_type === 'park_and_sale' || vehicle.purchase_source === 'park_and_sale' || vehicle.status === 'park_and_sell');
            if (!isPark && !vehicle.consignor_name && !vehicle.consignor_cpr) return false;

            const custId = norm(customer.customer_id || customer.customer_code || customer.id);
            const linkedId = norm(vehicle.linked_customer_id || vehicle.documents?.linked_customer_id);
            if (custId && linkedId && custId === linkedId) return true;

            const custCpr = norm(customer.cpr || customer.cpr_id || customer.cpr_no || customer.cr_number);
            const ownerCpr = norm(vehicle.consignor_cpr || document.getElementById('ownerCpr')?.value);
            if (custCpr && ownerCpr && custCpr === ownerCpr) return true;

            const custPhone = normNum(customer.phone || customer.contact_number);
            const ownerPhone = normNum(vehicle.consignor_phone || document.getElementById('ownerPhone')?.value);
            if (custPhone && ownerPhone && custPhone === ownerPhone) return true;

            const custName = norm(customer.name || customer.full_name);
            const ownerName = norm(vehicle.consignor_name || vehicle.seller_name || document.getElementById('ownerName')?.value);
            if (!custCpr && !ownerCpr && custName && ownerName && custName === ownerName) return true;

            return false;
        }

        function loadCustomerRecordOptions() {
            const allCustomers = JSON.parse(localStorage.getItem('customer_data')) || [];
            const activeVeh = window._selectedVehicle || null;
            const eligibleCustomers = (typeof isParkScenarioSelected === 'function' && isParkScenarioSelected() && activeVeh)
                ? allCustomers.filter(c => !isSameAsVehicleOwner(c, activeVeh))
                : allCustomers;

            const select = document.getElementById('customerRecordSelect');
            if (!select) return;
            const prevVal = select.value;
            select.innerHTML = '<option value="">Choose existing customer</option>';

            if (eligibleCustomers.length === 0) {
                const option = document.createElement('option');
                option.value = '';
                option.textContent = allCustomers.length > 0 ? 'No other customers available (owner excluded)' : 'No customers available';
                option.disabled = true;
                select.appendChild(option);
                return;
            }

            eligibleCustomers.forEach(function (customer) {
                const id = customer.customer_id || '';
                const label = `${id} - ${customer.name || ''} (${customer.cpr || customer.phone || 'Customer'})`.trim();
                const option = document.createElement('option');
                option.value = id;
                option.textContent = label;
                option.dataset.name = customer.name || '';
                option.dataset.phone = customer.phone || '';
                option.dataset.cpr = customer.cpr || customer.cpr_no || customer.cr_number || customer.cpr_id || '';
                option.dataset.nationality = customer.nationality || customer.country || 'Bahraini';
                select.appendChild(option);
            });
            if (prevVal && Array.from(select.options).some(o => o.value === prevVal)) {
                select.value = prevVal;
            }
        }

        function handleCustomerSelection() {
            const select = document.getElementById('customerRecordSelect');
            const selected = select.options[select.selectedIndex];
            const customerId = document.getElementById('customerId');
            const customerName = document.getElementById('customerName');
            const customerPhone = document.getElementById('customerPhone');
            const customerCpr = document.getElementById('customerCpr');
            const customerNat = document.getElementById('customerNationality');

            if (!selected || !selected.value) {
                if (customerId) customerId.value = '';
                if (customerName) customerName.value = '';
                if (customerPhone) customerPhone.value = '';
                if (customerCpr) customerCpr.value = '';
                if (customerNat) customerNat.value = 'Bahraini';
                window._selectedCustomer = null;
                return;
            }

            if (customerId) customerId.value = selected.value;
            if (customerName) customerName.value = selected.dataset.name || '';
            if (customerPhone) customerPhone.value = selected.dataset.phone || '';
            if (customerCpr) customerCpr.value = selected.dataset.cpr || '';
            if (customerNat) customerNat.value = selected.dataset.nationality || 'Bahraini';
            window._selectedCustomer = {
                id: selected.value,
                name: selected.dataset.name || '',
                phone: selected.dataset.phone || '',
                cpr: selected.dataset.cpr || '',
                nationality: selected.dataset.nationality || 'Bahraini'
            };

            // Auto-check and link insurance based on Customer + Vehicle
            if (typeof autoLinkInsuranceToSale === 'function') {
                autoLinkInsuranceToSale(window._selectedVehicle, window._selectedCustomer);
            }
        }


        function handleVehicleSelection(stock) {
            // This function is now manually triggered via selectVehicle
            const vehicleStockNo = document.getElementById('vehicleStockNo');
            const vehicleDetails = document.getElementById('vehicleDetails');
            const purchasePrice = document.getElementById('purchasePrice');
            const salePrice = document.getElementById('salePrice');
            const vatAmount = document.getElementById('vatAmount');

            if (!stock) {
                vehicleStockNo.value = '';
                vehicleDetails.value = '';
                purchasePrice.value = '0.00';
                salePrice.value = '';
                vatAmount.value = '0.00';
                calculateTotals();
                return;
            }

            // Search in cache or storage
            const vehicles = allVehiclesCache.length ? allVehiclesCache : (JSON.parse(localStorage.getItem('vehicle_data')) || []);
            const vehicle = vehicles.find(v => (v.stock_no || '').toLowerCase() === stock.toLowerCase());
            if (!vehicle) return;

            vehicleStockNo.value = vehicle.stock_no || '';
            vehicleDetails.value = `${vehicle.make || ''} ${vehicle.model || ''} ${vehicle.variant || ''} ${vehicle.year || ''}`.trim();
            purchasePrice.value = parseFloat(vehicle.purchase_price || 0).toFixed(2);
            vatAmount.value = parseFloat(vehicle.vat_amount || 0).toFixed(2);

            if (!salePrice.value || parseFloat(salePrice.value) === 0) {
                salePrice.value = vehicle.selling_price ? parseFloat(vehicle.selling_price).toFixed(2) : '';
            }

            calculateTotals();
        }

        function renderVehicleRecordSelect() {
            // Updated to reload searchable dropdown
            loadVehicleRecordOptions();
        }

    // Attach to global window scope
    window.updateVehicleDropdownPlaceholder = updateVehicleDropdownPlaceholder;
    window.clearSelectedVehicle = clearSelectedVehicle;
    window.getAvailableStaffList = getAvailableStaffList;
    window.populateSalespersonOptions = populateSalespersonOptions;
    window.populateDeliveryInchargeOptions = populateDeliveryInchargeOptions;
    window.applyVehicleFilter = applyVehicleFilter;
    window.loadVehicleRecordOptions = loadVehicleRecordOptions;
    window.checkUrlPreselectedVehicle = checkUrlPreselectedVehicle;
    window.renderVehicleDropdown = renderVehicleDropdown;
    window.selectVehicle = selectVehicle;
    window.loadCustomerRecordOptions = loadCustomerRecordOptions;
    window.handleCustomerSelection = handleCustomerSelection;
    window.handleVehicleSelection = handleVehicleSelection;
    window.renderVehicleRecordSelect = renderVehicleRecordSelect;

})(window, document);
