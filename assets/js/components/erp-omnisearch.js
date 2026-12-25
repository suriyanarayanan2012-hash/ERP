/**
 * Sahara Motors ERP - Global Omnisearch Spotlight Engine
 * High-speed multi-entity indexer across Vehicles, Sales, Customers, Staff,
 * Campaigns, Expenses, and 20 Statutory Reports with keyboard shortcut (Ctrl+K).
 */
(function (window, document) {
    'use strict';

    let isInitialized = false;
    let selectedIndex = -1;
    let currentResults = [];
    let debounceTimer = null;

    // Inject self-contained styles for Omnisearch Spotlight Dropdown
    function injectStyles() {
        if (document.getElementById('erp-omnisearch-styles')) return;
        const style = document.createElement('style');
        style.id = 'erp-omnisearch-styles';
        style.textContent = `
            .search-pill-box {
                position: relative !important;
                min-width: 290px;
                max-width: 440px;
                display: flex;
                align-items: center;
            }
            .search-pill-box input.form-control {
                width: 100% !important;
                border-radius: 50px !important;
                background-color: #f8fafc !important;
                border: 1px solid #e2e8f0 !important;
                padding-left: 38px !important;
                padding-right: 68px !important;
                font-size: 13.5px !important;
                height: 38px !important;
                color: #1e293b !important;
                transition: all 0.2s ease;
            }
            .search-pill-box input.form-control:focus {
                background-color: #ffffff !important;
                border-color: #1d68f5 !important;
                box-shadow: 0 0 0 3px rgba(29, 104, 245, 0.1) !important;
                outline: none !important;
            }
            .search-pill-box .search-icon {
                position: absolute !important;
                left: 14px !important;
                top: 50% !important;
                transform: translateY(-50%) !important;
                color: #94a3b8 !important;
                font-size: 13.5px !important;
                pointer-events: none !important;
                z-index: 2 !important;
            }
            .search-pill-box .search-shortcut-badge {
                position: absolute !important;
                right: 10px !important;
                top: 50% !important;
                transform: translateY(-50%) !important;
                font-size: 10.5px !important;
                line-height: 1 !important;
                background: #e2e8f0 !important;
                color: #475569 !important;
                border-radius: 5px !important;
                padding: 3px 6px !important;
                font-family: inherit !important;
                font-weight: 600 !important;
                letter-spacing: 0.3px !important;
                pointer-events: none !important;
                white-space: nowrap !important;
                border: 1px solid #cbd5e1 !important;
                z-index: 2 !important;
                display: inline-block !important;
            }
            .omni-badge {
                font-size: 10.5px;
                font-weight: 600;
                padding: 2px 7px;
                border-radius: 6px;
                flex-shrink: 0;
            }
            .global-search-dropdown {
                position: absolute;
                top: calc(100% + 8px);
                left: 0;
                width: 520px;
                max-width: 90vw;
                background: #ffffff;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12), 0 4px 12px rgba(15, 23, 42, 0.06);
                z-index: 1070;
                overflow: hidden;
                display: flex;
                flex-direction: column;
                animation: omnisearchFadeIn 0.15s ease-out;
            }
            @keyframes omnisearchFadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            .omni-results-body {
                max-height: 420px;
                overflow-y: auto;
                padding: 6px;
            }
            .omni-section-title {
                font-size: 11px;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                color: #64748b;
                padding: 6px 10px 4px 10px;
            }
            .omni-item {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 8px 10px;
                border-radius: 8px;
                cursor: pointer;
                transition: background 0.12s ease;
                text-decoration: none !important;
                color: inherit;
            }
            .omni-item:hover, .omni-item.active {
                background: #f1f5f9;
                color: #0f172a;
            }
            .omni-item.active {
                background: #eff6ff;
                border-left: 3px solid #2563eb;
            }
            .omni-icon-box {
                width: 30px;
                height: 30px;
                border-radius: 6px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 13px;
                flex-shrink: 0;
                margin-right: 10px;
            }
            .omni-meta-primary {
                font-size: 13px;
                font-weight: 600;
                color: #1e293b;
                line-height: 1.3;
            }
            .omni-meta-secondary {
                font-size: 11.5px;
                color: #64748b;
                line-height: 1.2;
            }
            .omni-badge {
                font-size: 10.5px;
                font-weight: 600;
                padding: 2px 7px;
                border-radius: 6px;
                flex-shrink: 0;
            }
            .omni-footer-hints {
                background: #f8fafc;
                border-top: 1px solid #f1f5f9;
                padding: 6px 12px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                font-size: 11px;
                color: #64748b;
            }
            .omni-kbd {
                background: #ffffff;
                border: 1px solid #cbd5e1;
                border-radius: 4px;
                padding: 1px 5px;
                font-size: 10px;
                box-shadow: 0 1px 1px rgba(0,0,0,0.05);
            }
            .omni-highlight {
                background-color: #fef08a;
                color: #854d0e;
                font-weight: bold;
                border-radius: 2px;
                padding: 0 1px;
            }
            html[dir="rtl"] .search-pill-box input.form-control {
                padding-left: 68px !important;
                padding-right: 38px !important;
                text-align: right;
            }
            html[dir="rtl"] .search-pill-box .search-icon {
                left: auto !important;
                right: 14px !important;
            }
            html[dir="rtl"] .search-pill-box .search-shortcut-badge {
                right: auto !important;
                left: 10px !important;
            }
            html[dir="rtl"] .global-search-dropdown {
                left: auto !important;
                right: 0 !important;
                text-align: right;
            }
            html[dir="rtl"] .omni-icon-box {
                margin-right: 0 !important;
                margin-left: 10px !important;
            }
            html[dir="rtl"] .omni-item.active {
                border-left: none !important;
                border-right: 3px solid #2563eb !important;
            }
            @media (max-width: 991.98px) {
                .search-pill-box {
                    min-width: 0 !important;
                    max-width: 100% !important;
                    width: 100% !important;
                    flex: 1 1 0% !important;
                }
                .search-pill-box input.form-control,
                html[dir="rtl"] .search-pill-box input.form-control {
                    min-width: 0 !important;
                    width: 100% !important;
                    max-width: 100% !important;
                    box-sizing: border-box !important;
                    height: 34px !important;
                    padding-left: 32px !important;
                    padding-right: 10px !important;
                    font-size: 13px !important;
                }
                html[dir="rtl"] .search-pill-box input.form-control {
                    padding-left: 10px !important;
                    padding-right: 32px !important;
                }
                .search-pill-box .search-icon {
                    left: 10px !important;
                    font-size: 12.5px !important;
                }
                html[dir="rtl"] .search-pill-box .search-icon {
                    left: auto !important;
                    right: 10px !important;
                }
                .search-pill-box .search-shortcut-badge {
                    display: none !important;
                }
                .global-search-dropdown,
                html[dir="rtl"] .global-search-dropdown {
                    position: fixed !important;
                    left: 6px !important;
                    right: 6px !important;
                    width: auto !important;
                    min-width: 0 !important;
                    max-width: calc(100vw - 12px) !important;
                }
                .omni-results-body {
                    max-height: calc(100vh - 120px) !important;
                    padding: 6px !important;
                }
                .omni-footer-hints {
                    display: none !important;
                }
            }
        `;
        document.head.appendChild(style);
    }

    function safeArr(key) {
        try {
            const raw = localStorage.getItem(key);
            const p = raw ? JSON.parse(raw) : [];
            return Array.isArray(p) ? p : [];
        } catch (e) {
            return [];
        }
    }

    function getPrefix() {
        const path = (window.location && window.location.pathname) ? window.location.pathname.replace(/\\/g, '/') : '';
        return (path.indexOf('/tables/') !== -1 || path.indexOf('tables/') !== -1) ? '../' : '';
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function highlightText(text, query) {
        if (!text || !query) return escapeHtml(text);
        const q = String(query).trim();
        if (!q) return escapeHtml(text);
        const escaped = escapeHtml(text);
        const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        return escaped.replace(regex, '<span class="omni-highlight">$1</span>');
    }

    // Static catalog of quick navigation shortcuts
    const QUICK_ACTIONS = [
        { title: 'Add New Vehicle', sub: 'Create inventory / park & sale entry', icon: 'fas fa-plus-circle text-primary', bg: 'bg-primary-subtle', url: 'vehicle.html', cat: 'Quick Actions' },
        { title: 'New Sales Invoice', sub: 'Generate sales agreement & invoice', icon: 'fas fa-file-invoice text-success', bg: 'bg-success-subtle', url: 'sale.html', cat: 'Quick Actions' },
        { title: 'New Customer Profile', sub: 'Register buyer CPR/CR details', icon: 'fas fa-user-plus text-info', bg: 'bg-info-subtle', url: 'customer.html', cat: 'Quick Actions' },
        { title: 'Record Operating Expense', sub: 'Vehicle refurbishment & showroom overheads', icon: 'fas fa-receipt text-warning', bg: 'bg-warning-subtle', url: 'expenses.html', cat: 'Quick Actions' },
        { title: 'Statutory Reports Hub', sub: '20 Bahrain MOIC, NBR VAT & Audit reports', icon: 'fas fa-file-contract text-primary', bg: 'bg-primary-subtle', url: 'reports-hub.html', cat: 'Quick Actions' },
        { title: 'Approval Queue', sub: 'Maker-Checker pending approval queue', icon: 'fas fa-check-double text-danger', bg: 'bg-danger-subtle', url: 'admin-approvals.html', cat: 'Quick Actions' }
    ];

    // Static catalog of 20 reports for instant direct jumping
    const REPORT_ITEMS = [
        { id: 1, key: 'balance_sheet', title: '1. Balance Sheet', sub: 'Assets, Liabilities & Equity Statement' },
        { id: 2, key: 'profit_loss', title: '2. Profit & Loss Statement', sub: 'Vehicle Margin Revenue, Overheads & SIO' },
        { id: 3, key: 'trial_balance', title: '3. Trial Balance', sub: 'Debit & Credit ledger balances' },
        { id: 4, key: 'general_ledger', title: '4. General Ledger', sub: 'Double-entry audit trail across accounts' },
        { id: 5, key: 'cash_flow', title: '5. Cash Flow Statement', sub: 'Operating, Investing & Financing cash flow' },
        { id: 6, key: 'vehicle_stock', title: '6. Vehicle Stock Register', sub: 'Master vehicle stock (Own & Consignment)' },
        { id: 7, key: 'inventory_valuation', title: '7. Closing Vehicle Inventory Valuation', sub: 'Unsold stock cost + direct refurbishment' },
        { id: 8, key: 'vehicle_profitability', title: '8. Vehicle-wise Profitability', sub: 'Unit-level gross margin & net profit' },
        { id: 9, key: 'vehicle_purchase', title: '9. Vehicle Purchase Register', sub: 'Own stock acquisitions & landed costs' },
        { id: 10, key: 'vehicle_sales', title: '10. Vehicle Sales Register', sub: 'Sales invoice register with Output VAT' },
        { id: 11, key: 'consignment_register', title: '11. Consignment Vehicle Register', sub: 'Park & Sale vehicles & owner reserve' },
        { id: 12, key: 'owner_settlement', title: '12. Dealer Settlement Statement', sub: 'Consignor payables & settlement balance' },
        { id: 13, key: 'refurbishment_cost', title: '13. Refurbishment Cost Report', sub: 'Vehicle workshop & maintenance costs' },
        { id: 14, key: 'outstanding_ar_ap', title: '14. Customer Receivable Outstanding', sub: 'Customer dues aging & balances' },
        { id: 15, key: 'fixed_assets', title: '15. Fixed Asset & Depreciation Register', sub: 'Equipment & furniture straight-line dep.' },
        { id: 16, key: 'vat_reconciliation', title: '16. VAT / Tax & Reconciliation', sub: 'Bahrain NBR Output vs Input VAT' },
        { id: 17, key: 'payroll_sio', title: '17. Payroll & HR Summary', sub: 'Staff net salary & company-paid SIO' },
        { id: 18, key: 'bank_reconciliation', title: '18. Bank Reconciliation', sub: 'ERP Book balance vs Bank Statement' },
        { id: 19, key: 'financial_notes', title: '19. Financial Year Movement (P&L)', subtitle: 'Auditor accounting notes & MOIC compliance' },
        { id: 20, key: 'year_end_adjustments', title: '20. Prior Year Adjustment Report', sub: 'Accruals, prepayments & provisions' }
    ];

    function searchAll(query) {
        const q = String(query || '').trim().toLowerCase();
        const results = [];
        const prefix = getPrefix();

        if (!q) {
            // Default suggestions when focused without typing
            QUICK_ACTIONS.slice(0, 4).forEach(act => {
                results.push({
                    cat: 'Quick Actions',
                    icon: act.icon,
                    bg: act.bg,
                    title: act.title,
                    sub: act.sub,
                    badge: 'Shortcut',
                    badgeBg: 'bg-primary-subtle text-primary',
                    url: prefix + act.url
                });
            });
            REPORT_ITEMS.slice(0, 3).forEach(rep => {
                results.push({
                    cat: 'Statutory Reports',
                    icon: 'fas fa-file-contract text-primary',
                    bg: 'bg-primary-subtle',
                    title: rep.title,
                    sub: rep.sub,
                    badge: 'Report',
                    badgeBg: 'bg-info-subtle text-info',
                    url: `${prefix}reports-hub.html?report=${rep.key}`
                });
            });
            return results;
        }

        // 1. Search Vehicles
        const vehicles = safeArr('vehicle_data');
        vehicles.forEach(v => {
            const stock = String(v.stock_no || v.stock_id || '');
            const make = String(v.make || '');
            const model = String(v.model || '');
            const year = String(v.year || '');
            const vin = String(v.vin || '');
            const status = String(v.status || 'Available');
            const price = parseFloat(v.sale_price || v.selling_price || v.purchase_price) || 0;

            const text = `${stock} ${make} ${model} ${year} ${vin} ${v.plate_no || ''} ${v.ownership_type || ''}`.toLowerCase();
            if (text.includes(q)) {
                results.push({
                    cat: 'Vehicles',
                    icon: 'fas fa-car text-primary',
                    bg: 'bg-primary-subtle',
                    title: `${year} ${make} ${model}`,
                    sub: `Stock #${stock} • VIN: ${vin ? vin.slice(-6) : '-'}`,
                    badge: status,
                    badgeBg: status.toLowerCase() === 'sold' ? 'bg-secondary text-white' : 'bg-success-subtle text-success',
                    url: `${prefix}record-detail.html?type=vehicle&id=${encodeURIComponent(stock || v.id)}`
                });
            }
        });

        // 2. Search Customers & Leads
        const customers = safeArr('customer_data');
        customers.forEach(c => {
            const name = String(c.name || c.full_name || '');
            const cpr = String(c.cpr_no || c.cpr || c.cr_no || '');
            const phone = String(c.phone || c.mobile || '');
            const code = String(c.customer_id || c.id || '');

            const text = `${name} ${cpr} ${phone} ${code}`.toLowerCase();
            if (text.includes(q)) {
                results.push({
                    cat: 'Customers',
                    icon: 'fas fa-user text-info',
                    bg: 'bg-info-subtle',
                    title: name || 'Customer',
                    sub: `CPR: ${cpr || '-'} • Phone: ${phone || '-'}`,
                    badge: 'Customer',
                    badgeBg: 'bg-info-subtle text-info',
                    url: `${prefix}record-detail.html?type=customer&id=${encodeURIComponent(code)}`
                });
            }
        });

        // 3. Search Sales & Invoices
        const sales = safeArr('sale_data');
        sales.forEach(s => {
            const inv = String(s.invoice_no || s.invoice_number || s.id || '');
            const buyer = String(s.buyer_name || s.customer_name || '');
            const veh = String(s.vehicle_name || s.make_model || '');
            const total = parseFloat(s.total_amount || s.sold_price) || 0;

            const text = `${inv} ${buyer} ${veh} ${s.agreement_no || ''}`.toLowerCase();
            if (text.includes(q)) {
                results.push({
                    cat: 'Sales & Invoices',
                    icon: 'fas fa-file-invoice-dollar text-success',
                    bg: 'bg-success-subtle',
                    title: `${inv}: ${buyer || 'Sale Record'}`,
                    sub: `${veh || 'Vehicle'} • BHD ${total.toFixed(3)}`,
                    badge: s.status || 'Active',
                    badgeBg: 'bg-success-subtle text-success',
                    url: `${prefix}record-detail.html?type=sale&id=${encodeURIComponent(inv)}`
                });
            }
        });

        // 4. Search Staff & Salespersons
        const staff = safeArr('staff_data');
        staff.forEach(stf => {
            const name = String(stf.name || stf.full_name || '');
            const code = String(stf.staff_code || stf.id || '');
            const role = String(stf.designation || stf.role || '');
            const phone = String(stf.phone || '');

            const text = `${name} ${code} ${role} ${phone}`.toLowerCase();
            if (text.includes(q)) {
                results.push({
                    cat: 'Staff & Team',
                    icon: 'fas fa-user-tie text-secondary',
                    bg: 'bg-secondary-subtle',
                    title: name,
                    sub: `${code} • ${role || 'Staff'}`,
                    badge: stf.status || 'Active',
                    badgeBg: 'bg-primary-subtle text-primary',
                    url: `${prefix}staff-details.html?id=${encodeURIComponent(stf.id || code)}`
                });
            }
        });

        // 5. Search Marketing Campaigns
        const ads = safeArr('advertisement_data');
        ads.forEach(ad => {
            const title = String(ad.title || ad.campaign_name || '');
            const ref = String(ad.campaign_id || ad.ref || '');
            const platform = String(ad.platform || ad.channel || '');

            const text = `${title} ${ref} ${platform}`.toLowerCase();
            if (text.includes(q)) {
                results.push({
                    cat: 'Advertisements',
                    icon: 'fas fa-bullhorn text-warning',
                    bg: 'bg-warning-subtle',
                    title: title || 'Campaign',
                    sub: `${ref} • Platform: ${platform || 'All'}`,
                    badge: ad.status || 'Active',
                    badgeBg: 'bg-warning-subtle text-warning',
                    url: `${prefix}advertisement.html?id=${encodeURIComponent(ref)}`
                });
            }
        });

        // 6. Search 20 Reports
        REPORT_ITEMS.forEach(rep => {
            const text = `${rep.id} ${rep.title} ${rep.sub} ${rep.key} report vat moic tax audit p&l`.toLowerCase();
            if (text.includes(q)) {
                results.push({
                    cat: 'Statutory Reports',
                    icon: 'fas fa-file-contract text-primary',
                    bg: 'bg-primary-subtle',
                    title: rep.title,
                    sub: rep.sub,
                    badge: `Report #${rep.id}`,
                    badgeBg: 'bg-primary-subtle text-primary',
                    url: `${prefix}reports-hub.html?report=${rep.key}`
                });
            }
        });

        // 7. Search Quick Actions
        QUICK_ACTIONS.forEach(act => {
            const text = `${act.title} ${act.sub}`.toLowerCase();
            if (text.includes(q)) {
                results.push({
                    cat: 'Quick Actions',
                    icon: act.icon,
                    bg: act.bg,
                    title: act.title,
                    sub: act.sub,
                    badge: 'Action',
                    badgeBg: 'bg-primary-subtle text-primary',
                    url: prefix + act.url
                });
            }
        });

        return results.slice(0, 16); // Top 16 items for clean scrolling
    }

    function _trOmni(txt) {
        return (window.SaharaI18n && typeof window.SaharaI18n.t === 'function') ? window.SaharaI18n.t(txt) : txt;
    }

    function positionMobileDropdown(overlay) {
        if (!overlay) return;
        const inp = document.getElementById('topbarGlobalSearchInput');
        if (window.innerWidth < 992) {
            if (document.body && overlay.parentNode !== document.body) {
                document.body.appendChild(overlay);
            }
            overlay.style.setProperty('position', 'fixed', 'important');
            overlay.style.setProperty('left', '6px', 'important');
            overlay.style.setProperty('right', '6px', 'important');
            overlay.style.setProperty('width', 'auto', 'important');
            overlay.style.setProperty('max-width', 'calc(100vw - 12px)', 'important');
            overlay.style.setProperty('margin', '0', 'important');
            overlay.style.setProperty('transform', 'none', 'important');
            overlay.style.setProperty('z-index', '1075', 'important');
            if (inp && typeof inp.getBoundingClientRect === 'function') {
                const rect = inp.getBoundingClientRect();
                const box = typeof inp.closest === 'function' ? inp.closest('.search-pill-box') : null;
                const boxRect = box && typeof box.getBoundingClientRect === 'function' ? box.getBoundingClientRect() : null;
                const anchorBottom = Math.max(rect.bottom || 0, boxRect ? (boxRect.bottom || 0) : 0);
                const targetTop = Math.max(46, Math.round(anchorBottom + 4));
                overlay.style.setProperty('top', targetTop + 'px', 'important');
                const bodyEl = typeof overlay.querySelector === 'function' ? overlay.querySelector('.omni-results-body') : null;
                if (bodyEl && typeof window.innerHeight === 'number') {
                    bodyEl.style.setProperty('max-height', Math.max(180, window.innerHeight - targetTop - 16) + 'px', 'important');
                }
            }
        } else {
            const box = inp && typeof inp.closest === 'function' ? inp.closest('.search-pill-box') : null;
            if (box && overlay.parentNode !== box) {
                box.appendChild(overlay);
            }
            ['position', 'left', 'right', 'width', 'max-width', 'margin', 'transform', 'top', 'z-index'].forEach(p => {
                overlay.style.removeProperty(p);
            });
            const bodyEl = typeof overlay.querySelector === 'function' ? overlay.querySelector('.omni-results-body') : null;
            if (bodyEl) bodyEl.style.removeProperty('max-height');
        }
    }

    function renderDropdown(items, query) {
        const overlay = document.getElementById('globalSearchResultsOverlay');
        if (!overlay) return;

        currentResults = items;
        selectedIndex = items.length > 0 ? 0 : -1;

        if (items.length === 0) {
            overlay.innerHTML = `
                <div class="p-4 text-center">
                    <i class="fas fa-search text-muted mb-2" style="font-size: 24px;"></i>
                    <div class="fw-semibold text-dark" style="font-size: 13.5px;">${escapeHtml(_trOmni('No matches found for "' + query + '"'))}</div>
                    <div class="small text-muted mt-1">${escapeHtml(_trOmni('Try searching by Vehicle VIN, Stock #, Customer CPR, Phone, or Report Name.'))}</div>
                </div>
            `;
            overlay.classList.remove('d-none');
            positionMobileDropdown(overlay);
            return;
        }

        // Group by category
        const groups = {};
        items.forEach((item, idx) => {
            if (!groups[item.cat]) groups[item.cat] = [];
            groups[item.cat].push({ item, idx });
        });

        let html = '<div class="omni-results-body">';
        Object.keys(groups).forEach(cat => {
            html += `<div class="omni-section-title">${escapeHtml(_trOmni(cat))} (${groups[cat].length})</div>`;
            groups[cat].forEach(({ item, idx }) => {
                const isActive = (idx === selectedIndex) ? 'active' : '';
                html += `
                    <div class="omni-item ${isActive}" data-omni-index="${idx}" onclick="window.ErpOmnisearch.navigateTo(${idx})">
                        <div class="d-flex align-items-center overflow-hidden flex-grow-1" style="min-width: 0; gap: 0;">
                            <div class="omni-icon-box ${item.bg}">
                                <i class="${item.icon}"></i>
                            </div>
                            <div class="text-truncate flex-grow-1" style="min-width: 0;">
                                <div class="omni-meta-primary text-truncate">${highlightText(_trOmni(item.title), query)}</div>
                                <div class="omni-meta-secondary text-truncate">${highlightText(_trOmni(item.sub), query)}</div>
                            </div>
                        </div>
                        <span class="omni-badge ms-2 ${item.badgeBg}">${escapeHtml(_trOmni(item.badge))}</span>
                    </div>
                `;
            });
        });
        html += '</div>';

        // Keyboard navigation footer hints
        html += `
            <div class="omni-footer-hints">
                <div>
                    <span class="omni-kbd">↑</span> <span class="omni-kbd">↓</span> ${escapeHtml(_trOmni('Navigate'))}
                    <span class="ms-2"><span class="omni-kbd">↵</span> ${escapeHtml(_trOmni('Select'))}</span>
                    <span class="ms-2"><span class="omni-kbd">ESC</span> ${escapeHtml(_trOmni('Close'))}</span>
                </div>
                <div class="fw-semibold text-primary">${escapeHtml(_trOmni('Sahara Motors Omnisearch'))}</div>
            </div>
        `;

        overlay.innerHTML = html;
        overlay.classList.remove('d-none');
        positionMobileDropdown(overlay);
    }

    function closeDropdown() {
        const overlay = document.getElementById('globalSearchResultsOverlay');
        if (overlay) {
            overlay.classList.add('d-none');
        }
        selectedIndex = -1;
    }

    function updateActiveItem() {
        const items = document.querySelectorAll('.omni-item');
        items.forEach((el, idx) => {
            if (idx === selectedIndex) {
                el.classList.add('active');
                el.scrollIntoView({ block: 'nearest' });
            } else {
                el.classList.remove('active');
            }
        });
    }

    function navigateTo(idx) {
        const item = currentResults[idx];
        if (item && item.url) {
            closeDropdown();
            if (typeof window.triggerSmoothPageTransition === 'function') {
                window.triggerSmoothPageTransition(item.url);
            } else {
                window.location.href = item.url;
            }
        }
    }

    function initOmnisearch() {
        if (isInitialized) return;
        injectStyles();

        const input = document.getElementById('topbarGlobalSearchInput');
        if (!input) return;

        isInitialized = true;

        // Input search listener (debounced)
        input.addEventListener('input', function () {
            clearTimeout(debounceTimer);
            const val = this.value;
            debounceTimer = setTimeout(() => {
                const results = searchAll(val);
                renderDropdown(results, val);
            }, 120);
        });

        // Focus listener: show quick actions / recent (and close notification bell dropdown)
        input.addEventListener('focus', function () {
            const bellMenu = document.getElementById('topbarBellMenu');
            if (bellMenu) {
                bellMenu.style.display = 'none';
                bellMenu.classList.remove('show');
            }
            const results = searchAll(this.value);
            renderDropdown(results, this.value);
        });

        // Keyboard navigation (Arrows, Enter, Esc)
        input.addEventListener('keydown', function (e) {
            const overlay = document.getElementById('globalSearchResultsOverlay');
            const isOpen = overlay && !overlay.classList.contains('d-none');

            if (!isOpen) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (currentResults.length > 0) {
                    selectedIndex = (selectedIndex + 1) % currentResults.length;
                    updateActiveItem();
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (currentResults.length > 0) {
                    selectedIndex = (selectedIndex - 1 + currentResults.length) % currentResults.length;
                    updateActiveItem();
                }
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (selectedIndex >= 0 && selectedIndex < currentResults.length) {
                    navigateTo(selectedIndex);
                }
            } else if (e.key === 'Escape') {
                closeDropdown();
            }
        });

        // Global shortcut: Ctrl+K or Cmd+K
        document.addEventListener('keydown', function (e) {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                input.focus();
                input.select();
                const results = searchAll(input.value);
                renderDropdown(results, input.value);
            }
            if (e.key === 'Escape') {
                closeDropdown();
            }
        });

        // Dismiss on outside click
        document.addEventListener('click', function (e) {
            const container = input.closest('.search-pill-box');
            const overlay = document.getElementById('globalSearchResultsOverlay');
            if (container && !container.contains(e.target) && (!overlay || !overlay.contains(e.target))) {
                closeDropdown();
            }
        });

        // Keep mobile dropdown anchored directly below search bar on scroll/resize
        const syncOpenDropdownPosition = function () {
            const overlay = document.getElementById('globalSearchResultsOverlay');
            if (overlay && !overlay.classList.contains('d-none')) {
                positionMobileDropdown(overlay);
            }
        };
        window.addEventListener('resize', syncOpenDropdownPosition, { passive: true });
        window.addEventListener('scroll', syncOpenDropdownPosition, { passive: true });
    }

    // Auto-init on DOM readiness or export
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initOmnisearch);
    } else {
        initOmnisearch();
    }

    window.ErpOmnisearch = {
        init: initOmnisearch,
        search: searchAll,
        navigateTo: navigateTo,
        close: closeDropdown
    };

})(window, document);
