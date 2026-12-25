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
        var CURRENT_VERSION = 'v16_clean_db_20261222';
        if (window.localStorage && window.localStorage.getItem(DB_VERSION_KEY) !== CURRENT_VERSION) {
            var keysToClear = [
                'staff_data', 'salesperson_data', 'vehicle_data', 'customer_data', 'lead_data',
                'sale_data', 'transaction_data', 'notification_data', 'insurance_data',
                'our_account_data', 'gov_vat_data', 'owner_settlement_data', 'petty_cash_data',
                'expense_data', 'business_expense_data', 'ad_data', 'ad_data_version', 'purchase_data', 'salary_data', 'sales_records',
                'advertisement_data', 'bank_treasury_data', 'fixed_assets_data',
                'year_end_adjustments_data', 'bank_recon_statements', 'erp_approval_requests',
                'erp_audit_logs', 'erp_login_history', 'erp_api_cache_meta',
                'vat_return_data', 'document_data', 'inventory_data'
            ];
            keysToClear.forEach(function (k) {
                window.localStorage.setItem(k, JSON.stringify([]));
            });
            window.localStorage.setItem(DB_VERSION_KEY, CURRENT_VERSION);
            console.log('[ErpShell] Client-side cache purged to match cleared database.');
        }
    } catch (e) { }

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

    // 1a. 0ms Mandatory Auth Gate (runs synchronously before sidebar/dashboard/API scripts render)
    function hasValidSessionSync() {
        try {
            if (localStorage.getItem('erp_logged_out') === '1') return false;
            var raw = localStorage.getItem('erp_active_session');
            if (!raw) return false;
            var sess = JSON.parse(raw);
            if (!sess || !sess.username || !sess.role) return false;
            if (sess.expires_at && Date.now() > Number(sess.expires_at)) return false;
            var isHttp = window.location && (window.location.protocol === 'http:' || window.location.protocol === 'https:');
            if (isHttp) {
                var hasCookie = document.cookie.split(';').some(function (c) {
                    return c.trim().indexOf('sahara_erp_live=1') === 0;
                });
                if (!hasCookie) return false;
            }
            return true;
        } catch (e) {
            return false;
        }
    }

    function enforceMandatoryLoginSync() {
        var page = ((window.location && window.location.pathname) ? window.location.pathname.replace(/\\/g, '/') : '').split('/').pop() || 'index.html';
        if (page === 'login.html') return true;
        if (!hasValidSessionSync()) {
            try {
                localStorage.setItem('erp_logged_out', '1');
                localStorage.removeItem('erp_active_session');
                localStorage.removeItem('sahara_auth_token');
            } catch (e) { }
            if (document.documentElement) document.documentElement.style.visibility = 'hidden';
            window.location.replace(prefixes.root + 'login.html');
            return false;
        }
        return true;
    }

    if (!enforceMandatoryLoginSync()) {
        return;
    }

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
            '@keyframes saharaContentEnter { from { opacity: 0; } to { opacity: 1; } }',
            '@keyframes saharaRowFadeIn { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }',
            '@keyframes saharaShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }',
            '#saharaTopNavProgress { position: fixed; top: 0; left: 0; height: 3px; width: 0%; opacity: 0; background: linear-gradient(90deg, #2563eb, #0ea5e9, #10b981); z-index: 99999; pointer-events: none; transition: width 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease; box-shadow: 0 1px 6px rgba(37, 99, 235, 0.45); }',
            'main.content { animation: saharaContentEnter 220ms cubic-bezier(0.22, 1, 0.36, 1); }',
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
        if (!enforceMandatoryLoginSync()) return;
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
    var SIDEBAR_TEMPLATE = "<nav class=\"navbar navbar-dark navbar-theme-primary px-3 px-sm-4 col-12 d-lg-none\" style=\"background-color: #03102d !important; position: sticky; top: 0; z-index: 1035;\">\n" +
        "    <a class=\"navbar-brand me-lg-5 text-white fw-bold d-flex align-items-center gap-2\" data-page=\"index.html\" href=\"{{ROOT}}index.html\" id=\"saharaMobileBrandLogo\" title=\"Sahara Motors\">\n" +
        "        <img src=\"{{ROOT}}assets/img/brand/sahara-motors-logo.png\" alt=\"Sahara Motors\" class=\"sahara-mobile-logo\">\n" +
        "    </a>\n" +
        "    <div class=\"d-flex align-items-center gap-2\">\n" +
        "        <button type=\"button\" id=\"mobileInstallPwaBtn\" class=\"btn btn-sm btn-outline-light d-lg-none px-2 py-1\" style=\"display: none !important; font-size: 11px; border-radius: 6px; white-space: nowrap;\" onclick=\"if(window.installSaharaPwa){installSaharaPwa();}\" title=\"Install App\">\n" +
        "            <i class=\"fas fa-download me-1\"></i><span>Install App</span>\n" +
        "        </button>\n" +
        "        <a href=\"{{ROOT}}notification.html\" id=\"mobileTopBellLink\" class=\"d-lg-none position-relative text-white text-decoration-none d-inline-flex align-items-center justify-content-center\" style=\"width: 32px; height: 32px; border-radius: 8px; background: rgba(255,255,255,0.08);\" role=\"button\" aria-expanded=\"false\" title=\"Approvals &amp; Notifications\">\n" +
        "            <i class=\"far fa-bell\" style=\"font-size: 15px;\"></i>\n" +
        "            <span id=\"mobileApprovalBadge\" class=\"topbar-bell-badge\" data-count=\"0\" style=\"display: none !important;\">0</span>\n" +
        "        </a>\n" +
        "        <button type=\"button\" id=\"mobileLangToggle\" class=\"btn btn-sm btn-outline-light d-lg-none fw-bold px-2\" style=\"font-size: 11px; border-radius: 7px; height: 30px; min-width: 34px; border-color: rgba(255,255,255,0.28);\" onclick=\"if(window.toggleErpLanguage){toggleErpLanguage();}\" title=\"Switch English / Arabic UI\">AR</button>\n" +
        "        <button class=\"navbar-toggler d-lg-none collapsed\" type=\"button\" id=\"saharaMobileNavToggler\"\n" +
        "            aria-controls=\"sidebarMenu\" aria-expanded=\"false\"\n" +
        "            aria-label=\"Toggle navigation\">\n" +
        "            <span class=\"navbar-toggler-icon\"></span>\n" +
        "        </button>\n" +
        "    </div>\n" +
        "</nav>\n" +
        "<div id=\"saharaMobileSidebarBackdrop\" class=\"d-lg-none\" aria-hidden=\"true\"></div>\n" +
        "<nav id=\"sidebarMenu\" class=\"sidebar d-lg-block text-white collapse\" data-simplebar>\n" +
        "    <div class=\"sidebar-inner px-3 pt-3\">\n" +
        "        <div class=\"d-flex d-lg-none justify-content-end mb-1\">\n" +
        "            <button type=\"button\" id=\"saharaMobileDrawerClose\" class=\"btn btn-sm text-white-50 p-1\" style=\"font-size: 18px; line-height: 1; background: rgba(255,255,255,0.08); border-radius: 8px; width: 32px; height: 32px;\" aria-label=\"Close menu\">&times;</button>\n" +
        "        </div>\n" +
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
        "            <!-- 11. Mobile Help & User Profile (Moved from Topbar to Sidebar on < 992px) -->\n" +
        "            <li class=\"nav-item d-lg-none mt-2 pt-2 border-top border-secondary border-opacity-25\" id=\"mobileSidebarHelpItem\">\n" +
        "                <a class=\"nav-link d-flex align-items-center\" href=\"#\" id=\"mobileSidebarHelpBtn\" onclick=\"if(window.toggleSidebarMenu){toggleSidebarMenu();} if(window.openErpHelpGuide){openErpHelpGuide();} return false;\" title=\"ERP Quick Help &amp; Support\">\n" +
        "                    <span class=\"sidebar-icon\"><i class=\"far fa-question-circle\" style=\"color: #93c5fd;\"></i></span>\n" +
        "                    <span class=\"sidebar-text\">Help &amp; Support</span>\n" +
        "                </a>\n" +
        "            </li>\n" +
        "            <li class=\"nav-item d-lg-none px-2 py-2 my-1\" id=\"mobileSidebarUserCard\" style=\"background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 10px;\">\n" +
        "                <div class=\"d-flex align-items-center justify-content-between gap-2\">\n" +
        "                    <div class=\"d-flex align-items-center gap-2 overflow-hidden\">\n" +
        "                        <div class=\"avatar-circle-s flex-shrink-0\" id=\"mobUserAvatar\" style=\"width: 30px !important; height: 30px !important; font-size: 12px !important;\">S</div>\n" +
        "                        <div class=\"overflow-hidden lh-sm\">\n" +
        "                            <div class=\"fw-bold text-white text-truncate\" id=\"mobUserFullName\" style=\"font-size: 12.5px;\">Suriya</div>\n" +
        "                            <div class=\"text-white-50 text-truncate\" id=\"mobUserRole\" style=\"font-size: 10.5px;\">Super Admin</div>\n" +
        "                        </div>\n" +
        "                    </div>\n" +
        "                    <a href=\"{{ROOT}}login.html\" data-page=\"login.html\" class=\"btn btn-sm btn-outline-light px-2 py-1 flex-shrink-0\" style=\"font-size: 10.5px; border-radius: 6px;\" title=\"Switch Account\"><i class=\"fas fa-exchange-alt\"></i></a>\n" +
        "                </div>\n" +
        "            </li>\n" +
        "            <!-- 12. Log Out -->\n" +
        "            <li class=\"nav-item mt-2 pt-2 border-top border-secondary border-opacity-25\" data-module=\"logout\">\n" +
        "                <a class=\"nav-link d-flex align-items-center text-danger-hover\" data-page=\"login.html\" href=\"{{ROOT}}login.html\" id=\"sidebarLogoutBtn\" onclick=\"if(window.ErpAuth){ErpAuth.logout();} window.location.href='{{ROOT}}login.html'; return false;\" title=\"Log Out\">\n" +
        "                    <span class=\"sidebar-icon\"><i class=\"fas fa-sign-out-alt\" style=\"color: #ef4444;\"></i></span>\n" +
        "                    <span class=\"sidebar-text\" style=\"color: #fca5a5; font-weight: 600;\">Log Out</span>\n" +
        "                </a>\n" +
        "            </li>\n" +
        "            <li class=\"nav-item px-3 pt-2 pb-1 text-center sidebar-text\" style=\"font-size: 10.5px; color: rgba(148,163,184,0.8); letter-spacing: 0.3px;\">\n" +
        "                <span id=\"sidebarAppVersion\" class=\"badge rounded-pill\" style=\"background: rgba(255,255,255,0.08); color: #cbd5e1; font-weight: 600; font-size: 10px; padding: 4px 10px;\">v2026.12.25.1</span>\n" +
        "            </li>\n" +
        "        </ul>\n" +
        "    </div>\n" +
        "</nav>";

    var NAVBAR_TEMPLATE = "<nav class=\"navbar navbar-expand sahara-topbar px-4 py-2 mb-4 bg-white border-bottom d-flex align-items-center justify-content-between\">\n" +
        "    <div class=\"d-flex align-items-center gap-3\">\n" +
        "        <button class=\"btn btn-link text-dark p-0 me-2 d-none d-lg-inline-flex\" id=\"sidebar-toggle\" onclick=\"if(window.toggleSplitSidebar){toggleSplitSidebar();}else{document.body.classList.toggle('sidebar-collapsed');}\" title=\"Toggle Sidebar\">\n" +
        "            <i class=\"fas fa-bars fs-5\"></i>\n" +
        "        </button>\n" +
        "        <div class=\"search-pill-box position-relative\">\n" +
        "            <i class=\"fas fa-search search-icon\"></i>\n" +
        "            <input type=\"text\" size=\"1\" id=\"topbarGlobalSearchInput\" class=\"form-control\" placeholder=\"Search anything...\" autocomplete=\"off\">\n" +
        "            <kbd class=\"search-shortcut-badge d-none d-lg-inline-block\">Ctrl K</kbd>\n" +
        "            <div id=\"globalSearchResultsOverlay\" class=\"global-search-dropdown shadow-lg d-none\"></div>\n" +
        "        </div>\n" +
        "    </div>\n" +
        "    <div class=\"d-flex align-items-center gap-3\">\n" +
        "        <div class=\"dropdown position-relative\" id=\"topbarBellDropdownContainer\">\n" +
        "            <a href=\"{{ROOT}}admin-approvals.html\" id=\"topbarBellLink\" class=\"position-relative text-decoration-none d-none d-lg-inline-flex\" style=\"cursor: pointer;\" role=\"button\" aria-expanded=\"false\" title=\"Approvals & Notifications\">\n" +
        "                <i class=\"far fa-bell fs-5 text-secondary\"></i>\n" +
        "                <span id=\"topbarApprovalBadge\" class=\"topbar-bell-badge\" data-count=\"0\" style=\"display: none !important;\">0</span>\n" +
        "            </a>\n" +
        "            <div class=\"dropdown-menu dropdown-menu-end shadow border-0 topbar-notification-menu\" id=\"topbarBellMenu\" style=\"display: none;\">\n" +
        "                <div class=\"topbar-notification-header d-flex align-items-center justify-content-between p-3 bg-white border-bottom\">\n" +
        "                    <div class=\"d-flex align-items-center gap-2\" style=\"white-space: nowrap;\">\n" +
        "                        <strong class=\"topbar-notification-header-title text-dark fw-bold\">Notifications &amp; Approvals</strong>\n" +
        "                        <span id=\"topbarNotificationDropdownBadge\" class=\"badge bg-primary text-white rounded-pill px-2 py-0.5\" style=\"font-size: 11px; width: auto !important;\">0</span>\n" +
        "                    </div>\n" +
        "                    <button type=\"button\" id=\"topbarMarkAllReadBtn\" class=\"btn btn-sm btn-link text-decoration-none text-primary p-0 fw-bold d-inline-flex align-items-center gap-1\" style=\"font-size: 12px; cursor: pointer; white-space: nowrap;\"><i class=\"fas fa-check-double text-primary\" style=\"font-size: 11px;\"></i>Mark all read</button>\n" +
        "                </div>\n" +
        "                <div id=\"topbarOsPushBar\" class=\"align-items-center justify-content-between px-3 py-2 bg-light border-bottom gap-2\" style=\"display: none; font-size: 11.5px;\"></div>\n" +
        "                <div class=\"topbar-notification-list\" id=\"topbarNotificationList\">\n" +
        "                    <!-- Populated dynamically -->\n" +
        "                </div>\n" +
        "                <div class=\"topbar-notification-footer d-flex align-items-center justify-content-between px-3 py-2 bg-light border-top\" style=\"font-size: 12px;\">\n" +
        "                    <a href=\"{{ROOT}}admin-approvals.html\" id=\"topbarFooterApprovalsLink\" class=\"fw-bold text-primary text-decoration-none\"><i class=\"fas fa-check-double me-1\"></i>Approval Queue</a>\n" +
        "                    <a href=\"{{ROOT}}notification.html\" id=\"topbarFooterNotificationLink\" class=\"text-secondary text-decoration-none fw-semibold\">Notification Center &rarr;</a>\n" +
        "                </div>\n" +
        "            </div>\n" +
        "        </div>\n" +
        "        <button type=\"button\" id=\"topbarLangToggle\" class=\"btn btn-sm btn-outline-secondary fw-bold px-2.5 d-none d-lg-inline-flex\" style=\"border-radius: 7px; font-size: 11.5px; min-height: 28px;\" title=\"Switch English / Arabic UI\" onclick=\"if(window.toggleErpLanguage){toggleErpLanguage();}\">AR</button>\n" +
        "        <div id=\"topbarHelpTrigger\" role=\"button\" tabindex=\"0\" style=\"cursor: pointer;\" class=\"text-secondary d-none d-lg-inline-flex\" title=\"ERP Quick Help & Support\" onclick=\"if(window.openErpHelpGuide){openErpHelpGuide();}\">\n" +
        "            <i class=\"far fa-question-circle fs-5\"></i>\n" +
        "        </div>\n" +
        "        <div class=\"dropdown position-relative d-none d-lg-block\" id=\"topbarUserDropdownContainer\">\n" +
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
        "                <li style=\"display: none;\"><a class=\"dropdown-item py-2\" href=\"#\" id=\"ddInstallPwaLink\" onclick=\"if(window.installSaharaPwa){installSaharaPwa();} return false;\"><i class=\"fas fa-mobile-alt text-info me-2\" style=\"width: 16px;\"></i>Install App</a></li>\n" +
        "                <li><a class=\"dropdown-item py-2\" href=\"{{ROOT}}login.html\" id=\"ddSwitchLink\"><i class=\"fas fa-exchange-alt text-secondary me-2\" style=\"width: 16px;\"></i>Switch Account</a></li>\n" +
        "                <li><hr class=\"dropdown-divider my-1\"></li>\n" +
        "                <li><a class=\"dropdown-item py-2 text-danger fw-semibold\" href=\"{{ROOT}}login.html\" id=\"topbarLogoutBtn\" onclick=\"if(window.ErpAuth){ErpAuth.logout();} window.location.href='{{ROOT}}login.html'; return false;\"><i class=\"fas fa-sign-out-alt me-2\" style=\"width: 16px;\"></i>Log Out</a></li>\n" +
        "                <li class=\"px-3 py-1.5 border-top text-center text-muted\" style=\"font-size: 10.5px;\">App Version: <strong id=\"ddAppVersion\" class=\"text-dark\">v2026.12.25.1</strong></li>\n" +
        "            </ul>\n" +
        "        </div>\n" +
        "    </div>\n" +
        "</nav>";

    var FOOTER_TEMPLATE = "<footer class=\"bg-white rounded shadow p-4 mb-4 mt-4\">\n    <div class=\"row align-items-center\">\n        <div class=\"col-12 col-md-5 col-xl-5 mb-3 mb-md-0\">\n            <p class=\"mb-0 text-center text-lg-start\">© 2026 <a class=\"text-primary fw-normal\" data-page=\"index.html\" href=\"{{ROOT}}index.html\">Sahara Motors W.L.L.</a></p>\n        </div>\n        <div class=\"col-12 col-md-7 col-xl-7 text-center text-lg-end\">\n            <ul class=\"list-inline list-group-flush list-group-borderless text-md-end mb-0 d-inline-flex flex-wrap align-items-center justify-content-center justify-content-lg-end gap-2\">\n                <li class=\"list-inline-item px-0 px-sm-2 text-muted\">CR: <strong>139456-3</strong></li>\n                <li class=\"list-inline-item px-0 px-sm-2 text-muted\">VAT: <strong>220016566000002</strong></li>\n                <li class=\"list-inline-item px-0 px-sm-2\"><span id=\"footerAppVersion\" class=\"badge bg-light text-primary border\" style=\"font-size: 11px;\">v2026.12.25.1</span></li>\n                <li class=\"list-inline-item px-0 px-sm-2\"><a data-page=\"index.html\" href=\"{{ROOT}}index.html\" class=\"text-secondary text-decoration-none\">Dashboard</a></li>\n                <li class=\"list-inline-item ps-2 border-start\"><a href=\"https://dhanam-technologies.com/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"text-decoration-none d-inline-flex align-items-center gap-1 text-muted\" style=\"font-size: 11.5px;\" title=\"Developed by Dhanam Technologies\"><span>Powered by</span> <img src=\"{{ROOT}}assets/img/brand/dhanam-technologies-logo.png\" alt=\"Dhanam Technologies\" style=\"height: 18px; width: auto; object-fit: contain;\"></a></li>\n            </ul>\n        </div>\n    </div>\n</footer>\n";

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

    // Apply initial HTML dir/lang immediately from saved preference to prevent LTR/RTL flash
    try {
        var savedErpLang = localStorage.getItem('erp_lang') === 'ar' ? 'ar' : 'en';
        document.documentElement.lang = savedErpLang;
        document.documentElement.dir = savedErpLang === 'ar' ? 'rtl' : 'ltr';
    } catch (e) { }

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
    function setMobileSidebarOpen(open) {
        var sidebar = document.getElementById('sidebarMenu');
        var backdrop = document.getElementById('saharaMobileSidebarBackdrop');
        var toggler = document.getElementById('saharaMobileNavToggler');
        if (!sidebar || window.innerWidth >= 992) return;
        if (open) {
            sidebar.classList.add('show');
            if (backdrop) backdrop.classList.add('show');
            if (toggler) toggler.setAttribute('aria-expanded', 'true');
            document.body.classList.add('sahara-mobile-drawer-open');
        } else {
            sidebar.classList.remove('show');
            if (backdrop) backdrop.classList.remove('show');
            if (toggler) toggler.setAttribute('aria-expanded', 'false');
            document.body.classList.remove('sahara-mobile-drawer-open');
        }
    }

    function attachSidebarEvents() {
        var sidebar = document.getElementById('sidebarMenu');
        if (!sidebar) return;

        var backdrop = document.getElementById('saharaMobileSidebarBackdrop');
        var closeBtn = document.getElementById('saharaMobileDrawerClose');
        var navToggler = document.getElementById('saharaMobileNavToggler');
        if (backdrop && !backdrop._bound) {
            backdrop._bound = true;
            backdrop.addEventListener('click', function () { setMobileSidebarOpen(false); });
        }
        if (closeBtn && !closeBtn._bound) {
            closeBtn._bound = true;
            closeBtn.addEventListener('click', function () { setMobileSidebarOpen(false); });
        }
        if (navToggler && !navToggler._bound) {
            navToggler._bound = true;
            navToggler.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                setMobileSidebarOpen(!sidebar.classList.contains('show'));
            });
        }
        if (!window._saharaResizeDrawerBound) {
            window._saharaResizeDrawerBound = true;
            window.addEventListener('resize', function () {
                if (window.innerWidth >= 992) {
                    var bd = document.getElementById('saharaMobileSidebarBackdrop');
                    if (bd) bd.classList.remove('show');
                    document.body.classList.remove('sahara-mobile-drawer-open');
                }
            });
        }

        // Auto close on mobile navigation click
        sidebar.querySelectorAll('.nav-link').forEach(function (link) {
            if (!link.hasAttribute('data-bs-toggle')) {
                link.addEventListener('click', function () {
                    if (window.innerWidth < 992 && sidebar.classList.contains('show')) {
                        setMobileSidebarOpen(false);
                    }
                });
            }
        });

        // 1. Explicit native accordion collapse handler (guarantees category headers like Customer & Leads never reload)
        sidebar.querySelectorAll('[data-bs-toggle="collapse"]').forEach(function (toggler) {
            toggler.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();

                var targetSelector = toggler.getAttribute('data-bs-target');
                if (!targetSelector) return;

                var targetCollapse = sidebar.querySelector(targetSelector);
                if (!targetCollapse) return;

                var isExpanded = targetCollapse.classList.contains('show');

                // Close other open submenus for smooth accordion behavior (matching default design)
                sidebar.querySelectorAll('.multi-level.collapse.show').forEach(function (other) {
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
        sidebar.querySelectorAll('a.nav-link, a.navbar-brand').forEach(function (link) {
            // Hover prefetch for 0-latency instant page loading
            link.addEventListener('mouseenter', function () {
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

            link.addEventListener('click', function (e) {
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
            try { new SimpleBar(sidebar); } catch (e) { }
        }
    }

    // 8. Render Navbar & Footer if placeholders exist
    function initNavbarAndFooter() {
        var mainEl = document.querySelector('main.content');
        if (mainEl && mainEl.style) {
            mainEl.style.removeProperty('padding-left');
            mainEl.style.removeProperty('padding-right');
        }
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

        toggle.addEventListener('click', function (e) {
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

        document.addEventListener('click', function (e) {
            if (!toggle.contains(e.target) && !menu.contains(e.target)) {
                menu.classList.remove('show');
                toggle.setAttribute('aria-expanded', 'false');
            }
        });

        menu.addEventListener('click', function (e) {
            if (e.target.closest('a')) {
                menu.classList.remove('show');
                toggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // Attach standalone click-toggle for Topbar Notification & Approval dropdown (Desktop + Mobile Bell)
    function attachNotificationDropdownEvents() {
        var toggle = document.getElementById('topbarBellLink');
        var mobToggle = document.getElementById('mobileTopBellLink');
        var menu = document.getElementById('topbarBellMenu');
        var markAllBtn = document.getElementById('topbarMarkAllReadBtn');
        if ((!toggle && !mobToggle) || !menu) return;

        function syncBellMenuContainer() {
            var container = document.getElementById('topbarBellDropdownContainer');
            if (window.innerWidth < 992) {
                if (document.body && menu.parentNode !== document.body) {
                    document.body.appendChild(menu);
                }
                menu.style.setProperty('z-index', '1085', 'important');
            } else {
                if (container && menu.parentNode !== container) {
                    container.appendChild(menu);
                }
                menu.style.removeProperty('z-index');
            }
        }

        function handleBellClick(e, activeBtn) {
            e.preventDefault();
            e.stopPropagation();
            syncBellMenuContainer();
            var isOpen = menu.style.display === 'block';
            if (isOpen) {
                menu.style.display = 'none';
                menu.classList.remove('show');
                if (activeBtn) activeBtn.setAttribute('aria-expanded', 'false');
            } else {
                populateNotificationDropdown();
                syncOsPermissionBar();
                menu.style.display = 'block';
                menu.classList.add('show');
                if (activeBtn) activeBtn.setAttribute('aria-expanded', 'true');
                var searchOverlay = document.getElementById('globalSearchResultsOverlay');
                if (searchOverlay) searchOverlay.classList.add('d-none');
                var userMenu = document.getElementById('topbarUserDropdownMenu');
                if (userMenu) {
                    userMenu.classList.remove('show');
                    userMenu.style.display = 'none';
                }
            }
        }

        if (!window._saharaBellResizeBound) {
            window._saharaBellResizeBound = true;
            window.addEventListener('resize', function () {
                var m = document.getElementById('topbarBellMenu');
                if (m && m.style.display === 'block') {
                    syncBellMenuContainer();
                }
            }, { passive: true });
        }

        if (toggle && !toggle._bellDropdownAttached) {
            toggle._bellDropdownAttached = true;
            toggle.addEventListener('click', function (e) { handleBellClick(e, toggle); });
        }
        if (mobToggle && !mobToggle._bellDropdownAttached) {
            mobToggle._bellDropdownAttached = true;
            mobToggle.addEventListener('click', function (e) { handleBellClick(e, mobToggle); });
        }

        if (markAllBtn && !markAllBtn._bound) {
            markAllBtn._bound = true;
            markAllBtn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                markAllNotificationsAsRead();
            });
        }

        if (!document._saharaBellOutsideBound) {
            document._saharaBellOutsideBound = true;
            document.addEventListener('click', function (e) {
                var t = document.getElementById('topbarBellLink');
                var mt = document.getElementById('mobileTopBellLink');
                var m = document.getElementById('topbarBellMenu');
                if (!m) return;
                var inBell = (t && t.contains(e.target)) || (mt && mt.contains(e.target)) || m.contains(e.target);
                if (!inBell) {
                    m.style.display = 'none';
                    m.classList.remove('show');
                    if (t) t.setAttribute('aria-expanded', 'false');
                    if (mt) mt.setAttribute('aria-expanded', 'false');
                }
            });
        }
    }

    function populateNotificationDropdown() {
        var listContainer = document.getElementById('topbarNotificationList');
        if (!listContainer) return;

        var base = getAppBaseUrl();
        var prefix = base ? base + '/' : getPathPrefixes().root;

        var canApprove = window.ErpAuth ? (window.ErpAuth.isSuperAdmin() || window.ErpAuth.hasMenuAccess('approvals') || (typeof window.ErpAuth.canApproveRequests === 'function' && window.ErpAuth.canApproveRequests())) : false;
        var pendingApprovals = (canApprove && window.ErpAuth && typeof window.ErpAuth.getApprovals === 'function')
            ? window.ErpAuth.getApprovals().filter(function (a) { return a.status === 'Pending'; })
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
            pendingApprovals.slice(0, 4).forEach(function (appr) {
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
            notifs.slice(0, 5).forEach(function (n, idx) {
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

        listContainer.querySelectorAll('[data-notif-idx]').forEach(function (el) {
            el.addEventListener('click', function () {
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
                    } catch (e) { }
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
                notifs.forEach(function (n) { n.read = true; });
                if (window.SaharaERP && typeof window.SaharaERP.write === 'function') {
                    window.SaharaERP.write('notification_data', notifs);
                } else {
                    localStorage.setItem('sahara_notification_data', JSON.stringify(notifs));
                    localStorage.setItem('notification_data', JSON.stringify(notifs));
                }
            }
        } catch (e) { }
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
            setMobileSidebarOpen(!sidebar.classList.contains('show'));
        }
    };
    window.toggleSplitSidebar = function () {
        var sidebar = document.getElementById('sidebarMenu');
        if (window.innerWidth < 992) {
            if (sidebar) setMobileSidebarOpen(!sidebar.classList.contains('show'));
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

            var mobAvatar = document.getElementById('mobUserAvatar');
            var mobName = document.getElementById('mobUserFullName');
            var mobRole = document.getElementById('mobUserRole');
            if (mobAvatar) mobAvatar.textContent = initial;
            if (mobName) mobName.textContent = user.full_name || user.username;
            if (mobRole) mobRole.textContent = preset ? preset.label : user.role;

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
        window.openErpHelpGuide = window.openErpHelpGuide || function () {
            var isAr = (window.SaharaI18n && window.SaharaI18n.isArabic()) || (document.documentElement.lang === 'ar');
            var base = getAppBaseUrl();
            var prefix = base ? base + '/' : getPathPrefixes().root;
            var devBadge = '<div class="mt-3 pt-2 border-top d-flex align-items-center justify-content-between flex-wrap gap-2">' +
                '<span class="text-muted" style="font-size:11.5px;">' + (isAr ? 'تطوير ودعم فني:' : 'Developed &amp; Supported by:') + '</span>' +
                '<a href="https://dhanam-technologies.com/" target="_blank" rel="noopener noreferrer" class="text-decoration-none d-inline-flex align-items-center gap-2">' +
                '<img src="' + prefix + 'assets/img/brand/dhanam-technologies-logo.png" alt="Dhanam Technologies" style="height:20px;width:auto;object-fit:contain;">' +
                '</a></div>';
            var helpHtml = isAr
                ? '<div class="text-end small" style="line-height:1.75;" dir="rtl">' +
                '<p class="mb-2"><strong>شركة سيارات الصحراء ذ.م.م &mdash; التنقل السريع والاختصارات:</strong></p>' +
                '<ul class="pe-3 mb-2">' +
                '<li><strong>بيع مركبة:</strong> الوضع الافتراضي هو <em>بيع مركبة ملك المعرض</em>. اختر <em>عرض وبيع (أمانة)</em> فقط لسيارات العملاء.</li>' +
                '<li><strong>الاستبدال والتمويل:</strong> فعّل خيار الاستبدال في القسم 4، أو اختر <em>تمويل بنكي / أقساط</em> في القسم 5 لتتبع الأقساط والبنك.</li>' +
                '<li><strong>المحاسبة المزدوجة:</strong> ضريبة القيمة المضافة تستخدم نظام هامش الربح وفق المادة 46 (10% على هامش الربح).</li>' +
                '<li><strong>دعم كلمات المرور والصلاحيات:</strong> تواصل مع المدير العام عبر <em>إدارة النظام &larr; المستخدمين</em> لإعادة تعيين كلمة المرور أو تعديل الصلاحيات.</li>' +
                '</ul>' + devBadge + '</div>'
                : '<div class="text-start small" style="line-height:1.6;">' +
                '<p class="mb-2"><strong>Sahara Motors W.L.L. &mdash; Quick Navigation &amp; Shortcuts:</strong></p>' +
                '<ul class="ps-3 mb-2">' +
                '<li><strong>Vehicle Sale:</strong> Defaults to <em>Own Vehicle Sale</em>. Switch to <em>Park &amp; Sale</em> only for consignment cars.</li>' +
                '<li><strong>Trade-In &amp; Finance:</strong> Toggle Part-Exchange in Section 4, or select <em>Auto Financing / Loan</em> in Section 5 for Bank EMI tracking.</li>' +
                '<li><strong>Dual Accounting:</strong> NBR VAT uses Article 46 Profit Margin Scheme (10% VAT on margin).</li>' +
                '<li><strong>Password &amp; Access Support:</strong> Contact your Super Admin via <em>Admin &rarr; Users</em> for password resets or permission updates.</li>' +
                '</ul>' + devBadge + '</div>';
            if (window.Swal) {
                window.Swal.fire({
                    title: isAr ? 'دليل المساعدة السريعة - نظام سيارات الصحراء' : 'Sahara Motors ERP Help',
                    html: helpHtml,
                    icon: 'info',
                    confirmButtonColor: '#0066ff',
                    confirmButtonText: isAr ? 'حسناً' : 'Got it'
                });
            } else {
                alert(isAr
                    ? 'نظام سيارات الصحراء: تواصل مع المدير العام لإعادة تعيين كلمة المرور أو استخدم القائمة الجانبية.'
                    : 'Sahara Motors ERP: Contact Super Admin for access/password resets or use the left navigation menu.');
            }
        };

        var ERP_I18N_AR = {
            'Dashboard': 'لوحة التحكم',
            'Vehicle Management': 'إدارة المركبات',
            'Customer & Leads': 'العملاء والمهتمون',
            'Sales & Delivery': 'المبيعات والتسليم',
            'Ads Management': 'إدارة الإعلانات',
            'Accounts': 'الحسابات',
            'Insurance': 'التأمين والمرور',
            'Staff & Payroll': 'الموظفون والرواتب',
            'Gov. Reports': 'التقارير الحكومية',
            'Admin': 'إدارة النظام',
            'Admin Controls': 'إدارة النظام',
            'Approval Queue': 'قائمة الموافقات',
            'User & Role Access': 'المستخدمون والصلاحيات',
            'Add New Vehicle': 'إضافة مركبة جديدة',
            'Vehicle List': 'قائمة المركبات',
            'Vehicles List': 'قائمة المركبات',
            'Create New': 'إنشاء جديد',
            'Customer Registration': 'تسجيل عميل',
            'Customer List': 'قائمة العملاء',
            'Lead List': 'قائمة المهتمين',
            'Sale List': 'سجل المبيعات',
            'Advertisement List': 'قائمة الإعلانات',
            'Expenses': 'المصروفات',
            'Expense List': 'سجل المصروفات',
            'Bank & Cash': 'البنوك والنقد',
            'Payroll & Comm.': 'الرواتب والعمولات',
            'Add Insurance Detail': 'إضافة بوليصة تأمين',
            'View Insurance': 'عرض التأمين',
            'Salesperson List': 'قائمة الموظفين',
            'Statutory Reports (20)': 'التقارير المالية (20)',
            'Saved Archive': 'الأرشيف المحفوظ',
            'Log Out': 'تسجيل الخروج'
        };

        window.applyErpLanguage = function (lang) {
            var targetLang = (lang === 'ar') ? 'ar' : 'en';
            try { localStorage.setItem('erp_lang', targetLang); } catch (e) { }
            if (window.SaharaI18n && typeof window.SaharaI18n.applyLanguage === 'function') {
                window.SaharaI18n.applyLanguage(targetLang);
                return;
            }
            document.documentElement.lang = targetLang;
            document.documentElement.dir = targetLang === 'ar' ? 'rtl' : 'ltr';

            var toggleBtn = document.getElementById('topbarLangToggle');
            if (toggleBtn) toggleBtn.textContent = targetLang === 'ar' ? 'EN' : 'AR';
            var mobToggleBtn = document.getElementById('mobileLangToggle');
            if (mobToggleBtn) mobToggleBtn.textContent = targetLang === 'ar' ? 'EN' : 'AR';

            var searchInp = document.getElementById('topbarGlobalSearchInput');
            if (searchInp) searchInp.placeholder = targetLang === 'ar' ? 'ابحث في النظام...' : 'Search anything...';

            document.querySelectorAll('#sidebarMenu .sidebar-text').forEach(function (el) {
                if (!el.getAttribute('data-en-text')) el.setAttribute('data-en-text', el.textContent.trim());
                var enLabel = el.getAttribute('data-en-text');
                el.textContent = targetLang === 'ar' ? (ERP_I18N_AR[enLabel] || enLabel) : enLabel;
            });
        };

        window.toggleErpLanguage = function () {
            if (window.SaharaI18n && typeof window.SaharaI18n.toggleLanguage === 'function') {
                window.SaharaI18n.toggleLanguage();
                return;
            }
            var cur = (localStorage.getItem('erp_lang') || 'en');
            window.applyErpLanguage(cur === 'ar' ? 'en' : 'ar');
        };

        window.applyErpLanguage(localStorage.getItem('erp_lang') || 'en');

        if ('serviceWorker' in navigator && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
            var swUrl = (getAppBaseUrl() || '') + '/sw.js';
            navigator.serviceWorker.register(swUrl).catch(function () { });
        }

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
        } catch (e) { }
        var unreadNotifCount = Array.isArray(notifs) ? notifs.filter(function (n) { return !n.read; }).length : 0;
        var totalCount = approvalCount + unreadNotifCount;

        [badge, document.getElementById('mobileApprovalBadge')].forEach(function (b) {
            if (!b) return;
            b.setAttribute('data-count', String(totalCount));
            if (totalCount > 0) {
                b.textContent = totalCount > 99 ? '99+' : String(totalCount);
                b.style.setProperty('display', 'inline-flex', 'important');
            } else {
                b.textContent = '0';
                b.style.setProperty('display', 'none', 'important');
            }
        });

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
        s.src = prefix + 'assets/js/erp-auth.js?v=20261223_2';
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
            s.src = prefix + 'assets/js/components/erp-omnisearch.js?v=20261223_18';
            document.head.appendChild(s);
        }
    }

    // Ensure Global Localization Engine (AR / RTL & EN / LTR) is loaded
    function ensureI18nAndApply() {
        if (window.SaharaI18n) {
            window.SaharaI18n.applyLanguage(window.SaharaI18n.getLang());
            return;
        }
        if (document.head && !document.querySelector('script[src*="erp-i18n.js"]')) {
            var base = getAppBaseUrl();
            var prefix = base ? base + '/' : getPathPrefixes().root;
            var s = document.createElement('script');
            s.src = prefix + 'assets/js/erp-i18n.js?v=20261221_2';
            s.onload = function () {
                if (window.SaharaI18n) {
                    window.SaharaI18n.applyLanguage(window.SaharaI18n.getLang());
                }
            };
            document.head.appendChild(s);
        }
    }

    // 10. Auto Run
    // Expose global toggle/apply immediately (independent of auth timing)
    window.applyErpLanguage = window.applyErpLanguage || function (lang) {
        var targetLang = (lang === 'ar') ? 'ar' : 'en';
        try { localStorage.setItem('erp_lang', targetLang); } catch (e) { }
        if (window.SaharaI18n && typeof window.SaharaI18n.applyLanguage === 'function') {
            window.SaharaI18n.applyLanguage(targetLang);
            return;
        }
        document.documentElement.lang = targetLang;
        document.documentElement.dir = targetLang === 'ar' ? 'rtl' : 'ltr';
        var toggleBtn = document.getElementById('topbarLangToggle');
        if (toggleBtn) toggleBtn.textContent = targetLang === 'ar' ? 'EN' : 'AR';
        var mobToggleBtn = document.getElementById('mobileLangToggle');
        if (mobToggleBtn) mobToggleBtn.textContent = targetLang === 'ar' ? 'EN' : 'AR';
        ensureI18nAndApply();
    };

    window.toggleErpLanguage = window.toggleErpLanguage || function () {
        if (window.SaharaI18n && typeof window.SaharaI18n.toggleLanguage === 'function') {
            window.SaharaI18n.toggleLanguage();
            return;
        }
        var cur = 'en';
        try { cur = localStorage.getItem('erp_lang') || 'en'; } catch (e) { }
        window.applyErpLanguage(cur === 'ar' ? 'en' : 'ar');
    };

    // Mount sidebar synchronously if #erp-sidebar-container is already parsed so it never flashes in late
    if (document.getElementById('erp-sidebar-container')) {
        initSidebar();
    }

    // Ensure PWA tags & install popup/helper exist on non-iOS browsers only when not already installed
    var _deferredShellPwaPrompt = window.__saharaDeferredPrompt || null;
    var _shellRelatedAppInstalled = false;

    function isIosDevice() {
        var ua = (navigator && navigator.userAgent) ? navigator.userAgent : '';
        return ((/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) && !window.MSStream);
    }

    function isPwaStandaloneMode() {
        return (window.matchMedia && (
            window.matchMedia('(display-mode: standalone)').matches ||
            window.matchMedia('(display-mode: minimal-ui)').matches ||
            window.matchMedia('(display-mode: window-controls-overlay)').matches ||
            window.matchMedia('(display-mode: fullscreen)').matches
        )) || window.navigator.standalone === true ||
            (typeof window.locationbar !== 'undefined' && window.locationbar && window.locationbar.visible === false) ||
            /[?&](app|desktop)=1\b/i.test(window.location.search || '');
    }

    function isAppAlreadyInstalledOrIos() {
        if (isIosDevice() || isPwaStandaloneMode() || _shellRelatedAppInstalled) return true;
        if (_deferredShellPwaPrompt) return false;
        try {
            if (localStorage.getItem('sahara_pwa_installed') === '1') return true;
        } catch (e) { }
        return false;
    }

    function isMobileBrowserEnv() {
        var ua = (navigator && navigator.userAgent) ? navigator.userAgent : '';
        return /Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua) || window.innerWidth < 992;
    }

    function dismissShellPwaBanner() {
        try { sessionStorage.setItem('sahara_pwa_banner_dismissed', '1'); } catch (e) { }
        var el = document.getElementById('saharaPwaMobileBanner');
        if (el) el.remove();
    }

    function showShellPwaBanner(force) {
        if (!document.body || isAppAlreadyInstalledOrIos()) return;
        if (!force) {
            try { if (sessionStorage.getItem('sahara_pwa_banner_dismissed') === '1') return; } catch (e) { }
            if (!isMobileBrowserEnv() && !_deferredShellPwaPrompt) return;
        }
        var existing = document.getElementById('saharaPwaMobileBanner');
        if (existing) {
            var actBtn = existing.querySelector('#saharaPwaBannerBtn');
            var subEl = existing.querySelector('#saharaPwaBannerSub');
            var isArBtn = (window.SaharaI18n && window.SaharaI18n.isArabic()) || document.documentElement.lang === 'ar';
            if (actBtn) actBtn.textContent = isArBtn ? (_deferredShellPwaPrompt ? 'تثبيت الآن' : 'كيفية التثبيت') : (_deferredShellPwaPrompt ? 'Install Now' : 'Install App');
            if (subEl) subEl.textContent = isArBtn
                ? (_deferredShellPwaPrompt ? 'تثبيت سريع كتطبيق على جهازك' : 'افتح قائمة المتصفح واختر تثبيت التطبيق')
                : (_deferredShellPwaPrompt ? 'Quick install on your device home screen' : 'Tap to install on your device home screen');
            return;
        }
        var base = getAppBaseUrl();
        var prefix = base ? base + '/' : getPathPrefixes().root;
        var isAr = (window.SaharaI18n && window.SaharaI18n.isArabic()) || document.documentElement.lang === 'ar';
        var isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        var banner = document.createElement('div');
        banner.id = 'saharaPwaMobileBanner';
        banner.dir = isAr ? 'rtl' : 'ltr';
        banner.style.cssText = 'position:fixed;left:12px;right:12px;bottom:14px;max-width:460px;margin:0 auto;background:#0f172a;color:#ffffff;border-radius:14px;padding:12px 14px;box-shadow:0 16px 40px rgba(2,6,23,0.42);z-index:10050;border:1px solid rgba(255,255,255,0.12);font-family:inherit;';
        var subText = isIos
            ? (isAr ? 'اضغط المشاركة ثم إضافة إلى الشاشة الرئيسية' : 'Tap Share -> Add to Home Screen')
            : (_deferredShellPwaPrompt
                ? (isAr ? 'تثبيت سريع كتطبيق على جهازك' : 'Quick install on your device home screen')
                : (isAr ? 'افتح قائمة المتصفح واختر تثبيت التطبيق' : 'Tap to install on your device home screen'));
        banner.innerHTML =
            '<div style="display:flex;align-items:center;gap:10px;">' +
            '<img src="' + prefix + 'assets/img/favicon/android-chrome-192x192.png?v=20261225_1" alt="Sahara ERP" style="width:40px;height:40px;border-radius:10px;background:#fff;padding:2px;flex-shrink:0;">' +
            '<div style="flex:1;min-width:0;">' +
            '<div style="font-weight:700;font-size:13.5px;line-height:1.25;">' + (isAr ? 'تثبيت تطبيق سيارات الصحراء ERP' : 'Install Sahara Motors ERP App') + '</div>' +
            '<div id="saharaPwaBannerSub" style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">' + subText + '</div>' +
            '</div>' +
            '<button type="button" id="saharaPwaBannerBtn" style="background:#2563eb;color:#fff;border:none;border-radius:8px;padding:7px 12px;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;">' + (isAr ? (_deferredShellPwaPrompt ? 'تثبيت الآن' : 'كيفية التثبيت') : (_deferredShellPwaPrompt ? 'Install Now' : 'Install App')) + '</button>' +
            '<button type="button" id="saharaPwaBannerClose" aria-label="Close" style="background:transparent;color:#94a3b8;border:none;font-size:18px;line-height:1;padding:4px 6px;cursor:pointer;">&times;</button>' +
            '</div>';
        document.body.appendChild(banner);
        document.getElementById('saharaPwaBannerBtn').addEventListener('click', function () {
            dismissShellPwaBanner();
            window.installSaharaPwa();
        });
        document.getElementById('saharaPwaBannerClose').addEventListener('click', dismissShellPwaBanner);
    }

    function updatePwaInstallVisibility() {
        var already = isAppAlreadyInstalledOrIos();
        var hideHeaderBtn = already || (!isMobileBrowserEnv() && !_deferredShellPwaPrompt);
        var hideMenuLink = already || !_deferredShellPwaPrompt;
        var mobBtn = document.getElementById('mobileInstallPwaBtn');
        var ddLink = document.getElementById('ddInstallPwaLink');
        if (mobBtn) mobBtn.style.setProperty('display', hideHeaderBtn ? 'none' : 'inline-flex', 'important');
        if (ddLink && ddLink.parentElement) ddLink.parentElement.style.display = hideMenuLink ? 'none' : '';
        if (already) dismissShellPwaBanner();
    }

    if (typeof navigator !== 'undefined' && typeof navigator.getInstalledRelatedApps === 'function') {
        navigator.getInstalledRelatedApps().then(function (apps) {
            if (Array.isArray(apps) && apps.length > 0) {
                _shellRelatedAppInstalled = true;
                try { localStorage.setItem('sahara_pwa_installed', '1'); } catch (e) { }
            } else if (!isPwaStandaloneMode()) {
                _shellRelatedAppInstalled = false;
                try { localStorage.removeItem('sahara_pwa_installed'); } catch (e) { }
            }
            updatePwaInstallVisibility();
            if (!isAppAlreadyInstalledOrIos() && isMobileBrowserEnv() && document.body) {
                showShellPwaBanner(false);
            }
        }).catch(function () { });
    }

    window.addEventListener('beforeinstallprompt', function (e) {
        if (isIosDevice() || isPwaStandaloneMode()) return;
        e.preventDefault();
        _deferredShellPwaPrompt = e;
        window.__saharaDeferredPrompt = e;
        _shellRelatedAppInstalled = false;
        try { localStorage.removeItem('sahara_pwa_installed'); } catch (err) { }
        updatePwaInstallVisibility();
        if (document.body) {
            showShellPwaBanner(false);
        }
    });

    window.addEventListener('appinstalled', function () {
        _deferredShellPwaPrompt = null;
        window.__saharaDeferredPrompt = null;
        _shellRelatedAppInstalled = true;
        try { localStorage.setItem('sahara_pwa_installed', '1'); } catch (e) { }
        dismissShellPwaBanner();
        updatePwaInstallVisibility();
    });

    window.installSaharaPwa = function () {
        if (isAppAlreadyInstalledOrIos()) {
            updatePwaInstallVisibility();
            return;
        }
        var promptEvt = _deferredShellPwaPrompt || window.__saharaDeferredPrompt;
        if (promptEvt) {
            promptEvt.prompt();
            if (promptEvt.userChoice) {
                promptEvt.userChoice.then(function (choice) {
                    if (choice && choice.outcome === 'accepted') {
                        _shellRelatedAppInstalled = true;
                        try { localStorage.setItem('sahara_pwa_installed', '1'); } catch (e) { }
                    }
                    _deferredShellPwaPrompt = null;
                    window.__saharaDeferredPrompt = null;
                    updatePwaInstallVisibility();
                }).catch(function () { });
            }
            return;
        }
        updatePwaInstallVisibility();
        var isAr = (window.SaharaI18n && window.SaharaI18n.isArabic()) || document.documentElement.lang === 'ar';
        var isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        var title = isAr ? 'تثبيت تطبيق سيارات الصحراء' : 'Install Sahara Motors ERP App';
        var htmlMsg = isIos
            ? (isAr
                ? '<div class="text-end small" dir="rtl" style="line-height:1.7;"><b>على أجهزة iPhone و iPad (Safari):</b><ol class="pe-3 mb-0 mt-1"><li>افتح البوابة في متصفح <b>Safari</b>.</li><li>اضغط زر <b>المشاركة</b> في الأسفل.</li><li>اختر <b>إضافة إلى الشاشة الرئيسية</b> ثم <b>إضافة</b>.</li></ol></div>'
                : '<div class="text-start small" style="line-height:1.7;"><b>On iPhone &amp; iPad (Safari):</b><ol class="ps-3 mb-0 mt-1"><li>Open this portal in <b>Safari</b>.</li><li>Tap the <b>Share</b> button at the bottom.</li><li>Select <b>Add to Home Screen</b> &rarr; <b>Add</b>.</li></ol></div>')
            : (isAr
                ? '<div class="text-end small" dir="rtl" style="line-height:1.7;"><b>على أجهزة Android / Chrome / Edge:</b><ol class="pe-3 mb-0 mt-1"><li>اضغط قائمة المتصفح (<b>&vellip;</b>).</li><li>اختر <b>تثبيت التطبيق</b> أو <b>الإضافة إلى الشاشة الرئيسية</b>.</li></ol></div>'
                : '<div class="text-start small" style="line-height:1.7;"><b>On Android / Chrome / Edge:</b><ol class="ps-3 mb-0 mt-1"><li>Tap the browser menu (<b>&vellip;</b>).</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ol></div>');
        if (window.Swal) {
            window.Swal.fire({ title: title, html: htmlMsg, icon: 'info', confirmButtonColor: '#0066ff', confirmButtonText: isAr ? 'حسناً' : 'Got it' });
        } else {
            alert(isAr ? 'لتثبيت التطبيق: من قائمة المتصفح اختر الإضافة إلى الشاشة الرئيسية.' : 'To install: open browser menu and tap Add to Home screen / Install app.');
        }
    };

    function ensurePwaHeadTags() {
        if (!document.head) return;
        var base = getAppBaseUrl();
        var prefix = base ? base + '/' : getPathPrefixes().root;

        if (!document.querySelector('link[rel="manifest"]')) {
            var man = document.createElement('link');
            man.rel = 'manifest';
            man.href = prefix + 'assets/img/favicon/site.webmanifest?v=20261224_1';
            document.head.appendChild(man);
        }
        if (!document.querySelector('link[rel="apple-touch-icon"]')) {
            var touch = document.createElement('link');
            touch.rel = 'apple-touch-icon';
            touch.sizes = '180x180';
            touch.href = prefix + 'assets/img/favicon/apple-touch-icon.png?v=20261224_1';
            document.head.appendChild(touch);
        }
        if (!document.querySelector('meta[name="apple-mobile-web-app-capable"]')) {
            var cap = document.createElement('meta');
            cap.name = 'apple-mobile-web-app-capable';
            cap.content = 'yes';
            document.head.appendChild(cap);
        }
        if (!document.querySelector('meta[name="apple-mobile-web-app-title"]')) {
            var ttl = document.createElement('meta');
            ttl.name = 'apple-mobile-web-app-title';
            ttl.content = 'Sahara ERP';
            document.head.appendChild(ttl);
        }
        if (!document.querySelector('meta[name="theme-color"]')) {
            var thm = document.createElement('meta');
            thm.name = 'theme-color';
            thm.content = '#0066ff';
            document.head.appendChild(thm);
        }
        updatePwaInstallVisibility();
    }

    // Offline Pop-up & Read-Only View Mode Engine
    var _saharaOfflineState = { active: false, modalDismissed: false };

    function isArabicUi() {
        return (window.SaharaI18n && typeof window.SaharaI18n.isArabic === 'function' && window.SaharaI18n.isArabic()) ||
            (document.documentElement && document.documentElement.lang === 'ar');
    }

    function ensureOfflineStyles() {
        if (!document.head || document.getElementById('saharaOfflineModeStyles')) return;
        var st = document.createElement('style');
        st.id = 'saharaOfflineModeStyles';
        st.textContent = [
            'body.sahara-offline-view-only form button[type="submit"],',
            'body.sahara-offline-view-only input[type="file"],',
            'body.sahara-offline-view-only #btnCreateSale,',
            'body.sahara-offline-view-only #btnApproveAction,',
            'body.sahara-offline-view-only .sahara-write-disabled { opacity: 0.6 !important; cursor: not-allowed !important; }',
            '#saharaOfflineBanner { display: none; background: #fff7ed; color: #9a3412; border-bottom: 1.5px solid #fdba74; padding: 8px 14px; font-size: 13px; font-weight: 600; z-index: 1019; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }',
            'body.sahara-offline-view-only #saharaOfflineBanner { display: flex; }',
            '#saharaOfflinePopupOverlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.62); backdrop-filter: blur(3px); z-index: 10090; display: flex; align-items: center; justify-content: center; padding: 16px; }',
            '#saharaOfflinePopupCard { width: 100%; max-width: 440px; background: #ffffff; border-radius: 16px; padding: 24px 22px; box-shadow: 0 24px 60px rgba(2, 6, 23, 0.35); border: 1px solid #e2e8f0; text-align: center; }'
        ].join('\n');
        document.head.appendChild(st);
    }

    function ensureOfflineBanner() {
        var existing = document.getElementById('saharaOfflineBanner');
        if (existing) return existing;
        var main = document.querySelector('main.content');
        if (!main) return null;
        var bar = document.createElement('div');
        bar.id = 'saharaOfflineBanner';
        var isAr = isArabicUi();
        bar.dir = isAr ? 'rtl' : 'ltr';
        bar.innerHTML =
            '<div class="d-flex align-items-center gap-2">' +
            '<i class="fas fa-wifi-slash text-danger"></i>' +
            '<span id="saharaOfflineBannerText">' + (isAr
                ? 'غير متصل بالإنترنت — وضع العرض فقط (الحفظ والتعديل متوقف حتى عودة الاتصال)'
                : 'No Internet Connection — Read-Only View Mode (Saving, creating & editing disabled until online)') + '</span>' +
            '</div>' +
            '<button type="button" id="saharaOfflineBannerRetry" class="btn btn-sm btn-warning fw-bold px-3" style="border-radius: 7px; font-size: 12px;">' +
            '<i class="fas fa-sync-alt me-1"></i>' + (isAr ? 'إعادة الاتصال' : 'Retry Connection') +
            '</button>';
        var navEl = main.querySelector('.sahara-topbar');
        if (navEl && navEl.nextSibling) {
            main.insertBefore(bar, navEl.nextSibling);
        } else {
            main.insertBefore(bar, main.firstChild);
        }
        document.getElementById('saharaOfflineBannerRetry').addEventListener('click', function () {
            checkAndUpdateNetworkPopup(true);
        });
        return bar;
    }

    function closeOfflinePopup() {
        var ov = document.getElementById('saharaOfflinePopupOverlay');
        if (ov) ov.remove();
    }

    function showOfflinePopup(writeBlockedReason) {
        if (!document.body) return;
        ensureOfflineStyles();
        if (document.getElementById('saharaOfflinePopupOverlay')) return;
        var isAr = isArabicUi();
        var ov = document.createElement('div');
        ov.id = 'saharaOfflinePopupOverlay';
        ov.dir = isAr ? 'rtl' : 'ltr';
        var titleTxt = writeBlockedReason
            ? (isAr ? 'الاتصال بالإنترنت مطلوب للحفظ' : 'Internet Connection Required')
            : (isAr ? 'لا يوجد اتصال بالإنترنت' : 'No Internet Connection');
        var msgTxt = writeBlockedReason
            ? (isAr
                ? 'لا يمكن إنشاء أو تعديل أو حذف السجلات أثناء انقطاع الإنترنت. يرجى الاتصال بالإنترنت للمتابعة.'
                : 'Creating, editing, deleting, or uploading records is disabled offline so live showroom data stays accurate. Connect to the internet and retry.')
            : (isAr
                ? 'يرجى الاتصال بالإنترنت للوصول الكامل وحفظ البيانات، أو المتابعة في وضع العرض فقط للبيانات المحفوظة.'
                : 'Please connect to the internet for full ERP access and live syncing, or continue in Read-Only View Mode.');

        ov.innerHTML =
            '<div id="saharaOfflinePopupCard">' +
            '<div style="width: 56px; height: 56px; margin: 0 auto 14px; border-radius: 50%; background: #fef2f2; color: #dc2626; display: flex; align-items: center; justify-content: center; font-size: 24px;">' +
            '<i class="fas fa-wifi"></i>' +
            '</div>' +
            '<h5 class="fw-bold text-dark mb-2">' + titleTxt + '</h5>' +
            '<p class="text-muted small mb-3" id="saharaOfflinePopupMsg" style="line-height: 1.55;">' + msgTxt + '</p>' +
            '<div class="d-flex flex-column flex-sm-row gap-2 justify-content-center">' +
            '<button type="button" id="saharaOfflinePopupRetryBtn" class="btn btn-primary fw-bold px-4 py-2" style="border-radius: 9px; font-size: 13.5px;">' +
            '<i class="fas fa-sync-alt me-1"></i> ' + (isAr ? 'إعادة الاتصال' : 'Retry Connection') +
            '</button>' +
            '<button type="button" id="saharaOfflinePopupViewBtn" class="btn btn-outline-secondary fw-semibold px-4 py-2" style="border-radius: 9px; font-size: 13.5px;">' +
            '<i class="fas fa-eye me-1"></i> ' + (isAr ? 'وضع العرض فقط' : 'View-Only Mode') +
            '</button>' +
            '</div>' +
            '</div>';
        document.body.appendChild(ov);

        document.getElementById('saharaOfflinePopupViewBtn').addEventListener('click', function () {
            _saharaOfflineState.modalDismissed = true;
            closeOfflinePopup();
        });
        document.getElementById('saharaOfflinePopupRetryBtn').addEventListener('click', function () {
            var btn = this;
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> ' + (isAr ? 'جاري الفحص...' : 'Checking...');
            Promise.resolve(window.ErpApi && typeof window.ErpApi.checkHealth === 'function' ? window.ErpApi.checkHealth() : navigator.onLine)
                .then(function (ok) {
                    if (ok && navigator.onLine !== false) {
                        setOfflineViewMode(false, false);
                    } else {
                        btn.disabled = false;
                        btn.innerHTML = '<i class="fas fa-sync-alt me-1"></i> ' + (isAr ? 'إعادة الاتصال' : 'Retry Connection');
                        var msg = document.getElementById('saharaOfflinePopupMsg');
                        if (msg) {
                            msg.textContent = isAr
                                ? 'لا يزال الاتصال غير متوفر. تأكد من اتصال الواي فاي أو بيانات الهاتف.'
                                : 'Still offline. Please check your Wi-Fi / mobile data connection and try again.';
                            msg.classList.add('text-danger');
                        }
                    }
                });
        });
    }

    function setOfflineViewMode(offline, showPopupNow, writeBlockedReason) {
        if (!document.body) return;
        ensureOfflineStyles();
        ensureOfflineBanner();
        _saharaOfflineState.active = Boolean(offline);
        if (offline) {
            document.body.classList.add('sahara-offline-view-only');
            if (showPopupNow && (!_saharaOfflineState.modalDismissed || writeBlockedReason)) {
                showOfflinePopup(Boolean(writeBlockedReason));
            }
        } else {
            var wasOffline = document.body.classList.contains('sahara-offline-view-only');
            document.body.classList.remove('sahara-offline-view-only');
            _saharaOfflineState.modalDismissed = false;
            closeOfflinePopup();
            if (wasOffline && window.notyf && typeof window.notyf.success === 'function') {
                window.notyf.success(isArabicUi() ? 'تم استعادة الاتصال — الوضع الكامل متاح الآن' : 'Back online — full ERP access restored.');
            }
        }
    }

    function checkAndUpdateNetworkPopup(forcePopup) {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            setOfflineViewMode(true, forcePopup !== false, false);
            return;
        }
        if (window.ErpApi && typeof window.ErpApi.checkHealth === 'function') {
            window.ErpApi.checkHealth().then(function (ok) {
                if (ok) {
                    setOfflineViewMode(false, false);
                } else {
                    setOfflineViewMode(true, forcePopup === true, false);
                }
            });
        }
    }

    function initOfflineViewModeGuard() {
        ensureOfflineStyles();
        ensureOfflineBanner();

        document.addEventListener('submit', function (e) {
            if (_saharaOfflineState.active || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
                e.preventDefault();
                e.stopImmediatePropagation();
                setOfflineViewMode(true, true, true);
            }
        }, true);

        document.addEventListener('click', function (e) {
            if (!_saharaOfflineState.active && (typeof navigator === 'undefined' || navigator.onLine !== false)) return;
            var el = e.target && e.target.closest ? e.target.closest('button, a, input[type="file"], input[type="submit"]') : null;
            if (!el) return;
            if (el.closest('#saharaOfflinePopupOverlay') || el.closest('#saharaOfflineBanner')) return;
            var id = (el.id || '').toLowerCase();
            var oc = (el.getAttribute('onclick') || '').toLowerCase();
            var type = (el.getAttribute('type') || '').toLowerCase();
            var txt = (el.textContent || '').trim().toLowerCase();
            var isWriteTrigger =
                type === 'submit' ||
                el.tagName === 'INPUT' && type === 'file' ||
                id === 'btncreatesale' ||
                id === 'btnapproveaction' ||
                id === 'btndeleterecord' ||
                /\b(delete|remove|save|create|submit|disburse|approve|reject|settle|record|upload)\b/.test(oc) ||
                (el.classList.contains('btn-danger') && /\bdelete\b/.test(txt));
            if (isWriteTrigger) {
                e.preventDefault();
                e.stopImmediatePropagation();
                showOfflinePopup(true);
            }
        }, true);

        window.addEventListener('offline', function () {
            setOfflineViewMode(true, true, false);
        });
        window.addEventListener('online', function () {
            checkAndUpdateNetworkPopup(false);
        });
        window.addEventListener('sahara:network-state', function (ev) {
            var d = (ev && ev.detail) || {};
            if (d.online) {
                setOfflineViewMode(false, false);
            } else {
                var showNow = d.reason === 'write-blocked' || d.reason === 'browser-offline';
                setOfflineViewMode(true, showNow || !_saharaOfflineState.modalDismissed, d.reason === 'write-blocked');
            }
        });

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            setOfflineViewMode(true, true, false);
        }
    }

    // In-App Live Portal Update Checker (runs ONLY in installed Mobile PWA / Desktop PWA / Desktop App; normal browser tabs load live files automatically)
    var CLIENT_PORTAL_VERSION = '2026.12.25.1';
    var PORTAL_VERSION_KEY = 'sahara_portal_version';
    var PORTAL_UPDATE_DISMISS_KEY = 'sahara_update_dismissed_ver';
    var _lastUpdateCheckAt = 0;

    function isInstalledAppContext() {
        try {
            if (isPwaStandaloneMode()) return true;
            if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) return true;
            if (typeof window.locationbar !== 'undefined' && window.locationbar && window.locationbar.visible === false) return true;
            if (/[?&](app|desktop)=1\b/i.test(window.location.search || '')) return true;
        } catch (e) { }
        return false;
    }

    function applyPortalAppUpdate(newVer) {
        try {
            if (newVer) localStorage.setItem(PORTAL_VERSION_KEY, String(newVer));
            sessionStorage.removeItem(PORTAL_UPDATE_DISMISS_KEY);
        } catch (e) { }

        var swWork = Promise.resolve();
        if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
            swWork = caches.keys().then(function (keys) {
                return Promise.all(keys.map(function (k) { return caches.delete(k); }));
            }).catch(function () { });
        }
        var regWork = Promise.resolve();
        if (typeof navigator !== 'undefined' && navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === 'function') {
            regWork = navigator.serviceWorker.getRegistrations().then(function (regs) {
                return Promise.all(regs.map(function (r) { return r.update().catch(function () { }); }));
            }).catch(function () { });
        }

        Promise.all([swWork, regWork]).then(function () {
            try {
                var u = new URL(window.location.href);
                u.searchParams.set('_u', String(Date.now()));
                window.location.replace(u.toString());
            } catch (e) {
                window.location.reload();
            }
        }).catch(function () {
            window.location.reload();
        });
    }

    function showPortalUpdatePopup(serverVer, releaseNotes) {
        if (!document.body || document.getElementById('saharaUpdatePopupOverlay')) return;
        try {
            if (sessionStorage.getItem(PORTAL_UPDATE_DISMISS_KEY) === String(serverVer)) return;
        } catch (e) { }

        var isAr = isArabicUi();
        var ov = document.createElement('div');
        ov.id = 'saharaUpdatePopupOverlay';
        ov.dir = isAr ? 'rtl' : 'ltr';
        ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.62);backdrop-filter:blur(3px);z-index:10095;display:flex;align-items:center;justify-content:center;padding:16px;';

        var safeVer = String(serverVer || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        var safeNotes = String(releaseNotes || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');

        ov.innerHTML =
            '<div style="width:100%;max-width:440px;background:#ffffff;border-radius:16px;padding:24px 22px;box-shadow:0 24px 60px rgba(2,6,23,0.35);border:1px solid #dbeafe;text-align:center;">' +
            '<div style="width:56px;height:56px;margin:0 auto 14px;border-radius:50%;background:#eff6ff;color:#1d4ed8;display:flex;align-items:center;justify-content:center;font-size:24px;">' +
            '<i class="fas fa-cloud-download-alt"></i>' +
            '</div>' +
            '<h5 class="fw-bold text-dark mb-1">' + (isAr ? 'يتوفر تحديث جديد للنظام' : 'New Update Available') + '</h5>' +
            '<div class="badge bg-primary bg-opacity-10 text-primary fw-bold mb-2 px-3 py-1" style="font-size:12px;">' + (isAr ? 'الإصدار ' : 'Version ') + safeVer + '</div>' +
            '<p class="text-muted small mb-2" style="line-height:1.55;">' + (isAr
                ? 'تم رفع تحديث جديد على الخادم. اضغط «تحديث الآن» لتطبيق المزايا الجديدة فوراً بدون التأثير على بياناتك.'
                : 'A newer version is ready on the server. Tap Update Now to apply the latest updates safely without losing any saved data.') + '</p>' +
            (safeNotes ? '<div class="small bg-light border rounded-3 p-2 mb-3 text-dark" style="font-size:12px;">' + safeNotes + '</div>' : '<div class="mb-3"></div>') +
            '<div class="d-flex flex-column flex-sm-row gap-2 justify-content-center">' +
            '<button type="button" id="saharaUpdateNowBtn" class="btn btn-primary fw-bold px-4 py-2" style="border-radius:9px;font-size:13.5px;">' +
            '<i class="fas fa-sync-alt me-1"></i> ' + (isAr ? 'تحديث الآن' : 'Update Now') +
            '</button>' +
            '<button type="button" id="saharaUpdateLaterBtn" class="btn btn-outline-secondary fw-semibold px-4 py-2" style="border-radius:9px;font-size:13.5px;">' +
            (isAr ? 'لاحقاً' : 'Later') +
            '</button>' +
            '</div>' +
            '</div>';
        document.body.appendChild(ov);

        document.getElementById('saharaUpdateNowBtn').addEventListener('click', function () {
            var btn = this;
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> ' + (isAr ? 'جاري التحديث...' : 'Updating...');
            applyPortalAppUpdate(serverVer);
        });
        document.getElementById('saharaUpdateLaterBtn').addEventListener('click', function () {
            try { sessionStorage.setItem(PORTAL_UPDATE_DISMISS_KEY, String(serverVer)); } catch (e) { }
            ov.remove();
        });
    }

    function checkPortalVersionNow(force) {
        if (!window.location || (window.location.protocol !== 'http:' && window.location.protocol !== 'https:')) return;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
        var inApp = isInstalledAppContext();
        var now = Date.now();
        if (!force && now - _lastUpdateCheckAt < 300000) return;
        _lastUpdateCheckAt = now;

        var base = getAppBaseUrl();
        var prefix = base ? base + '/' : getPathPrefixes().root;
        var url = prefix + 'version.json?t=' + now;

        fetch(url, { cache: 'no-store' })
            .then(function (res) { return res && res.ok ? res.json() : null; })
            .then(function (info) {
                if (!info || !info.version) return;
                var serverVer = String(info.version).trim();
                var storedVer = null;
                try { storedVer = localStorage.getItem(PORTAL_VERSION_KEY); } catch (e) { }
                if (!storedVer) {
                    try { localStorage.setItem(PORTAL_VERSION_KEY, CLIENT_PORTAL_VERSION); } catch (e) { }
                    storedVer = CLIENT_PORTAL_VERSION;
                }
                if (!inApp) {
                    if (serverVer === CLIENT_PORTAL_VERSION && storedVer !== serverVer) {
                        try { localStorage.setItem(PORTAL_VERSION_KEY, serverVer); } catch (e) { }
                    }
                    return;
                }
                if (serverVer && serverVer !== storedVer && serverVer !== CLIENT_PORTAL_VERSION) {
                    showPortalUpdatePopup(serverVer, info.notes || '');
                } else if (serverVer && storedVer !== serverVer) {
                    try { localStorage.setItem(PORTAL_VERSION_KEY, serverVer); } catch (e) { }
                }
            })
            .catch(function () { });
    }

    function syncDisplayedPortalVersion(verText) {
        var v = 'v' + String(verText || CLIENT_PORTAL_VERSION);
        ['sidebarAppVersion', 'footerAppVersion', 'ddAppVersion'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.textContent = v;
        });
    }

    function initPortalUpdateChecker() {
        syncDisplayedPortalVersion(CLIENT_PORTAL_VERSION);
        if (!isInstalledAppContext()) return;
        setTimeout(function () { checkPortalVersionNow(true); }, 1500);
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible') {
                checkPortalVersionNow(false);
            }
        });
    }

    // =========================================================================
    // Live In-App Notification Polling + Browser / PWA OS Notifications
    // =========================================================================
    var OS_NOTIFIED_IDS_KEY = 'sahara_os_notified_ids';
    var OS_NOTIF_BASELINE_KEY = 'sahara_os_notif_seeded';
    var LIVE_POLL_INTERVAL_MS = 30000;
    var _livePollTimer = null;
    var _livePollInFlight = false;
    var _toastHideTimer = null;

    function resolveNotifTargetUrl(relOrAbs) {
        var base = getAppBaseUrl();
        var prefix = base ? base + '/' : getPathPrefixes().root;
        var val = String(relOrAbs || 'notification.html');
        if (/^https?:\/\//i.test(val)) return val;
        return val.startsWith('/') ? val : (prefix + val);
    }

    function getOsNotifiedSet() {
        try {
            var arr = JSON.parse(localStorage.getItem(OS_NOTIFIED_IDS_KEY) || '[]');
            return new Set(Array.isArray(arr) ? arr.slice(-400) : []);
        } catch (e) {
            return new Set();
        }
    }

    function saveOsNotifiedSet(setObj) {
        try {
            var arr = Array.from(setObj).slice(-400);
            localStorage.setItem(OS_NOTIFIED_IDS_KEY, JSON.stringify(arr));
            localStorage.setItem(OS_NOTIF_BASELINE_KEY, '1');
        } catch (e) { }
    }

    function fireOsNotification(title, body, targetUrl, tag) {
        if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return Promise.resolve(false);
        var base = getAppBaseUrl();
        var prefix = base ? base + '/' : getPathPrefixes().root;
        var fullUrl = resolveNotifTargetUrl(targetUrl);
        var opts = {
            body: String(body || ''),
            icon: prefix + 'assets/img/favicon/android-chrome-192x192.png',
            badge: prefix + 'assets/img/favicon/favicon-32x32.png',
            tag: String(tag || ('sahara-erp-' + Date.now())),
            renotify: true,
            data: { url: fullUrl }
        };

        if (typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.ready) {
            return navigator.serviceWorker.ready.then(function (reg) {
                if (reg && typeof reg.showNotification === 'function') {
                    return reg.showNotification(title, opts).then(function () { return true; });
                }
                throw new Error('No SW showNotification');
            }).catch(function () {
                try {
                    var n = new Notification(title, opts);
                    n.onclick = function () {
                        try { window.focus(); } catch (e) { }
                        if (fullUrl) window.location.href = fullUrl;
                        n.close();
                    };
                    return true;
                } catch (e) {
                    return false;
                }
            });
        }

        try {
            var n = new Notification(title, opts);
            n.onclick = function () {
                try { window.focus(); } catch (e) { }
                if (fullUrl) window.location.href = fullUrl;
                n.close();
            };
            return Promise.resolve(true);
        } catch (e) {
            return Promise.resolve(false);
        }
    }

    function showInAppNotificationToast(title, body, targetUrl, priority) {
        if (!document.body) return;
        var isAr = isArabicUi();
        var existing = document.getElementById('saharaLiveNotifToast');
        if (existing) existing.remove();
        clearTimeout(_toastHideTimer);

        var fullUrl = resolveNotifTargetUrl(targetUrl);
        var toneColor = priority === 'danger' ? '#dc2626' : (priority === 'warning' ? '#d97706' : '#2563eb');
        var toneBg = priority === 'danger' ? '#fee2e2' : (priority === 'warning' ? '#fef3c7' : '#eff6ff');

        var toast = document.createElement('div');
        toast.id = 'saharaLiveNotifToast';
        toast.dir = isAr ? 'rtl' : 'ltr';
        toast.style.cssText = 'position:fixed;right:14px;bottom:16px;left:auto;max-width:360px;width:calc(100vw - 28px);background:#ffffff;border:1px solid #dbeafe;border-radius:12px;padding:12px 14px;box-shadow:0 16px 36px rgba(15,23,42,0.18);z-index:10092;display:flex;align-items:flex-start;gap:10px;';
        if (isAr) {
            toast.style.right = 'auto';
            toast.style.left = '14px';
        }

        var safeTitle = String(title || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        var safeBody = String(body || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');

        toast.innerHTML =
            '<div style="width:34px;height:34px;border-radius:50%;background:' + toneBg + ';color:' + toneColor + ';display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:14px;">' +
            '<i class="fas fa-bell"></i>' +
            '</div>' +
            '<div style="flex:1;min-width:0;">' +
            '<div class="fw-bold text-dark text-truncate" style="font-size:13px;">' + safeTitle + '</div>' +
            '<div class="text-muted" style="font-size:12px;line-height:1.35;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">' + safeBody + '</div>' +
            '<div class="mt-1 d-flex align-items-center gap-3">' +
            '<a href="' + fullUrl + '" class="fw-bold text-primary text-decoration-none" style="font-size:12px;">' + (isAr ? 'عرض' : 'Open') + '</a>' +
            '<button type="button" class="btn btn-link p-0 text-muted text-decoration-none" data-dismiss-toast="1" style="font-size:11.5px;min-height:auto;">' + (isAr ? 'إغلاق' : 'Dismiss') + '</button>' +
            '</div>' +
            '</div>';
        document.body.appendChild(toast);

        var dismissBtn = toast.querySelector('[data-dismiss-toast]');
        if (dismissBtn) dismissBtn.addEventListener('click', function () { toast.remove(); });
        _toastHideTimer = setTimeout(function () {
            if (toast && toast.parentNode) toast.remove();
        }, 6500);
    }

    function syncOsPermissionBar() {
        var isAr = isArabicUi();
        var supported = (typeof Notification !== 'undefined');
        var perm = supported ? Notification.permission : 'unsupported';

        var bar = document.getElementById('topbarOsPushBar');
        if (bar) {
            if (!supported) {
                bar.style.setProperty('display', 'none', 'important');
            } else {
                bar.style.setProperty('display', 'flex', 'important');
                if (perm === 'granted') {
                    bar.innerHTML =
                        '<span class="text-success fw-semibold d-inline-flex align-items-center gap-1"><i class="fas fa-check-circle"></i> ' + (isAr ? 'تنبيهات الجهاز مفعّلة' : 'Browser & Device Alerts On') + '</span>' +
                        '<button type="button" id="topbarTestOsNotifBtn" class="btn btn-sm btn-outline-primary py-0 px-2 fw-semibold" style="font-size:11px;min-height:24px;border-radius:6px;">' + (isAr ? 'تجربة' : 'Test') + '</button>';
                    var tb = document.getElementById('topbarTestOsNotifBtn');
                    if (tb) tb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); sendTestNotification(); });
                } else if (perm === 'denied') {
                    bar.innerHTML =
                        '<span class="text-muted" style="font-size:11px;"><i class="fas fa-bell-slash me-1 text-warning"></i>' + (isAr ? 'الإشعارات محظورة من إعدادات المتصفح' : 'Device alerts blocked in browser settings') + '</span>';
                } else {
                    bar.innerHTML =
                        '<span class="text-dark fw-semibold" style="font-size:11.5px;"><i class="fas fa-mobile-alt me-1 text-primary"></i>' + (isAr ? 'تفعيل تنبيهات المتصفح والهاتف' : 'Enable live browser & phone alerts') + '</span>' +
                        '<button type="button" id="topbarEnableOsNotifBtn" class="btn btn-sm btn-primary py-0 px-2 fw-bold" style="font-size:11px;min-height:24px;border-radius:6px;">' + (isAr ? 'تفعيل' : 'Enable') + '</button>';
                    var eb = document.getElementById('topbarEnableOsNotifBtn');
                    if (eb) eb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); requestNotificationPermission(); });
                }
            }
        }

        // Sync optional Notification Center page controls if present
        var pageBtn = document.getElementById('notifEnableOsBtn');
        var pageTestBtn = document.getElementById('notifTestOsBtn');
        if (pageBtn) {
            if (!supported) {
                pageBtn.style.display = 'none';
            } else if (perm === 'granted') {
                pageBtn.className = 'btn btn-sm btn-success fw-semibold px-3';
                pageBtn.innerHTML = '<i class="fas fa-check-circle me-1"></i> ' + (isAr ? 'تنبيهات الجهاز مفعّلة' : 'Device Alerts Enabled');
                pageBtn.disabled = true;
                if (pageTestBtn) pageTestBtn.style.display = 'inline-flex';
            } else if (perm === 'denied') {
                pageBtn.className = 'btn btn-sm btn-outline-secondary fw-semibold px-3';
                pageBtn.innerHTML = '<i class="fas fa-bell-slash me-1"></i> ' + (isAr ? 'الإشعارات محظورة' : 'Blocked in Browser');
                pageBtn.disabled = true;
                if (pageTestBtn) pageTestBtn.style.display = 'none';
            } else {
                pageBtn.className = 'btn btn-sm btn-primary fw-semibold px-3';
                pageBtn.innerHTML = '<i class="fas fa-bell me-1"></i> ' + (isAr ? 'تفعيل إشعارات الجهاز' : 'Enable Device Alerts');
                pageBtn.disabled = false;
                if (pageTestBtn) pageTestBtn.style.display = 'none';
            }
        }
    }

    function requestNotificationPermission() {
        var isAr = isArabicUi();
        if (typeof Notification === 'undefined') {
            return Promise.resolve('unsupported');
        }
        return Notification.requestPermission().then(function (perm) {
            syncOsPermissionBar();
            if (perm === 'granted') {
                fireOsNotification(
                    isAr ? 'سيارات الصحراء ERP' : 'Sahara Motors ERP',
                    isAr ? 'تم تفعيل الإشعارات الفورية للمتصفح والهاتف بنجاح.' : 'Live browser & mobile alerts are now enabled.',
                    'notification.html',
                    'sahara-os-enabled'
                );
            }
            return perm;
        }).catch(function () {
            return Notification.permission || 'default';
        });
    }

    function sendTestNotification() {
        var isAr = isArabicUi();
        var title = isAr ? 'تجربة إشعار سيارات الصحراء ERP' : 'Sahara Motors ERP Test Alert';
        var body = isAr ? 'الإشعارات الفورية تعمل بنجاح على هذا الجهاز.' : 'Live in-app and device notifications are active on this device.';
        showInAppNotificationToast(title, body, 'notification.html', 'info');
        return fireOsNotification(title, body, 'notification.html', 'sahara-os-test-' + Date.now());
    }

    function syncBackendApprovalsForPolling() {
        if (!window.ErpApi || !window.ErpApi.admin || typeof window.ErpApi.admin.listApprovals !== 'function') {
            return Promise.resolve(false);
        }
        var canApprove = window.ErpAuth ? (window.ErpAuth.isSuperAdmin() || window.ErpAuth.hasMenuAccess('approvals') || (typeof window.ErpAuth.canApproveRequests === 'function' && window.ErpAuth.canApproveRequests())) : false;
        if (!canApprove) return Promise.resolve(false);

        return window.ErpApi.admin.listApprovals({ status: 'pending', per_page: 25 }).then(function (res) {
            if (!res || !Array.isArray(res.data)) return false;
            var existing = [];
            try { existing = JSON.parse(localStorage.getItem('erp_approval_requests') || '[]') || []; } catch (e) { existing = []; }
            var byReqId = new Map();
            existing.forEach(function (a) {
                var key = a.req_id || ('REQ-' + (a.db_id || a.id || ''));
                if (key) byReqId.set(key, a);
            });
            res.data.forEach(function (row) {
                var reqId = row.request_id || ('REQ-' + row.id);
                var prev = byReqId.get(reqId) || {};
                var rawSt = String(row.status || 'pending').toLowerCase();
                var statusLabel = rawSt === 'pending' ? 'Pending' : (rawSt === 'approved' ? 'Approved' : 'Rejected');
                byReqId.set(reqId, Object.assign({}, prev, {
                    db_id: row.id,
                    req_id: reqId,
                    action: row.action_type || prev.action || 'EDIT',
                    module: row.entity_type || prev.module || 'system',
                    target_id: row.entity_id || prev.target_id || '-',
                    summary: row.summary || prev.summary || 'Approval Required',
                    payload: row.payload || prev.payload || {},
                    maker_username: row.maker_username || prev.maker_username || 'Staff',
                    status: statusLabel,
                    created_at: row.created_at || prev.created_at || new Date().toISOString()
                }));
            });
            localStorage.setItem('erp_approval_requests', JSON.stringify(Array.from(byReqId.values())));
            if (window.ErpAuth && typeof window.ErpAuth.getApprovals === 'function') {
                window.ErpAuth.getApprovals(true);
            }
            return true;
        }).catch(function () { return false; });
    }

    function dispatchNewLiveAlerts() {
        var canApprove = window.ErpAuth ? (window.ErpAuth.isSuperAdmin() || window.ErpAuth.hasMenuAccess('approvals') || (typeof window.ErpAuth.canApproveRequests === 'function' && window.ErpAuth.canApproveRequests())) : false;
        var pendingApprovals = (canApprove && window.ErpAuth && typeof window.ErpAuth.getApprovals === 'function')
            ? window.ErpAuth.getApprovals(true).filter(function (a) { return a.status === 'Pending'; })
            : [];

        var notifs = [];
        try {
            notifs = (window.SaharaERP && typeof window.SaharaERP.read === 'function')
                ? (window.SaharaERP.read('notification_data') || [])
                : JSON.parse(localStorage.getItem('sahara_notification_data') || localStorage.getItem('notification_data') || '[]');
        } catch (e) { notifs = []; }
        if (!Array.isArray(notifs)) notifs = [];

        var candidates = [];
        pendingApprovals.forEach(function (a) {
            var id = 'APR:' + (a.req_id || a.db_id || a.summary);
            candidates.push({
                id: id,
                title: 'Approval Request: ' + (a.action || 'Review'),
                body: (a.summary || 'Pending approval') + ' (By: ' + (a.maker_username || 'Staff') + ')',
                url: 'admin-approvals.html',
                priority: 'danger'
            });
        });
        notifs.filter(function (n) { return n && !n.read; }).forEach(function (n) {
            var id = 'NTF:' + (n.id || n.title || '');
            candidates.push({
                id: id,
                title: n.title || 'Sahara ERP Alert',
                body: n.message || '',
                url: n.link || 'notification.html',
                priority: n.priority || 'info'
            });
        });

        var seen = getOsNotifiedSet();
        var isSeeded = false;
        try { isSeeded = localStorage.getItem(OS_NOTIF_BASELINE_KEY) === '1'; } catch (e) { }

        if (!isSeeded) {
            candidates.forEach(function (c) { seen.add(c.id); });
            saveOsNotifiedSet(seen);
            return;
        }

        var fresh = candidates.filter(function (c) { return c.id && !seen.has(c.id); });
        if (fresh.length === 0) return;

        fresh.forEach(function (c) { seen.add(c.id); });
        saveOsNotifiedSet(seen);

        fresh.slice(0, 2).forEach(function (item) {
            showInAppNotificationToast(item.title, item.body, item.url, item.priority);
            fireOsNotification(item.title, item.body, item.url, item.id);
        });
    }

    function runLiveNotificationPoll(force) {
        var curPage = ((window.location && window.location.pathname) ? window.location.pathname.replace(/\\/g, '/').split('/').pop() : '') || '';
        if (!hasValidSessionSync() || curPage === 'login.html') return Promise.resolve();
        if (_livePollInFlight) return Promise.resolve();
        if (!force && document.visibilityState === 'hidden') return Promise.resolve();
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve();

        _livePollInFlight = true;
        try {
            if (window.SaharaERP && typeof window.SaharaERP.upsertAutoNotifications === 'function') {
                window.SaharaERP.upsertAutoNotifications();
            }
        } catch (e) { }

        return syncBackendApprovalsForPolling().then(function () {
            refreshApprovalBadge();
            var menu = document.getElementById('topbarBellMenu');
            if (menu && menu.style.display === 'block') {
                populateNotificationDropdown();
            }
            dispatchNewLiveAlerts();
            try { window.dispatchEvent(new CustomEvent('sahara:notifications-updated')); } catch (e) { }
        }).finally(function () {
            _livePollInFlight = false;
        });
    }

    function initLiveNotificationPolling() {
        syncOsPermissionBar();
        setTimeout(function () { runLiveNotificationPoll(true); }, 1800);
        if (!_livePollTimer) {
            _livePollTimer = setInterval(function () {
                runLiveNotificationPoll(false);
            }, LIVE_POLL_INTERVAL_MS);
        }
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible') {
                runLiveNotificationPoll(true);
            }
        });
        window.addEventListener('online', function () {
            runLiveNotificationPoll(true);
        });
        window.addEventListener('sahara:data-synced', function () {
            runLiveNotificationPoll(true);
        });
    }

    function startShell() {
        ensurePwaHeadTags();
        ensureFontAwesome();
        ensureBootstrap();
        initSidebar();
        initNavbarAndFooter();
        initOfflineViewModeGuard();
        initPortalUpdateChecker();
        initLiveNotificationPolling();
        updatePwaInstallVisibility();
        ensureI18nAndApply();
        ensureAuthAndApply();
        ensureVaultAndApply();
        ensureOmnisearchAndApply();
        setTimeout(function () {
            if (!isPwaStandaloneMode() && isMobileBrowserEnv()) {
                showShellPwaBanner(false);
            }
        }, 1200);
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
        requestNotificationPermission: requestNotificationPermission,
        sendTestNotification: sendTestNotification,
        pollNotifications: runLiveNotificationPoll,
        syncOsPermissionBar: syncOsPermissionBar,
        prefixes: prefixes
    };

})(window, document);
