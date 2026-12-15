/**
 * Sahara Motors ERP - Shared Shell Component Loader (Phase 2)
 * Eliminates ~350 lines of duplicate navigation and topbar HTML per page.
 * Provides active menu auto-expansion, mobile drawer hooks, seamless SPA transitions,
 * and dynamic relative path resolution between Root and /tables/.
 */
(function (window, document) {
    'use strict';

    // Auto-purge stale client-side cache when database has been wiped clean
    try {
        var DB_VERSION_KEY = 'erp_storage_version';
        var CURRENT_VERSION = 'v15_total_clean_20261203';
        if (window.localStorage && window.localStorage.getItem(DB_VERSION_KEY) !== CURRENT_VERSION) {
            var keysToClear = [
                'staff_data', 'salesperson_data', 'vehicle_data', 'customer_data', 'lead_data',
                'sale_data', 'transaction_data', 'notification_data', 'insurance_data',
                'our_account_data', 'gov_vat_data', 'owner_settlement_data', 'petty_cash_data',
                'expense_data', 'business_expense_data', 'ad_data', 'ad_data_version', 'purchase_data', 'salary_data', 'sales_records',
                'advertisement_data', 'ad_data', 'bank_treasury_data', 'fixed_assets_data',
                'year_end_adjustments_data', 'bank_recon_statements', 'erp_approval_requests',
                'erp_audit_logs', 'erp_login_history', 'erp_api_cache_meta'
            ];
            keysToClear.forEach(function (k) {
                window.localStorage.setItem(k, JSON.stringify([]));
            });
            window.localStorage.setItem(DB_VERSION_KEY, CURRENT_VERSION);
            console.log('[ErpShell] Client-side cache purged to match cleared database.');
        }
    } catch (e) {}

    // 1. Detect environment & relative depth dynamically
    function getPathPrefixes() {
        var path = (window.location && window.location.pathname) ? window.location.pathname.replace(/\\/g, '/') : '';
        var isTablesFolder = path.indexOf('/tables/') !== -1 || path.indexOf('tables/') !== -1;
        
        return {
            isTables: isTablesFolder,
            root: isTablesFolder ? '../' : './',
            tables: isTablesFolder ? '' : 'tables/'
        };
    }

    var prefixes = getPathPrefixes();

    // 1b. Global Smooth Page & Data Appearance Styles (applies to entire project)
    (function injectSmoothMotionStyles() {
        if (!document.head || document.getElementById('saharaSmoothMotionStyles')) return;
        var style = document.createElement('style');
        style.id = 'saharaSmoothMotionStyles';
        style.textContent = [
            '@view-transition { navigation: auto; }',
            '::view-transition-old(root) { animation: saharaPageFadeOut 180ms cubic-bezier(0.4, 0, 1, 1) both; }',
            '::view-transition-new(root) { animation: saharaPageFadeIn 220ms cubic-bezier(0.22, 1, 0.36, 1) both; }',
            '@keyframes saharaPageFadeOut { from { opacity: 1; } to { opacity: 0; } }',
            '@keyframes saharaPageFadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }',
            '@keyframes saharaContentEnter { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }',
            '@keyframes saharaRowFadeIn { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }',
            '@keyframes saharaShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }',
            '#saharaTopNavProgress { position: fixed; top: 0; left: 0; height: 3px; width: 0%; opacity: 0; background: linear-gradient(90deg, #2563eb, #0ea5e9, #10b981); z-index: 99999; pointer-events: none; transition: width 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease; box-shadow: 0 1px 6px rgba(37, 99, 235, 0.45); }',
            'main.content { animation: saharaContentEnter 240ms cubic-bezier(0.22, 1, 0.36, 1) both; }',
            '.table tbody tr { animation: saharaRowFadeIn 200ms ease both; }',
            '.sahara-skeleton-bar { display: inline-block; height: 12px; border-radius: 6px; background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%); background-size: 200% 100%; animation: saharaShimmer 1.3s infinite linear; }',
            '@media (prefers-reduced-motion: reduce) { main.content, .table tbody tr, ::view-transition-old(root), ::view-transition-new(root) { animation: none !important; transition: none !important; } }'
        ].join('\n');
        document.head.appendChild(style);
    })();

    function showTopNavProgress(pct) {
        if (!document.body) return;
        var bar = document.getElementById('saharaTopNavProgress');
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'saharaTopNavProgress';
            document.body.appendChild(bar);
        }
        bar.style.opacity = '1';
        bar.style.width = (pct || 70) + '%';
    }

    function finishTopNavProgress() {
        var bar = document.getElementById('saharaTopNavProgress');
        if (!bar) return;
        bar.style.width = '100%';
        setTimeout(function () {
            bar.style.opacity = '0';
            setTimeout(function () { bar.style.width = '0%'; }, 240);
        }, 160);
    }

    window.addEventListener('pageshow', function () {
        var bar = document.getElementById('saharaTopNavProgress');
        if (bar) {
            bar.style.opacity = '0';
            bar.style.width = '0%';
        }
    });

    // Global link hover-prefetch & smooth progress bar for all internal .html links
    document.addEventListener('mouseover', function (e) {
        var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a) return;
        var href = a.getAttribute('href');
        if (!href || href === '#' || href.startsWith('javascript:') || href.startsWith('http') || href.startsWith('mailto:') || a.target === '_blank') return;
        if (document.head && !document.querySelector('link[rel="prefetch"][href="' + href + '"]')) {
            var pre = document.createElement('link');
            pre.rel = 'prefetch';
            pre.href = href;
            document.head.appendChild(pre);
        }
    }, { passive: true });

    document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a) return;
        var href = a.getAttribute('href');
        if (!href || href === '#' || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:') || a.target === '_blank' || a.hasAttribute('download')) return;
        if (href.startsWith('http') && !href.startsWith(window.location.origin)) return;
        showTopNavProgress(75);
    });

    window.SaharaMotion = {
        showProgress: showTopNavProgress,
        finishProgress: finishTopNavProgress
    };

    // 2. Embedded Canonical Templates (Guarantees 0-latency & file:// / CORS immunity)
    var SIDEBAR_TEMPLATE = "<nav class=\"navbar navbar-dark navbar-theme-primary px-4 col-12 d-lg-none\" style=\"background-color: #03102d !important;\">\n" +
        "    <a class=\"navbar-brand me-lg-5 text-white fw-bold d-flex align-items-center gap-2\" data-page=\"index.html\" href=\"{{ROOT}}index.html\" id=\"saharaMobileBrandLogo\" title=\"Sahara Motors\">\n" +
        "        <img src=\"{{ROOT}}assets/img/brand/sahara-motors-logo.png\" alt=\"Sahara Motors\" class=\"sahara-mobile-logo\">\n" +
        "    </a>\n" +
        "    <div class=\"d-flex align-items-center\">\n" +
        "        <button class=\"navbar-toggler d-lg-none collapsed\" type=\"button\" data-bs-toggle=\"collapse\"\n" +
        "            data-bs-target=\"#sidebarMenu\" aria-controls=\"sidebarMenu\" aria-expanded=\"false\"\n" +
        "            aria-label=\"Toggle navigation\">\n" +
        "            <span class=\"navbar-toggler-icon\"></span>\n" +
        "        </button>\n" +
        "    </div>\n" +
        "</nav>\n" +
        "<nav id=\"sidebarMenu\" class=\"sidebar d-lg-block text-white collapse\" data-simplebar>\n" +
        "    <div class=\"sidebar-inner px-3 pt-3\">\n" +
        "        <!-- Brand Header with Official Sahara Motors Car Logo -->\n" +
        "        <div class=\"text-center py-2.5 mb-2.5 border-bottom border-secondary border-opacity-10 sidebar-brand-wrapper\">\n" +
        "            <a data-page=\"index.html\" href=\"{{ROOT}}index.html\" class=\"text-decoration-none d-flex flex-column align-items-center justify-content-center\" id=\"saharaBrandLogo\" title=\"Sahara Motors\">\n" +
        "                <img src=\"{{ROOT}}assets/img/brand/sahara-motors-logo.png\" alt=\"Sahara Motors W.L.L.\" class=\"sahara-official-logo\">\n" +
        "            </a>\n" +
        "        </div>\n" +
        "        <ul class=\"nav flex-column pt-1\" id=\"sidebarNavAccordion\">\n" +
        "            <!-- 1. Dashboard -->\n" +
        "            <li class=\"nav-item\" data-module=\"dashboard\">\n" +
        "                <a data-page=\"index.html\" href=\"{{ROOT}}index.html\" class=\"nav-link d-flex align-items-center\">\n" +
        "                    <span class=\"sidebar-icon\"><i class=\"fas fa-home\"></i></span>\n" +
        "                    <span class=\"sidebar-text\">Dashboard</span>\n" +
        "                </a>\n" +
        "            </li>\n" +
        "            <!-- 2. Vehicle Management -->\n" +
        "            <li class=\"nav-item\" data-module=\"vehicles\">\n" +
        "                <span class=\"nav-link collapsed d-flex justify-content-between align-items-center\"\n" +
        "                    data-bs-toggle=\"collapse\" data-bs-target=\"#submenu-vehicle\" aria-expanded=\"false\">\n" +
        "                    <span class=\"d-flex align-items-center\">\n" +
        "                        <span class=\"sidebar-icon\"><i class=\"fas fa-car\"></i></span>\n" +
        "                        <span class=\"sidebar-text\">Vehicle Management</span>\n" +
        "                    </span>\n" +
        "                    <i class=\"fas fa-chevron-right link-arrow\"></i>\n" +
        "                </span>\n" +
        "                <div class=\"multi-level collapse\" role=\"list\" id=\"submenu-vehicle\" aria-expanded=\"false\">\n" +
        "                    <ul class=\"flex-column nav\">\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"vehicle.html\" href=\"{{ROOT}}vehicle.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Create New</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"tables/vehicle-tables.html\" href=\"{{TABLES}}vehicle-tables.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Vehicle List</span></a></li>\n" +
        "                    </ul>\n" +
        "                </div>\n" +
        "            </li>\n" +
        "            <!-- 3. Customer & Leads -->\n" +
        "            <li class=\"nav-item\" data-module=\"customers\">\n" +
        "                <span class=\"nav-link collapsed d-flex justify-content-between align-items-center\"\n" +
        "                    data-bs-toggle=\"collapse\" data-bs-target=\"#submenu-customer\" aria-expanded=\"false\">\n" +
        "                    <span class=\"d-flex align-items-center\">\n" +
        "                        <span class=\"sidebar-icon\"><i class=\"fas fa-user-friends\"></i></span>\n" +
        "                        <span class=\"sidebar-text\">Customer &amp; Leads</span>\n" +
        "                    </span>\n" +
        "                    <i class=\"fas fa-chevron-right link-arrow\"></i>\n" +
        "                </span>\n" +
        "                <div class=\"multi-level collapse\" role=\"list\" id=\"submenu-customer\" aria-expanded=\"false\">\n" +
        "                    <ul class=\"flex-column nav\">\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"customer.html\" href=\"{{ROOT}}customer.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Customer Registration</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"tables/customer-tables.html\" href=\"{{TABLES}}customer-tables.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Customer List</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"tables/lead-tables.html\" href=\"{{TABLES}}lead-tables.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Lead List</span></a></li>\n" +
        "                    </ul>\n" +
        "                </div>\n" +
        "            </li>\n" +
        "            <!-- 4. Sales & Delivery -->\n" +
        "            <li class=\"nav-item\" data-module=\"sales\">\n" +
        "                <span class=\"nav-link collapsed d-flex justify-content-between align-items-center\"\n" +
        "                    data-bs-toggle=\"collapse\" data-bs-target=\"#submenu-sale\" aria-expanded=\"false\">\n" +
        "                    <span class=\"d-flex align-items-center\">\n" +
        "                        <span class=\"sidebar-icon\"><i class=\"fas fa-file-invoice\"></i></span>\n" +
        "                        <span class=\"sidebar-text\">Sales &amp; Delivery</span>\n" +
        "                    </span>\n" +
        "                    <i class=\"fas fa-chevron-right link-arrow\"></i>\n" +
        "                </span>\n" +
        "                <div class=\"multi-level collapse\" role=\"list\" id=\"submenu-sale\" aria-expanded=\"false\">\n" +
        "                    <ul class=\"flex-column nav\">\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"sale.html\" href=\"{{ROOT}}sale.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Create New</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"tables/sale-tables.html\" href=\"{{TABLES}}sale-tables.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Sale List</span></a></li>\n" +
        "                    </ul>\n" +
        "                </div>\n" +
        "            </li>\n" +
        "            <!-- 5. Ads Management -->\n" +
        "            <li class=\"nav-item\" data-module=\"ads\">\n" +
        "                <span class=\"nav-link collapsed d-flex justify-content-between align-items-center\"\n" +
        "                    data-bs-toggle=\"collapse\" data-bs-target=\"#submenu-advertisement\" aria-expanded=\"false\">\n" +
        "                    <span class=\"d-flex align-items-center\">\n" +
        "                        <span class=\"sidebar-icon\"><i class=\"fas fa-bullhorn\"></i></span>\n" +
        "                        <span class=\"sidebar-text\">Ads Management</span>\n" +
        "                    </span>\n" +
        "                    <i class=\"fas fa-chevron-right link-arrow\"></i>\n" +
        "                </span>\n" +
        "                <div class=\"multi-level collapse\" role=\"list\" id=\"submenu-advertisement\" aria-expanded=\"false\">\n" +
        "                    <ul class=\"flex-column nav\">\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"advertisement.html\" href=\"{{ROOT}}advertisement.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Create New</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"tables/advertisement-tables.html\" href=\"{{TABLES}}advertisement-tables.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Advertisement List</span></a></li>\n" +
        "                    </ul>\n" +
        "                </div>\n" +
        "            </li>\n" +
        "            <!-- 6. Accounts -->\n" +
        "            <li class=\"nav-item\" data-module=\"accounts\">\n" +
        "                <span class=\"nav-link collapsed d-flex justify-content-between align-items-center\"\n" +
        "                    data-bs-toggle=\"collapse\" data-bs-target=\"#submenu-transaction\" aria-expanded=\"false\">\n" +
        "                    <span class=\"d-flex align-items-center\">\n" +
        "                        <span class=\"sidebar-icon\"><i class=\"fas fa-coins\"></i></span>\n" +
        "                        <span class=\"sidebar-text\">Accounts</span>\n" +
        "                    </span>\n" +
        "                    <i class=\"fas fa-chevron-right link-arrow\"></i>\n" +
        "                </span>\n" +
        "                <div class=\"multi-level collapse\" role=\"list\" id=\"submenu-transaction\" aria-expanded=\"false\">\n" +
        "                    <ul class=\"flex-column nav\">\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"accounting-dashboard.html\" href=\"{{ROOT}}accounting-dashboard.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Dashboard</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"expenses.html\" href=\"{{ROOT}}expenses.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Expenses</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"tables/expense-tables.html\" href=\"{{TABLES}}expense-tables.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Expense List</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"bank-cash.html\" href=\"{{ROOT}}bank-cash.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Bank &amp; Cash</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"payroll.html\" href=\"{{ROOT}}payroll.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Payroll &amp; Comm.</span></a></li>\n" +
        "                    </ul>\n" +
        "                </div>\n" +
        "            </li>\n" +
        "            <!-- 7. Insurance -->\n" +
        "            <li class=\"nav-item\" data-module=\"insurance\">\n" +
        "                <span class=\"nav-link collapsed d-flex justify-content-between align-items-center\"\n" +
        "                    data-bs-toggle=\"collapse\" data-bs-target=\"#submenu-insurance\" aria-expanded=\"false\">\n" +
        "                    <span class=\"d-flex align-items-center\">\n" +
        "                        <span class=\"sidebar-icon\"><i class=\"fas fa-shield-alt\"></i></span>\n" +
        "                        <span class=\"sidebar-text\">Insurance</span>\n" +
        "                    </span>\n" +
        "                    <i class=\"fas fa-chevron-right link-arrow\"></i>\n" +
        "                </span>\n" +
        "                <div class=\"multi-level collapse\" role=\"list\" id=\"submenu-insurance\" aria-expanded=\"false\">\n" +
        "                    <ul class=\"flex-column nav\">\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"insurance.html\" href=\"{{ROOT}}insurance.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Add Insurance Detail</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"tables/insurance-tables.html\" href=\"{{TABLES}}insurance-tables.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">View Insurance</span></a></li>\n" +
        "                    </ul>\n" +
        "                </div>\n" +
        "            </li>\n" +
        "            <!-- 8. Staff & Payroll -->\n" +
        "            <li class=\"nav-item\" data-module=\"staff\">\n" +
        "                <span class=\"nav-link collapsed d-flex justify-content-between align-items-center\"\n" +
        "                    data-bs-toggle=\"collapse\" data-bs-target=\"#submenu-salesperson\" aria-expanded=\"false\">\n" +
        "                    <span class=\"d-flex align-items-center\">\n" +
        "                        <span class=\"sidebar-icon\"><i class=\"fas fa-user\"></i></span>\n" +
        "                        <span class=\"sidebar-text\">Staff &amp; Payroll</span>\n" +
        "                    </span>\n" +
        "                    <i class=\"fas fa-chevron-right link-arrow\"></i>\n" +
        "                </span>\n" +
        "                <div class=\"multi-level collapse\" role=\"list\" id=\"submenu-salesperson\" aria-expanded=\"false\">\n" +
        "                    <ul class=\"flex-column nav\">\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"salesperson.html\" href=\"{{ROOT}}salesperson.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Create New</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"tables/salesperson-tables.html\" href=\"{{TABLES}}salesperson-tables.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Salesperson List</span></a></li>\n" +
        "                    </ul>\n" +
        "                </div>\n" +
        "            </li>\n" +
        "            <!-- 9. Gov. & Audit Reports -->\n" +
        "            <li class=\"nav-item\" data-module=\"reports\">\n" +
        "                <span class=\"nav-link collapsed d-flex justify-content-between align-items-center\"\n" +
        "                    data-bs-toggle=\"collapse\" data-bs-target=\"#submenu-reports\" aria-expanded=\"false\">\n" +
        "                    <span class=\"d-flex align-items-center\">\n" +
        "                        <span class=\"sidebar-icon\"><i class=\"fas fa-file-contract\"></i></span>\n" +
        "                        <span class=\"sidebar-text\">Gov. Reports</span>\n" +
        "                    </span>\n" +
        "                    <i class=\"fas fa-chevron-right link-arrow\"></i>\n" +
        "                </span>\n" +
        "                <div class=\"multi-level collapse\" role=\"list\" id=\"submenu-reports\" aria-expanded=\"false\">\n" +
        "                    <ul class=\"flex-column nav\">\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"reports-hub.html\" href=\"{{ROOT}}reports-hub.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Statutory Reports (20)</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"tables/report-tables.html\" href=\"{{TABLES}}report-tables.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Saved Archive</span></a></li>\n" +
        "                    </ul>\n" +
        "                </div>\n" +
        "            </li>\n" +
        "            <!-- 10. Admin (Super Admin Only) -->\n" +
        "            <li class=\"nav-item\" data-module=\"admin\">\n" +
        "                <span class=\"nav-link collapsed d-flex justify-content-between align-items-center\"\n" +
        "                    data-bs-toggle=\"collapse\" data-bs-target=\"#submenu-admin\" aria-expanded=\"false\">\n" +
        "                    <span class=\"d-flex align-items-center\">\n" +
        "                        <span class=\"sidebar-icon\"><i class=\"fas fa-user-shield\"></i></span>\n" +
        "                        <span class=\"sidebar-text\">Admin</span>\n" +
        "                    </span>\n" +
        "                    <i class=\"fas fa-chevron-right link-arrow\"></i>\n" +
        "                </span>\n" +
        "                <div class=\"multi-level collapse\" role=\"list\" id=\"submenu-admin\" aria-expanded=\"false\">\n" +
        "                    <ul class=\"flex-column nav\">\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"admin-users.html\" href=\"{{ROOT}}admin-users.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">User &amp; Role Access</span></a></li>\n" +
        "                        <li class=\"nav-item\"><a class=\"nav-link\" data-page=\"admin-approvals.html\" href=\"{{ROOT}}admin-approvals.html\"><i class=\"fas fa-circle me-2 bullet-dot\"></i><span class=\"sidebar-text\">Approval Queue</span></a></li>\n" +
        "                    </ul>\n" +
        "                </div>\n" +
        "            </li>\n" +
        "            <!-- 11. Log Out -->\n" +
        "            <li class=\"nav-item mt-2 pt-2 border-top border-secondary border-opacity-25\" data-module=\"logout\">\n" +
        "                <a class=\"nav-link d-flex align-items-center text-danger-hover\" data-page=\"login.html\" href=\"{{ROOT}}login.html\" id=\"sidebarLogoutBtn\" onclick=\"if(window.ErpAuth){ErpAuth.logout();} window.location.href='{{ROOT}}login.html'; return false;\" title=\"Log Out\">\n" +
        "                    <span class=\"sidebar-icon\"><i class=\"fas fa-sign-out-alt\" style=\"color: #ef4444;\"></i></span>\n" +
        "                    <span class=\"sidebar-text\" style=\"color: #fca5a5; font-weight: 600;\">Log Out</span>\n" +
        "                </a>\n" +
        "            </li>\n" +
        "        </ul>\n" +
        "    </div>\n" +
        "</nav>";

    var NAVBAR_TEMPLATE = "<nav class=\"navbar navbar-expand sahara-topbar px-4 py-2 mb-4 bg-white border-bottom d-flex align-items-center justify-content-between\">\n" +
        "    <div class=\"d-flex align-items-center gap-3\">\n" +
        "        <button class=\"btn btn-link text-dark p-0 me-2\" id=\"sidebar-toggle\" onclick=\"if(window.toggleSplitSidebar){toggleSplitSidebar();}else{document.body.classList.toggle('sidebar-collapsed');}\" title=\"Toggle Sidebar\">\n" +
        "            <i class=\"fas fa-bars fs-5\"></i>\n" +
        "        </button>\n" +
        "        <div class=\"search-pill-box position-relative\">\n" +
        "            <i class=\"fas fa-search search-icon\"></i>\n" +
        "            <input type=\"text\" id=\"topbarGlobalSearchInput\" class=\"form-control\" placeholder=\"Search anything...\" autocomplete=\"off\">\n" +
        "            <kbd class=\"search-shortcut-badge d-none d-md-inline-block\">Ctrl K</kbd>\n" +
        "            <div id=\"globalSearchResultsOverlay\" class=\"global-search-dropdown shadow-lg d-none\"></div>\n" +
        "        </div>\n" +
        "    </div>\n" +
        "    <div class=\"d-flex align-items-center gap-3\">\n" +
        "        <div class=\"dropdown position-relative\" id=\"topbarBellDropdownContainer\">\n" +
        "            <a href=\"{{ROOT}}admin-approvals.html\" id=\"topbarBellLink\" class=\"position-relative text-decoration-none\" style=\"cursor: pointer;\" role=\"button\" aria-expanded=\"false\" title=\"Approvals & Notifications\">\n" +
        "                <i class=\"far fa-bell fs-5 text-secondary\"></i>\n" +
        "                <span id=\"topbarApprovalBadge\" class=\"topbar-bell-badge\" data-count=\"0\" style=\"display: none !important;\">0</span>\n" +
        "            </a>\n" +
        "            <div class=\"dropdown-menu dropdown-menu-end shadow border-0 topbar-notification-menu\" id=\"topbarBellMenu\" style=\"display: none; min-width: 360px !important; width: 360px !important; right: 0 !important; left: auto !important;\">\n" +
        "                <div class=\"topbar-notification-header d-flex align-items-center justify-content-between p-3 bg-white border-bottom\">\n" +
        "                    <div class=\"d-flex align-items-center gap-2\" style=\"white-space: nowrap;\">\n" +
        "                        <strong class=\"topbar-notification-header-title text-dark fw-bold\">Notifications &amp; Approvals</strong>\n" +
        "                        <span id=\"topbarNotificationDropdownBadge\" class=\"badge bg-primary text-white rounded-pill px-2 py-0.5\" style=\"font-size: 11px; width: auto !important;\">0</span>\n" +
        "                    </div>\n" +
        "                    <button type=\"button\" id=\"topbarMarkAllReadBtn\" class=\"btn btn-sm btn-link text-decoration-none text-primary p-0 fw-bold d-inline-flex align-items-center gap-1\" style=\"font-size: 12px; cursor: pointer; white-space: nowrap;\"><i class=\"fas fa-check-double text-primary\" style=\"font-size: 11px;\"></i>Mark all read</button>\n" +
        "                </div>\n" +
        "                <div class=\"topbar-notification-list\" id=\"topbarNotificationList\">\n" +
        "                    <!-- Populated dynamically -->\n" +
        "                </div>\n" +
        "                <div class=\"topbar-notification-footer d-flex align-items-center justify-content-between px-3 py-2 bg-light border-top\" style=\"font-size: 12px;\">\n" +
        "                    <a href=\"{{ROOT}}admin-approvals.html\" id=\"topbarFooterApprovalsLink\" class=\"fw-bold text-primary text-decoration-none\"><i class=\"fas fa-check-double me-1\"></i>Approval Queue</a>\n" +
        "                    <a href=\"{{ROOT}}notification.html\" id=\"topbarFooterNotificationLink\" class=\"text-secondary text-decoration-none fw-semibold\">Notification Center &rarr;</a>\n" +
        "                </div>\n" +
        "            </div>\n" +
        "        </div>\n" +
        "        <div style=\"cursor: pointer;\" class=\"text-secondary\" title=\"Help\">\n" +
        "            <i class=\"far fa-question-circle fs-5\"></i>\n" +
        "        </div>\n" +
        "        <div class=\"dropdown position-relative\" id=\"topbarUserDropdownContainer\">\n" +
        "            <div class=\"d-flex align-items-center gap-2 ps-2 user-select-none\" id=\"topbarUserDropdownToggle\" style=\"cursor: pointer;\" aria-expanded=\"false\" role=\"button\">\n" +
        "                <div class=\"avatar-circle-s\" id=\"topbarUserAvatar\">S</div>\n" +
        "                <div class=\"d-none d-sm-block lh-1 text-start\">\n" +
        "                    <span class=\"fw-bold text-dark d-block\" id=\"topbarUserName\" style=\"font-size: 13.5px;\">Suriya</span>\n" +
        "                    <span class=\"text-muted\" id=\"topbarUserRole\" style=\"font-size: 11.5px;\">Super Admin <i class=\"fas fa-chevron-down ms-1\" style=\"font-size: 9px;\"></i></span>\n" +
        "                </div>\n" +
        "            </div>\n" +
        "            <ul class=\"dropdown-menu dropdown-menu-end shadow border-0 topbar-user-dropdown-menu\" id=\"topbarUserDropdownMenu\" style=\"min-width: 235px; border-radius: 12px; font-size: 13px; z-index: 1060;\">\n" +
        "                <li class=\"px-3 py-2 border-bottom bg-light bg-opacity-50\" style=\"border-top-left-radius: 12px; border-top-right-radius: 12px;\">\n" +
        "                    <div class=\"d-flex align-items-center gap-2\">\n" +
        "                        <div class=\"avatar-circle-s\" id=\"ddUserAvatar\" style=\"width: 32px; height: 32px; font-size: 13px;\">S</div>\n" +
        "                        <div class=\"overflow-hidden\">\n" +
        "                            <div class=\"fw-bold text-dark text-truncate\" id=\"ddUserFullName\" style=\"font-size: 13px;\">Suriya</div>\n" +
        "                            <div class=\"text-muted text-truncate\" id=\"ddUserEmail\" style=\"font-size: 11px;\">admin@saharamotors.bh</div>\n" +
        "                        </div>\n" +
        "                    </div>\n" +
        "                </li>\n" +
        "                <li><a class=\"dropdown-item py-2\" href=\"{{ROOT}}admin-approvals.html\" id=\"ddApprovalsLink\"><i class=\"fas fa-check-double text-success me-2\" style=\"width: 16px;\"></i>Approval Queue</a></li>\n" +
        "                <li><a class=\"dropdown-item py-2\" href=\"{{ROOT}}admin-users.html\" id=\"ddUsersLink\"><i class=\"fas fa-users-cog text-primary me-2\" style=\"width: 16px;\"></i>User &amp; Role Access</a></li>\n" +
        "                <li><a class=\"dropdown-item py-2\" href=\"{{ROOT}}login.html\" id=\"ddSwitchLink\"><i class=\"fas fa-exchange-alt text-secondary me-2\" style=\"width: 16px;\"></i>Switch Account</a></li>\n" +
        "                <li><hr class=\"dropdown-divider my-1\"></li>\n" +
        "                <li><a class=\"dropdown-item py-2 text-danger fw-semibold\" href=\"{{ROOT}}login.html\" id=\"topbarLogoutBtn\" onclick=\"if(window.ErpAuth){ErpAuth.logout();} window.location.href='{{ROOT}}login.html'; return false;\"><i class=\"fas fa-sign-out-alt me-2\" style=\"width: 16px;\"></i>Log Out</a></li>\n" +
        "            </ul>\n" +
        "        </div>\n" +
        "    </div>\n" +
        "</nav>";

    var FOOTER_TEMPLATE = "<footer class=\"bg-white rounded shadow p-4 mb-4 mt-4\">\n    <div class=\"row\">\n        <div class=\"col-12 col-md-4 col-xl-6 mb-4 mb-md-0\">\n            <p class=\"mb-0 text-center text-lg-start\">© 2026 <a class=\"text-primary fw-normal\" data-page=\"index.html\" href=\"{{ROOT}}index.html\">Sahara Motors W.L.L.</a></p>\n        </div>\n        <div class=\"col-12 col-md-8 col-xl-6 text-center text-lg-end\">\n            <ul class=\"list-inline list-group-flush list-group-borderless text-md-end mb-0\">\n                <li class=\"list-inline-item px-0 px-sm-2 text-muted\">CR: <strong>139456-3</strong></li>\n                <li class=\"list-inline-item px-0 px-sm-2 text-muted\">VAT: <strong>220016566000002</strong></li>\n                <li class=\"list-inline-item px-0 px-sm-2\"><a data-page=\"index.html\" href=\"{{ROOT}}index.html\" class=\"text-secondary text-decoration-none\">Dashboard</a></li>\n            </ul>\n        </div>\n    </div>\n</footer>\n";

    // Detect application root base URL (works across http://, https://, and file:///)
    function getAppBaseUrl() {
        var scriptSrc = '';
        if (document.currentScript && document.currentScript.src) {
            scriptSrc = document.currentScript.src;
        } else {
            var scripts = document.querySelectorAll('script[src*="erp-shell-loader.js"]');
            if (scripts.length > 0) {
                scriptSrc = scripts[scripts.length - 1].src;
            }
        }
        
        if (scriptSrc) {
            return scriptSrc.replace(/\/assets\/js\/components\/erp-shell-loader\.js.*$/, '');
        }

        if (window.location && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
            return window.location.origin;
        }

        return '';
    }

    // 3. Dynamic Link Resolver: Sets canonical absolute application paths (immune to /tables/ nesting)
    function updateSidebarLinks() {
        var baseUrl = getAppBaseUrl();
        var allLinks = document.querySelectorAll('a[data-page]');
        allLinks.forEach(function (link) {
            var target = link.getAttribute('data-page');
            if (!target) return;

            if (baseUrl) {
                link.setAttribute('href', baseUrl + '/' + target);
            } else {
                var path = (window.location && window.location.pathname) ? window.location.pathname.replace(/\\/g, '/') : '';
                var isInTables = path.indexOf('/tables/') !== -1 || path.indexOf('tables/') !== -1;
                var targetIsTables = target.indexOf('tables/') === 0;
                var cleanTarget = targetIsTables ? target.replace('tables/', '') : target;

                if (isInTables) {
                    link.setAttribute('href', targetIsTables ? cleanTarget : '../' + target);
                } else {
                    link.setAttribute('href', targetIsTables ? 'tables/' + cleanTarget : target);
                }
            }
        });
    }

    // 4. Render and inject sidebar
    function initSidebar() {
        var container = document.getElementById('erp-sidebar-container') || 
                        document.getElementById('sidebar-placeholder');
        
        var existingSidebar = document.getElementById('sidebarMenu');
        var existingMobileNav = document.querySelector('nav.navbar-dark.navbar-theme-primary');

        var currentPrefixes = getPathPrefixes();
        var html = SIDEBAR_TEMPLATE
            .split('{{ROOT}}').join(currentPrefixes.root)
            .split('{{TABLES}}').join(currentPrefixes.tables);

        if (container) {
            container.outerHTML = html;
        } else if (existingSidebar) {
            if (existingMobileNav && existingMobileNav.parentNode) {
                existingMobileNav.parentNode.removeChild(existingMobileNav);
            }
            existingSidebar.outerHTML = html;
        } else {
            var mainContent = document.querySelector('main.content') || document.body.firstChild;
            var wrapper = document.createElement('div');
            wrapper.innerHTML = html;
            while (wrapper.firstChild) {
                document.body.insertBefore(wrapper.firstChild, mainContent);
            }
        }

        // Dynamically assign exact relative URLs based on current directory
        updateSidebarLinks();

        // Highlight active navigation link and expand corresponding submenu
        highlightActivePage();

        // Hook Mobile Drawer, Accordion, and seamless click handlers
        attachSidebarEvents();

        // Inject Speculation Rules for instant 0ms pre-rendered navigation (Chromium / Edge)
        injectSpeculationRules();
    }

    // 5. Highlight active menu item & expand its submenu (Default Clean Sidebar Design)
    function highlightActivePage() {
        var sidebar = document.getElementById('sidebarMenu');
        if (!sidebar) return;

        var fullPath = (window.location && window.location.pathname) ? window.location.pathname.replace(/\\/g, '/') : '';
        var currentFile = fullPath.substring(fullPath.lastIndexOf('/') + 1) || 'index.html';
        if (currentFile === '' || currentFile === '/') currentFile = 'index.html';

        // Clear existing active items
        sidebar.querySelectorAll('.nav-item.active, .nav-link.active').forEach(function (el) {
            el.classList.remove('active');
        });
        sidebar.querySelectorAll('.multi-level.collapse.show').forEach(function (el) {
            el.classList.remove('show');
            var trigger = sidebar.querySelector('[data-bs-target="#' + el.id + '"]');
            if (trigger) {
                trigger.setAttribute('aria-expanded', 'false');
                trigger.classList.add('collapsed');
            }
        });

        // Exact mapping from file name to data-page attribute and parent submenu
        var mapping = {
            'index.html': { page: 'index.html', submenu: null, isTopLevel: true },
            'vehicle.html': { page: 'vehicle.html', submenu: 'submenu-vehicle' },
            'vehicle-tables.html': { page: 'tables/vehicle-tables.html', submenu: 'submenu-vehicle' },
            'customer.html': { page: 'customer.html', submenu: 'submenu-customer' },
            'customer-tables.html': { page: 'tables/customer-tables.html', submenu: 'submenu-customer' },
            'lead-tables.html': { page: 'tables/lead-tables.html', submenu: 'submenu-customer' },
            'sale.html': { page: 'sale.html', submenu: 'submenu-sale' },
            'sale-tables.html': { page: 'tables/sale-tables.html', submenu: 'submenu-sale' },
            'advertisement.html': { page: 'advertisement.html', submenu: 'submenu-advertisement' },
            'advertisement-tables.html': { page: 'tables/advertisement-tables.html', submenu: 'submenu-advertisement' },
            'accounting-dashboard.html': { page: 'accounting-dashboard.html', submenu: 'submenu-transaction' },
            'account-transaction.html': { page: 'account-transaction.html', submenu: 'submenu-transaction' },
            'transaction-tables.html': { page: 'tables/transaction-tables.html', submenu: 'submenu-transaction' },
            'expenses.html': { page: 'expenses.html', submenu: 'submenu-transaction' },
            'expense-tables.html': { page: 'tables/expense-tables.html', submenu: 'submenu-transaction' },
            'bank-cash.html': { page: 'bank-cash.html', submenu: 'submenu-transaction' },
            'payroll.html': { page: 'payroll.html', submenu: 'submenu-transaction' },
            'insurance.html': { page: 'insurance.html', submenu: 'submenu-insurance' },
            'insurance-tables.html': { page: 'tables/insurance-tables.html', submenu: 'submenu-insurance' },
            'salesperson.html': { page: 'salesperson.html', submenu: 'submenu-salesperson' },
            'salesperson-tables.html': { page: 'tables/salesperson-tables.html', submenu: 'submenu-salesperson' },
            'staff-details.html': { page: 'tables/salesperson-tables.html', submenu: 'submenu-salesperson' },
            'reports-hub.html': { page: 'reports-hub.html', submenu: 'submenu-reports' },
            'report-tables.html': { page: 'tables/report-tables.html', submenu: 'submenu-reports' },
            'admin-users.html': { page: 'admin-users.html', submenu: 'submenu-admin' },
            'admin-user-detail.html': { page: 'admin-users.html', submenu: 'submenu-admin' },
            'admin-user-form.html': { page: 'admin-users.html', submenu: 'submenu-admin' },
            'admin-approvals.html': { page: 'admin-approvals.html', submenu: 'submenu-admin' },
            'admin-review.html': { page: 'admin-approvals.html', submenu: 'submenu-admin' },
            'login.html': { page: 'login.html', submenu: null }
        };

        var matched = mapping[currentFile];
        if (matched) {
            // Find the link by data-page attribute
            var activeLink = sidebar.querySelector('a[data-page="' + matched.page + '"]');
            if (activeLink) {
                activeLink.classList.add('active');
                var parentItem = (typeof activeLink.closest === 'function') ? activeLink.closest('.nav-item') : null;
                if (parentItem) parentItem.classList.add('active');
            }

            // Expand submenu smoothly if this item belongs to a submenu
            if (matched.submenu) {
                var submenuEl = document.getElementById(matched.submenu);
                if (submenuEl) {
                    submenuEl.classList.add('show');
                    var trigger = sidebar.querySelector('[data-bs-target="#' + matched.submenu + '"]');
                    if (trigger) {
                        trigger.classList.remove('collapsed');
                        trigger.setAttribute('aria-expanded', 'true');
                    }
                }
            }
        }
    }

    // 6. Navigation coordination (Clean native browser navigation for full head & style integrity)
    // Removed problematic DOM innerHTML replacement (navigateSpa) which bypassed <head> stylesheets,
    // caused missing CSS, broke relative asset paths, and prevented script DOMContentLoaded events.

    // Smooth instant page navigation (paired with @view-transition & Speculation Rules prerender)
    function triggerSmoothPageTransition(targetUrl) {
        var bar = document.getElementById('saharaTopNavProgress');
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'saharaTopNavProgress';
            document.body.appendChild(bar);
        }
        bar.style.opacity = '1';
        bar.style.width = '75%';
        window.location.href = targetUrl;
    }
    window.triggerSmoothPageTransition = triggerSmoothPageTransition;

    // 7. Attach mobile drawer and seamless click coordination
    function attachSidebarEvents() {
        var sidebar = document.getElementById('sidebarMenu');
        if (!sidebar) return;

        // Auto close on mobile navigation click
        sidebar.querySelectorAll('.nav-link').forEach(function(link) {
            if (!link.hasAttribute('data-bs-toggle')) {
                link.addEventListener('click', function() {
                    if (window.innerWidth < 992 && sidebar.classList.contains('show')) {
                        if (window.bootstrap && bootstrap.Collapse) {
                            var bsCollapse = bootstrap.Collapse.getInstance(sidebar) || new bootstrap.Collapse(sidebar, { toggle: false });
                            bsCollapse.hide();
                        } else {
                            sidebar.classList.remove('show');
                        }
                    }
                });
            }
        });

        // 1. Explicit native accordion collapse handler (guarantees category headers like Customer & Leads never reload)
        sidebar.querySelectorAll('[data-bs-toggle="collapse"]').forEach(function(toggler) {
            toggler.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();

                var targetSelector = toggler.getAttribute('data-bs-target');
                if (!targetSelector) return;

                var targetCollapse = sidebar.querySelector(targetSelector);
                if (!targetCollapse) return;

                var isExpanded = targetCollapse.classList.contains('show');

                // Close other open submenus for smooth accordion behavior (matching default design)
                sidebar.querySelectorAll('.multi-level.collapse.show').forEach(function(other) {
                    if (other !== targetCollapse) {
                        other.classList.remove('show');
                        var otherTrigger = sidebar.querySelector('[data-bs-target="#' + other.id + '"]');
                        if (otherTrigger) {
                            otherTrigger.classList.add('collapsed');
                            otherTrigger.setAttribute('aria-expanded', 'false');
                        }
                    }
                });

                // Toggle target
                if (isExpanded) {
                    targetCollapse.classList.remove('show');
                    toggler.classList.add('collapsed');
                    toggler.setAttribute('aria-expanded', 'false');
                } else {
                    targetCollapse.classList.add('show');
                    toggler.classList.remove('collapsed');
                    toggler.setAttribute('aria-expanded', 'true');
                }
            });
        });

        // 2. Sidebar link navigation handler with smooth transition & hover prefetch
        sidebar.querySelectorAll('a.nav-link, a.navbar-brand').forEach(function(link) {
            // Hover prefetch for 0-latency instant page loading
            link.addEventListener('mouseenter', function() {
                var href = link.getAttribute('href');
                if (href && href !== '#' && !href.startsWith('javascript:')) {
                    if (!document.querySelector('link[rel="prefetch"][href="' + href + '"]')) {
                        var pre = document.createElement('link');
                        pre.rel = 'prefetch';
                        pre.href = href;
                        document.head.appendChild(pre);
                    }
                }
            });

            link.addEventListener('click', function(e) {
                var href = link.getAttribute('href');
                if (!href || href === '#' || href.startsWith('javascript:')) {
                    e.preventDefault();
                    return;
                }

                var targetUrl = link.href;
                var currentUrl = window.location.href.split('#')[0].split('?')[0];
                var cleanTarget = targetUrl.split('#')[0].split('?')[0];

                // Normalize file names to check if target is the current page
                function getPageFilename(url) {
                    if (!url) return '';
                    var p = url.split('#')[0].split('?')[0].replace(/\\/g, '/');
                    var f = p.substring(p.lastIndexOf('/') + 1) || 'index.html';
                    return f.toLowerCase();
                }

                // If clicking current page link, prevent unnecessary reload
                if (cleanTarget === currentUrl || getPageFilename(cleanTarget) === getPageFilename(currentUrl)) {
                    e.preventDefault();
                    return;
                }

                // Allow native navigation so Speculation Rules prerender & @view-transition work with zero flash
                var bar = document.getElementById('saharaTopNavProgress');
                if (!bar) {
                    bar = document.createElement('div');
                    bar.id = 'saharaTopNavProgress';
                    document.body.appendChild(bar);
                }
                bar.style.opacity = '1';
                bar.style.width = '75%';
            });
        });

        // Hover expand/collapse when sidebar is collapsed in split screen
        if (!sidebar._splitHoverAttached) {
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

        // Initialize SimpleBar if library is already loaded
        if (window.SimpleBar && !sidebar.SimpleBar) {
            try { new SimpleBar(sidebar); } catch(e){}
        }
    }

    // 8. Render Navbar & Footer if placeholders exist
    function initNavbarAndFooter() {
        var currentPrefixes = getPathPrefixes();
        var navContainer = document.getElementById('erp-navbar-container') || document.getElementById('navbar-placeholder');
        if (navContainer) {
            navContainer.outerHTML = NAVBAR_TEMPLATE.split('{{ROOT}}').join(currentPrefixes.root);
        } else {
            var mainContent = document.querySelector('main.content');
            if (mainContent && !document.querySelector('.sahara-topbar')) {
                var tempDiv = document.createElement('div');
                tempDiv.innerHTML = NAVBAR_TEMPLATE.split('{{ROOT}}').join(currentPrefixes.root);
                if (tempDiv.firstElementChild) {
                    mainContent.insertBefore(tempDiv.firstElementChild, mainContent.firstChild);
                }
            }
        }

        var footContainer = document.getElementById('erp-footer-container') || document.getElementById('footer-placeholder');
        if (footContainer) {
            footContainer.outerHTML = FOOTER_TEMPLATE.split('{{ROOT}}').join(currentPrefixes.root);
        }

        attachUserDropdownEvents();
        attachNotificationDropdownEvents();
        refreshApprovalBadge();
    }

    // Attach standalone click-toggle for Topbar User Profile dropdown (independent of Bootstrap JS)
    function attachUserDropdownEvents() {
        var toggle = document.getElementById('topbarUserDropdownToggle') || document.querySelector('.sahara-topbar [data-bs-toggle="dropdown"]');
        var menu = document.getElementById('topbarUserDropdownMenu') || document.querySelector('.sahara-topbar .dropdown-menu');
        if (!toggle || !menu) return;

        if (toggle._userDropdownAttached) return;
        toggle._userDropdownAttached = true;

        toggle.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            var isOpen = menu.classList.contains('show');
            if (isOpen) {
                menu.classList.remove('show');
                toggle.setAttribute('aria-expanded', 'false');
            } else {
                menu.classList.add('show');
                toggle.setAttribute('aria-expanded', 'true');
            }
        });

        document.addEventListener('click', function(e) {
            if (!toggle.contains(e.target) && !menu.contains(e.target)) {
                menu.classList.remove('show');
                toggle.setAttribute('aria-expanded', 'false');
            }
        });

        menu.addEventListener('click', function(e) {
            if (e.target.closest('a')) {
                menu.classList.remove('show');
                toggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // Attach standalone click-toggle for Topbar Notification & Approval dropdown
    function attachNotificationDropdownEvents() {
        var toggle = document.getElementById('topbarBellLink');
        var menu = document.getElementById('topbarBellMenu');
        var markAllBtn = document.getElementById('topbarMarkAllReadBtn');
        if (!toggle || !menu) return;

        if (toggle._bellDropdownAttached) return;
        toggle._bellDropdownAttached = true;

        toggle.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            var isOpen = menu.style.display === 'block';
            if (isOpen) {
                menu.style.display = 'none';
                menu.classList.remove('show');
                toggle.setAttribute('aria-expanded', 'false');
            } else {
                populateNotificationDropdown();
                menu.style.display = 'block';
                menu.classList.add('show');
                toggle.setAttribute('aria-expanded', 'true');
                // Close user profile dropdown if open
                var userMenu = document.getElementById('topbarUserDropdownMenu');
                if (userMenu) {
                    userMenu.classList.remove('show');
                    userMenu.style.display = 'none';
                }
            }
        });

        if (markAllBtn) {
            markAllBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                markAllNotificationsAsRead();
            });
        }

        document.addEventListener('click', function(e) {
            if (!toggle.contains(e.target) && !menu.contains(e.target)) {
                menu.style.display = 'none';
                menu.classList.remove('show');
                toggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    function populateNotificationDropdown() {
        var listContainer = document.getElementById('topbarNotificationList');
        if (!listContainer) return;

        var base = getAppBaseUrl();
        var prefix = base ? base + '/' : getPathPrefixes().root;

        var canApprove = window.ErpAuth ? (window.ErpAuth.isSuperAdmin() || window.ErpAuth.hasMenuAccess('approvals') || (typeof window.ErpAuth.canApproveRequests === 'function' && window.ErpAuth.canApproveRequests())) : false;
        var pendingApprovals = (canApprove && window.ErpAuth && typeof window.ErpAuth.getApprovals === 'function') 
            ? window.ErpAuth.getApprovals().filter(function(a) { return a.status === 'Pending'; }) 
            : [];

        var notifs = [];
        try {
            if (window.SaharaERP && typeof window.SaharaERP.read === 'function') {
                notifs = window.SaharaERP.read('notification_data') || [];
            } else {
                notifs = JSON.parse(localStorage.getItem('sahara_notification_data') || localStorage.getItem('notification_data') || '[]');
            }
        } catch (e) {
            notifs = [];
        }
        if (!Array.isArray(notifs)) notifs = [];

        var html = '';

        // 1. Pending Approvals Section
        if (pendingApprovals.length > 0) {
            html += '<div class="px-3 py-1.5 bg-light border-bottom text-uppercase fw-bold text-muted" style="font-size: 11px; letter-spacing: 0.5px;">Pending Approvals (' + pendingApprovals.length + ')</div>';
            pendingApprovals.slice(0, 4).forEach(function(appr) {
                var actionIcon = appr.action === 'DELETE' ? 'fa-trash-alt' : 'fa-edit';
                html += '<a href="' + prefix + 'admin-approvals.html" class="topbar-notification-item unread d-flex gap-2.5 p-3 border-bottom text-decoration-none">' +
                    '<div class="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style="width: 34px; height: 34px; background: #fee2e2; color: #dc2626;">' +
                        '<i class="fas ' + actionIcon + '" style="font-size: 12px;"></i>' +
                    '</div>' +
                    '<div class="flex-grow-1 overflow-hidden">' +
                        '<div class="topbar-notification-item-title">' + (appr.summary || 'Approval Required') + '</div>' +
                        '<div class="topbar-notification-item-msg">By: ' + (appr.maker_username || 'Staff') + ' &bull; Target: ' + (appr.target_id || '-') + '</div>' +
                    '</div>' +
                    '<span class="badge bg-danger text-white rounded-pill px-2 py-0.5" style="font-size: 10px; width: auto !important;">Review</span>' +
                '</a>';
            });
        }

        // 2. Operational System Notifications Section
        if (notifs.length > 0) {
            if (pendingApprovals.length > 0) {
                html += '<div class="px-3 py-1.5 bg-light border-bottom text-uppercase fw-bold text-muted" style="font-size: 11px; letter-spacing: 0.5px;">System Alerts</div>';
            }
            notifs.slice(0, 5).forEach(function(n, idx) {
                var isUnread = !n.read;
                var iconClass = n.icon || 'bi-bell-fill';
                var iconColor = n.color || '#2563eb';
                var iconBg = n.bg || '#eff6ff';
                var resolvedRel = n.link;
                if (!resolvedRel && window.SaharaERP && typeof window.SaharaERP.resolveNotificationLink === 'function') {
                    resolvedRel = window.SaharaERP.resolveNotificationLink(n);
                }
                if (!resolvedRel) {
                    var nid = String(n.id || '').toUpperCase();
                    var ntitle = String(n.title || '').toLowerCase();
                    if (nid.startsWith('INSPOL-') || nid.startsWith('GDT-PASS-') || ntitle.includes('insurance') || ntitle.includes('gdt')) resolvedRel = 'tables/insurance-tables.html';
                    else if (nid.startsWith('STAFF-RP-') || ntitle.includes('rp ')) resolvedRel = 'tables/salesperson-tables.html';
                    else if (nid.startsWith('SALARY-') || ntitle.includes('salary')) resolvedRel = 'payroll.html';
                    else if (nid.startsWith('LEAD-') || ntitle.includes('lead')) resolvedRel = 'tables/lead-tables.html';
                    else if (nid.startsWith('DELIVERY-') || ntitle.includes('delivery')) resolvedRel = 'tables/sale-tables.html';
                    else if (nid.startsWith('AD-') || ntitle.includes('ad ')) resolvedRel = 'tables/advertisement-tables.html';
                    else if (nid.startsWith('VAT') || ntitle.includes('vat')) resolvedRel = 'tables/vat-tables.html';
                    else if (nid.startsWith('DOC-') || nid.startsWith('PARKSALE-') || nid.startsWith('AGING-') || ntitle.includes('vehicle')) resolvedRel = 'tables/vehicle-tables.html';
                    else resolvedRel = 'notification.html';
                }
                var targetLink = resolvedRel.startsWith('http') ? resolvedRel : (prefix + resolvedRel);

                html += '<a href="' + targetLink + '" class="topbar-notification-item ' + (isUnread ? 'unread' : 'opacity-75') + ' d-flex gap-2.5 p-3 border-bottom text-decoration-none" data-notif-idx="' + idx + '">' +
                    '<div class="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style="width: 34px; height: 34px; background: ' + iconBg + '; color: ' + iconColor + ';">' +
                        '<i class="bi ' + iconClass + '" style="font-size: 13px;"></i>' +
                    '</div>' +
                    '<div class="flex-grow-1 overflow-hidden">' +
                        '<div class="d-flex align-items-center justify-content-between">' +
                            '<div class="topbar-notification-item-title">' + (n.title || 'Notification') + '</div>' +
                            (isUnread ? '<span class="badge bg-primary text-white rounded-pill py-0.5 px-1.5 fw-semibold" style="font-size: 9.5px; width: auto !important;">New</span>' : '') +
                        '</div>' +
                        '<div class="topbar-notification-item-msg">' + (n.message || '') + '</div>' +
                    '</div>' +
                '</a>';
            });
        }

        if (pendingApprovals.length === 0 && notifs.length === 0) {
            html = '<div class="p-4 text-center text-muted">' +
                '<i class="far fa-bell-slash fs-2 d-block mb-2 text-secondary opacity-50"></i>' +
                '<div class="fw-semibold text-dark" style="font-size: 13px;">No new alerts</div>' +
                '<small class="text-muted" style="font-size: 11.5px;">All caught up! No pending approvals or system notifications.</small>' +
            '</div>';
        }

        listContainer.innerHTML = html;

        listContainer.querySelectorAll('[data-notif-idx]').forEach(function(el) {
            el.addEventListener('click', function() {
                var idx = parseInt(this.getAttribute('data-notif-idx'), 10);
                if (!isNaN(idx) && notifs[idx]) {
                    notifs[idx].read = true;
                    try {
                        if (window.SaharaERP && typeof window.SaharaERP.write === 'function') {
                            window.SaharaERP.write('notification_data', notifs);
                        } else {
                            localStorage.setItem('sahara_notification_data', JSON.stringify(notifs));
                            localStorage.setItem('notification_data', JSON.stringify(notifs));
                        }
                    } catch (e) {}
                    refreshApprovalBadge();
                }
            });
        });
    }

    function markAllNotificationsAsRead() {
        try {
            var notifs = [];
            if (window.SaharaERP && typeof window.SaharaERP.read === 'function') {
                notifs = window.SaharaERP.read('notification_data') || [];
            } else {
                notifs = JSON.parse(localStorage.getItem('sahara_notification_data') || localStorage.getItem('notification_data') || '[]');
            }
            if (Array.isArray(notifs)) {
                notifs.forEach(function(n) { n.read = true; });
                if (window.SaharaERP && typeof window.SaharaERP.write === 'function') {
                    window.SaharaERP.write('notification_data', notifs);
                } else {
                    localStorage.setItem('sahara_notification_data', JSON.stringify(notifs));
                    localStorage.setItem('notification_data', JSON.stringify(notifs));
                }
            }
        } catch (e) {}
        refreshApprovalBadge();
        populateNotificationDropdown();
    }

    // Ensure Font Awesome 6 is loaded for crisp icons
    function ensureFontAwesome() {
        if (document.head && !document.querySelector('link[href*="font-awesome"], link[href*="all.min.css"]')) {
            var fa = document.createElement('link');
            fa.rel = 'stylesheet';
            fa.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
            document.head.appendChild(fa);
        }
    }

    // 8. Inject Chromium Speculation Rules for instantaneous 0-latency pre-rendered navigation
    function injectSpeculationRules() {
        if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
            if (!document.getElementById('saharaSpeculationRules')) {
                var script = document.createElement('script');
                script.id = 'saharaSpeculationRules';
                script.type = 'speculationrules';
                script.textContent = JSON.stringify({
                    prerender: [
                        {
                            source: "document",
                            where: {
                                and: [
                                    { href_matches: "/*.html*" },
                                    { not: { href_matches: "/*login.html*" } }
                                ]
                            },
                            eagerness: "moderate"
                        },
                        {
                            source: "list",
                            urls: [
                                prefixes.root + "index.html",
                                prefixes.root + "vehicle.html",
                                prefixes.root + "customer.html",
                                prefixes.root + "sale.html",
                                prefixes.root + "reports-hub.html",
                                prefixes.root + "accounting-dashboard.html",
                                prefixes.root + "bank-cash.html",
                                prefixes.root + "expenses.html",
                                prefixes.root + "payroll.html",
                                prefixes.root + "admin-users.html",
                                prefixes.root + "admin-approvals.html",
                                prefixes.tables + "vehicle-tables.html",
                                prefixes.tables + "customer-tables.html",
                                prefixes.tables + "lead-tables.html",
                                prefixes.tables + "sale-tables.html",
                                prefixes.tables + "expense-tables.html",
                                prefixes.tables + "salesperson-tables.html",
                                prefixes.tables + "vat-tables.html"
                            ],
                            eagerness: "moderate"
                        }
                    ]
                });
                document.head.appendChild(script);
            }
        }
    }

    window.toggleSidebarMenu = function () {
        var sidebar = document.getElementById('sidebarMenu');
        if (sidebar && window.innerWidth < 992) {
            sidebar.classList.toggle('show');
        }
    };
    window.toggleSplitSidebar = function () {
        var sidebar = document.getElementById('sidebarMenu');
        if (window.innerWidth < 992) {
            if (sidebar) sidebar.classList.toggle('show');
        } else {
            document.body.classList.toggle('split-sidebar-collapsed');
            if (sidebar && !document.body.classList.contains('split-sidebar-collapsed')) {
                sidebar.classList.remove('sidebar-hover-expanded');
            }
        }
    };

    // 9. RBAC Sidebar Filter, Topbar Identity & Approval Badge
    function applyAuthAndPermissions() {
        if (!window.ErpAuth) return;
        var user = window.ErpAuth.getCurrentUser();
        var sidebar = document.getElementById('sidebarMenu');

        if (sidebar && user) {
            sidebar.querySelectorAll('li.nav-item[data-module]').forEach(function (li) {
                var mod = li.getAttribute('data-module');
                if (mod === 'logout') {
                    li.style.display = '';
                    return;
                }
                if (mod === 'admin') {
                    var canAccessApprovals = window.ErpAuth.hasMenuAccess('approvals') || (typeof window.ErpAuth.canApproveRequests === 'function' && window.ErpAuth.canApproveRequests());
                    var isSuper = window.ErpAuth.isSuperAdmin();
                    if (!isSuper && !canAccessApprovals) {
                        li.style.display = 'none';
                    } else {
                        li.style.display = '';
                        var userItem = li.querySelector('a[data-page="admin-users.html"]');
                        if (userItem && userItem.parentElement) {
                            userItem.parentElement.style.display = isSuper ? '' : 'none';
                        }
                        var appItem = li.querySelector('a[data-page="admin-approvals.html"]');
                        if (appItem && appItem.parentElement) {
                            appItem.parentElement.style.display = (isSuper || canAccessApprovals) ? '' : 'none';
                        }
                    }
                    return;
                }
                if (mod && !window.ErpAuth.hasMenuAccess(mod)) {
                    li.style.display = 'none';
                } else {
                    li.style.display = '';
                }
            });
            // Also tag dashboard link if not tagged
            var dashLink = sidebar.querySelector('a[data-page="index.html"]');
            if (dashLink && dashLink.parentElement && !window.ErpAuth.hasMenuAccess('dashboard')) {
                dashLink.parentElement.style.display = 'none';
            }
        }

        if (user) {
            var nameEl = document.getElementById('topbarUserName');
            var roleEl = document.getElementById('topbarUserRole');
            var avatarEl = document.getElementById('topbarUserAvatar');
            var ddAvatar = document.getElementById('ddUserAvatar');
            var ddName = document.getElementById('ddUserFullName');
            var ddEmail = document.getElementById('ddUserEmail');
            var preset = window.ErpAuth.ROLE_PRESETS[user.role];
            var initial = String(user.full_name || user.username || 'U').charAt(0).toUpperCase();

            if (nameEl) nameEl.textContent = user.full_name || user.username;
            if (roleEl) roleEl.innerHTML = (preset ? preset.label : user.role) + ' <i class="fas fa-chevron-down ms-1" style="font-size: 9px;"></i>';
            if (avatarEl) avatarEl.textContent = initial;
            if (ddAvatar) ddAvatar.textContent = initial;
            if (ddName) ddName.textContent = user.full_name || user.username;
            if (ddEmail) ddEmail.textContent = user.email || (user.username + '@saharamotors.bh');

            var isAdmin = window.ErpAuth.isSuperAdmin();
            var canApprove = isAdmin || window.ErpAuth.hasMenuAccess('approvals') || (typeof window.ErpAuth.canApproveRequests === 'function' && window.ErpAuth.canApproveRequests());
            var ddApp = document.getElementById('ddApprovalsLink');
            var ddUsr = document.getElementById('ddUsersLink');
            var ddAud = document.getElementById('ddAuditLink');
            if (ddApp) ddApp.style.display = canApprove ? '' : 'none';
            if (ddUsr) ddUsr.style.display = isAdmin ? '' : 'none';
            if (ddAud) ddAud.style.display = isAdmin ? '' : 'none';

            var bellLink = document.getElementById('topbarBellLink');
            var footerApprovals = document.getElementById('topbarFooterApprovalsLink');
            var footerNotifs = document.getElementById('topbarFooterNotificationLink');
            var base = getAppBaseUrl();
            var prefix = base ? base + '/' : getPathPrefixes().root;
            if (bellLink) {
                bellLink.setAttribute('href', prefix + (canApprove ? 'admin-approvals.html' : 'notification.html'));
            }
            if (footerApprovals) {
                footerApprovals.setAttribute('href', prefix + 'admin-approvals.html');
                footerApprovals.style.display = canApprove ? '' : 'none';
            }
            if (footerNotifs) {
                footerNotifs.setAttribute('href', prefix + 'notification.html');
            }
        }

        attachUserDropdownEvents();
        attachNotificationDropdownEvents();
        refreshApprovalBadge();
        attachNotificationDropdownEvents();
        refreshApprovalBadge();
        window.ErpAuth.applyPageGuard();
    }

    function refreshApprovalBadge() {
        var badge = document.getElementById('topbarApprovalBadge');
        if (!badge) return;

        var canApprove = window.ErpAuth ? (window.ErpAuth.isSuperAdmin() || window.ErpAuth.hasMenuAccess('approvals') || (typeof window.ErpAuth.canApproveRequests === 'function' && window.ErpAuth.canApproveRequests())) : false;
        var approvalCount = (canApprove && window.ErpAuth && typeof window.ErpAuth.getPendingApprovalCount === 'function') 
            ? window.ErpAuth.getPendingApprovalCount() 
            : 0;

        var notifs = [];
        try {
            if (window.SaharaERP && typeof window.SaharaERP.read === 'function') {
                notifs = window.SaharaERP.read('notification_data') || [];
            } else {
                notifs = JSON.parse(localStorage.getItem('sahara_notification_data') || localStorage.getItem('notification_data') || '[]');
            }
        } catch (e) {}
        var unreadNotifCount = Array.isArray(notifs) ? notifs.filter(function(n) { return !n.read; }).length : 0;
        var totalCount = approvalCount + unreadNotifCount;

        badge.setAttribute('data-count', String(totalCount));
        if (totalCount > 0) {
            badge.textContent = totalCount > 99 ? '99+' : String(totalCount);
            badge.style.setProperty('display', 'inline-flex', 'important');
        } else {
            badge.textContent = '0';
            badge.style.setProperty('display', 'none', 'important');
        }

        var ddBadge = document.getElementById('topbarNotificationDropdownBadge');
        if (ddBadge) {
            ddBadge.textContent = String(totalCount);
        }
    }

    function ensureAuthAndApply() {
        if (window.ErpAuth) {
            applyAuthAndPermissions();
            return;
        }
        var base = getAppBaseUrl();
        var prefix = base ? base + '/' : getPathPrefixes().root;
        var s = document.createElement('script');
        s.src = prefix + 'assets/js/erp-auth.js?v=20261125';
        s.onload = applyAuthAndPermissions;
        document.head.appendChild(s);
    }

    // Ensure Bootstrap 5 bundle is loaded for interactive modals & tooltips
    function ensureBootstrap() {
        if (!window.bootstrap) {
            var base = getAppBaseUrl();
            var prefix = base ? base + '/' : getPathPrefixes().root;
            var s = document.createElement('script');
            s.src = prefix + 'vendor/bootstrap/dist/js/bootstrap.bundle.min.js';
            document.head.appendChild(s);
        }
    }

    // Ensure Stealth Secret Vault Guard is loaded globally
    function ensureVaultAndApply() {
        if (!window.ErpVault && document.head && !document.querySelector('script[src*="erp-vault.js"]')) {
            var base = getAppBaseUrl();
            var prefix = base ? base + '/' : getPathPrefixes().root;
            var s = document.createElement('script');
            s.src = prefix + 'assets/js/erp-vault.js?v=20261204';
            document.head.appendChild(s);
        }
    }

    // Ensure Global Omnisearch Spotlight Engine is loaded
    function ensureOmnisearchAndApply() {
        if (!window.ErpOmnisearch && document.head && !document.querySelector('script[src*="erp-omnisearch.js"]')) {
            var base = getAppBaseUrl();
            var prefix = base ? base + '/' : getPathPrefixes().root;
            var s = document.createElement('script');
            s.src = prefix + 'assets/js/components/erp-omnisearch.js?v=20261125';
            document.head.appendChild(s);
        }
    }

    // 10. Auto Run
    // Mount sidebar synchronously if #erp-sidebar-container is already parsed so it never flashes in late
    if (document.getElementById('erp-sidebar-container')) {
        initSidebar();
    }

    function startShell() {
        ensureFontAwesome();
        ensureBootstrap();
        initSidebar();
        initNavbarAndFooter();
        ensureAuthAndApply();
        ensureVaultAndApply();
        ensureOmnisearchAndApply();
    }

    // Render sidebar synchronously if container is already parsed to eliminate layout pop-in flash
    if (document.getElementById('erp-sidebar-container')) {
        initSidebar();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startShell);
    } else {
        startShell();
    }

    // Export API
    window.ErpShell = {
        initSidebar: initSidebar,
        updateSidebarLinks: updateSidebarLinks,
        highlightActivePage: highlightActivePage,
        refreshApprovalBadge: refreshApprovalBadge,
        applyAuthAndPermissions: applyAuthAndPermissions,
        prefixes: prefixes
    };

})(window, document);
