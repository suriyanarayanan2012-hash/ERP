/**
 * Sahara Motors ERP - Vehicle Inventory & Form Management Module (Phase 3)
 * Handles vehicle stock registration, auto-ID generation, VAT calculation, 
 * insurance auto-population, and Choices.js salesperson assignments.
 */
(function (window, document) {
    'use strict';

        // VAT Auto-calculation
        const purchasePriceInput = document.getElementById('purchasePrice');
        const vatPercentageInput = document.getElementById('vatPercentage');
        const vatAmountInput = document.getElementById('vatAmount');

        function calculateVAT() {
            const purchasePrice = parseFloat(purchasePriceInput.value) || 0;
            const vatPercentage = parseFloat(vatPercentageInput.value) || 0;
            const vatAmount = (purchasePrice * vatPercentage) / 100;
            vatAmountInput.value = vatAmount.toFixed(3);
        }

        purchasePriceInput.addEventListener('input', calculateVAT);
        vatPercentageInput.addEventListener('input', calculateVAT);

        // Show/Hide sections based on status
        const vehicleStatus = document.getElementById('vehicleStatus');
        const availableSection = document.getElementById('availableSection');
        const soldSection = document.getElementById('soldSection');
        const returnedSection = document.getElementById('returnedSection');
        const parkAndSaleSection = document.getElementById('parkAndSaleSection');

        function hideAllSections() {
            if (availableSection) availableSection.style.display = 'none';
            if (soldSection) soldSection.style.display = 'none';
            if (returnedSection) returnedSection.style.display = 'none';
            if (parkAndSaleSection) parkAndSaleSection.style.display = 'none';
        }

        function showSectionBasedOnStatus() {
            hideAllSections();
            const status = vehicleStatus ? vehicleStatus.value : 'available';
            if (status === 'available') {
                if (availableSection) availableSection.style.display = 'block';
            } else if (status === 'sold') {
                if (soldSection) soldSection.style.display = 'block';
            } else if (status === 'returned') {
                if (returnedSection) returnedSection.style.display = 'block';
            } else if (status === 'park_and_sell') {
                if (parkAndSaleSection) parkAndSaleSection.style.display = 'block';
            }
        }

        vehicleStatus.addEventListener('change', showSectionBasedOnStatus);
        showSectionBasedOnStatus();

        // Generate Vehicle ID (Auto-generated with Date, Month, Year and sequence starting with 1, duplicate-secured)
        function generateVehicleID() {
            const date = new Date();
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const prefix = `VEH-${day}${month}${year}-`;

            // Check existing vehicles to find highest sequential number for today
            const vehicles = getStoredData('vehicle_data');
            let maxNum = 0;
            if (Array.isArray(vehicles)) {
                vehicles.forEach(v => {
                    const id = (v.vehicle_id || '').trim();
                    if (id.startsWith(prefix)) {
                        const seqStr = id.slice(prefix.length);
                        const num = parseInt(seqStr, 10);
                        if (!isNaN(num) && num > maxNum) {
                            maxNum = num;
                        }
                    }
                });
            }

            let nextNum = maxNum + 1;
            let nextId = `${prefix}${nextNum}`;

            // Secure against duplicate entry
            if (Array.isArray(vehicles)) {
                while (vehicles.some(v => (v.vehicle_id || '').trim() === nextId)) {
                    nextNum++;
                    nextId = `${prefix}${nextNum}`;
                }
            }

            return nextId;
        }

        // Make / Model Master Catalog for Bahrain Used & New Car Market
        const VEHICLE_MAKE_MODELS = {
            'Toyota': ['Land Cruiser', 'Prado', 'Camry', 'Corolla', 'RAV4', 'Hilux', 'Fortuner', 'Yaris', 'Highlander', 'Crown', 'FJ Cruiser', 'Hiace', 'Coaster'],
            'Nissan': ['Patrol', 'X-Trail', 'Altima', 'Sunny', 'Kicks', 'Pathfinder', 'Maxima', 'Navara', 'Urvan', 'Juke'],
            'Lexus': ['LX 570', 'LX 600', 'GX 460', 'RX 350', 'ES 350', 'IS 300', 'LS 500', 'NX 300', 'UX 200'],
            'Honda': ['Accord', 'Civic', 'CR-V', 'Pilot', 'HR-V', 'City', 'Odyssey'],
            'Hyundai': ['Tucson', 'Santa Fe', 'Elantra', 'Sonata', 'Accent', 'Creta', 'Palisade', 'Kona'],
            'Kia': ['Sportage', 'Sorento', 'K5', 'Cerato', 'Telluride', 'Seltos', 'Carnival', 'Picanto'],
            'Mitsubishi': ['Pajero', 'Montero Sport', 'Outlander', 'ASX', 'L200', 'Eclipse Cross', 'Attrage'],
            'Mazda': ['CX-5', 'CX-9', 'CX-30', 'Mazda 6', 'Mazda 3'],
            'GMC': ['Yukon', 'Sierra', 'Acadia', 'Terrain'],
            'Chevrolet': ['Tahoe', 'Suburban', 'Silverado', 'Traverse', 'Captiva', 'Camaro', 'Malibu'],
            'Ford': ['Expedition', 'Explorer', 'F-150', 'Ranger', 'Mustang', 'Edge', 'Territory', 'Bronco'],
            'Jeep': ['Wrangler', 'Grand Cherokee', 'Gladiator', 'Compass'],
            'Mercedes-Benz': ['G-Class', 'S-Class', 'E-Class', 'C-Class', 'GLE', 'GLC', 'GLS', 'A-Class'],
            'BMW': ['X5', 'X7', 'X3', 'X6', '7 Series', '5 Series', '3 Series', '4 Series'],
            'Audi': ['Q7', 'Q8', 'Q5', 'A6', 'A4', 'A8', 'e-tron'],
            'Land Rover': ['Range Rover', 'Range Rover Sport', 'Defender', 'Discovery', 'Velar', 'Evoque'],
            'Porsche': ['Cayenne', 'Macan', 'Panamera', '911', 'Taycan'],
            'MG': ['RX5', 'RX8', 'HS', 'ZS', 'MG5', 'MG6', 'GT'],
            'Changan': ['CS95', 'CS75 Plus', 'CS35 Plus', 'UNI-K', 'UNI-T', 'Alsvin'],
            'Geely': ['Monjaro', 'Tugella', 'Coolray', 'Azkarra', 'Emgrand'],
            'Haval': ['H6', 'H9', 'Jolion', 'Dargo'],
            'BYD': ['Atto 3', 'Han', 'Seal', 'Song Plus', 'Dolphin']
        };

        function initMakeModelMaster(initialMake, initialModel) {
            const makeSel = document.getElementById('makeMasterSelect');
            const modelSel = document.getElementById('modelMasterSelect');
            const makeInp = document.getElementById('makeInput');
            const modelInp = document.getElementById('modelInput');
            if (!makeSel || !modelSel || !makeInp || !modelInp) return;

            const curMake = (initialMake !== undefined ? initialMake : makeInp.value) || '';
            const curModel = (initialModel !== undefined ? initialModel : modelInp.value) || '';

            const populateMakes = () => {
                makeSel.innerHTML = '<option value="">-- Select Make --</option>';
                Object.keys(VEHICLE_MAKE_MODELS).sort().forEach(m => {
                    makeSel.add(new Option(m, m));
                });
                makeSel.add(new Option('+ Other / Custom Make', '__custom__'));
            };

            const populateModels = (makeVal, targetModel) => {
                modelSel.innerHTML = '<option value="">-- Select Model --</option>';
                const list = VEHICLE_MAKE_MODELS[makeVal] || [];
                list.forEach(md => modelSel.add(new Option(md, md)));
                modelSel.add(new Option('+ Other / Custom Model', '__custom__'));

                if (targetModel) {
                    if (list.includes(targetModel)) {
                        modelSel.value = targetModel;
                        modelInp.classList.add('d-none');
                        modelInp.value = targetModel;
                    } else {
                        modelSel.value = '__custom__';
                        modelInp.classList.remove('d-none');
                        modelInp.value = targetModel;
                    }
                } else {
                    modelSel.value = '';
                    modelInp.classList.add('d-none');
                    modelInp.value = '';
                }
            };

            if (!makeSel._bound) {
                makeSel._bound = true;
                populateMakes();
                makeSel.addEventListener('change', () => {
                    if (makeSel.value === '__custom__') {
                        makeInp.classList.remove('d-none');
                        makeInp.value = '';
                        makeInp.focus();
                        populateModels('', '');
                    } else {
                        makeInp.classList.add('d-none');
                        makeInp.value = makeSel.value;
                        populateModels(makeSel.value, '');
                    }
                });
                modelSel.addEventListener('change', () => {
                    if (modelSel.value === '__custom__') {
                        modelInp.classList.remove('d-none');
                        modelInp.value = '';
                        modelInp.focus();
                    } else {
                        modelInp.classList.add('d-none');
                        modelInp.value = modelSel.value;
                    }
                });
            }

            if (curMake) {
                if (VEHICLE_MAKE_MODELS[curMake]) {
                    makeSel.value = curMake;
                    makeInp.classList.add('d-none');
                    makeInp.value = curMake;
                    populateModels(curMake, curModel);
                } else {
                    makeSel.value = '__custom__';
                    makeInp.classList.remove('d-none');
                    makeInp.value = curMake;
                    populateModels('', curModel);
                }
            } else {
                populateMakes();
                populateModels('', '');
            }
        }

        const entryDateEl = document.getElementById('entryDateInput');
        if (entryDateEl && !entryDateEl.value) {
            entryDateEl.value = new Date().toISOString().slice(0, 10);
        }
        initMakeModelMaster();

        const urlParams = new URLSearchParams(window.location.search);
        const editVehicleId = urlParams.get('edit_id');

        const vehicleIdInput = document.querySelector('input[name="vehicle_id"]');
        let generatedVehicleId = generateVehicleID();
        if (vehicleIdInput && !editVehicleId) vehicleIdInput.value = generatedVehicleId;

        // Asynchronously check with backend for next sequential ID if connected and not in edit mode
        async function refreshNextVehicleId() {
            if (editVehicleId) return;
            if (window.SaharaAPI && typeof window.SaharaAPI.vehicles?.nextId === 'function') {
                try {
                    const res = await window.SaharaAPI.vehicles.nextId();
                    if (res && res.success && res.next_vehicle_id && vehicleIdInput) {
                        vehicleIdInput.value = res.next_vehicle_id;
                        generatedVehicleId = res.next_vehicle_id;
                    }
                } catch (e) {
                    // Fall back to local calculation
                }
            }
        }
        if (!editVehicleId) setTimeout(refreshNextVehicleId, 300);

        populateCustomerDropdown();
        populateSalespersonDropdown(generatedVehicleId);

        // Edit Vehicle Mode Initialization
        function initEditVehicleMode(editId) {
            if (!editId) return;

            const submitBtn = document.querySelector('#vehicleForm button[type="submit"]');
            if (submitBtn) {
                submitBtn.innerHTML = '<i class="fas fa-save me-1"></i> Update Vehicle Record';
                submitBtn.className = 'btn btn-warning text-dark px-5 py-2 fw-bold shadow-sm';
            }
            const previewBtn = document.getElementById('btnPreviewVehicle');
            if (previewBtn) {
                previewBtn.innerHTML = '<i class="fas fa-eye me-1"></i> Review & Update Vehicle';
                previewBtn.className = 'btn btn-warning text-dark px-5 py-2 fw-bold d-inline-flex align-items-center gap-2';
            }
            const confirmBtn = document.getElementById('btnConfirmCreateVehicle');
            if (confirmBtn) {
                confirmBtn.innerHTML = '<i class="fas fa-check-circle me-1"></i> Confirm & Update Vehicle Record';
            }

            const loadFallbackFromLocal = () => {
                let vehicles = getStoredData('vehicle_data');
                let v = vehicles.find(item =>
                    (item.vehicle_id && item.vehicle_id.toLowerCase() === editId.toLowerCase()) ||
                    (item.stock_no && item.stock_no.toLowerCase() === editId.toLowerCase()) ||
                    (item.id && String(item.id) === String(editId))
                );
                if (v) fillVehicleForm(v);
            };

            if (window.SaharaAPI && typeof window.SaharaAPI.vehicles?.get === 'function') {
                window.SaharaAPI.vehicles.get(editId).then(res => {
                    if (res && res.success && res.data) {
                        fillVehicleForm(res.data);
                    } else {
                        loadFallbackFromLocal();
                    }
                }).catch(e => {
                    console.warn('Could not fetch vehicle from API, falling back to localStorage:', e);
                    loadFallbackFromLocal();
                });
            } else {
                loadFallbackFromLocal();
            }
        }

        function fillVehicleForm(data) {
            if (!data) return;
            const currentEditId = (typeof editVehicleId !== 'undefined' && editVehicleId) ? editVehicleId : (data.vehicle_id || data.stock_no || '');
            if (vehicleIdInput) vehicleIdInput.value = data.vehicle_id || data.stock_no || currentEditId;
            
            const setVal = (name, val) => {
                const el = document.querySelector(`[name="${name}"]`);
                if (el && val !== undefined && val !== null) {
                    el.value = val;
                }
            };

            setVal('plate_number', data.plate_number || data.plate_no || data.registration_no || '');
            setVal('chassis_no', data.chassis_no || data.vin || '');
            setVal('engine_no', data.engine_no || '');
            setVal('engine_size', data.engine_size || '');
            setVal('mileage', data.mileage || '');
            setVal('make', data.make || '');
            setVal('model', data.model || '');
            initMakeModelMaster(data.make || '', data.model || '');
            setVal('variant', data.variant || '');
            setVal('year', data.year || '');
            setVal('color', data.color || '');
            if (data.fuel_type) setVal('fuel_type', data.fuel_type.toLowerCase());
            if (data.transmission) setVal('transmission', data.transmission.toLowerCase());
            if (data.classification) setVal('classification', data.classification.toLowerCase());
            setVal('condition_grade', data.condition_grade || 'Good');
            if (data.keys_count !== undefined && data.keys_count !== null) setVal('keys_count', String(data.keys_count));
            setVal('min_selling_price', data.min_selling_price || '');
            if (data.entry_date) setVal('entry_date', String(data.entry_date).slice(0, 10));
            if (data.passing_expiry_date || data.passing_date) setVal('passing_expiry_date', String(data.passing_expiry_date || data.passing_date).slice(0, 10));
            if (data.consignment_terms) setVal('consignment_terms', data.consignment_terms);
            
            const source = data.purchase_source || (data.ownership_type === 'park_and_sale' ? 'park_and_sale' : 'direct');
            setVal('purchase_source', source);
            setVal('seller_name', data.seller_name || data.consignor_name || '');
            setVal('consignor_cpr', data.consignor_cpr || '');
            setVal('consignor_phone', data.consignor_phone || '');
            setVal('agreed_owner_reserve', data.agreed_owner_reserve || data.agreed_reserve || '');
            
            let pDate = data.purchase_date || (data.passing_date ? data.passing_date.slice(0, 10) : '');
            if (pDate && pDate.length > 10) pDate = pDate.slice(0, 10);
            setVal('purchase_date', pDate);

            setVal('purchase_price', data.purchase_price || '');
            setVal('vat_percentage', data.vat_percentage || '0');
            setVal('vat_amount', data.vat_amount || '');
            setVal('selling_price', data.selling_price || data.target_selling_price || '');
            if (data.location) {
                const locSel = document.getElementById('vehicleLocationSelect');
                if (locSel && !Array.from(locSel.options).some(o => o.value === String(data.location))) {
                    const opt = document.createElement('option');
                    opt.value = data.location;
                    opt.textContent = data.location;
                    locSel.appendChild(opt);
                }
            }
            setVal('location', data.location || '');
            if (data.status) setVal('status', data.status.toLowerCase());

            if (data.assigned_staff) {
                populateSalespersonDropdown(data.vehicle_id || currentEditId);
                const staffSel = document.getElementById('assignedStaffSelect');
                if (staffSel && !Array.from(staffSel.options).some(o => o.value === String(data.assigned_staff))) {
                    const opt = document.createElement('option');
                    opt.value = data.assigned_staff;
                    opt.textContent = data.assigned_staff;
                    staffSel.appendChild(opt);
                }
                setVal('assigned_staff', data.assigned_staff);
            }
            window._lockedVehicleAssignedStaff = data.assigned_staff || '';
            const canReassignVehStaff = Boolean(window.ErpAuth && typeof window.ErpAuth.canAssignSalesExecutive === 'function' && window.ErpAuth.canAssignSalesExecutive());
            const vehStaffSel = document.getElementById('assignedStaffSelect');
            if (editVehicleId && vehStaffSel && !canReassignVehStaff) {
                vehStaffSel.disabled = true;
                vehStaffSel.style.backgroundColor = '#f1f5f9';
                const hintEl = document.getElementById('assignedStaffHint');
                if (hintEl) hintEl.innerHTML = '<span class="text-warning-emphasis fw-semibold"><i class="fas fa-lock me-1"></i>Locked after creation &mdash; only Super Admin (or delegated user) can reassign Sales Executive.</span>';
            }

            if (data.status === 'sold' && data.sold_details) {
                setVal('sold_customer_id', data.sold_details.customer_id || '');
                setVal('invoice_number', data.sold_details.invoice_number || '');
                setVal('profit', data.sold_details.profit || '');
                setVal('payment_status', data.sold_details.payment_status || 'completed');
            } else if (data.status === 'returned' && data.returned_details) {
                setVal('return_reason', data.returned_details.return_reason || '');
                setVal('condition_report', data.returned_details.condition_report || '');
                setVal('restock_status', data.returned_details.restock_status || 'pending');
            }

            if (data.commission_agreement || data.consignment_details?.commission_agreement) {
                setVal('commission_agreement', data.commission_agreement || data.consignment_details?.commission_agreement || '');
            }
            if (data.commission_type) setVal('commission_type', data.commission_type);
            if (data.commission_value !== undefined && data.commission_value !== null) {
                setVal('commission_value', data.commission_value);
            }
            if (data.linked_customer_id || data.documents?.linked_customer_id || data.consignment_details?.customer_id) {
                const linkedCust = data.linked_customer_id || data.documents?.linked_customer_id || data.consignment_details?.customer_id || '';
                populateCustomerDropdown();
                const custSel = document.querySelector('select[name="linked_customer_id"]');
                if (custSel && linkedCust && !Array.from(custSel.options).some(o => o.value === String(linkedCust))) {
                    const opt = document.createElement('option');
                    opt.value = linkedCust;
                    opt.textContent = linkedCust;
                    custSel.appendChild(opt);
                }
                setVal('linked_customer_id', linkedCust);
                const parkSel = document.getElementById('parkSaleCustomerSelect');
                if (parkSel && linkedCust) {
                    parkSel.value = linkedCust;
                }
            }

            // Robust Insurance Details population
            let insProvider = (data.insurance && data.insurance.provider) || data.insurance_provider || '';
            let insExpiry = (data.insurance && data.insurance.expiry_date) || data.insurance_expiry_date || '';
            let legalStatus = (data.insurance && data.insurance.legal_status) || data.legal_status || '';

            // If provider or expiry is missing from vehicle record, cross-reference insurance_data registry
            if (!insProvider || !insExpiry) {
                try {
                    const insList = JSON.parse(localStorage.getItem('insurance_data')) || [];
                    const vVin = (data.vin || data.chassis_no || '').trim().toUpperCase();
                    const vReg = (data.plate_number || data.registration_no || data.plate_no || data.reg_no || '').trim().toUpperCase();
                    const vStock = (data.stock_no || data.vehicle_id || currentEditId || '').trim().toUpperCase();

                    const match = insList.find(ins => {
                        const iVin = (ins.chassis_number || ins.vin || '').trim().toUpperCase();
                        const iReg = (ins.reg_number || ins.plate_number || '').trim().toUpperCase();
                        return (vVin && iVin && (vVin === iVin || vVin.includes(iVin) || iVin.includes(vVin))) ||
                               (vReg && iReg && (vReg === iReg)) ||
                               (vStock && iReg && (vStock === iReg)) ||
                               (vStock && iVin && (vStock === iVin));
                    });

                    if (match) {
                        insProvider = insProvider || match.insurance_co || match.insurance_company || '';
                        insExpiry = insExpiry || match.end_date || '';
                        if (!legalStatus) {
                            legalStatus = (match.status === 'active' || new Date(match.end_date) > new Date()) ? 'valid' : 'expired';
                        }
                    }
                } catch (crossErr) {
                    console.warn('Cross-referencing insurance_data error in vehicle.html:', crossErr);
                }
            }

            if (!legalStatus && insExpiry) {
                legalStatus = new Date(insExpiry) > new Date() ? 'valid' : 'expired';
            }

            setVal('insurance_provider', insProvider);
            setVal('supplier_name', data.supplier_name || '');
            setVal('supplier_cr', data.supplier_cr || '');
            setVal('supplier_phone', data.supplier_phone || '');
            setVal('type_of_cover', data.type_of_cover || '');
            setVal('purchase_payment_status', data.purchase_payment_status || 'Paid');
            setVal('purchase_paid_amount', data.purchase_paid_amount !== undefined && data.purchase_paid_amount !== null ? data.purchase_paid_amount : '');
            setVal('purchase_balance_due', data.purchase_balance_due !== undefined && data.purchase_balance_due !== null ? data.purchase_balance_due : '');
            if (insExpiry) setVal('insurance_expiry_date', insExpiry.slice(0, 10));
            if (legalStatus) setVal('legal_status', legalStatus);
            setVal('insurance_status', (legalStatus === 'valid' || (insExpiry && new Date(insExpiry) > new Date())) ? 'active' : 'expired');

            // Existing Documentation Visual Reflection (Retain on record)
            const renderExistingFilePills = (filesArr, fallbackName) => {
                if (Array.isArray(filesArr) && filesArr.length > 0) {
                    return filesArr.map(f => {
                        const fname = f.name || 'Document';
                        const href = f.url || f.data || '';
                        const linkHtml = href
                            ? `<a href="${href}" target="_blank" rel="noopener noreferrer" class="ms-1 text-primary fw-semibold text-decoration-underline">View</a>`
                            : '';
                        return `<span class="file-preview-pill"><i class="fas fa-file-pdf text-danger"></i> <span class="file-pill-name">${fname}</span> <span class="text-muted">(Current)</span>${linkHtml}</span>`;
                    }).join('');
                }
                if (fallbackName) {
                    return `<span class="file-preview-pill"><i class="fas fa-file-pdf text-danger"></i> <span class="file-pill-name">${fallbackName}</span> <span class="text-muted">(Current)</span></span>`;
                }
                return '';
            };

            if (data.documents) {
                window._currentEditingVehicleDocs = data.documents;
                if (data.documents.vehicle_rc_filename || (data.documents.rc_files && data.documents.rc_files.length)) {
                    window._currentEditingVehicleDocRc = data.documents.vehicle_rc_filename || (data.documents.rc_files[0]?.name || 'Uploaded');
                    const rcBadge = document.getElementById('vehicleRcBadge');
                    const rcList = document.getElementById('vehicleRcList');
                    const rcInput = document.getElementById('vehicleRcInput');
                    if (rcBadge) {
                        rcBadge.textContent = 'Current on file';
                        rcBadge.className = 'badge bg-info text-dark';
                    }
                    if (rcList) {
                        rcList.innerHTML = renderExistingFilePills(data.documents.rc_files, data.documents.vehicle_rc_filename);
                    }
                    if (rcInput) rcInput.removeAttribute('required');
                }
                if (data.documents.insurance_docs_filename || (data.documents.insurance_files && data.documents.insurance_files.length)) {
                    const insBadge = document.getElementById('insuranceDocsBadge');
                    const insList = document.getElementById('insuranceDocsList');
                    if (insBadge) {
                        insBadge.textContent = 'Current on file';
                        insBadge.className = 'badge bg-info text-dark';
                    }
                    if (insList) {
                        insList.innerHTML = renderExistingFilePills(data.documents.insurance_files, data.documents.insurance_docs_filename);
                    }
                }
                if (data.documents.invoice_docs_filename || (data.documents.invoice_files && data.documents.invoice_files.length)) {
                    const invBadge = document.getElementById('invoiceDocsBadge');
                    const invList = document.getElementById('invoiceDocsList');
                    if (invBadge) {
                        invBadge.textContent = 'Current on file';
                        invBadge.className = 'badge bg-info text-dark';
                    }
                    if (invList) {
                        invList.innerHTML = renderExistingFilePills(data.documents.invoice_files, data.documents.invoice_docs_filename);
                    }
                }
                if (data.documents.vehicle_images_count > 0 || (data.documents.media_files && data.documents.media_files.length)) {
                    const imgBadge = document.getElementById('vehicleImagesBadge');
                    const imgList = document.getElementById('vehicleImagesList');
                    const cnt = data.documents.vehicle_images_count || (data.documents.media_files || []).length;
                    if (imgBadge) {
                        imgBadge.textContent = `${cnt} on file`;
                        imgBadge.className = 'badge bg-info text-dark';
                    }
                    if (imgList && data.documents.media_files && data.documents.media_files.length) {
                        imgList.innerHTML = renderExistingFilePills(data.documents.media_files, '');
                    }
                }
            }

            calculateVAT();
            showSectionBasedOnStatus();
            toggleSourceFields();
            syncDocumentationFields();
            if (typeof syncPurchasePayment === 'function') {
                syncPurchasePayment(purStatusEl?.value === 'Partial');
            }
            updateSmallAlert();

            // Add banner indication
            const formCard = document.getElementById('vehicleForm');
            if (formCard) {
                let banner = document.getElementById('editVehicleBanner');
                if (!banner) {
                    banner = document.createElement('div');
                    banner.id = 'editVehicleBanner';
                    banner.className = 'alert alert-info d-flex align-items-center justify-content-between mb-4 shadow-sm';
                    banner.style.borderRadius = '8px';
                    formCard.parentNode.insertBefore(banner, formCard);
                }
                banner.innerHTML = `
                    <div class="d-flex align-items-center">
                        <i class="fas fa-edit fs-4 text-primary me-3"></i>
                        <div>
                            <h6 class="mb-0 fw-bold">Editing Vehicle: <span class="text-primary">${data.make || ''} ${data.model || ''}</span> (${data.vehicle_id || currentEditId})</h6>
                            <small class="text-muted">Modify vehicle specifications and click "Update Vehicle Record" to save changes.</small>
                        </div>
                    </div>
                    <a href="tables/vehicle-tables.html" class="btn btn-sm btn-outline-secondary">
                        <i class="fas fa-arrow-left me-1"></i> Back to Vehicles Table
                    </a>
                `;
            }
        }
        if (editVehicleId) {
            const rcInput = document.getElementById('vehicleRcInput');
            if (rcInput) rcInput.removeAttribute('required');
            setTimeout(() => initEditVehicleMode(editVehicleId), 150);
        } else {
            // New vehicle registration: always starts as Available (or Park & Sale), never Sold/Returned
            const statusSel = document.getElementById('vehicleStatus');
            if (statusSel) {
                Array.from(statusSel.options).forEach(opt => {
                    if (opt.value === 'sold' || opt.value === 'returned') {
                        opt.disabled = true;
                        opt.hidden = true;
                    }
                });
                statusSel.value = 'available';
            }
        }

        function populateSalespersonDropdown(vehicleId) {
            const select = document.getElementById('assignedStaffSelect');
            const hint = document.getElementById('assignedStaffHint');
            if (!select) return;

            let salespersons = getStoredData('salesperson_data');
            if (!salespersons || !salespersons.length) {
                salespersons = JSON.parse(localStorage.getItem('staff_data')) || [];
            }
            salespersons = salespersons.filter(sp => {
                const st = String(sp.status || 'Active').trim().toLowerCase();
                return st !== 'terminated' && st !== 'runaway' && st !== 'inactive';
            });

            if (!salespersons.length) {
                select.innerHTML = '<option value="">No staff found in system</option>';
                if (hint) hint.textContent = 'Add staff via Staff & Payroll module first.';
                return;
            }

            const vehicles = getStoredData('vehicle_data') || [];
            const prevVal = select.value;

            // Populate all options with clean native select + assigned vehicle count
            select.innerHTML = '<option value="">-- Select Assigned Salesperson --</option>' +
                salespersons.map(sp => {
                    const id = sp.salesperson_id || sp.staff_id || sp.id || '';
                    const name = sp.name || sp.full_name || sp.salesperson_name || id;
                    const count = vehicles.filter(v => {
                        const assigned = String(v.assigned_staff || '').trim();
                        return assigned && (assigned === String(id).trim() || assigned === String(name).trim());
                    }).length;
                    return `<option value="${id}">${name} (${count})</option>`;
                }).join('');
            if (prevVal) select.value = prevVal;

           
        }

        // ============================================
        // INSURANCE SMALL ALERT DISPLAY
        // ============================================
        const expiryDateInput = document.getElementById('insuranceExpiryDate');
        const alertMessageSpan = document.getElementById('alertMessage');
        const legalStatusDisplay = document.getElementById('legalStatusDisplay');
        const legalStatusInput = document.getElementById('legalStatusInput');

        function updateSmallAlert() {
            const expiry = expiryDateInput ? expiryDateInput.value : '';
            if (expiry) {
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const expDate = new Date(expiry);
                expDate.setHours(0, 0, 0, 0);
                const diffDays = Math.ceil((expDate - today) / (1000 * 60 * 60 * 24));

                if (diffDays < 0) {
                    if (alertMessageSpan) alertMessageSpan.innerHTML = '⚠️ INSURANCE EXPIRED! Please renew immediately.';
                    const alertEl = document.getElementById('insuranceAlertSmall');
                    if (alertEl) alertEl.className = 'alert alert-danger py-1 px-2 mb-0';
                    if (legalStatusInput) legalStatusInput.value = 'expired';
                    if (legalStatusDisplay) {
                        legalStatusDisplay.className = 'badge';
                        legalStatusDisplay.style = 'background:#fef2f2; color:#ef4444; border:1px solid #fecaca; font-size:13px; padding:8px 14px; font-weight:700; border-radius:6px;';
                        legalStatusDisplay.innerHTML = '<i class="fas fa-exclamation-triangle me-1"></i> Expired';
                    }
                } else if (diffDays === 0) {
                    if (alertMessageSpan) alertMessageSpan.innerHTML = '⚠️ INSURANCE EXPIRES TODAY! Renew immediately.';
                    const alertEl = document.getElementById('insuranceAlertSmall');
                    if (alertEl) alertEl.className = 'alert alert-danger py-1 px-2 mb-0';
                    if (legalStatusInput) legalStatusInput.value = 'valid';
                    if (legalStatusDisplay) {
                        legalStatusDisplay.className = 'badge';
                        legalStatusDisplay.style = 'background:#fef3c7; color:#d97706; border:1px solid #fde68a; font-size:13px; padding:8px 14px; font-weight:700; border-radius:6px;';
                        legalStatusDisplay.innerHTML = '<i class="fas fa-exclamation-circle me-1"></i> Expires Today';
                    }
                } else if (diffDays <= 30) {
                    if (alertMessageSpan) alertMessageSpan.innerHTML = '⚠️ Insurance expires in ' + diffDays + ' days (URGENT - Renew soon)';
                    const alertEl = document.getElementById('insuranceAlertSmall');
                    if (alertEl) alertEl.className = 'alert alert-warning py-1 px-2 mb-0';
                    if (legalStatusInput) legalStatusInput.value = 'valid';
                    if (legalStatusDisplay) {
                        legalStatusDisplay.className = 'badge';
                        legalStatusDisplay.style = 'background:#ecfdf5; color:#059669; border:1px solid #a7f3d0; font-size:13px; padding:8px 14px; font-weight:700; border-radius:6px;';
                        legalStatusDisplay.innerHTML = '<i class="fas fa-check-circle me-1"></i> Valid / Registered';
                    }
                } else if (diffDays <= 90) {
                    if (alertMessageSpan) alertMessageSpan.innerHTML = '🔔 Insurance expires in ' + diffDays + ' days - Renewal reminder';
                    const alertEl = document.getElementById('insuranceAlertSmall');
                    if (alertEl) alertEl.className = 'alert alert-info py-1 px-2 mb-0';
                    if (legalStatusInput) legalStatusInput.value = 'valid';
                    if (legalStatusDisplay) {
                        legalStatusDisplay.className = 'badge';
                        legalStatusDisplay.style = 'background:#ecfdf5; color:#059669; border:1px solid #a7f3d0; font-size:13px; padding:8px 14px; font-weight:700; border-radius:6px;';
                        legalStatusDisplay.innerHTML = '<i class="fas fa-check-circle me-1"></i> Valid / Registered';
                    }
                } else {
                    if (alertMessageSpan) alertMessageSpan.innerHTML = '✅ Insurance active - Expires in ' + diffDays + ' days';
                    const alertEl = document.getElementById('insuranceAlertSmall');
                    if (alertEl) alertEl.className = 'alert alert-success py-1 px-2 mb-0';
                    if (legalStatusInput) legalStatusInput.value = 'valid';
                    if (legalStatusDisplay) {
                        legalStatusDisplay.className = 'badge';
                        legalStatusDisplay.style = 'background:#ecfdf5; color:#059669; border:1px solid #a7f3d0; font-size:13px; padding:8px 14px; font-weight:700; border-radius:6px;';
                        legalStatusDisplay.innerHTML = '<i class="fas fa-check-circle me-1"></i> Valid / Registered';
                    }
                }

                // Also synchronize Available Car Details insurance_status
                const statusSelect = document.querySelector('select[name="insurance_status"]');
                if (statusSelect) {
                    statusSelect.value = diffDays >= 0 ? 'active' : 'expired';
                }
            } else {
                if (alertMessageSpan) alertMessageSpan.innerHTML = '📅 Enter insurance expiry date';
                const alertEl = document.getElementById('insuranceAlertSmall');
                if (alertEl) alertEl.className = 'alert alert-secondary py-1 px-2 mb-0';
                if (legalStatusInput) legalStatusInput.value = 'pending';
                if (legalStatusDisplay) {
                    legalStatusDisplay.className = 'badge';
                    legalStatusDisplay.style = 'background:#f1f5f9; color:#64748b; border:1px solid #cbd5e1; font-size:13px; padding:8px 14px; font-weight:600; border-radius:6px;';
                    legalStatusDisplay.innerHTML = '<i class="fas fa-clock me-1"></i> Auto-calculated from validity';
                }
            }
        }

        expiryDateInput.addEventListener('change', updateSmallAlert);
        expiryDateInput.addEventListener('input', updateSmallAlert);
        updateSmallAlert();

        // Auto-check and pre-fill insurance when plate or chassis number is entered
        const plateInput = document.querySelector('input[name="plate_number"]');
        const chassisInput = document.querySelector('input[name="chassis_no"]');
        function checkAndAutoFillInsurance() {
            const providerInput = document.querySelector('input[name="insurance_provider"]');
            if (providerInput && providerInput.value) return; // already populated

            const vin = (chassisInput ? chassisInput.value : '').trim().toUpperCase();
            const plate = (plateInput ? plateInput.value : '').trim().toUpperCase();
            if (!vin && !plate) return;

            try {
                const insList = JSON.parse(localStorage.getItem('insurance_data')) || [];
                const match = insList.find(ins => {
                    const iVin = (ins.chassis_number || ins.vin || '').trim().toUpperCase();
                    const iReg = (ins.reg_number || ins.plate_number || '').trim().toUpperCase();
                    return (vin && iVin && (vin === iVin || vin.includes(iVin) || iVin.includes(vin))) ||
                           (plate && iReg && plate === iReg);
                });
                if (match) {
                    if (providerInput) providerInput.value = match.insurance_co || match.insurance_company || '';
                    if (expiryDateInput && match.end_date) {
                        expiryDateInput.value = match.end_date.slice(0, 10);
                        updateSmallAlert();
                    }
                    const legalSelect = document.querySelector('select[name="legal_status"]');
                    if (legalSelect) legalSelect.value = (match.status === 'active' || new Date(match.end_date) > new Date()) ? 'valid' : 'expired';
                    const statusSelect = document.querySelector('select[name="insurance_status"]');
                    if (statusSelect) statusSelect.value = (match.status === 'active' || new Date(match.end_date) > new Date()) ? 'active' : 'expired';
                }
            } catch (e) {
                console.warn('Live insurance auto-check error:', e);
            }
        }
        if (plateInput) plateInput.addEventListener('blur', checkAndAutoFillInsurance);
        if (chassisInput) chassisInput.addEventListener('blur', checkAndAutoFillInsurance);

        function getDaysUnsold(purchaseDate) {
            if (!purchaseDate) return '-';
            const start = new Date(purchaseDate);
            const today = new Date();
            const diff = Math.ceil((today - start) / (1000 * 60 * 60 * 24));
            return diff >= 0 ? diff + ' days' : '-';
        }

        function getStoredData(key) {
            try {
                const raw = localStorage.getItem(key);
                return raw ? JSON.parse(raw) : [];
            } catch (error) {
                console.warn('SaharaERP: invalid localStorage key', key, error);
                return [];
            }
        }

        function populateCustomerDropdown() {
            const customers = getStoredData('customer_data');
            const sorted = [...customers].sort((a, b) => {
                const aSeller = String(a.customer_type || '').toLowerCase() === 'seller' ? 0 : 1;
                const bSeller = String(b.customer_type || '').toLowerCase() === 'seller' ? 0 : 1;
                return aSeller - bSeller;
            });

            const select = document.querySelector('select[name="linked_customer_id"]');
            if (select) {
                const prev = select.value;
                const options = sorted.map(customer => {
                    const cid = customer.customer_id || customer.customer_code || customer.id || '';
                    const cname = customer.name || customer.full_name || '';
                    const label = `${cid}${cname ? ' — ' + cname : ''}`;
                    return `<option value="${cid}">${label}</option>`;
                }).join('');
                select.innerHTML = '<option value="">Select Customer</option>' + options;
                if (prev) select.value = prev;
            }

            const parkSelect = document.getElementById('parkSaleCustomerSelect');
            if (parkSelect) {
                const prevPark = parkSelect.value;
                const parkOptions = sorted.map(customer => {
                    const cid = customer.customer_id || customer.customer_code || customer.id || '';
                    const cname = customer.name || customer.full_name || 'Customer';
                    const ctype = customer.customer_type || 'Buyer';
                    const ccpr = customer.cpr_id || customer.cpr || '';
                    const cphone = customer.phone || '';
                    const label = `[${ctype}] ${cname}${ccpr ? ' • CPR: ' + ccpr : ''}${cphone ? ' • ' + cphone : ''} (${cid})`;
                    return `<option value="${cid}">${label}</option>`;
                }).join('');
                parkSelect.innerHTML = '<option value="">-- Walk-in / New Owner (Enter details below) --</option>' + parkOptions;
                if (prevPark) parkSelect.value = prevPark;
            }
        }

        const parkCustomerSelectEl = document.getElementById('parkSaleCustomerSelect');
        if (parkCustomerSelectEl) {
            parkCustomerSelectEl.addEventListener('change', function () {
                const cid = this.value;
                const linkedSel = document.querySelector('select[name="linked_customer_id"]');
                if (linkedSel) linkedSel.value = cid;
                if (!cid) return;

                const customers = getStoredData('customer_data');
                const cust = customers.find(c => String(c.customer_id || c.customer_code || c.id || '') === String(cid));
                if (!cust) return;

                const setIfEl = (name, val) => {
                    const el = document.querySelector(`[name="${name}"]`);
                    if (el && val !== undefined && val !== null && String(val).trim() !== '') {
                        el.value = val;
                        el.classList.remove('is-invalid');
                    }
                };
                setIfEl('seller_name', cust.name || cust.full_name || '');
                setIfEl('consignor_cpr', cust.cpr_id || cust.cpr || '');
                setIfEl('consignor_phone', cust.phone || '');

                // Auto-fill from linked Seller Lead if available
                const leads = getStoredData('lead_data');
                const linkedLead = leads.find(l =>
                    String(l.customer_id || '') === String(cid) ||
                    (l.customer_name && (cust.name || cust.full_name) && l.customer_name.toLowerCase() === (cust.name || cust.full_name).toLowerCase())
                );
                if (linkedLead) {
                    const reserveEl = document.querySelector('[name="agreed_owner_reserve"]');
                    if (reserveEl && (!reserveEl.value || parseFloat(reserveEl.value) === 0) && parseFloat(linkedLead.expected_price) > 0) {
                        reserveEl.value = parseFloat(linkedLead.expected_price).toFixed(3);
                    }
                    const plateEl = document.querySelector('[name="plate_number"]');
                    if (plateEl && !plateEl.value && linkedLead.vehicle_plate_no) {
                        plateEl.value = linkedLead.vehicle_plate_no;
                    }
                    const mileageEl = document.querySelector('[name="mileage"]');
                    if (mileageEl && !mileageEl.value && linkedLead.vehicle_mileage) {
                        mileageEl.value = linkedLead.vehicle_mileage;
                    }
                }
            });
        }

        window.addEventListener('sahara:data-synced', function () {
            populateCustomerDropdown();
            populateSalespersonDropdown(generatedVehicleId);
        });
        if (window.ErpApi && typeof window.ErpApi.syncCustomers === 'function' && (!getStoredData('customer_data').length)) {
            Promise.all([
                window.ErpApi.syncCustomers(false),
                typeof window.ErpApi.syncLeads === 'function' ? window.ErpApi.syncLeads(false) : Promise.resolve()
            ]).then(() => populateCustomerDropdown()).catch(() => {});
        }

        function syncVehicleStatusFromSales() {
            const vehicles = getStoredData('vehicle_data');
            const sales = getStoredData('sale_data');

            const updated = vehicles.map((vehicle) => {
                const stock = (vehicle.plate_number || vehicle.stock_no || '').trim().toLowerCase();
                const completedSale = sales.find(s => (s.vehicle_stock_no || '').trim().toLowerCase() === stock && s.status === 'completed');
                const cancelledSale = sales.find(s => (s.vehicle_stock_no || '').trim().toLowerCase() === stock && s.status === 'cancelled');
                const isRestocked = vehicle.returned_details && vehicle.returned_details.restock_status === 'completed';

                if (isRestocked) {
                    vehicle.status = 'available';
                    vehicle.available_details = {
                        stock_age: 0,
                        insurance_status: vehicle.insurance?.policy_number ? 'active' : 'none',
                        ad_status: vehicle.available_details?.ad_status || 'not_started'
                    };
                } else if (cancelledSale) {
                    vehicle.status = 'returned';
                } else if (completedSale) {
                    vehicle.status = 'sold';
                }
                return vehicle;
            });

            localStorage.setItem('vehicle_data', JSON.stringify(updated));
            return updated;
        }

        function renderAvailableVehicles() {
            const body = document.getElementById('availableVehiclesTableBody');
            if (!body) return;

            const vehicles = syncVehicleStatusFromSales().filter(v => v.status === 'available' || v.status === 'park_and_sell');

            if (!vehicles.length) {
                body.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-3">No available vehicles found.</td></tr>';
                return;
            }

            body.innerHTML = vehicles.map(v => {
                const stockAge = getDaysUnsold(v.purchase_date);
                const insuranceExpiry = v.insurance && v.insurance.expiry_date ? v.insurance.expiry_date : 'No insurance';
                return `
                    <tr>
                        <td>${v.vehicle_id || '-'}</td>
                        <td>${v.make || '-'} ${v.model || ''}</td>
                        <td>${v.plate_number || v.stock_no || '-'}</td>
                        <td>BHD ${Number(v.selling_price || 0).toFixed(3)}</td>
                        <td>${stockAge}</td>
                        <td>${insuranceExpiry}</td>
                        <td>${v.available_details?.ad_status || '-'}</td>
                        <td>${v.location || '-'}</td>
                    </tr>
                `;
            }).join('');
        }

        function renderSoldVehicles() {
            const body = document.getElementById('soldVehiclesTableBody');
            if (!body) return;

            const sales = getStoredData('sale_data');
            const soldVehicleCount = document.getElementById('soldVehicleCount');
            if (soldVehicleCount) {
                soldVehicleCount.textContent = sales.length;
            }

            if (!sales.length) {
                body.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-3">No sold vehicles yet.</td></tr>';
                return;
            }

            body.innerHTML = sales.map(sale => {
                const price = Number(sale.total_amount || 0).toFixed(3);
                const profit = Number(sale.profit || 0).toFixed(3);
                return `
                    <tr>
                        <td>${sale.sale_id || '-'}</td>
                        <td>${sale.vehicle_details || sale.vehicle_stock_no || '-'}</td>
                        <td>${sale.customer_name || '-'}</td>
                        <td>${sale.invoice_number || '-'}</td>
                        <td>BHD ${price}</td>
                        <td>BHD ${profit}</td>
                        <td>${sale.payment_type || '-'}</td>
                    </tr>
                `;
            }).join('');
        }

        function updateVehicleDashboard() {
            const hasAvailableTable = Boolean(document.getElementById('availableVehiclesTableBody'));
            const hasSoldTable = Boolean(document.getElementById('soldVehiclesTableBody'));
            if (!hasAvailableTable && !hasSoldTable) {
                return;
            }

            renderAvailableVehicles();
            renderSoldVehicles();
        }

        updateVehicleDashboard();

        // ============================================
        // DOCUMENTATION MULTI-FILE VALIDATION (FORMAT & SIZE)
        // ============================================
        function setupFileValidation(inputId, badgeId, listId, isMedia) {
            const input = document.getElementById(inputId);
            const badge = document.getElementById(badgeId);
            const list = document.getElementById(listId);
            if (!input) return;

            input.addEventListener('change', function () {
                const files = Array.from(this.files || []);
                if (files.length === 0) {
                    if (badge) {
                        badge.textContent = '0 files';
                        badge.className = 'badge bg-light text-dark border file-count-badge';
                    }
                    if (list) list.innerHTML = '';
                    return;
                }

                const allowedExtensions = isMedia
                    ? ['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'mov', 'avi', 'webm', 'm4v']
                    : ['pdf', 'jpg', 'jpeg', 'png'];
                const maxBytes = isMedia ? 30 * 1024 * 1024 : 10 * 1024 * 1024;
                const maxMBText = isMedia ? '30MB' : '10MB';

                const invalidFormatFiles = [];
                const oversizedFiles = [];

                files.forEach(file => {
                    const ext = (file.name.split('.').pop() || '').toLowerCase();
                    if (!allowedExtensions.includes(ext)) {
                        invalidFormatFiles.push({ name: file.name, ext: ext });
                    } else if (file.size > maxBytes) {
                        const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
                        oversizedFiles.push({ name: file.name, sizeMB: sizeMB });
                    }
                });

                // Format Warning alert to admin
                if (invalidFormatFiles.length > 0) {
                    this.value = '';
                    if (badge) {
                        badge.textContent = '0 files';
                        badge.className = 'badge bg-danger text-white';
                    }
                    if (list) list.innerHTML = '';

                    const formatList = allowedExtensions.map(e => '.' + e.toUpperCase()).join(', ');
                    const fileNames = invalidFormatFiles.map(f => '<li>' + f.name + '</li>').join('');

                    if (window.Swal) {
                        Swal.fire({
                            icon: 'warning',
                            title: 'Unsupported File Format',
                            html: '<div class="text-start">' +
                                '<p class="mb-2 text-danger">The following file(s) are not supported:</p>' +
                                '<ul class="text-danger ps-3 mb-2" style="font-size:13px;">' + fileNames + '</ul>' +
                                '<p class="mb-0 text-muted" style="font-size:12px;"><strong>Permitted formats:</strong> ' + formatList + '</p>' +
                                '</div>',
                            confirmButtonText: 'Select Valid Files',
                            confirmButtonColor: '#2563eb'
                        });
                    } else {
                        alert('Unsupported file format! Allowed: ' + formatList);
                    }
                    return;
                }

                // Size Warning alert to admin
                if (oversizedFiles.length > 0) {
                    this.value = '';
                    if (badge) {
                        badge.textContent = '0 files';
                        badge.className = 'badge bg-danger text-white';
                    }
                    if (list) list.innerHTML = '';

                    const fileDetails = oversizedFiles.map(f => '<li>' + f.name + ' (' + f.sizeMB + ' MB)</li>').join('');

                    if (window.Swal) {
                        Swal.fire({
                            icon: 'warning',
                            title: 'File Size Limit Exceeded',
                            html: '<div class="text-start">' +
                                '<p class="mb-2 text-danger">The following file(s) exceed the <strong>' + maxMBText + '</strong> maximum allowed size:</p>' +
                                '<ul class="text-danger ps-3 mb-2" style="font-size:13px;">' + fileDetails + '</ul>' +
                                '<p class="mb-0 text-muted" style="font-size:12px;">Please compress or resize files before uploading.</p>' +
                                '</div>',
                            confirmButtonText: 'Understood',
                            confirmButtonColor: '#d97706'
                        });
                    } else {
                        alert('File size limit exceeded! Maximum allowed size is ' + maxMBText);
                    }
                    return;
                }

                // Valid files: Render badges and pills
                if (badge) {
                    badge.textContent = files.length + (files.length === 1 ? ' file ready' : ' files ready');
                    badge.className = 'badge bg-success text-white';
                }

                if (list) {
                    list.innerHTML = files.map(file => {
                        const ext = (file.name.split('.').pop() || '').toLowerCase();
                        const isPdf = ext === 'pdf';
                        const isVid = ['mp4', 'mov', 'avi', 'webm', 'm4v'].includes(ext);
                        const icon = isPdf ? 'fa-file-pdf text-danger' : (isVid ? 'fa-video text-primary' : 'fa-file-image text-success');
                        const sizeStr = file.size > 1024 * 1024
                            ? (file.size / (1024 * 1024)).toFixed(1) + ' MB'
                            : Math.round(file.size / 1024) + ' KB';
                        return '<span class="file-preview-pill shadow-xs" title="' + file.name + '">' +
                            '<i class="fas ' + icon + '"></i>' +
                            '<span class="file-pill-name">' + file.name + '</span>' +
                            '<span class="text-muted">(' + sizeStr + ')</span>' +
                            '</span>';
                    }).join('');
                }
            });
        }

        // Module-scoped pending submission object
        let pendingSubmissionData = null;

        // ============================================
        // MANDATORY FORM VALIDATION (SOURCE, DOCS, SPECS)
        // ============================================
        function validateVehicleForm(form) {
            const formData = new FormData(form);
            const formObj = Object.fromEntries(formData.entries());
            const canReassignVehStaff = Boolean(window.ErpAuth && typeof window.ErpAuth.canAssignSalesExecutive === 'function' && window.ErpAuth.canAssignSalesExecutive());
            if (editVehicleId && !canReassignVehStaff && window._lockedVehicleAssignedStaff !== undefined) {
                formObj.assigned_staff = window._lockedVehicleAssignedStaff;
            }

            // Remove any previous invalid markings
            form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));

            const errors = [];
            const addErr = (name, label, customEl) => {
                const el = customEl || form.querySelector('[name="' + name + '"]');
                if (el) {
                    el.classList.add('is-invalid');
                    el.addEventListener('input', function handler() {
                        el.classList.remove('is-invalid');
                        el.removeEventListener('input', handler);
                    });
                    el.addEventListener('change', function handler() {
                        el.classList.remove('is-invalid');
                        el.removeEventListener('change', handler);
                    });
                }
                errors.push({ name: name, label: label, el: el });
            };

            // 1. Streamlined Mandatory Intake Fields (Keep non-essential technical/paperwork optional at intake)
            if (!formObj.make || !formObj.make.trim()) addErr('make', 'Vehicle Make', document.getElementById('makeMasterSelect'));
            if (!formObj.model || !formObj.model.trim()) addErr('model', 'Vehicle Model', document.getElementById('modelMasterSelect'));
            if (!formObj.year || !String(formObj.year).trim()) addErr('year', 'Manufacturing Year');
            if (!formObj.entry_date) addErr('entry_date', 'Showroom Entry Date');
            if (formObj.mileage !== '' && parseFloat(formObj.mileage) < 0) addErr('mileage', 'Mileage (km) cannot be negative');

            // 2. Mandatory Source & Source-conditional Fields
            if (!formObj.purchase_source) {
                addErr('purchase_source', 'Vehicle Intake Source (Own Source or Park & Sale)');
            } else if (formObj.purchase_source === 'direct') {
                const price = parseFloat(formObj.purchase_price);
                if (isNaN(price) || price <= 0) addErr('purchase_price', 'Purchase Price BHD (Must be greater than 0)');
                if (!formObj.supplier_name || !formObj.supplier_name.trim()) addErr('supplier_name', 'Purchased From (Supplier / Seller Name)');
            } else if (formObj.purchase_source === 'park_and_sale') {
                if (!formObj.seller_name || !formObj.seller_name.trim()) addErr('seller_name', 'Owner / Consignor Name (Park & Sale)');
                const reserve = parseFloat(formObj.agreed_owner_reserve);
                if (isNaN(reserve) || reserve <= 0) addErr('agreed_owner_reserve', 'Agreed Amount for Owner BHD (Must be greater than 0)');
                if (!formObj.consignor_phone || !formObj.consignor_phone.trim()) addErr('consignor_phone', 'Owner Contact Phone (Park & Sale)');
            }

            // 3. Mandatory Commercial Pricing & Staff Assignment
            const sellingPrice = parseFloat(formObj.selling_price);
            if (isNaN(sellingPrice) || sellingPrice <= 0) addErr('selling_price', 'Target Selling Price BHD (Must be greater than 0)');
            if (!formObj.assigned_staff) addErr('assigned_staff', 'Assigned Salesperson / Staff');

            if (errors.length > 0) {
                const errorItems = errors.map(err => '<li class="mb-1">' + err.label + '</li>').join('');
                if (window.Swal) {
                    Swal.fire({
                        icon: 'warning',
                        title: 'Mandatory Information Required',
                        html: '<div class="text-start">' +
                            '<p class="mb-2 text-dark">Please complete all required vehicle specifications, source terms, and documentation:</p>' +
                            '<div class="p-3 bg-light rounded border border-danger-subtle mb-2" style="max-height: 220px; overflow-y: auto;">' +
                            '<ul class="text-danger mb-0 ps-3 fw-semibold" style="font-size: 13px;">' + errorItems + '</ul>' +
                            '</div>' +
                            '<small class="text-muted"><i class="fas fa-info-circle me-1 text-primary"></i> Highlighted with a red border on the form.</small>' +
                            '</div>',
                        confirmButtonText: '<i class="fas fa-arrow-down me-1"></i> Review Required Fields',
                        confirmButtonColor: '#2563eb'
                    }).then(() => {
                        if (errors[0] && errors[0].el) {
                            errors[0].el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            errors[0].el.focus();
                        }
                    });
                } else {
                    alert('Please fill all mandatory fields: ' + errors.map(e => e.label).join(', '));
                }
                return null;
            }

            return formObj;
        }

        // ============================================
        // AUDIT PREVIEW MODAL RENDERING
        // ============================================
        function renderPreviewModal(formObj, form) {
            const isParkSale = formObj.purchase_source === 'park_and_sale';
            const sourceLabel = isParkSale ? 'Park & Sale (Consignment)' : 'Own Source (Direct Purchase)';
            const sourceBadgeClass = isParkSale ? 'bg-warning text-dark' : 'bg-primary text-white';

            const sellingPrice = parseFloat(formObj.selling_price) || 0;
            const costOrReserve = isParkSale 
                ? (parseFloat(formObj.agreed_owner_reserve) || 0)
                : (parseFloat(formObj.purchase_price) || 0);
            const profit = sellingPrice - costOrReserve;
            const profitPct = costOrReserve > 0 ? ((profit / costOrReserve) * 100).toFixed(1) : '0.0';

            // Insurance & Legal
            const insExpiry = formObj.insurance_expiry_date || '';
            const today = new Date();
            today.setHours(0,0,0,0);
            let isLegalValid = false;
            if (insExpiry) {
                const expDate = new Date(insExpiry);
                expDate.setHours(0,0,0,0);
                isLegalValid = expDate >= today;
            }
            const legalStatusBadge = isLegalValid
                ? '<span class="badge bg-success px-2 py-1"><i class="fas fa-check-circle me-1"></i> Valid / Registered</span>'
                : '<span class="badge bg-danger px-2 py-1"><i class="fas fa-exclamation-triangle me-1"></i> ' + (insExpiry ? 'Expired' : 'Pending Date') + '</span>';

            // Staff Name
            const staffSelect = document.getElementById('assignedStaffSelect');
            const staffName = staffSelect && staffSelect.selectedOptions[0] ? staffSelect.selectedOptions[0].text : (formObj.assigned_staff || 'Unassigned');

            // Files
            const rcFiles = Array.from((document.getElementById('vehicleRcInput') || {}).files || []);
            const insFiles = Array.from((document.getElementById('insuranceDocsInput') || {}).files || []);
            const invFiles = Array.from((document.getElementById('invoiceDocsInput') || {}).files || []);
            const mediaFiles = Array.from((document.getElementById('vehicleImagesInput') || {}).files || []);

            const renderFilesList = (files, existingName, emptyText) => {
                if (files.length > 0) {
                    return files.map(f => '<span class="badge bg-light text-dark border me-1 mb-1"><i class="fas fa-paperclip text-primary me-1"></i> ' + f.name + '</span>').join('');
                } else if (existingName) {
                    return '<span class="badge bg-info text-dark border me-1 mb-1"><i class="fas fa-check text-success me-1"></i> On File: ' + existingName + '</span>';
                }
                return '<span class="text-muted fst-italic" style="font-size:12px;">' + (emptyText || 'None attached') + '</span>';
            };

            const existingRc = editVehicleId ? window._currentEditingVehicleDocRc : '';

            const previewHtml = `
                <!-- Header Vehicle Summary Card -->
                <div class="card p-3 mb-3 border-0 shadow-sm" style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); color: #fff; border-radius: 10px;">
                    <div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
                        <div>
                            <span class="badge ${sourceBadgeClass} mb-1.5 fw-bold text-uppercase" style="letter-spacing: 0.5px;">${sourceLabel}</span>
                            <h4 class="mb-1 text-white fw-bold">${formObj.year || ''} ${formObj.make || ''} ${formObj.model || ''} <span class="fw-normal text-white-50">${formObj.variant || ''}</span></h4>
                            <div class="d-flex align-items-center gap-2 flex-wrap" style="font-size: 13px;">
                                <span class="badge bg-dark border border-secondary text-white"><i class="fas fa-id-card text-warning me-1"></i> Plate: <strong>${formObj.plate_number}</strong></span>
                                <span class="badge bg-dark border border-secondary text-white-50"><i class="fas fa-barcode text-info me-1"></i> VIN: <span class="text-white">${formObj.chassis_no}</span></span>
                                <span class="badge bg-dark border border-secondary text-white-50">Stock ID: <span class="text-white">${formObj.vehicle_id}</span></span>
                            </div>
                        </div>
                        <div class="text-end">
                            <small class="text-white-50 text-uppercase d-block" style="font-size: 10.5px; letter-spacing: 0.5px;">Target Selling Price</small>
                            <h3 class="mb-0 text-success fw-bold">BHD ${sellingPrice.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</h3>
                            <div class="mt-1">${legalStatusBadge}</div>
                        </div>
                    </div>
                </div>

                <div class="row g-3">
                    <!-- Column 1: Technical Specs -->
                    <div class="col-lg-6">
                        <div class="preview-section-card">
                            <h6 class="fw-bold mb-3 d-flex align-items-center text-primary">
                                <i class="fas fa-car me-2"></i> 1. Vehicle Technical Specifications
                            </h6>
                            <div class="row g-2">
                                <div class="col-6">
                                    <div class="preview-label">Make &amp; Model</div>
                                    <div class="preview-val">${formObj.make} ${formObj.model}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Year of Manufacture</div>
                                    <div class="preview-val">${formObj.year}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Fuel Type</div>
                                    <div class="preview-val text-capitalize">${formObj.fuel_type}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Transmission</div>
                                    <div class="preview-val text-capitalize">${formObj.transmission}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Exterior Color</div>
                                    <div class="preview-val">${formObj.color || 'Standard / Unspecified'}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Odometer (KM)</div>
                                    <div class="preview-val">${formObj.mileage ? Number(formObj.mileage).toLocaleString() + ' KM' : '0 KM'}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Engine Number</div>
                                    <div class="preview-val">${formObj.engine_no || 'N/A'}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Classification</div>
                                    <div class="preview-val text-capitalize">${formObj.classification || 'Used'}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Column 2: Source & Financials -->
                    <div class="col-lg-6">
                        <div class="preview-section-card">
                            <h6 class="fw-bold mb-3 d-flex align-items-center text-success">
                                <i class="fas fa-hand-holding-usd me-2"></i> 2. Source Terms &amp; Financials
                            </h6>
                            <div class="row g-2">
                                <div class="col-6">
                                    <div class="preview-label">Acquisition Channel</div>
                                    <div class="preview-val">${sourceLabel}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Assigned Salesperson</div>
                                    <div class="preview-val">${staffName}</div>
                                </div>
                                ${isParkSale ? `
                                <div class="col-6">
                                    <div class="preview-label">Consignor / Owner</div>
                                    <div class="preview-val">${formObj.seller_name || 'N/A'}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Owner Contact &amp; CPR</div>
                                    <div class="preview-val">${formObj.consignor_phone || '-'} &bull; ${formObj.consignor_cpr || '-'}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Agreed Reserve for Owner</div>
                                    <div class="preview-val text-danger fw-bold">BHD ${costOrReserve.toLocaleString(undefined, { minimumFractionDigits: 3 })}</div>
                                </div>
                                ` : `
                                <div class="col-6">
                                    <div class="preview-label">Purchased From</div>
                                    <div class="preview-val">${formObj.supplier_name || 'N/A'}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Seller CR / CPR &amp; Phone</div>
                                    <div class="preview-val">${formObj.supplier_cr || 'N/A'} &bull; ${formObj.supplier_phone || 'N/A'}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Purchase Date</div>
                                    <div class="preview-val">${formObj.purchase_date || 'N/A'}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Purchase Cost</div>
                                    <div class="preview-val text-danger fw-bold">BHD ${costOrReserve.toLocaleString(undefined, { minimumFractionDigits: 3 })}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">VAT Scheme</div>
                                    <div class="preview-val">${parseFloat(formObj.vat_percentage) || 0}% (BHD ${(parseFloat(formObj.vat_amount) || 0).toFixed(3)})</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Purchase Payment</div>
                                    <div class="preview-val">
                                        <span class="badge ${formObj.purchase_payment_status === 'Paid' ? 'bg-success' : (formObj.purchase_payment_status === 'Partial' ? 'bg-warning text-dark' : 'bg-danger')}">${formObj.purchase_payment_status || 'Paid'}</span>
                                        &nbsp;Paid: BHD ${(parseFloat(formObj.purchase_paid_amount) || 0).toFixed(3)} | Due: BHD ${(parseFloat(formObj.purchase_balance_due) || 0).toFixed(3)}
                                    </div>
                                </div>
                                `}
                                <div class="col-6">
                                    <div class="preview-label">Target Selling Price</div>
                                    <div class="preview-val text-success fw-bold">BHD ${sellingPrice.toLocaleString(undefined, { minimumFractionDigits: 3 })}</div>
                                </div>
                                <div class="col-12 mt-2 pt-2 border-top">
                                    <div class="d-flex align-items-center justify-content-between p-2 rounded" style="background: #f8fafc; border: 1px dashed #cbd5e1;">
                                        <span class="preview-label mb-0">Projected Showroom Margin:</span>
                                        <span class="badge ${profit >= 0 ? 'bg-success' : 'bg-danger'} fs-6 fw-bold">
                                            BHD ${profit.toLocaleString(undefined, { minimumFractionDigits: 3 })} (${profitPct}%)
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Column 3: Insurance & Compliance -->
                    <div class="col-lg-6">
                        <div class="preview-section-card">
                            <h6 class="fw-bold mb-3 d-flex align-items-center text-info">
                                <i class="fas fa-shield-alt me-2"></i> 3. Insurance &amp; Legal Compliance
                            </h6>
                            <div class="row g-2">
                                <div class="col-6">
                                    <div class="preview-label">Insurance Provider</div>
                                    <div class="preview-val">${formObj.insurance_provider || 'Not Provided'}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Insurance Expiry Date</div>
                                    <div class="preview-val">${formObj.insurance_expiry_date || 'Not Provided'}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Calculated Legal Status</div>
                                    <div class="mt-1">${legalStatusBadge}</div>
                                </div>
                                <div class="col-6">
                                    <div class="preview-label">Stock Status</div>
                                    <div class="preview-val text-capitalize"><span class="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">${formObj.status || 'Available'}</span></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Column 4: Documentation Attachments -->
                    <div class="col-lg-6">
                        <div class="preview-section-card">
                            <h6 class="fw-bold mb-3 d-flex align-items-center text-dark">
                                <i class="fas fa-folder-open me-2"></i> 4. Documentation Attachments
                            </h6>
                            <div class="d-flex flex-column gap-2">
                                <div>
                                    <div class="preview-label">Vehicle RC <span class="text-danger">*</span> (${rcFiles.length} uploaded)</div>
                                    <div>${renderFilesList(rcFiles, existingRc, 'Missing RC Document')}</div>
                                </div>
                                <div>
                                    <div class="preview-label">Insurance Documents (${insFiles.length} uploaded)</div>
                                    <div>${renderFilesList(insFiles, '', 'None')}</div>
                                </div>
                                <div>
                                    <div class="preview-label">Invoice &amp; Customs Documents (${invFiles.length} uploaded)</div>
                                    <div>${renderFilesList(invFiles, '', 'None')}</div>
                                </div>
                                <div>
                                    <div class="preview-label">Condition Media (${mediaFiles.length} uploaded)</div>
                                    <div>${renderFilesList(mediaFiles, '', 'No images or videos')}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            const modalBody = document.getElementById('vehiclePreviewModalBody');
            if (modalBody) modalBody.innerHTML = previewHtml;

            const modalEl = document.getElementById('vehiclePreviewModal');
            if (modalEl) {
                const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
                modal.show();
            }
        }

        // ============================================
        // COMMIT VEHICLE RECORD (AFTER PREVIEW CONFIRMATION)
        // ============================================
        async function commitVehicleCreation() {
            if (!pendingSubmissionData) return;
            const formObject = pendingSubmissionData.formObject;
            const form = pendingSubmissionData.form;

            const confirmBtn = document.getElementById('btnConfirmCreateVehicle');
            if (confirmBtn) {
                confirmBtn.disabled = true;
                confirmBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Saving to Inventory...';
            }

            const inventoryStatusMap = {
                available: 'In Stock',
                sold: 'Sold',
                returned: 'Returned',
                park_and_sell: 'Park & Sale'
            };

            const rcFiles = (document.getElementById('vehicleRcInput') || {}).files || [];
            const insFiles = (document.getElementById('insuranceDocsInput') || {}).files || [];
            const invFiles = (document.getElementById('invoiceDocsInput') || {}).files || [];
            const mediaFiles = (document.getElementById('vehicleImagesInput') || {}).files || [];

            let uploadedRc = [], uploadedIns = [], uploadedInv = [], uploadedMedia = [];
            if (window.SaharaAPI && typeof window.SaharaAPI.uploadFiles === 'function') {
                try {
                    [uploadedRc, uploadedIns, uploadedInv, uploadedMedia] = await Promise.all([
                        window.SaharaAPI.uploadFiles(rcFiles, 'vehicles/rc'),
                        window.SaharaAPI.uploadFiles(insFiles, 'vehicles/insurance'),
                        window.SaharaAPI.uploadFiles(invFiles, 'vehicles/invoices'),
                        window.SaharaAPI.uploadFiles(mediaFiles, 'vehicles/media')
                    ]);
                } catch (uploadErr) {
                    console.warn('File upload failed:', uploadErr);
                }
            }

            let vehicleData = {
                vehicle_id: formObject.vehicle_id,
                plate_number: formObject.plate_number || '',
                chassis_no: formObject.chassis_no ? formObject.chassis_no.toUpperCase().trim() : '',
                engine_no: formObject.engine_no || '',
                engine_size: formObject.engine_size || '',
                mileage: formObject.mileage || '',
                make: formObject.make,
                model: formObject.model,
                variant: formObject.variant || '',
                year: formObject.year,
                color: formObject.color || '',
                fuel_type: formObject.fuel_type || 'petrol',
                transmission: formObject.transmission || 'automatic',
                classification: formObject.classification || 'used',
                condition_grade: formObject.condition_grade || 'Good',
                keys_count: formObject.keys_count !== undefined && formObject.keys_count !== '' ? parseInt(formObject.keys_count, 10) : 2,
                purchase_source: formObject.purchase_source || '',
                entry_date: formObject.entry_date || formObject.purchase_date || new Date().toISOString().slice(0, 10),
                purchase_date: formObject.purchase_date || formObject.entry_date || '',
                purchase_price: parseFloat(formObject.purchase_price) || 0,
                vat_percentage: parseFloat(formObject.vat_percentage) || 0,
                vat_amount: parseFloat(formObject.vat_amount) || 0,
                selling_price: parseFloat(formObject.selling_price) || 0,
                target_selling_price: parseFloat(formObject.selling_price) || 0,
                min_selling_price: parseFloat(formObject.min_selling_price) || 0,
                agreed_owner_reserve: parseFloat(formObject.agreed_owner_reserve) || 0,
                consignor_name: formObject.seller_name || '',
                consignor_cpr: formObject.consignor_cpr || '',
                consignor_phone: formObject.consignor_phone || '',
                consignment_terms: formObject.consignment_terms || '',
                passing_expiry_date: formObject.passing_expiry_date || '',
                location: formObject.location || '',
                assigned_staff: formObject.assigned_staff || '',
                status: formObject.status,
                stock_status: inventoryStatusMap[formObject.status] || 'In Stock',
                created_at: new Date().toISOString()
            };

            // Add status-specific details
            if (formObject.status === 'available') {
                const insActive = formObject.legal_status === 'valid' || (formObject.insurance_expiry_date && new Date(formObject.insurance_expiry_date) >= new Date());
                vehicleData.available_details = {
                    stock_age: 0,
                    insurance_status: insActive ? 'active' : (formObject.insurance_expiry_date ? 'expired' : 'none'),
                    ad_status: formObject.ad_status || 'not_started'
                };
            } else if (formObject.status === 'sold') {
                vehicleData.sold_details = {
                    customer_id: formObject.sold_customer_id || '',
                    invoice_number: formObject.invoice_number || 'INV-' + Date.now(),
                    vat_details: formObject.sold_vat_details || '',
                    profit: parseFloat(formObject.profit) || 0,
                    payment_status: formObject.payment_status || 'pending'
                };
            } else if (formObject.status === 'returned') {
                vehicleData.returned_details = {
                    return_reason: formObject.return_reason || '',
                    condition_report: formObject.condition_report || '',
                    restock_status: formObject.restock_status || 'pending'
                };
                if (formObject.restock_status === 'completed') {
                    vehicleData.status = 'available';
                    vehicleData.available_details = {
                        stock_age: 0,
                        insurance_status: formObject.insurance_status || 'none',
                        ad_status: 'not_started'
                    };
                }
            } else if (formObject.status === 'park_and_sell') {
                vehicleData.consignment_details = {
                    customer_id: formObject.consignment_customer_id || '',
                    commission_agreement: formObject.commission_agreement || ''
                };
            }

            // Insurance details
            vehicleData.insurance = {
                provider: formObject.insurance_provider || '',
                expiry_date: formObject.insurance_expiry_date || '',
                legal_status: formObject.legal_status || ''
            };

            const existingDocs = (editVehicleId && window._currentEditingVehicleDocs) ? window._currentEditingVehicleDocs : {};
            const existingRc = editVehicleId ? (window._currentEditingVehicleDocRc || existingDocs.vehicle_rc_filename || '') : '';
            const storedRc = (rcFiles.length > 0 && window.SaharaERP?.readFilesAsStoredList) ? await SaharaERP.readFilesAsStoredList(rcFiles) : (existingDocs.rc_files || []);
            const storedIns = (insFiles.length > 0 && window.SaharaERP?.readFilesAsStoredList) ? await SaharaERP.readFilesAsStoredList(insFiles) : (existingDocs.insurance_files || []);
            const storedInv = (invFiles.length > 0 && window.SaharaERP?.readFilesAsStoredList) ? await SaharaERP.readFilesAsStoredList(invFiles) : (existingDocs.invoice_files || []);
            const storedMedia = (mediaFiles.length > 0 && window.SaharaERP?.readFilesAsStoredList) ? await SaharaERP.readFilesAsStoredList(mediaFiles) : (existingDocs.media_files || []);

            const apiDocumentsPayload = {
                linked_customer_id: formObject.linked_customer_id || existingDocs.linked_customer_id || '',
                vehicle_rc_filename: rcFiles.length > 0 ? Array.from(rcFiles).map(f => f.name).join(', ') : existingRc,
                insurance_docs_filename: insFiles.length > 0 ? Array.from(insFiles).map(f => f.name).join(', ') : (existingDocs.insurance_docs_filename || ''),
                invoice_docs_filename: invFiles.length > 0 ? Array.from(invFiles).map(f => f.name).join(', ') : (existingDocs.invoice_docs_filename || ''),
                vehicle_images_count: mediaFiles.length > 0 ? mediaFiles.length : (existingDocs.vehicle_images_count || 0),
                rc_files: uploadedRc.length > 0 ? uploadedRc : (existingDocs.rc_files || []),
                insurance_files: uploadedIns.length > 0 ? uploadedIns : (existingDocs.insurance_files || []),
                invoice_files: uploadedInv.length > 0 ? uploadedInv : (existingDocs.invoice_files || []),
                media_files: uploadedMedia.length > 0 ? uploadedMedia : (existingDocs.media_files || [])
            };

            vehicleData.documents = {
                linked_customer_id: apiDocumentsPayload.linked_customer_id,
                vehicle_rc_filename: apiDocumentsPayload.vehicle_rc_filename,
                insurance_docs_filename: apiDocumentsPayload.insurance_docs_filename,
                invoice_docs_filename: apiDocumentsPayload.invoice_docs_filename,
                vehicle_images_count: apiDocumentsPayload.vehicle_images_count,
                rc_files: storedRc,
                insurance_files: storedIns,
                invoice_files: storedInv,
                media_files: storedMedia
            };

            // Save to localStorage
            let vehicles = getStoredData('vehicle_data');
            let existingIdx = -1;
            if (editVehicleId) {
                existingIdx = vehicles.findIndex(item =>
                    (item.vehicle_id && item.vehicle_id.toLowerCase() === editVehicleId.toLowerCase()) ||
                    (item.stock_no && item.stock_no.toLowerCase() === editVehicleId.toLowerCase()) ||
                    (item.id && String(item.id) === String(editVehicleId))
                );
            }

            if (existingIdx !== -1) {
                vehicleData.id = vehicles[existingIdx].id || undefined;
                vehicleData.created_at = vehicles[existingIdx].created_at || new Date().toISOString();
                vehicleData.updated_at = new Date().toISOString();
                vehicles[existingIdx] = Object.assign({}, vehicles[existingIdx], vehicleData);
            } else {
                vehicles.push(vehicleData);
            }
            localStorage.setItem('vehicle_data', JSON.stringify(vehicles));
            if (window.SaharaERP) SaharaERP.upsertAutoNotifications();

            // Sync with Laravel backend
            if (window.SaharaAPI) {
                const payload = {
                    make: vehicleData.make,
                    model: vehicleData.model,
                    variant: vehicleData.variant || null,
                    year: parseInt(vehicleData.year) || 2024,
                    color: vehicleData.color,
                    mileage: parseInt(vehicleData.mileage) || 0,
                    engine_no: vehicleData.engine_no || null,
                    engine_size: vehicleData.engine_size || null,
                    fuel_type: vehicleData.fuel_type || null,
                    transmission: vehicleData.transmission || null,
                    classification: vehicleData.classification || 'used',
                    condition_grade: vehicleData.condition_grade || 'Good',
                    keys_count: vehicleData.keys_count,
                    entry_date: vehicleData.entry_date || null,
                    purchase_date: vehicleData.purchase_date || null,
                    vin: vehicleData.chassis_no || null,
                    chassis_no: vehicleData.chassis_no || null,
                    registration_no: vehicleData.plate_number || null,
                    plate_number: vehicleData.plate_number || null,
                    purchase_price: vehicleData.purchase_price,
                    vat_percentage: vehicleData.vat_percentage,
                    vat_amount: vehicleData.vat_amount,
                    target_selling_price: vehicleData.selling_price,
                    selling_price: vehicleData.selling_price,
                    min_selling_price: vehicleData.min_selling_price || 0,
                    agreed_owner_reserve: vehicleData.agreed_owner_reserve,
                    location: vehicleData.location || null,
                    assigned_staff: vehicleData.assigned_staff || null,
                    linked_customer_id: formObject.linked_customer_id || formObject.consignment_customer_id || null,
                    ownership_type: vehicleData.purchase_source === 'park_and_sale' ? 'park_and_sale' : 'own_inventory',
                    status: vehicleData.status === 'sold' ? 'sold' : (vehicleData.status === 'park_and_sell' ? 'available' : vehicleData.status),
                    consignor_name: vehicleData.consignor_name || null,
                    consignor_cpr: vehicleData.consignor_cpr || null,
                    consignor_phone: vehicleData.consignor_phone || null,
                    commission_agreement: formObject.commission_agreement || null,
                    consignment_terms: vehicleData.consignment_terms || null,
                    commission_type: formObject.commission_type || null,
                    commission_value: parseFloat(formObject.commission_value || 0) || 0,
                    passing_expiry_date: vehicleData.passing_expiry_date || null,
                    insurance_provider: formObject.insurance_provider || null,
                    insurance_status: formObject.legal_status || null,
                    insurance_expiry_date: formObject.insurance_expiry_date || null,
                    supplier_name: formObject.supplier_name || null,
                    supplier_cr: formObject.supplier_cr || null,
                    supplier_phone: formObject.supplier_phone || null,
                    type_of_cover: formObject.type_of_cover || null,
                    purchase_payment_status: formObject.purchase_payment_status || 'Paid',
                    purchase_paid_amount: parseFloat(formObject.purchase_paid_amount || 0) || 0,
                    purchase_balance_due: parseFloat(formObject.purchase_balance_due || 0) || 0,
                    documents: apiDocumentsPayload,
                    notes: existingIdx !== -1 ? 'Updated via Vehicle Stock form' : 'Registered via Vehicle Stock form'
                };

                if (existingIdx !== -1 && typeof window.SaharaAPI.vehicles?.update === 'function') {
                    const targetId = vehicles[existingIdx].id || vehicleData.vehicle_id || editVehicleId;
                    try {
                        await window.SaharaAPI.vehicles.update(targetId, payload);
                    } catch (err) {
                        console.warn('Backend update failed, saved locally:', err);
                    }
                } else if (typeof window.SaharaAPI.vehicles?.create === 'function') {
                    payload.vehicle_id = vehicleData.vehicle_id;
                    try {
                        const createdRes = await window.SaharaAPI.vehicles.create(payload);
                        if (createdRes && createdRes.success === false) {
                            throw new Error(createdRes.message || 'Backend rejected the vehicle payload.');
                        }
                        if (createdRes && createdRes.data && createdRes.data.stock_no && !vehicleData.stock_no) {
                            vehicleData.stock_no = createdRes.data.stock_no;
                        }
                    } catch (err) {
                        console.error('Backend vehicle create failed:', err);
                        if (window.Swal) {
                            Swal.fire({ icon: 'error', title: 'Database Save Failed', text: err.message || 'Backend rejected the vehicle payload.' });
                            return;
                        }
                    }
                }
            }

            // Auto-post or update Own Stock Vehicle Purchase in Expense Ledger & Accounting Ledger
            const pSource = String(vehicleData.purchase_source || '').toLowerCase();
            const pPrice = parseFloat(vehicleData.purchase_price || 0) || 0;
            const vVat = parseFloat(vehicleData.vat_amount || 0) || 0;
            if (pSource !== 'consignment' && pSource !== 'park_and_sale' && String(vehicleData.status || '').toLowerCase() !== 'park_and_sell' && pPrice > 0) {
                const totalPurchase = +(pPrice + vVat).toFixed(3);
                const pStatus = String(formObject.purchase_payment_status || vehicleData.purchase_payment_status || 'Paid');
                let paidAmt = parseFloat(formObject.purchase_paid_amount !== undefined ? formObject.purchase_paid_amount : vehicleData.purchase_paid_amount);
                if (Number.isNaN(paidAmt)) {
                    paidAmt = pStatus === 'Unpaid' ? 0 : totalPurchase;
                }
                paidAmt = Math.max(0, Math.min(totalPurchase, +paidAmt.toFixed(3)));
                const balDue = +(totalPurchase - paidAmt).toFixed(3);
                const resolvedStatus = balDue <= 0.001 ? 'Paid' : (paidAmt > 0.001 ? 'Partial' : 'Unpaid');
                const purDate = vehicleData.purchase_date || new Date().toISOString().split('T')[0];
                const stockKey = vehicleData.stock_no || ('STK-' + vehicleData.vehicle_id);
                const expId = 'EXP-VEH-' + stockKey;
                const vehTitle = `${vehicleData.make || ''} ${vehicleData.model || ''}${vehicleData.year ? ' (' + vehicleData.year + ')' : ''}`.trim();
                const expenses = JSON.parse(localStorage.getItem('expense_data') || '[]');
                const expIdx = expenses.findIndex(e => e.expense_id === expId || (e.vehicle_stock_no === stockKey && e.category === 'Vehicle Purchase'));

                const expEntry = {
                    expense_id: expId,
                    type: 'vehicle',
                    expense_type: 'vehicle_direct',
                    type_label: 'Vehicle Direct Purchase',
                    date: purDate,
                    category: 'Vehicle Purchase',
                    vehicle_id: stockKey,
                    vehicle_stock_no: stockKey,
                    vehicle_title: vehTitle,
                    vehicle_label: `${stockKey} — ${vehTitle}`.trim(),
                    payee_name: formObject.supplier_name || vehicleData.supplier_name || 'Vehicle Purchase',
                    payee_phone: formObject.supplier_phone || vehicleData.supplier_phone || '',
                    payee_cpr_cr: formObject.supplier_cr || vehicleData.supplier_cr || '',
                    vendor_invoice_ref: vehicleData.invoice_number || '',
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
                        note: 'Vehicle Purchase Payment'
                    }] : [],
                    description: `Own Stock Vehicle Purchase: ${vehicleData.make || ''} ${vehicleData.model || ''} (${stockKey})`,
                    created_at: new Date().toISOString()
                };

                if (expIdx !== -1) {
                    expenses[expIdx] = Object.assign({}, expenses[expIdx], expEntry, { created_at: expenses[expIdx].created_at || expEntry.created_at });
                } else {
                    expenses.unshift(expEntry);
                }
                localStorage.setItem('expense_data', JSON.stringify(expenses));

                if (existingIdx === -1 && paidAmt > 0) {
                    const txns = JSON.parse(localStorage.getItem('transaction_data') || '[]');
                    txns.unshift({
                        transaction_id: 'TXN-VEH-' + (stockKey || Date.now()),
                        transaction_date: purDate,
                        transaction_type: 'Expense',
                        category: 'Vehicle Purchase',
                        related_module: 'vehicles',
                        related_record: stockKey || vehicleData.vehicle_id || '',
                        method: 'Bank Transfer',
                        amount: paidAmt,
                        vat: vVat,
                        reference_id: vehicleData.invoice_number || stockKey || '',
                        description: `Own Stock Vehicle Purchase (${resolvedStatus}): ${vehicleData.make || ''} ${vehicleData.model || ''} (${stockKey})`,
                        created_at: new Date().toISOString()
                    });
                    localStorage.setItem('transaction_data', JSON.stringify(txns));
                }
            }

            // Close preview modal
            const modalEl = document.getElementById('vehiclePreviewModal');
            if (modalEl) {
                const modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();
            }

            const isEdit = existingIdx !== -1;
            const successMsg = isEdit 
                ? `Vehicle <strong>${vehicleData.make} ${vehicleData.model}</strong> (${vehicleData.plate_number}) details successfully updated.`
                : `Vehicle <strong>${vehicleData.make} ${vehicleData.model}</strong> (${vehicleData.plate_number}) successfully registered in inventory.`;

            if (window.Swal) {
                Swal.fire({
                    icon: 'success',
                    title: isEdit ? 'Vehicle Updated!' : 'Vehicle Stock Registered!',
                    html: successMsg,
                    showConfirmButton: true,
                    confirmButtonText: '<i class="fas fa-list me-1"></i> Go to Vehicle Inventory',
                    confirmButtonColor: '#10b981',
                    timer: 2800,
                    timerProgressBar: true
                }).then(() => {
                    window.location.href = 'tables/vehicle-tables.html';
                });
            } else {
                alert('Vehicle saved successfully!');
                window.location.href = 'tables/vehicle-tables.html';
            }

            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.innerHTML = isEdit
                    ? '<i class="fas fa-check-circle me-1"></i> Confirm & Update Vehicle Record'
                    : '<i class="fas fa-check-circle me-1"></i> Confirm & Create Vehicle Record';
            }
        }

        // ============================================
        // INITIALIZE VEHICLE FORM HANDLERS
        // ============================================
        function initVehicleFormModule() {
            const vehicleForm = document.getElementById('vehicleForm');
            if (!vehicleForm) return;

            // Setup multi-file size & format validations
            setupFileValidation('vehicleRcInput', 'vehicleRcBadge', 'vehicleRcList', false);
            setupFileValidation('insuranceDocsInput', 'insuranceDocsBadge', 'insuranceDocsList', false);
            setupFileValidation('invoiceDocsInput', 'invoiceDocsBadge', 'invoiceDocsList', false);
            setupFileValidation('vehicleImagesInput', 'vehicleImagesBadge', 'vehicleImagesList', true);

            // Trigger preview handler
            function handlePreviewTrigger(e) {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                const formObj = validateVehicleForm(vehicleForm);
                if (!formObj) return; // Validation failed, warning already presented

                pendingSubmissionData = { formObject: formObj, form: vehicleForm };
                renderPreviewModal(formObj, vehicleForm);
            }

            // Button triggers preview
            const previewBtn = document.getElementById('btnPreviewVehicle');
            if (previewBtn) {
                previewBtn.addEventListener('click', handlePreviewTrigger);
            }

            // Form submit also triggers preview (e.g. on Enter key press)
            vehicleForm.addEventListener('submit', handlePreviewTrigger);

            // Modal confirm button executes final creation
            const confirmBtn = document.getElementById('btnConfirmCreateVehicle');
            if (confirmBtn) {
                confirmBtn.addEventListener('click', commitVehicleCreation);
            }
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initVehicleFormModule);
        } else {
            initVehicleFormModule();
        }

        // ============================================
        // CONDITIONAL FIELDS FOR PURCHASE SOURCE
        // ============================================
        const sourceSelect = document.getElementById('purchaseSourceSelect');
        const parkSaleFields = document.querySelectorAll('.park-sale-field');
        const ownSourceFields = document.querySelectorAll('.own-source-field');

        function toggleSourceFields() {
            if (!sourceSelect) return;
            const isParkSale = sourceSelect.value === 'park_and_sale';
            const isOwnSource = sourceSelect.value === 'direct';

            parkSaleFields.forEach(el => el.style.display = isParkSale ? 'block' : 'none');
            ownSourceFields.forEach(el => el.style.display = isOwnSource ? 'block' : 'none');

            if (parkAndSaleSection) {
                const statusVal = vehicleStatus ? vehicleStatus.value : 'available';
                parkAndSaleSection.style.display = (isParkSale || statusVal === 'park_and_sell') ? 'block' : 'none';
            }

            ['supplier_name', 'supplier_cr', 'supplier_phone', 'purchase_date', 'purchase_price'].forEach(name => {
                const input = document.querySelector(`[name="${name}"]`);
                if (input) {
                    if (isOwnSource) input.setAttribute('required', 'required');
                    else input.removeAttribute('required');
                }
            });
            ['seller_name', 'consignor_phone', 'agreed_owner_reserve'].forEach(name => {
                const input = document.querySelector(`[name="${name}"]`);
                if (input) {
                    if (isParkSale) input.setAttribute('required', 'required');
                    else input.removeAttribute('required');
                }
            });
        }

        if (sourceSelect) {
            sourceSelect.addEventListener('change', toggleSourceFields);
            toggleSourceFields(); // Initial call
        }

        // ============================================
        // STOCK AGE AUTO-CALCULATION
        // ============================================
        const purchaseDateInput = document.querySelector('input[name="purchase_date"]');
        const stockAgeInput = document.querySelector('input[name="stock_age"]');

        function calculateStockAge() {
            const purchaseDate = purchaseDateInput.value;
            if (purchaseDate && stockAgeInput) {
                const start = new Date(purchaseDate);
                const today = new Date();
                const diff = Math.ceil((today - start) / (1000 * 60 * 60 * 24));
                stockAgeInput.value = diff >= 0 ? diff : '';
            }
        }

        if (purchaseDateInput) {
            purchaseDateInput.addEventListener('change', calculateStockAge);
            purchaseDateInput.addEventListener('input', calculateStockAge);
        }

        // Dynamic Documentation visibility & mandatory rules based on selection
        function setFieldMandatory(colEl, inputEl, show, mandatory) {
            if (!colEl || !inputEl) return;
            colEl.style.display = show ? '' : 'none';
            if (show && mandatory) {
                inputEl.setAttribute('required', 'required');
            } else {
                inputEl.removeAttribute('required');
                inputEl.classList.remove('is-invalid');
            }
            const lbl = colEl.querySelector('label.form-label');
            if (lbl) {
                const star = lbl.querySelector('.dyn-req-star');
                if (show && mandatory && !star) {
                    const s = document.createElement('span');
                    s.className = 'text-danger dyn-req-star ms-1';
                    s.textContent = '*';
                    lbl.appendChild(s);
                } else if ((!show || !mandatory) && star) {
                    star.remove();
                }
            }
        }

        function syncDocumentationFields() {
            const src = (document.querySelector('select[name="purchase_source"]')?.value || '').toLowerCase();
            const st = (document.querySelector('select[name="status"]')?.value || '').toLowerCase();
            const insProv = (document.querySelector('select[name="insurance_provider"]')?.value || '').trim();
            const insCover = (document.querySelector('select[name="type_of_cover"]')?.value || '').trim();
            const insExp = (document.getElementById('insuranceExpiryDate')?.value || '').trim();

            const insInput = document.getElementById('insuranceDocsInput');
            const insCol = insInput?.closest('.col-md-4');
            const hasInsurance = !!(insProv || insCover || insExp);
            setFieldMandatory(insCol, insInput, hasInsurance, hasInsurance && !editVehicleId);

            const custSelect = document.querySelector('select[name="linked_customer_id"]');
            const custCol = custSelect?.closest('.col-md-4');
            const needsCustomer = (src === 'consignment' || src === 'park_and_sale' || st === 'park_and_sell' || st === 'sold');
            setFieldMandatory(custCol, custSelect, needsCustomer, false);

            const invInput = document.getElementById('invoiceDocsInput');
            const invCol = invInput?.closest('.col-md-5');
            const isConsignment = (src === 'consignment' || st === 'park_and_sell');
            const showInvoice = !isConsignment && !!src;
            setFieldMandatory(invCol, invInput, showInvoice, showInvoice && !editVehicleId);
        }

        ['select[name="purchase_source"]', 'select[name="status"]', 'select[name="insurance_provider"]', 'select[name="type_of_cover"]', '#insuranceExpiryDate'].forEach(sel => {
            const el = document.querySelector(sel);
            if (el) {
                el.addEventListener('change', syncDocumentationFields);
                el.addEventListener('input', syncDocumentationFields);
            }
        });
        syncDocumentationFields();

        // Purchase Full / Partial / Unpaid Payment Flow
        const purPriceEl = document.querySelector('input[name="purchase_price"]');
        const purVatPctEl = document.querySelector('input[name="vat_percentage"]');
        const purVatAmtEl = document.getElementById('vatAmount');
        const purStatusEl = document.getElementById('purchasePaymentStatus');
        const purPaidEl = document.getElementById('purchasePaidAmount');
        const purBalEl = document.getElementById('purchaseBalanceDue');
        const btnPayFullPur = document.getElementById('btnPayFullPurchase');

        function syncPurchasePayment(fromUserInput) {
            const p = parseFloat(purPriceEl?.value || 0) || 0;
            const v = parseFloat(purVatAmtEl?.value || 0) || 0;
            const total = +(p + v).toFixed(3);
            if (!purStatusEl || !purPaidEl || !purBalEl) return;

            if (!fromUserInput) {
                if (purStatusEl.value === 'Paid') {
                    purPaidEl.value = total > 0 ? total.toFixed(3) : '0.000';
                    purPaidEl.readOnly = true;
                } else if (purStatusEl.value === 'Unpaid') {
                    purPaidEl.value = '0.000';
                    purPaidEl.readOnly = true;
                } else {
                    purPaidEl.readOnly = false;
                }
            }
            let paid = parseFloat(purPaidEl.value || 0) || 0;
            if (paid > total) {
                paid = total;
                purPaidEl.value = total.toFixed(3);
            }
            if (paid < 0) {
                paid = 0;
                purPaidEl.value = '0.000';
            }
            purBalEl.value = Math.max(0, total - paid).toFixed(3);
        }

        if (purStatusEl) purStatusEl.addEventListener('change', () => syncPurchasePayment(false));
        if (purPaidEl) purPaidEl.addEventListener('input', () => syncPurchasePayment(true));
        if (purPriceEl) purPriceEl.addEventListener('input', () => syncPurchasePayment(purStatusEl?.value === 'Partial'));
        if (purVatPctEl) purVatPctEl.addEventListener('input', () => setTimeout(() => syncPurchasePayment(purStatusEl?.value === 'Partial'), 10));
        if (btnPayFullPur) {
            btnPayFullPur.addEventListener('click', () => {
                if (purStatusEl) purStatusEl.value = 'Paid';
                syncPurchasePayment(false);

        // Duplicate check for Plate Number, Chassis/VIN, and Engine No against existing vehicle_data
        function checkVehicleDuplicate(fieldName, label) {
            const input = document.querySelector(`input[name="${fieldName}"]`);
            if (!input) return true;
            const val = String(input.value || '').trim().toLowerCase();
            if (!val) return true;

            const vehicles = getStoredData('vehicle_data') || [];
            const dup = vehicles.find(v => {
                if (editVehicleId && (v.vehicle_id === editVehicleId || v.id === editVehicleId || v.stock_no === editVehicleId)) {
                    return false;
                }
                const existing = String(v[fieldName] || '').trim().toLowerCase();
                return existing && existing === val;
            });

            const parent = input.closest('.input-group')?.parentElement || input.parentElement;
            const oldFb = parent?.querySelector('.veh-dup-feedback');
            if (oldFb) oldFb.remove();

            if (dup) {
                input.classList.add('is-invalid');
                const fb = document.createElement('div');
                fb.className = 'invalid-feedback d-block veh-dup-feedback';
                fb.style.fontSize = '12px';
                fb.textContent = `${label} "${input.value.trim()}" already exists in Vehicle Inventory (${dup.stock_no || dup.vehicle_id || 'Existing'}).`;
                const ig = input.closest('.input-group');
                if (ig) ig.insertAdjacentElement('afterend', fb);
                else input.insertAdjacentElement('afterend', fb);
                return false;
            }
            return true;
        }

        [
            ['plate_number', 'Vehicle Plate Number'],
            ['chassis_no', 'Chassis / VIN'],
            ['engine_no', 'Engine No']
        ].forEach(([fname, flabel]) => {
            const el = document.querySelector(`input[name="${fname}"]`);
            if (el) {
                el.addEventListener('blur', () => checkVehicleDuplicate(fname, flabel));
                el.addEventListener('input', () => checkVehicleDuplicate(fname, flabel));
            }
        });

        vehicleForm.addEventListener('submit', function (e) {
            const okPlate = checkVehicleDuplicate('plate_number', 'Vehicle Plate Number');
            const okChassis = checkVehicleDuplicate('chassis_no', 'Chassis / VIN');
            const okEngine = checkVehicleDuplicate('engine_no', 'Engine No');
            if (!okPlate || !okChassis || !okEngine) {
                e.preventDefault();
                e.stopImmediatePropagation();
            }
        }, true);
            });
        }
        syncPurchasePayment(false);

        // Duplicate check for Plate Number, Chassis/VIN, and Engine No against existing vehicle_data
        function checkVehicleDuplicate(fieldName, label) {
            const input = document.querySelector(`input[name="${fieldName}"]`);
            if (!input) return true;
            const val = String(input.value || '').trim().toLowerCase();
            if (!val) return true;

            const vehicles = getStoredData('vehicle_data') || [];
            const dup = vehicles.find(v => {
                if (editVehicleId && (v.vehicle_id === editVehicleId || v.id === editVehicleId || v.stock_no === editVehicleId)) {
                    return false;
                }
                const existing = String(v[fieldName] || '').trim().toLowerCase();
                return existing && existing === val;
            });

            const parent = input.closest('.input-group')?.parentElement || input.parentElement;
            const oldFb = parent?.querySelector('.veh-dup-feedback');
            if (oldFb) oldFb.remove();

            if (dup) {
                input.classList.add('is-invalid');
                const fb = document.createElement('div');
                fb.className = 'invalid-feedback d-block veh-dup-feedback';
                fb.style.fontSize = '12px';
                fb.textContent = `${label} "${input.value.trim()}" already exists in Vehicle Inventory (${dup.stock_no || dup.vehicle_id || 'Existing'}).`;
                const ig = input.closest('.input-group');
                if (ig) ig.insertAdjacentElement('afterend', fb);
                else input.insertAdjacentElement('afterend', fb);
                return false;
            }
            return true;
        }

        [
            ['plate_number', 'Vehicle Plate Number'],
            ['chassis_no', 'Chassis / VIN'],
            ['engine_no', 'Engine No']
        ].forEach(([fname, flabel]) => {
            const el = document.querySelector(`input[name="${fname}"]`);
            if (el) {
                el.addEventListener('blur', () => checkVehicleDuplicate(fname, flabel));
                el.addEventListener('input', () => checkVehicleDuplicate(fname, flabel));
            }
        });

        vehicleForm.addEventListener('submit', function (e) {
            const okPlate = checkVehicleDuplicate('plate_number', 'Vehicle Plate Number');
            const okChassis = checkVehicleDuplicate('chassis_no', 'Chassis / VIN');
            const okEngine = checkVehicleDuplicate('engine_no', 'Engine No');
            if (!okPlate || !okChassis || !okEngine) {
                e.preventDefault();
                e.stopImmediatePropagation();
            }
        }, true);



    // Attach to global window scope for modular access
    window.calculateVAT = calculateVAT;
    window.hideAllSections = hideAllSections;
    window.showSectionBasedOnStatus = showSectionBasedOnStatus;
    window.generateVehicleID = generateVehicleID;
    window.initEditVehicleMode = initEditVehicleMode;
    window.fillVehicleForm = fillVehicleForm;
    window.checkAndAutoFillInsurance = checkAndAutoFillInsurance;
    window.calculateStockAge = calculateStockAge;

})(window, document);
