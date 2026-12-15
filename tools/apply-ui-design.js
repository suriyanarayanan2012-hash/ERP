const fs = require('fs');

let html = fs.readFileSync('vehicle.html', 'utf8');

// Find starting point: <main class="content">
const mainStart = html.indexOf('<main class="content">');
if (mainStart === -1) {
    console.error('Could not find main start');
    process.exit(1);
}

// Find boundary before preview modal: <!-- Vehicle Registration Preview Modal -->
const modalMarker = '<!-- Vehicle Registration Preview Modal -->';
const modalIndex = html.indexOf(modalMarker);
if (modalIndex === -1) {
    console.error('Could not find modalIndex');
    process.exit(1);
}

const newMainContent = `<main class="content" style="background-color: #f1f6fd; min-height: 100vh;">
        <div class="py-3 px-1">
            <!-- Header Card matching media_1795288668374_36ee5b17.jpg -->
            <div class="d-flex align-items-center justify-content-between p-3.5 px-4 mb-4" style="background: linear-gradient(135deg, #f0f7ff 0%, #e0effe 100%); border: 1.5px solid #dbeafe; border-radius: 16px; position: relative; overflow: hidden; box-shadow: 0 2px 10px rgba(37, 99, 235, 0.04);">
                <!-- Left Info -->
                <div class="d-flex align-items-center gap-3 z-1">
                    <div class="d-flex align-items-center justify-content-center text-white rounded-3 shadow-sm" style="width: 44px; height: 44px; background: #2563eb; flex-shrink: 0;">
                        <i class="fas fa-car fs-5"></i>
                    </div>
                    <div>
                        <h4 class="mb-0 fw-bold" style="color: #0f172a; font-size: 21px; letter-spacing: -0.3px;">Vehicle Stock Registration</h4>
                        <p class="mb-0 text-muted" style="font-size: 13px; font-weight: 500;">Register vehicle stock inventory, technical specifications, and procurement cost records.</p>
                    </div>
                </div>

                <!-- Center/Right Subtle Car Illustration Watermark -->
                <div class="header-car-watermark d-none d-md-block" style="position: absolute; right: 230px; top: 50%; transform: translateY(-50%); pointer-events: none; opacity: 0.4;">
                    <svg width="220" height="75" viewBox="0 0 260 85" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M25 55L45 48L75 25C82 20 95 18 115 18H165C185 18 200 23 210 32L235 48L245 54C252 56 256 60 256 65V70C256 73 253 75 250 75H15C12 75 9 73 9 70V65C9 60 15 56 25 55Z" fill="#93c5fd" fill-opacity="0.45"/>
                        <path d="M78 28L112 21H160L158 45H60L78 28Z" fill="#bfdbfe" fill-opacity="0.7"/>
                        <path d="M168 21H195L225 45H166L168 21Z" fill="#bfdbfe" fill-opacity="0.7"/>
                        <circle cx="65" cy="68" r="14" fill="#60a5fa" fill-opacity="0.5"/>
                        <circle cx="65" cy="68" r="8" fill="#ffffff" fill-opacity="0.8"/>
                        <circle cx="205" cy="68" r="14" fill="#60a5fa" fill-opacity="0.5"/>
                        <circle cx="205" cy="68" r="8" fill="#ffffff" fill-opacity="0.8"/>
                        <path d="M5 68H51M79 68H191M219 68H255" stroke="#93c5fd" stroke-width="2" stroke-dasharray="4 4"/>
                    </svg>
                </div>

                <!-- Right Action Button -->
                <div class="z-1">
                    <a href="tables/vehicle-tables.html" class="btn btn-white bg-white border fw-bold d-inline-flex align-items-center gap-2 rounded-3 shadow-xs" style="border-color: #bfdbfe !important; font-size: 13.5px; padding: 8px 18px; color: #1e40af;">
                        <i class="fas fa-list-ul"></i> View Vehicle Inventory
                    </a>
                </div>
            </div>

            <!-- Main Vehicle Form -->
            <form id="vehicleForm">
                <!-- ============================================ -->
                <!-- 1. CORE VEHICLE IDENTITY & TECHNICAL SPECS CARD -->
                <!-- ============================================ -->
                <div class="vehicle-form-card mb-4">
                    <div class="d-flex align-items-center gap-2.5 mb-4">
                        <span class="d-inline-flex align-items-center justify-content-center text-white fw-bold rounded-circle bg-primary" style="width: 26px; height: 26px; font-size: 13px;">1</span>
                        <h5 class="fw-bold mb-0" style="color: #0f172a; font-size: 17.5px;">Core Vehicle Identity &amp; Technical Specifications</h5>
                    </div>

                    <div class="row g-3">
                        <!-- Row 1 -->
                        <!-- Vehicle ID -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Vehicle ID</label>
                            <input type="text" name="vehicle_id" class="form-control vehicle-id-field" placeholder="VEH-22112026-1" readonly>
                        </div>

                        <!-- Vehicle Plate Number -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Vehicle Plate Number <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-car text-primary"></i></span>
                                <input type="text" name="plate_number" class="form-control" placeholder="Enter Vehicle Plate Number" required>
                            </div>
                        </div>

                        <!-- Chassis / VIN -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Chassis / VIN <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-barcode text-primary"></i></span>
                                <input type="text" name="chassis_no" class="form-control" placeholder="Enter Chassis Number" required>
                            </div>
                        </div>

                        <!-- Engine No -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Engine No</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-cog text-primary"></i></span>
                                <input type="text" name="engine_no" class="form-control" placeholder="Enter Engine Number">
                            </div>
                        </div>

                        <!-- Row 2 -->
                        <!-- Engine Size (CC) -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Engine Size (CC)</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-cogs text-primary"></i></span>
                                <input type="text" name="engine_size" class="form-control" placeholder="Eg: 1500, 2000, 3500">
                            </div>
                        </div>

                        <!-- Mileage (km) -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Mileage (km)</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-tachometer-alt text-primary"></i></span>
                                <input type="number" name="mileage" class="form-control" placeholder="Enter Mileage" min="0">
                            </div>
                        </div>

                        <!-- Make -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Make <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-car-side text-primary"></i></span>
                                <input type="text" name="make" class="form-control" placeholder="Eg: Toyota, Nissan" required>
                            </div>
                        </div>

                        <!-- Model -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Model <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-layer-group text-primary"></i></span>
                                <input type="text" name="model" class="form-control" placeholder="Enter Model" required>
                            </div>
                        </div>

                        <!-- Row 3 -->
                        <!-- Variant -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Variant</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-clone text-primary"></i></span>
                                <input type="text" name="variant" class="form-control" placeholder="Eg: LE, SE, XLE">
                            </div>
                        </div>

                        <!-- Year -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Year <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="far fa-calendar-alt text-primary"></i></span>
                                <input type="number" name="year" class="form-control" placeholder="YYYY" min="1900" max="2026" required>
                            </div>
                        </div>

                        <!-- Color -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Color</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-palette text-primary"></i></span>
                                <input type="text" name="color" class="form-control" placeholder="Eg: Red, Black, White">
                            </div>
                        </div>

                        <!-- Fuel Type -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Fuel Type <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-gas-pump text-primary"></i></span>
                                <select name="fuel_type" class="form-select" required>
                                    <option value="">Select Fuel Type</option>
                                    <option value="petrol">Petrol</option>
                                    <option value="diesel">Diesel</option>
                                    <option value="electric">Electric</option>
                                    <option value="hybrid">Hybrid</option>
                                </select>
                            </div>
                        </div>

                        <!-- Row 4 -->
                        <!-- Transmission -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Transmission <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-sliders-h text-primary"></i></span>
                                <select name="transmission" class="form-select" required>
                                    <option value="">Select Transmission</option>
                                    <option value="manual">Manual</option>
                                    <option value="automatic">Automatic</option>
                                </select>
                            </div>
                        </div>

                        <!-- Classification -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Classification</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-tag text-primary"></i></span>
                                <select name="classification" class="form-select">
                                    <option value="new">New</option>
                                    <option value="used" selected>Used</option>
                                </select>
                            </div>
                        </div>

                        <!-- Source -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Source <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-university text-primary"></i></span>
                                <select name="purchase_source" id="purchaseSourceSelect" class="form-select" required>
                                    <option value="">Select Source</option>
                                    <option value="direct">Own Source</option>
                                    <option value="park_and_sale">Park and Sale</option>
                                </select>
                            </div>
                        </div>

                        <!-- Selling Price (BHD) -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Selling Price (BHD) <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-calculator text-primary"></i></span>
                                <input type="number" step="0.001" name="selling_price" class="form-control fw-bold" placeholder="0.000" required>
                            </div>
                        </div>

                        <!-- Row 5 -->
                        <!-- Location -->
                        <div class="col-md-3">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Location</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-map-marker-alt text-primary"></i></span>
                                <input type="text" name="location" class="form-control" placeholder="Vehicle Location">
                            </div>
                        </div>

                        <!-- Assigned Salesperson -->
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Assigned Salesperson <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-user text-primary"></i></span>
                                <select name="assigned_staff" id="assignedStaffSelect" class="form-select" required>
                                    <option value="">-- Select Assigned Salesperson --</option>
                                </select>
                            </div>
                            <small id="assignedStaffHint" class="text-muted d-block mt-1" style="font-size: 11px;"></small>
                        </div>

                        <!-- Vehicle Status -->
                        <div class="col-md-5">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Vehicle Status <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-circle text-success" style="font-size: 11px;"></i></span>
                                <select name="status" id="vehicleStatus" class="form-select" required>
                                    <option value="available" selected>Available</option>
                                    <option value="sold">Sold</option>
                                    <option value="returned">Returned</option>
                                    <option value="park_and_sell">Park &amp; Sale</option>
                                </select>
                            </div>
                        </div>

                        <!-- Conditional Park & Sale Fields -->
                        <div class="col-md-3 park-sale-field" style="display: none;">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Owner / Consignor Name <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-user text-primary"></i></span>
                                <input type="text" name="seller_name" class="form-control" placeholder="e.g. Yousif Al-Mannai">
                            </div>
                        </div>
                        <div class="col-md-3 park-sale-field" style="display: none;">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Owner CPR / CR Number</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-id-card text-primary"></i></span>
                                <input type="text" name="consignor_cpr" class="form-control" placeholder="e.g. 840199887">
                            </div>
                        </div>
                        <div class="col-md-3 park-sale-field" style="display: none;">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Owner Contact Phone <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-phone text-primary"></i></span>
                                <input type="text" name="consignor_phone" class="form-control" placeholder="e.g. +973 3944 5566">
                            </div>
                        </div>
                        <div class="col-md-3 park-sale-field" style="display: none;">
                            <label class="form-label fw-bold text-primary mb-1.5" style="font-size: 13px;">Agreed Amount for Owner (BHD) <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-money-bill-wave text-primary"></i></span>
                                <input type="number" step="0.001" name="agreed_owner_reserve" id="agreedOwnerReserve" class="form-control fw-bold" placeholder="0.000">
                            </div>
                        </div>

                        <!-- Conditional Own Source Fields -->
                        <div class="col-md-3 own-source-field" style="display: none;">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Purchase Date <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="far fa-calendar-alt text-primary"></i></span>
                                <input type="date" name="purchase_date" class="form-control">
                            </div>
                        </div>
                        <div class="col-md-3 own-source-field" style="display: none;">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Purchase Price (BHD) <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-money-bill-wave text-primary"></i></span>
                                <input type="number" step="0.001" name="purchase_price" id="purchasePrice" class="form-control" placeholder="0.000">
                            </div>
                        </div>
                        <div class="col-md-3 own-source-field" style="display: none;">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">VAT Percentage (%)</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-percentage text-primary"></i></span>
                                <input type="number" step="0.01" name="vat_percentage" id="vatPercentage" class="form-control" placeholder="Eg: 5, 12, 18" value="0">
                            </div>
                        </div>
                        <div class="col-md-3 own-source-field" style="display: none;">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">VAT Amount</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-calculator text-primary"></i></span>
                                <input type="text" name="vat_amount" id="vatAmount" class="form-control" placeholder="Auto-calculated" readonly style="background-color: #f8fafc;">
                            </div>
                        </div>
                    </div>
                </div>

                <!-- ============================================ -->
                <!-- SOLD VEHICLES SECTION (Conditional) -->
                <!-- ============================================ -->
                <div id="soldSection" style="display: none;" class="vehicle-form-card mb-4">
                    <h5 class="fw-bold mb-3 text-dark"><i class="fas fa-coins text-warning me-2"></i> Sold Car Details</h5>
                    <div class="row g-3">
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Customer Details <span class="text-danger">*</span></label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-user text-primary"></i></span>
                                <select name="sold_customer_id" class="form-select">
                                    <option value="">Select Customer</option>
                                    <option value="1">Ahmed Ali</option>
                                    <option value="2">Fatima Hassan</option>
                                    <option value="3">Omar Rashed</option>
                                </select>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Invoice Number</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-file-invoice text-primary"></i></span>
                                <input type="text" name="invoice_number" class="form-control" placeholder="Auto-generated">
                            </div>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">VAT Details</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-percent text-primary"></i></span>
                                <input type="text" name="sold_vat_details" class="form-control" placeholder="VAT amount & percentage">
                            </div>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Profit Calculation</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-hand-holding-usd text-success"></i></span>
                                <input type="number" step="0.01" name="profit" class="form-control" placeholder="Auto-calculated" readonly>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Payment Status</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-check-circle text-primary"></i></span>
                                <select name="payment_status" class="form-select">
                                    <option value="pending">Pending</option>
                                    <option value="partial">Partial</option>
                                    <option value="completed">Completed</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- ============================================ -->
                <!-- RETURNED VEHICLES SECTION (Conditional) -->
                <!-- ============================================ -->
                <div id="returnedSection" style="display: none;" class="vehicle-form-card mb-4">
                    <h5 class="fw-bold mb-3 text-dark"><i class="fas fa-undo-alt text-danger me-2"></i> Returned Car Details</h5>
                    <div class="row g-3">
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Return Reason</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-question-circle text-primary"></i></span>
                                <select name="return_reason" class="form-select">
                                    <option value="">Select Reason</option>
                                    <option value="customer_cancelled">Customer Cancelled</option>
                                    <option value="finance_issue">Finance Issue</option>
                                    <option value="defect_found">Defect Found</option>
                                    <option value="disagreement">Disagreement on Terms</option>
                                </select>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Condition Report</label>
                            <textarea name="condition_report" class="form-control" rows="1" placeholder="Describe vehicle condition..." style="border-radius: 8px; border-color: #cbd5e1;"></textarea>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Re-stock Status</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-warehouse text-primary"></i></span>
                                <select name="restock_status" class="form-select">
                                    <option value="pending">Pending</option>
                                    <option value="completed">Completed</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- ============================================ -->
                <!-- PARK & SALE SECTION (Conditional) -->
                <!-- ============================================ -->
                <div id="parkAndSaleSection" style="display: none;" class="vehicle-form-card mb-4">
                    <h5 class="fw-bold mb-3 text-dark"><i class="fas fa-handshake text-info me-2"></i> Park &amp; Sale (Consignment) Agreement</h5>
                    <div class="row g-3">
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Customer Owned Vehicle</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-user text-primary"></i></span>
                                <select name="consignment_customer_id" class="form-select">
                                    <option value="">Select Customer</option>
                                    <option value="1">Ahmed Ali</option>
                                    <option value="2">Fatima Hassan</option>
                                    <option value="3">Omar Rashed</option>
                                </select>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Commission Agreement</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-file-contract text-primary"></i></span>
                                <input type="text" name="commission_agreement" class="form-control" placeholder="Eg: 5% or 500 BHD">
                            </div>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Commission Type</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-cog text-primary"></i></span>
                                <select name="commission_type" class="form-select">
                                    <option value="percentage">Percentage (%)</option>
                                    <option value="fixed">Fixed Amount</option>
                                </select>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Commission Value</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-coins text-primary"></i></span>
                                <input type="number" step="0.01" name="commission_value" class="form-control" placeholder="Enter value">
                            </div>
                        </div>
                    </div>
                </div>

                <!-- ============================================ -->
                <!-- 2. INSURANCE DETAILS CARD -->
                <!-- ============================================ -->
                <div class="vehicle-form-card mb-4" id="insuranceSection">
                    <div class="d-flex align-items-center gap-2 mb-3">
                        <i class="fas fa-shield-alt text-primary fs-5"></i>
                        <h5 class="fw-bold mb-0" style="color: #0f172a; font-size: 18px;">Insurance Details</h5>
                    </div>

                    <div class="row g-3">
                        <!-- Provider -->
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Provider</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-landmark text-primary"></i></span>
                                <input type="text" name="insurance_provider" class="form-control" placeholder="Insurance Company">
                            </div>
                        </div>

                        <!-- Insurance Validity -->
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Insurance Validity</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="far fa-calendar-alt text-primary"></i></span>
                                <input type="date" name="insurance_expiry_date" id="insuranceExpiryDate" class="form-control">
                            </div>
                        </div>

                        <!-- Legal Status -->
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Legal Status</label>
                            <div id="legalStatusBadgeContainer" class="d-flex align-items-center w-100" style="height: 42px;">
                                <span id="legalStatusDisplay" class="d-flex align-items-center justify-content-center w-100 rounded-3 text-primary fw-bold" style="background: #eff6ff; border: 1.5px solid #bfdbfe; height: 42px; font-size: 13.5px;">
                                    <i class="fas fa-info-circle me-2"></i> Auto-calculated from validity
                                </span>
                            </div>
                            <input type="hidden" name="legal_status" id="legalStatusInput" value="pending">
                        </div>

                        <!-- Small Insurance Alert Display -->
                        <div class="col-12 mt-2">
                            <div class="alert d-flex align-items-center mb-0 rounded-3 border-0 py-2.5 px-3" id="insuranceAlertSmall" style="background: #fef3c7; color: #92400e; font-size: 13.5px;">
                                <i class="fas fa-bell me-2 text-warning fs-6"></i>
                                <span id="alertMessage">📅 Enter insurance expiry date</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- ============================================ -->
                <!-- 3. DOCUMENTATION CARD -->
                <!-- ============================================ -->
                <div class="vehicle-form-card mb-4" id="documentationSection">
                    <div class="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-2">
                        <div class="d-flex align-items-center gap-2">
                            <i class="fas fa-file-alt text-primary fs-5"></i>
                            <h5 class="fw-bold mb-0" style="color: #0f172a; font-size: 18px;">Documentation</h5>
                        </div>
                        <span class="badge rounded-pill fw-semibold py-1.5 px-3" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; font-size: 12px;">
                            <i class="fas fa-info-circle me-1"></i> Allowed: PDF, JPG, PNG &bull; Max 10MB per file
                        </span>
                    </div>

                    <div class="row g-3">
                        <!-- Vehicle RC (Mandatory) -->
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Vehicle RC <span class="text-danger">*</span></label>
                            <input type="file" name="vehicle_rc" id="vehicleRcInput" class="form-control modern-file-input" accept=".pdf,.jpg,.jpeg,.png" multiple required>
                            <div class="d-flex justify-content-between align-items-center mt-1.5">
                                <small class="text-muted" style="font-size: 11.5px;">Official Registration Card</small>
                                <span class="badge file-count-badge" id="vehicleRcBadge" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 12px; padding: 3px 9px; font-weight: 600; font-size: 11px;">0 files</span>
                            </div>
                            <div id="vehicleRcList" class="file-preview-pills"></div>
                        </div>

                        <!-- Customer ID / Consignor -->
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Customer ID / Consignor</label>
                            <div class="input-group modern-input-group">
                                <span class="input-group-text"><i class="fas fa-user text-primary"></i></span>
                                <select name="linked_customer_id" class="form-select">
                                    <option value="">Select Customer</option>
                                </select>
                            </div>
                            <small class="text-muted d-block mt-1.5" style="font-size: 11.5px;">Link registered client or consignor</small>
                        </div>

                        <!-- Insurance Documents -->
                        <div class="col-md-4">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Insurance Documents</label>
                            <input type="file" name="insurance_docs" id="insuranceDocsInput" class="form-control modern-file-input" accept=".pdf,.jpg,.jpeg,.png" multiple>
                            <div class="d-flex justify-content-between align-items-center mt-1.5">
                                <small class="text-muted" style="font-size: 11.5px;">Policy copy or cover note</small>
                                <span class="badge file-count-badge" id="insuranceDocsBadge" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 12px; padding: 3px 9px; font-weight: 600; font-size: 11px;">0 files</span>
                            </div>
                            <div id="insuranceDocsList" class="file-preview-pills"></div>
                        </div>

                        <!-- Invoice & Billing -->
                        <div class="col-md-5">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Invoice &amp; Billing</label>
                            <input type="file" name="invoice_docs" id="invoiceDocsInput" class="form-control modern-file-input" accept=".pdf,.jpg,.jpeg,.png" multiple>
                            <div class="d-flex justify-content-between align-items-center mt-1.5">
                                <small class="text-muted" style="font-size: 11.5px;">Purchase invoice, customs, or gate pass</small>
                                <span class="badge file-count-badge" id="invoiceDocsBadge" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 12px; padding: 3px 9px; font-weight: 600; font-size: 11px;">0 files</span>
                            </div>
                            <div id="invoiceDocsList" class="file-preview-pills"></div>
                        </div>

                        <!-- Vehicle Condition Images & Videos -->
                        <div class="col-md-7">
                            <label class="form-label fw-bold text-dark mb-1.5" style="font-size: 13px;">Vehicle Condition Images &amp; Videos</label>
                            <input type="file" name="vehicle_images" id="vehicleImagesInput" class="form-control modern-file-input" accept="image/*,video/*" multiple>
                            <div class="d-flex justify-content-between align-items-center mt-1.5">
                                <small class="text-muted" style="font-size: 11.5px;">Images &amp; MP4/MOV videos &bull; Max 30MB</small>
                                <span class="badge file-count-badge" id="vehicleImagesBadge" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 12px; padding: 3px 9px; font-weight: 600; font-size: 11px;">0 files</span>
                            </div>
                            <div id="vehicleImagesList" class="file-preview-pills"></div>
                        </div>
                    </div>
                </div>

                <!-- ============================================ -->
                <!-- BOTTOM ACTION TOOLBAR -->
                <!-- ============================================ -->
                <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-4 pt-1 mb-5">
                    <div class="d-flex align-items-center gap-2.5">
                        <button type="button" id="btnPreviewVehicle" class="btn btn-primary px-4 py-2.5 fw-bold d-inline-flex align-items-center gap-2 rounded-3 shadow-sm" style="background: #1d4ed8; border: none; font-size: 14.5px;">
                            <i class="fas fa-eye"></i> Review &amp; Create Vehicle
                        </button>
                        <button type="reset" class="btn btn-white bg-white border px-4 py-2.5 fw-semibold d-inline-flex align-items-center gap-2 rounded-3 text-dark shadow-xs" style="border-color: #cbd5e1 !important; font-size: 14.5px;">
                            <i class="fas fa-undo"></i> Reset
                        </button>
                    </div>
                    <div>
                        <a href="tables/vehicle-tables.html" class="btn btn-link text-dark text-decoration-none fw-bold d-inline-flex align-items-center gap-1.5" style="font-size: 14.5px;">
                            <i class="fas fa-times-circle text-secondary"></i> Cancel
                        </a>
                    </div>
                </div>
            </form>
            <div id="vehicleSubmitMessage" class="mt-3" style="display:none; border-radius: 8px;"></div>
        </div>

        `;

const updatedHtml = html.substring(0, mainStart) + newMainContent + html.substring(modalIndex);
fs.writeFileSync('vehicle.html', updatedHtml, 'utf8');
console.log('vehicle.html successfully updated with pixel-perfect UI design!');
