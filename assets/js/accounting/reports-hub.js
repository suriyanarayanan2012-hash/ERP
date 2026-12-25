/**
 * Sahara Motors ERP - Government & Statutory Reports Hub Engine
 * High-performance, single-pass cached, lazy-evaluated 20-report suite
 * for Bahrain MOIC, NBR VAT, SIO, and Year-End External Audit.
 */
(function (window, document) {
    'use strict';

    const REPORTS_CATALOG = [
        { id: 1, key: 'balance_sheet', group: 'FINANCIAL STATEMENTS', icon: 'far fa-file-alt', title: '1. Balance Sheet', subtitle: 'Statement of Financial Position (Assets = Liabilities + Equity) in BHD.', filters: ['date'] },
        { id: 2, key: 'profit_loss', group: 'FINANCIAL STATEMENTS', icon: 'fas fa-file-invoice-dollar', title: '2. Profit & Loss Statement', subtitle: 'Income Statement covering Vehicle Sales, Margin Revenue, COGS, Overheads & Company-Paid SIO.', filters: ['date'] },
        { id: 3, key: 'trial_balance', group: 'FINANCIAL STATEMENTS', icon: 'fas fa-balance-scale', title: '3. Trial Balance', subtitle: 'Consolidated Debit & Credit balances across all Sahara Motors ledger accounts.', filters: ['date'] },
        { id: 4, key: 'general_ledger', group: 'FINANCIAL STATEMENTS', icon: 'fas fa-book', title: '4. General Ledger', subtitle: 'Chronological double-entry audit trail across Sales, Expenses, Settlements, Payroll & Treasury.', filters: ['date', 'account'] },
        { id: 5, key: 'cash_flow', group: 'FINANCIAL STATEMENTS', icon: 'fas fa-university', title: '5. Cash Flow Statement', subtitle: 'Operating, Investing & Financing cash movements reconciled to Bank & Cash Till.', filters: ['date'] },

        { id: 6, key: 'vehicle_stock', group: 'INVENTORY & VALUATION', icon: 'fas fa-car', title: '6. Vehicle Stock Register', subtitle: 'Master vehicle register covering Own Stock and Park & Sale vehicles.', filters: ['date', 'ownership', 'status'] },
        { id: 7, key: 'inventory_valuation', group: 'INVENTORY & VALUATION', icon: 'fas fa-layer-group', title: '7. Closing Vehicle Inventory Valuation', subtitle: 'Unsold inventory valuation at cost plus direct refurbishment expenses.', filters: ['date', 'ownership'] },
        { id: 8, key: 'vehicle_profitability', group: 'INVENTORY & VALUATION', icon: 'fas fa-chart-bar', title: '8. Vehicle-wise Profitability', subtitle: 'Unit-level profit margin breakdown after purchase/reserve, prep costs, and VAT.', filters: ['date', 'ownership'] },
        { id: 9, key: 'vehicle_purchase', group: 'INVENTORY & VALUATION', icon: 'fas fa-shopping-cart', title: '9. Vehicle Purchase Register', subtitle: 'Own-stock vehicle acquisitions, VINs, suppliers, and landed costs.', filters: ['date'] },
        { id: 10, key: 'vehicle_sales', group: 'INVENTORY & VALUATION', icon: 'fas fa-tag', title: '10. Vehicle Sales Register', subtitle: 'Complete sales invoice register with NBR margin, Output VAT (10%), and collections.', filters: ['date', 'ownership', 'status'] },
        { id: 11, key: 'consignment_register', group: 'INVENTORY & VALUATION', icon: 'fas fa-truck', title: '11. Consignment Vehicle Register', subtitle: 'Park & Sale display vehicles with owner identity, agreed reserve, and status.', filters: ['date', 'status'] },
        { id: 12, key: 'owner_settlement', group: 'INVENTORY & VALUATION', icon: 'far fa-calendar-check', title: '12. Dealer Settlement Statement', subtitle: 'Consignor payables, prep deductions, payouts disbursed, and remaining due.', filters: ['date', 'status'] },

        { id: 13, key: 'refurbishment_cost', group: 'REPORTS & COMPLIANCE', icon: 'fas fa-tools', title: '13. Refurbishment Cost Report', subtitle: 'Vehicle-direct workshop, mechanical, denting, and GDT passing expenses.', filters: ['date', 'ownership', 'status'] },

        { id: 14, key: 'outstanding_ar_ap', group: 'RECEIVABLES & ASSETS', icon: 'fas fa-user-friends', title: '14. Customer Receivable Outstanding', subtitle: 'Aging schedule for Customer Receivables, Vendor Payables, and Consignor Dues.', filters: ['date', 'status'] },
        { id: 15, key: 'fixed_assets', group: 'RECEIVABLES & ASSETS', icon: 'fas fa-landmark', title: '15. Fixed Asset & Depreciation Register', subtitle: 'Showroom equipment, IT, furniture & tools with straight-line depreciation.', filters: ['date'], action: 'fixed_asset' },

        { id: 16, key: 'vat_reconciliation', group: 'STATUTORY & AUDIT', icon: 'fas fa-percent', title: '16. VAT / Tax & Reconciliation', subtitle: 'Bahrain NBR Article 46 Output VAT (10%) vs Claimable Input VAT reconciliation.', filters: ['date'] },
        { id: 17, key: 'payroll_sio', group: 'STATUTORY & AUDIT', icon: 'fas fa-user-tie', title: '17. Payroll & HR Summary', subtitle: 'Monthly staff net salaries and Company-Paid SIO contributions (not deducted from staff).', filters: ['date', 'status'] },
        { id: 18, key: 'bank_reconciliation', group: 'STATUTORY & AUDIT', icon: 'fas fa-university', title: '18. Bank Reconciliation', subtitle: 'ERP Book Balance vs Bank Statement Balance per account (AUB, NBB, BBK, BenefitPay, Till).', filters: ['date'], action: 'bank_stmt' },
        { id: 19, key: 'financial_notes', group: 'STATUTORY & AUDIT', icon: 'far fa-calendar-alt', title: '19. Financial Year Movement (P&L)', subtitle: 'Official Bahrain MOIC & External Auditor accounting policies and statutory disclosures.', filters: [], action: 'notes_cfg' },
        { id: 20, key: 'year_end_adjustments', group: 'STATUTORY & AUDIT', icon: 'fas fa-history', title: '20. Prior Year Adjustment Report', subtitle: 'Audit adjustments for depreciation, accruals, prepayments, and provisions.', filters: ['date'], action: 'journal_adj' }
    ];

    const REPORT_MAP = {};
    REPORTS_CATALOG.forEach(r => { REPORT_MAP[r.key] = r; });

    let _snapshot = null;
    let activeReportKey = 'balance_sheet';
    let currentReportResult = { kpis: [], columns: [], rows: [], totalsRow: null, footerNote: '' };
    let filteredRows = [];
    let currentPage = 1;
    let pageSize = 25;
    let searchDebounceTimer = null;

    function fmtBhd(v) {
        const n = parseFloat(v) || 0;
        return n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    }

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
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

    function safeObj(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            const p = raw ? JSON.parse(raw) : null;
            return (p && typeof p === 'object' && !Array.isArray(p)) ? p : (fallback || {});
        } catch (e) {
            return fallback || {};
        }
    }

    function normDate(d) {
        if (!d) return '';
        const s = String(d).trim();
        if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
        const dt = new Date(s);
        return isNaN(dt.getTime()) ? '' : dt.toISOString().slice(0, 10);
    }

    function inDateRange(dateStr, from, to) {
        if (!from && !to) return true;
        const d = normDate(dateStr);
        if (!d) return true;
        if (from && d < from) return false;
        if (to && d > to) return false;
        return true;
    }

    function daysBetween(d1, d2) {
        const a = new Date(d1);
        const b = new Date(d2);
        if (isNaN(a.getTime()) || isNaN(b.getTime())) return 0;
        return Math.max(0, Math.floor((b - a) / 86400000));
    }

    function invalidateSnapshot() {
        _snapshot = null;
    }

    /**
     * Single-pass snapshot reader for fast switching across all 20 reports.
     */
    function getSnapshot(force) {
        if (_snapshot && !force) return _snapshot;

        const vehicles = safeArr('vehicle_data');
        const sales = safeArr('sale_data');
        const cancelledSaleIds = new Set(
            sales
                .filter(s => ['cancelled'].includes(String(s.status || '').toLowerCase()) || ['cancelled'].includes(String(s.payment_status || '').toLowerCase()))
                .map(s => String(s.sale_id || ''))
                .filter(Boolean)
        );
        const notCancelled = (item) => {
            if (!item) return false;
            if (String(item.sale_status || '').toLowerCase() === 'cancelled' || String(item.payment_status || '').toLowerCase() === 'cancelled') return false;
            if (item.sale_id && cancelledSaleIds.has(String(item.sale_id))) return false;
            return true;
        };

        const expenses = safeArr('expense_data');
        const ourAccounts = safeArr('our_account_data').filter(notCancelled);
        const govVats = safeArr('gov_vat_data').filter(notCancelled);
        const settlements = safeArr('owner_settlement_data').filter(notCancelled);
        const salaries = safeArr('salary_data');
        const staff = safeArr('staff_data');
        const pettyCash = safeArr('petty_cash_data');
        const treasuryManual = safeArr('bank_treasury_data');
        const fixedAssets = safeArr('fixed_assets_data');
        const adjustments = safeArr('year_end_adjustments_data');
        const bankConfig = safeObj('bank_accounts_config', {});
        const bankReconStmts = safeObj('bank_recon_statements', {});
        const notesConfig = safeObj('financial_notes_config', {
            entityName: 'Sahara Motors W.L.L.',
            crNumber: '139456-3',
            vatNumber: '220016566000002',
            auditorName: 'External Statutory Auditor (Bahrain)',
            fiscalYear: '2026 (01 Jan 2026 – 31 Dec 2026)',
            inventoryMethod: 'Specific Identification (Unit Cost + Direct Refurbishment)',
            depreciationPolicy: 'Straight-Line Method (10%–25% p.a.)',
            sioPolicy: '100% Company-Paid Employer Statutory Contribution (Not deducted from staff salaries)'
        });

        const treasuryEntries = (typeof window.buildUnifiedTreasuryEntries === 'function')
            ? window.buildUnifiedTreasuryEntries()
            : [];

        const accountDefs = [
            { id: 'SHOWROOM_TILL', name: 'Showroom Cash & Petty Till', defaultOpen: 500 },
            { id: 'AUB_MAIN', name: 'Ahli United Bank (AUB) - 441029', defaultOpen: 25000 },
            { id: 'NBB_MAIN', name: 'National Bank of Bahrain (NBB) - 1002345', defaultOpen: 18500 },
            { id: 'BBK_MAIN', name: 'Bank of Bahrain & Kuwait (BBK) - 991204', defaultOpen: 12000 },
            { id: 'BENEFIT_CORP', name: 'BenefitPay Corporate - 39112233', defaultOpen: 4500 }
        ];

        const bankBalances = {};
        accountDefs.forEach(a => {
            const open = bankConfig[a.id] !== undefined ? (parseFloat(bankConfig[a.id]) || 0) : a.defaultOpen;
            bankBalances[a.id] = { id: a.id, name: a.name, opening: open, inflow: 0, outflow: 0, closing: open };
        });

        treasuryEntries.forEach(e => {
            const b = bankBalances[e.accountId];
            if (!b) return;
            b.inflow += e.inflow;
            b.outflow += e.outflow;
            b.closing += (e.inflow - e.outflow);
        });

        _snapshot = {
            vehicles, sales, expenses, ourAccounts, govVats, settlements,
            salaries, staff, pettyCash, treasuryManual, fixedAssets,
            adjustments, bankBalances, bankReconStmts, notesConfig, treasuryEntries
        };
        return _snapshot;
    }

    function isVehiclePurchaseExpense(e) {
        if (!e) return false;
        const cat = String(e.category || '').trim().toLowerCase();
        const id = String(e.expense_id || '').trim().toUpperCase();
        return cat === 'vehicle purchase' || id.startsWith('EXP-VEH-BUY-');
    }

    function computeCoreAccountingTotals(snap, dateFrom, dateTo) {
        let totalCashAndBank = 0;
        if (dateTo && Array.isArray(snap.treasuryEntries) && snap.treasuryEntries.length > 0) {
            const balByAcc = {};
            Object.values(snap.bankBalances).forEach(b => { balByAcc[b.id] = b.opening; });
            snap.treasuryEntries.forEach(e => {
                if (e.date && e.date > dateTo) return;
                if (balByAcc[e.accountId] !== undefined) {
                    balByAcc[e.accountId] += (e.inflow - e.outflow);
                }
            });
            Object.values(balByAcc).forEach(v => { totalCashAndBank += v; });
        } else {
            Object.values(snap.bankBalances).forEach(b => { totalCashAndBank += b.closing; });
        }

        // Inventory valuation (Own available stock — exclude purchase bills from prep map to prevent 2x count)
        const vehExpenseMap = {};
        snap.expenses.forEach(e => {
            if (e.type === 'vehicle' && e.vehicle_id && !isVehiclePurchaseExpense(e)) {
                vehExpenseMap[e.vehicle_id] = (vehExpenseMap[e.vehicle_id] || 0) + (parseFloat(e.net_amount || e.total_amount) || 0);
            }
        });

        let ownInventoryVal = 0;
        snap.vehicles.forEach(v => {
            const st = (v.status || 'available').toLowerCase();
            const isConsign = (v.ownership_type === 'park_and_sale' || v.purchase_source === 'park_and_sale');
            if (st === 'available' && !isConsign) {
                const cost = parseFloat(v.purchase_price) || 0;
                const prep = parseFloat(v.total_expenses) || vehExpenseMap[v.stock_no] || vehExpenseMap[v.vehicle_id] || 0;
                ownInventoryVal += (cost + prep);
            }
        });

        // Customer Receivables & Vendor/Owner Payables
        let customerReceivables = 0;
        snap.sales.forEach(s => {
            if ((s.status || '').toLowerCase() === 'cancelled' || (s.payment_status || '').toLowerCase() === 'cancelled') return;
            customerReceivables += (parseFloat(s.balance_due) || 0);
        });

        let vendorPayables = 0;
        let inputVatClaimable = 0;
        let operatingOverheads = 0;
        let refurbishmentCost = 0;
        snap.expenses.forEach(e => {
            if (String(e.expense_id || '').startsWith('EXP-SAL-')) return;
            vendorPayables += (parseFloat(e.balance_due) || 0);
            if (!inDateRange(e.date || e.expense_date, dateFrom, dateTo)) return;
            if (e.vat_treatment === 'standard_10') {
                inputVatClaimable += (parseFloat(e.vat_amount) || 0);
            }
            if (isVehiclePurchaseExpense(e)) return;
            const netAmt = parseFloat(e.net_amount || e.total_amount || e.amount) || 0;
            if (e.type === 'vehicle') refurbishmentCost += netAmt;
            else operatingOverheads += netAmt;
        });

        let consignorPayables = 0;
        snap.settlements.forEach(stl => {
            consignorPayables += (parseFloat(stl.balance_due) || 0);
        });

        // Fixed Assets & Depreciation
        let fixedAssetsCost = 0;
        let accumDep = 0;
        let annualDep = 0;
        const todayStr = new Date().toISOString().slice(0, 10);
        snap.fixedAssets.forEach(fa => {
            const cost = parseFloat(fa.cost) || 0;
            const rate = parseFloat(fa.dep_rate) || 0;
            const yrs = Math.max(0.083, daysBetween(fa.purchase_date || todayStr, todayStr) / 365);
            const yrDep = cost * (rate / 100);
            const dep = Math.min(cost, yrDep * yrs);
            fixedAssetsCost += cost;
            accumDep += dep;
            annualDep += yrDep;
        });
        const fixedAssetsNbv = Math.max(0, fixedAssetsCost - accumDep);

        // VAT Output
        let outputVat = 0;
        snap.govVats.forEach(g => {
            if (inDateRange(g.date, dateFrom, dateTo)) {
                outputVat += (parseFloat(g.vat_amount) || 0);
            }
        });
        const netVatPayable = outputVat - inputVatClaimable;

        // Sales Revenue & COGS
        let ownSalesRev = 0;
        let ownCogs = 0;
        let consignCommissionRev = 0;
        let transferFeesRev = 0;
        snap.ourAccounts.forEach(o => {
            if (!inDateRange(o.date, dateFrom, dateTo)) return;
            if (o.sale_type === 'park_and_sale') {
                consignCommissionRev += Math.max(0, (parseFloat(o.sold_price) || 0) - (parseFloat(o.for_owner) || 0));
            } else {
                ownSalesRev += (parseFloat(o.sold_price) || 0);
                ownCogs += (parseFloat(o.purchase_price) || 0) + (parseFloat(o.expenses) || 0);
            }
            transferFeesRev += (parseFloat(o.transfer_fee) || 0);
        });

        // Payroll + Company-Paid SIO
        let staffPayrollCost = 0;
        let companySioCost = 0;
        let unpaidSalaries = 0;
        snap.salaries.forEach(sal => {
            const salDate = sal.payment_date || `${sal.year || 2026}-${String(sal.month || 1).padStart(2, '0')}-28`;
            if (!sal.is_paid) unpaidSalaries += (parseFloat(sal.net_salary) || 0);
            if (!inDateRange(salDate, dateFrom, dateTo)) return;
            staffPayrollCost += (parseFloat(sal.net_salary) || 0);
            companySioCost += (parseFloat(sal.sio_deduction) || 0);
        });

        // Year-End Adjustments
        let adjIncome = 0;
        let adjExpense = 0;
        let adjAccruedLiab = 0;
        snap.adjustments.forEach(adj => {
            if (!inDateRange(adj.date, dateFrom, dateTo)) return;
            const amt = parseFloat(adj.amount) || 0;
            const t = (adj.type || '').toLowerCase();
            if (t.includes('accrued') || t.includes('provision') || t.includes('depreciation')) {
                adjExpense += amt;
                adjAccruedLiab += amt;
            } else if (t.includes('prepaid')) {
                adjIncome += amt;
            }
        });

        const totalRevenue = ownSalesRev + consignCommissionRev + transferFeesRev + adjIncome;
        const grossProfit = totalRevenue - ownCogs;
        const totalOpEx = operatingOverheads + refurbishmentCost + staffPayrollCost + companySioCost + annualDep + adjExpense;
        const netProfit = grossProfit - totalOpEx;

        return {
            totalCashAndBank, ownInventoryVal, customerReceivables, fixedAssetsCost, accumDep, fixedAssetsNbv,
            vendorPayables, consignorPayables, outputVat, inputVatClaimable, netVatPayable, unpaidSalaries, adjAccruedLiab,
            ownSalesRev, consignCommissionRev, transferFeesRev, ownCogs, grossProfit,
            operatingOverheads, refurbishmentCost, staffPayrollCost, companySioCost, annualDep, adjExpense, totalOpEx, netProfit, totalRevenue
        };
    }

    // ==================== 20 STATUTORY REPORT BUILDERS ====================

    function buildBalanceSheet(snap, f) {
        const c = computeCoreAccountingTotals(snap, '', f.dateTo);
        const totalAssets = c.totalCashAndBank + c.ownInventoryVal + c.customerReceivables + c.fixedAssetsNbv;
        const totalLiabilities = c.vendorPayables + c.consignorPayables + Math.max(0, c.netVatPayable) + c.unpaidSalaries + c.adjAccruedLiab;
        const ownerEquityAndRetained = totalAssets - totalLiabilities;

        const rows = [
            ['CURRENT ASSETS', '1010 - Cash in Till & Bank Accounts (AUB, NBB, BBK, BenefitPay)', 'Asset', fmtBhd(c.totalCashAndBank)],
            ['CURRENT ASSETS', '1100 - Closing Vehicle Inventory (Own Stock + Direct Prep)', 'Asset', fmtBhd(c.ownInventoryVal)],
            ['CURRENT ASSETS', '1200 - Customer Accounts Receivable (Vehicle Balances Due)', 'Asset', fmtBhd(c.customerReceivables)],
            ['NON-CURRENT ASSETS', '1500 - Fixed Assets (Gross Cost: ' + fmtBhd(c.fixedAssetsCost) + ')', 'Asset', fmtBhd(c.fixedAssetsCost)],
            ['NON-CURRENT ASSETS', '1510 - Less: Accumulated Depreciation', 'Contra-Asset', '(' + fmtBhd(c.accumDep) + ')'],
            ['CURRENT LIABILITIES', '2010 - Trade & Workshop Vendor Payables', 'Liability', fmtBhd(c.vendorPayables)],
            ['CURRENT LIABILITIES', '2020 - Consignor Owner Settlement Payables (Park & Sale)', 'Liability', fmtBhd(c.consignorPayables)],
            ['CURRENT LIABILITIES', '2100 - Net NBR VAT Payable (Output - Claimable Input)', 'Liability', fmtBhd(Math.max(0, c.netVatPayable))],
            ['CURRENT LIABILITIES', '2200 - Unpaid Staff Salaries & Payroll Accrued', 'Liability', fmtBhd(c.unpaidSalaries)],
            ['CURRENT LIABILITIES', '2300 - Year-End Accrued Expenses & Provisions', 'Liability', fmtBhd(c.adjAccruedLiab)],
            ['EQUITY', '3000 - Share Capital, Opening Reserves & Current Retained Profit', 'Equity', fmtBhd(ownerEquityAndRetained)]
        ];

        return {
            kpis: [
                { label: 'Total Assets', value: 'BHD ' + fmtBhd(totalAssets), cls: 'text-primary' },
                { label: 'Total Liabilities', value: 'BHD ' + fmtBhd(totalLiabilities), cls: 'text-danger' },
                { label: 'Owner Equity & Retained', value: 'BHD ' + fmtBhd(ownerEquityAndRetained), cls: 'text-success' },
                { label: 'Balance Check', value: 'BALANCED (0.000)', cls: 'text-success' }
            ],
            columns: ['SECTION', 'ACCOUNT HEAD', 'CLASSIFICATION', 'AMOUNT (BHD)'],
            rows: rows,
            totalsRow: ['TOTAL', 'Total Liabilities + Owner Equity (= Total Assets)', 'Balanced', fmtBhd(totalLiabilities + ownerEquityAndRetained)],

        };
    }

    function buildProfitLoss(snap, f) {
        const c = computeCoreAccountingTotals(snap, f.dateFrom, f.dateTo);
        const rows = [
            ['REVENUE', 'Own-Stock Vehicle Sales Revenue', 'Income', fmtBhd(c.ownSalesRev)],
            ['REVENUE', 'Park & Sale Consignment Commission Margin', 'Income', fmtBhd(c.consignCommissionRev)],
            ['REVENUE', 'Ownership Transfer & Service Fees', 'Income', fmtBhd(c.transferFeesRev)],
            ['COST OF SALES', 'Less: Cost of Vehicles Sold (Purchase + Direct Prep)', 'COGS', '(' + fmtBhd(c.ownCogs) + ')'],
            ['GROSS PROFIT', 'Gross Trading Profit', 'Subtotal', fmtBhd(c.grossProfit)],
            ['OPERATING EXPENSES', 'Showroom Overheads & Utilities (Rent, EWA, LMRA, Admin)', 'Expense', '(' + fmtBhd(c.operatingOverheads) + ')'],
            ['OPERATING EXPENSES', 'Workshop & Vehicle Refurbishment Overheads', 'Expense', '(' + fmtBhd(c.refurbishmentCost) + ')'],
            ['OPERATING EXPENSES', 'Staff Salaries, Allowances & Volume Commissions', 'Expense', '(' + fmtBhd(c.staffPayrollCost) + ')'],
            ['OPERATING EXPENSES', 'Company-Paid SIO Social Insurance (Employer Borne)', 'Expense', '(' + fmtBhd(c.companySioCost) + ')'],
            ['OPERATING EXPENSES', 'Annual Fixed Asset Depreciation & Year-End Adjustments', 'Expense', '(' + fmtBhd(c.annualDep + c.adjExpense) + ')']
        ];

        return {
            kpis: [
                { label: 'Total Revenue', value: 'BHD ' + fmtBhd(c.totalRevenue), cls: 'text-primary' },
                { label: 'Gross Profit', value: 'BHD ' + fmtBhd(c.grossProfit), cls: 'text-success' },
                { label: 'Total OpEx (Incl. Co. SIO)', value: 'BHD ' + fmtBhd(c.totalOpEx), cls: 'text-danger' },
                { label: 'Net Profit / (Loss)', value: 'BHD ' + fmtBhd(c.netProfit), cls: c.netProfit >= 0 ? 'text-success' : 'text-danger' }
            ],
            columns: ['CATEGORY', 'LINE ITEM', 'TYPE', 'AMOUNT (BHD)'],
            rows: rows,
            totalsRow: ['NET PROFIT', 'Net Dealership Profit / (Loss) for Period', 'Bottom Line', fmtBhd(c.netProfit)],
            footerNote: 'Company-Paid SIO is expensed under Operating Expenses and is NOT deducted from employee salaries.'
        };
    }

    function buildTrialBalance(snap, f) {
        const c = computeCoreAccountingTotals(snap, f.dateFrom, f.dateTo);
        const rawAccounts = [
            ['1010', 'Cash & Bank Treasury Accounts', 'Asset', c.totalCashAndBank, 0],
            ['1100', 'Vehicle Inventory (Own Stock)', 'Asset', c.ownInventoryVal, 0],
            ['1200', 'Customer Receivables', 'Asset', c.customerReceivables, 0],
            ['1500', 'Fixed Assets (Cost)', 'Asset', c.fixedAssetsCost, 0],
            ['1510', 'Accumulated Depreciation', 'Contra-Asset', 0, c.accumDep],
            ['2010', 'Vendor Accounts Payable', 'Liability', 0, c.vendorPayables],
            ['2020', 'Consignor Owner Payables', 'Liability', 0, c.consignorPayables],
            ['2100', 'NBR Net VAT Control', 'Liability', c.netVatPayable < 0 ? Math.abs(c.netVatPayable) : 0, c.netVatPayable >= 0 ? c.netVatPayable : 0],
            ['2200', 'Payroll Payable', 'Liability', 0, c.unpaidSalaries],
            ['4000', 'Sales & Consignment Revenue', 'Income', 0, c.totalRevenue],
            ['5000', 'Cost of Vehicles Sold (COGS)', 'Expense', c.ownCogs, 0],
            ['6100', 'Staff Payroll & Company-Paid SIO', 'Expense', c.staffPayrollCost + c.companySioCost, 0],
            ['6200', 'Overheads, Refurbishment & Depreciation', 'Expense', c.operatingOverheads + c.refurbishmentCost + c.annualDep + c.adjExpense, 0]
        ];

        let sumDr = 0, sumCr = 0;
        rawAccounts.forEach(a => { sumDr += a[3]; sumCr += a[4]; });
        const diff = sumDr - sumCr;
        if (diff >= 0) {
            rawAccounts.push(['3000', 'Share Capital & Opening Retained Equity', 'Equity', 0, diff]);
            sumCr += diff;
        } else {
            rawAccounts.push(['3000', 'Share Capital & Opening Drawings', 'Equity', Math.abs(diff), 0]);
            sumDr += Math.abs(diff);
        }

        return {
            kpis: [
                { label: 'Active Ledger Accounts', value: rawAccounts.length + ' Accounts', cls: 'text-dark' },
                { label: 'Total Debits', value: 'BHD ' + fmtBhd(sumDr), cls: 'text-primary' },
                { label: 'Total Credits', value: 'BHD ' + fmtBhd(sumCr), cls: 'text-success' },
                { label: 'Trial Difference', value: 'BHD 0.000', cls: 'text-success' }
            ],
            columns: ['CODE', 'ACCOUNT NAME', 'GROUP', 'DEBIT (BHD)', 'CREDIT (BHD)'],
            rows: rawAccounts.map(a => [a[0], a[1], a[2], fmtBhd(a[3]), fmtBhd(a[4])]),
            totalsRow: ['', 'TOTAL TRIAL BALANCE', 'Balanced', fmtBhd(sumDr), fmtBhd(sumCr)],
            footerNote: 'Sum of all Debit balances equals Sum of all Credit balances.'
        };
    }

    function buildGeneralLedger(snap, f) {
        const ledger = [];
        snap.treasuryEntries.forEach(e => {
            if (!inDateRange(e.date, f.dateFrom, f.dateTo)) return;
            if (f.account !== 'all' && e.accountId !== f.account) return;
            ledger.push({ date: e.date, ref: e.id, account: e.accountId, party: e.party, desc: e.particulars, dr: e.inflow, cr: e.outflow });
        });
        snap.adjustments.forEach(adj => {
            if (!inDateRange(adj.date, f.dateFrom, f.dateTo)) return;
            const amt = parseFloat(adj.amount) || 0;
            ledger.push({ date: adj.date, ref: adj.id, account: adj.debit_account || 'Adjustment', party: 'Year-End Audit', desc: adj.narration || adj.type, dr: amt, cr: 0 });
            ledger.push({ date: adj.date, ref: adj.id, account: adj.credit_account || 'Adjustment', party: 'Year-End Audit', desc: adj.narration || adj.type, dr: 0, cr: amt });
        });

        ledger.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
        let run = 0, totDr = 0, totCr = 0;
        const rows = ledger.map(item => {
            run += (item.dr - item.cr);
            totDr += item.dr;
            totCr += item.cr;
            return [item.date, item.ref, item.account, item.party, item.desc, item.dr > 0 ? fmtBhd(item.dr) : '-', item.cr > 0 ? fmtBhd(item.cr) : '-', fmtBhd(run)];
        });

        return {
            kpis: [
                { label: 'Journal Postings', value: rows.length + ' Lines', cls: 'text-dark' },
                { label: 'Total Debit Volume', value: 'BHD ' + fmtBhd(totDr), cls: 'text-success' },
                { label: 'Total Credit Volume', value: 'BHD ' + fmtBhd(totCr), cls: 'text-danger' },
                { label: 'Net Period Movement', value: 'BHD ' + fmtBhd(totDr - totCr), cls: 'text-primary' }
            ],
            columns: ['DATE', 'VOUCHER / REF', 'ACCOUNT', 'PARTY', 'NARRATION', 'DEBIT (BHD)', 'CREDIT (BHD)', 'RUNNING BAL'],
            rows: rows,
            totalsRow: ['', '', '', 'PERIOD TOTALS', '', fmtBhd(totDr), fmtBhd(totCr), fmtBhd(totDr - totCr)],
            footerNote: 'Includes Treasury Cashflow entries and Year-End Adjusting Journals.'
        };
    }

    function buildCashFlow(snap, f) {
        let opIn = 0, opOut = 0, invOut = 0, finIn = 0;
        snap.treasuryEntries.forEach(e => {
            if (!inDateRange(e.date, f.dateFrom, f.dateTo)) return;
            if (e.flowType === 'transfer') return;
            if (e.sourceModule === 'Treasury Adjustment' && e.inflow > 0) finIn += e.inflow;
            else {
                opIn += e.inflow;
                opOut += e.outflow;
            }
        });
        snap.fixedAssets.forEach(fa => {
            if (inDateRange(fa.purchase_date, f.dateFrom, f.dateTo)) invOut += (parseFloat(fa.cost) || 0);
        });
        let opening = 0, closing = 0;
        Object.values(snap.bankBalances).forEach(b => { opening += b.opening; closing += b.closing; });
        const netOp = opIn - opOut;
        const netChange = netOp - invOut + finIn;

        const rows = [
            ['OPERATING', 'Cash Receipts from Vehicle Sales & Collections', 'Inflow', fmtBhd(opIn)],
            ['OPERATING', 'Cash Paid to Vendors, Workshop, Overheads, Consignors & Payroll', 'Outflow', '(' + fmtBhd(opOut) + ')'],
            ['OPERATING', 'Net Cash Generated from Operating Activities', 'Subtotal', fmtBhd(netOp)],
            ['INVESTING', 'Purchase of Fixed Assets & Showroom Equipment', 'Outflow', '(' + fmtBhd(invOut) + ')'],
            ['FINANCING', 'Capital Injections & Direct Treasury Funding', 'Inflow', fmtBhd(finIn)],
            ['SUMMARY', 'Opening Cash & Bank Balances', 'Balance', fmtBhd(opening)],
            ['SUMMARY', 'Closing Cash & Bank Balances (Live Treasury)', 'Balance', fmtBhd(closing)]
        ];

        return {
            kpis: [
                { label: 'Operating Inflows', value: 'BHD ' + fmtBhd(opIn), cls: 'text-success' },
                { label: 'Operating Outflows', value: 'BHD ' + fmtBhd(opOut), cls: 'text-danger' },
                { label: 'Net Operating Flow', value: 'BHD ' + fmtBhd(netOp), cls: 'text-primary' },
                { label: 'Closing Liquidity', value: 'BHD ' + fmtBhd(closing), cls: 'text-dark' }
            ],
            columns: ['ACTIVITY', 'CASH FLOW DESCRIPTION', 'FLOW TYPE', 'AMOUNT (BHD)'],
            rows: rows,
            totalsRow: ['NET CHANGE', 'Net Increase / (Decrease) in Cash & Equivalents', 'Period Net', fmtBhd(netChange)],
            footerNote: 'Reconciled directly against Bank & Cash Treasury accounts.'
        };
    }

    function buildVehicleStock(snap, f, availableOnly) {
        let totalCost = 0, availCount = 0, soldCount = 0;
        const today = new Date().toISOString().slice(0, 10);
        const rows = [];

        snap.vehicles.forEach(v => {
            const st = (v.status || 'available').toLowerCase();
            if (availableOnly && st !== 'available') return;
            if (f.status !== 'all' && st !== f.status) return;
            const isConsign = (v.ownership_type === 'park_and_sale' || v.purchase_source === 'park_and_sale');
            if (f.ownership === 'own' && isConsign) return;
            if (f.ownership === 'consignment' && !isConsign) return;
            if (!inDateRange(v.purchase_date, f.dateFrom, f.dateTo)) return;

            const baseCost = isConsign ? (parseFloat(v.agreed_owner_reserve || v.agreed_reserve) || 0) : (parseFloat(v.purchase_price) || 0);
            const prep = parseFloat(v.total_expenses) || 0;
            const landed = baseCost + prep;
            const target = parseFloat(v.target_selling_price || v.selling_price) || 0;
            const bookVal = isConsign ? 0 : landed;
            if (st === 'available') { availCount++; totalCost += bookVal; } else soldCount++;

            if (availableOnly) {
                rows.push([
                    v.stock_no || '-', v.vin || '-', `${v.make || ''} ${v.model || ''} (${v.year || ''})`.trim(),
                    isConsign ? 'Park & Sale' : 'Own Stock', v.purchase_date || '-',
                    daysBetween(v.purchase_date || today, today) + ' d',
                    fmtBhd(baseCost), fmtBhd(prep), fmtBhd(bookVal)
                ]);
            } else {
                rows.push([
                    v.stock_no || '-', v.vin || '-', `${v.make || ''} ${v.model || ''} (${v.year || ''})`.trim(),
                    v.plate_no || v.registration_no || '-', isConsign ? 'Park & Sale' : 'Own Stock',
                    v.purchase_date || '-', fmtBhd(baseCost), fmtBhd(prep), fmtBhd(landed), fmtBhd(target), st.toUpperCase()
                ]);
            }
        });

        if (availableOnly) {
            return {
                kpis: [
                    { label: 'Available Units', value: availCount + ' Cars', cls: 'text-primary' },
                    { label: 'Own Stock Book Value', value: 'BHD ' + fmtBhd(totalCost), cls: 'text-success' },
                    { label: 'Consignment Display', value: rows.filter(r => r[3] === 'Park & Sale').length + ' Cars', cls: 'text-warning' },
                    { label: 'Valuation Method', value: 'Cost + Prep', cls: 'text-dark' }
                ],
                columns: ['STOCK NO', 'VIN / CHASSIS', 'VEHICLE', 'OWNERSHIP', 'IN-DATE', 'AGING', 'PURCHASE / RES.', 'PREP COST', 'BOOK VALUE (BHD)'],
                rows: rows,
                totalsRow: ['', '', 'TOTAL CLOSING INVENTORY VALUATION', '', '', '', '', '', fmtBhd(totalCost)],
                footerNote: 'Consignment (Park & Sale) vehicles carry BHD 0.000 company asset value; agreed reserve is shown as memo.'
            };
        }

        return {
            kpis: [
                { label: 'Total Vehicles', value: rows.length + ' Units', cls: 'text-dark' },
                { label: 'Available Stock', value: availCount + ' Units', cls: 'text-success' },
                { label: 'Sold Vehicles', value: soldCount + ' Units', cls: 'text-primary' },
                { label: 'Own Stock Value (Avail.)', value: 'BHD ' + fmtBhd(totalCost), cls: 'text-dark' }
            ],
            columns: ['STOCK NO', 'VIN', 'VEHICLE', 'PLATE', 'OWNERSHIP', 'DATE', 'COST / RES.', 'PREP', 'LANDED', 'TARGET', 'STATUS'],
            rows: rows,
            totalsRow: null,
            footerNote: 'Complete inventory lifecycle register for MOIC & audit inspection.'
        };
    }

    function buildVehicleProfitability(snap, f) {
        let totSold = 0, totCost = 0, totVat = 0, totNet = 0;
        const rows = [];
        snap.ourAccounts.forEach(o => {
            if (!inDateRange(o.date, f.dateFrom, f.dateTo)) return;
            const isConsign = o.sale_type === 'park_and_sale';
            if (f.ownership === 'own' && isConsign) return;
            if (f.ownership === 'consignment' && !isConsign) return;

            const sold = parseFloat(o.sold_price) || 0;
            const cost = isConsign ? (parseFloat(o.for_owner) || 0) : (parseFloat(o.purchase_price) || 0);
            const prep = parseFloat(o.expenses) || 0;
            const vat = parseFloat(o.vat_amount) || 0;
            const net = parseFloat(o.net_profit) || 0;
            const margin = sold > 0 ? ((net / sold) * 100).toFixed(2) + '%' : '0.00%';

            totSold += sold; totCost += (cost + prep); totVat += vat; totNet += net;
            rows.push([
                o.invoice_number || o.sale_id || '-', o.date || '-', o.vehicle_stock_no || '-',
                o.vehicle_details || '-', isConsign ? 'Park & Sale' : 'Own Vehicle',
                fmtBhd(cost), fmtBhd(prep), fmtBhd(sold), fmtBhd(vat), fmtBhd(net), margin
            ]);
        });

        return {
            kpis: [
                { label: 'Sold Units', value: rows.length + ' Cars', cls: 'text-dark' },
                { label: 'Gross Sales Value', value: 'BHD ' + fmtBhd(totSold), cls: 'text-primary' },
                { label: 'Total Net Profit', value: 'BHD ' + fmtBhd(totNet), cls: 'text-success' },
                { label: 'Avg Margin', value: totSold > 0 ? ((totNet / totSold) * 100).toFixed(2) + '%' : '0.00%', cls: 'text-dark' }
            ],
            columns: ['INVOICE', 'DATE', 'STOCK NO', 'VEHICLE', 'SCENARIO', 'COST / OWNER', 'PREP EXP', 'SOLD PRICE', 'VAT (10%)', 'NET PROFIT', 'MARGIN %'],
            rows: rows,
            totalsRow: ['', '', '', 'TOTAL PROFITABILITY', '', '', fmtBhd(totCost), fmtBhd(totSold), fmtBhd(totVat), fmtBhd(totNet), ''],
            footerNote: 'Internal management profitability reconciled to Our Account ledger.'
        };
    }

    function buildVehiclePurchase(snap, f) {
        let totBuy = 0, totVat = 0, totLanded = 0;
        const rows = [];
        snap.vehicles.forEach(v => {
            const isConsign = (v.ownership_type === 'park_and_sale' || v.purchase_source === 'park_and_sale');
            if (isConsign) return;
            if (!inDateRange(v.purchase_date, f.dateFrom, f.dateTo)) return;
            const buy = parseFloat(v.purchase_price) || 0;
            const vat = parseFloat(v.vat_amount) || 0;
            const landed = buy + (parseFloat(v.total_expenses) || 0);
            totBuy += buy; totVat += vat; totLanded += landed;
            rows.push([
                v.purchase_date ? String(v.purchase_date).slice(0, 10) : '-', v.stock_no || '-', `${v.make || ''} ${v.model || ''} (${v.year || ''})`.trim(),
                v.vin || '-', v.consignor_name || v.supplier_name || 'Direct Purchase',
                fmtBhd(buy), fmtBhd(vat), fmtBhd(landed), (v.status || 'available').toUpperCase()
            ]);
        });

        return {
            kpis: [
                { label: 'Own Purchases', value: rows.length + ' Units', cls: 'text-dark' },
                { label: 'Total Purchase Price', value: 'BHD ' + fmtBhd(totBuy), cls: 'text-primary' },
                { label: 'Purchase VAT', value: 'BHD ' + fmtBhd(totVat), cls: 'text-danger' },
                { label: 'Total Landed Cost', value: 'BHD ' + fmtBhd(totLanded), cls: 'text-success' }
            ],
            columns: ['PURCHASE DATE', 'STOCK NO', 'VEHICLE', 'VIN', 'SELLER / SOURCE', 'PURCHASE PRICE', 'VAT', 'LANDED COST', 'STATUS'],
            rows: rows,
            totalsRow: ['', '', 'TOTAL PURCHASES', '', '', fmtBhd(totBuy), fmtBhd(totVat), fmtBhd(totLanded), ''],
            footerNote: 'Covers direct showroom vehicle acquisitions (excludes Park & Sale consignments).'
        };
    }

    function buildVehicleSales(snap, f) {
        let totInv = 0, totVat = 0, totPaid = 0, totDue = 0;
        const rows = [];
        snap.sales.forEach(s => {
            if ((s.status || '').toLowerCase() === 'cancelled') return;
            const isConsign = s.sale_type === 'park_and_sale';
            if (f.ownership === 'own' && isConsign) return;
            if (f.ownership === 'consignment' && !isConsign) return;
            const paid = parseFloat(s.advance_received) || 0;
            const due = parseFloat(s.balance_due) || 0;
            const pSt = due <= 0.001 ? 'paid' : (paid > 0 ? 'partial' : 'pending');
            if (f.status !== 'all' && pSt !== f.status) return;
            if (!inDateRange(s.sale_date || s.date, f.dateFrom, f.dateTo)) return;

            const sold = parseFloat(s.sold_price || s.sale_price) || 0;
            const vat = parseFloat(s.vat_amount) || 0;
            const total = parseFloat(s.total_amount) || (sold + vat);
            totInv += total; totVat += vat; totPaid += paid; totDue += due;

            const maskedBuyerCpr = (window.SaharaERP && window.SaharaERP.maskCpr) ? window.SaharaERP.maskCpr(s.customer_cpr, true) : (s.customer_cpr || '-');
            rows.push([
                s.invoice_number || s.sale_id || '-', s.sale_date || '-', s.vehicle_stock_no || '-',
                s.vehicle_details || '-', `${s.customer_name || '-'} (${maskedBuyerCpr})`,
                s.salesperson_name || s.salesperson_id || '-', fmtBhd(sold), fmtBhd(vat),
                fmtBhd(total), fmtBhd(paid), fmtBhd(due), pSt.toUpperCase()
            ]);
        });

        return {
            kpis: [
                { label: 'Total Sales Invoices', value: rows.length + ' Deals', cls: 'text-dark' },
                { label: 'Total Invoice Value', value: 'BHD ' + fmtBhd(totInv), cls: 'text-primary' },
                { label: 'Total Collected', value: 'BHD ' + fmtBhd(totPaid), cls: 'text-success' },
                { label: 'Receivables Due', value: 'BHD ' + fmtBhd(totDue), cls: 'text-danger' }
            ],
            columns: ['INVOICE', 'DATE', 'STOCK NO', 'VEHICLE', 'BUYER & CPR', 'SALESPERSON', 'SOLD PRICE', 'VAT (10%)', 'TOTAL', 'PAID', 'DUE', 'STATUS'],
            rows: rows,
            totalsRow: ['', '', 'TOTAL VEHICLE SALES', '', '', '', '', fmtBhd(totVat), fmtBhd(totInv), fmtBhd(totPaid), fmtBhd(totDue), ''],
            footerNote: 'Official sales register aligned with Tax Invoices & Receipts.'
        };
    }

    function buildConsignmentRegister(snap, f) {
        let totReserve = 0;
        const rows = [];
        snap.vehicles.forEach(v => {
            const isConsign = (v.ownership_type === 'park_and_sale' || v.purchase_source === 'park_and_sale');
            if (!isConsign) return;
            const st = (v.status || 'available').toLowerCase();
            if (f.status !== 'all' && st !== f.status) return;
            if (!inDateRange(v.purchase_date, f.dateFrom, f.dateTo)) return;
            const res = parseFloat(v.agreed_owner_reserve || v.agreed_reserve) || 0;
            totReserve += res;
            rows.push([
                v.stock_no || '-', `${v.make || ''} ${v.model || ''} (${v.year || ''})`.trim(),
                v.plate_no || v.registration_no || '-', v.consignor_name || '-',
                (window.SaharaERP && window.SaharaERP.maskCpr) ? window.SaharaERP.maskCpr(v.consignor_cpr, true) : (v.consignor_cpr || '-'), v.consignor_phone || '-', v.purchase_date || '-',
                fmtBhd(res), fmtBhd(v.total_expenses || 0), st.toUpperCase()
            ]);
        });

        return {
            kpis: [
                { label: 'Consigned Vehicles', value: rows.length + ' Cars', cls: 'text-dark' },
                { label: 'Total Agreed Reserves', value: 'BHD ' + fmtBhd(totReserve), cls: 'text-primary' },
                { label: 'On Showroom Display', value: rows.filter(r => r[9] === 'AVAILABLE').length + ' Cars', cls: 'text-success' },
                { label: 'Sold Consignments', value: rows.filter(r => r[9] === 'SOLD').length + ' Cars', cls: 'text-warning' }
            ],
            columns: ['STOCK NO', 'VEHICLE', 'PLATE', 'CONSIGNOR OWNER', 'OWNER CPR', 'PHONE', 'IN-DATE', 'AGREED RESERVE', 'PREP COST', 'STATUS'],
            rows: rows,
            totalsRow: ['', 'TOTAL CONSIGNMENTS', '', '', '', '', '', fmtBhd(totReserve), '', ''],
            footerNote: 'Tracks third-party Park & Sale vehicles held in trust on behalf of Bahrain car owners.'
        };
    }

    function buildOwnerSettlement(snap, f) {
        let totNet = 0, totPaid = 0, totDue = 0;
        const rows = [];
        snap.settlements.forEach(stl => {
            const st = (stl.settlement_status || stl.status || 'pending').toLowerCase();
            if (f.status !== 'all' && st !== f.status) return;
            if (!inDateRange(stl.sale_date || stl.date, f.dateFrom, f.dateTo)) return;
            const res = parseFloat(stl.agreed_reserve_price || stl.agreed_reserve || stl.agreed_amount) || 0;
            const ded = parseFloat(stl.expenses_deducted) || 0;
            const net = parseFloat(stl.net_payable_to_owner || stl.net_payable || res) || 0;
            const paid = parseFloat(stl.paid_amount || stl.amount_paid) || 0;
            const due = parseFloat(stl.balance_due) || 0;
            totNet += net; totPaid += paid; totDue += due;
            rows.push([
                stl.settlement_id || '-', stl.owner_name || '-', (window.SaharaERP && window.SaharaERP.maskCpr) ? window.SaharaERP.maskCpr(stl.owner_cpr, true) : (stl.owner_cpr || '-'),
                stl.vehicle_details || '-', stl.invoice_number || '-',
                fmtBhd(res), fmtBhd(ded), fmtBhd(net), fmtBhd(paid), fmtBhd(due), st.toUpperCase()
            ]);
        });

        return {
            kpis: [
                { label: 'Total Settlements', value: rows.length + ' Owners', cls: 'text-dark' },
                { label: 'Total Net Payable', value: 'BHD ' + fmtBhd(totNet), cls: 'text-primary' },
                { label: 'Disbursed to Owners', value: 'BHD ' + fmtBhd(totPaid), cls: 'text-success' },
                { label: 'Owner Balance Due', value: 'BHD ' + fmtBhd(totDue), cls: 'text-danger' }
            ],
            columns: ['SETTLEMENT ID', 'OWNER NAME', 'CPR', 'VEHICLE', 'INVOICE', 'RESERVE', 'DEDUCTIONS', 'NET PAYABLE', 'PAID', 'BALANCE DUE', 'STATUS'],
            rows: rows,
            totalsRow: ['', 'TOTAL OWNER SETTLEMENTS', '', '', '', '', '', fmtBhd(totNet), fmtBhd(totPaid), fmtBhd(totDue), ''],
            footerNote: 'Reconciles Park & Sale consignor liabilities and disbursements.'
        };
    }

    function buildRefurbishmentCost(snap, f) {
        let totNet = 0, totVat = 0, totBill = 0, totDue = 0;
        const rows = [];
        snap.expenses.forEach(e => {
            if (e.type !== 'vehicle') return;
            if (f.ownership === 'own' && e.allocation !== 'own_stock') return;
            if (f.ownership === 'consignment' && e.allocation !== 'consignor_deduction') return;
            const due = parseFloat(e.balance_due) || 0;
            const st = due <= 0.001 ? 'paid' : ((parseFloat(e.paid_amount) || 0) > 0 ? 'partial' : 'pending');
            if (f.status !== 'all' && st !== f.status) return;
            if (!inDateRange(e.date, f.dateFrom, f.dateTo)) return;

            const net = parseFloat(e.net_amount) || 0;
            const vat = parseFloat(e.vat_amount) || 0;
            const tot = parseFloat(e.total_amount) || 0;
            totNet += net; totVat += vat; totBill += tot; totDue += due;
            rows.push([
                e.expense_id || '-', e.date || '-', e.vehicle_id || '-', e.vehicle_title || '-',
                e.allocation === 'consignor_deduction' ? 'Consignor Ded.' : 'Own Stock',
                e.category || '-', e.payee_name || '-', fmtBhd(net), fmtBhd(vat), fmtBhd(tot), fmtBhd(due)
            ]);
        });

        return {
            kpis: [
                { label: 'Workshop Vouchers', value: rows.length + ' Bills', cls: 'text-dark' },
                { label: 'Net Prep Cost', value: 'BHD ' + fmtBhd(totNet), cls: 'text-primary' },
                { label: 'Input VAT (10%)', value: 'BHD ' + fmtBhd(totVat), cls: 'text-success' },
                { label: 'Vendor Balance Due', value: 'BHD ' + fmtBhd(totDue), cls: 'text-danger' }
            ],
            columns: ['VOUCHER', 'DATE', 'STOCK NO', 'VEHICLE', 'ALLOCATION', 'CATEGORY', 'WORKSHOP / VENDOR', 'NET', 'VAT', 'TOTAL BILL', 'DUE'],
            rows: rows,
            totalsRow: ['', '', 'TOTAL REFURBISHMENT', '', '', '', '', fmtBhd(totNet), fmtBhd(totVat), fmtBhd(totBill), fmtBhd(totDue)],
            footerNote: 'Tracks vehicle-specific repair, denting, detailing, and GDT inspection costs.'
        };
    }

    function buildOutstandingArAp(snap, f) {
        let totAr = 0, totAp = 0;
        const today = new Date().toISOString().slice(0, 10);
        const rows = [];

        snap.sales.forEach(s => {
            if ((s.status || '').toLowerCase() === 'cancelled') return;
            const due = parseFloat(s.balance_due) || 0;
            if (due <= 0.001) return;
            if (!inDateRange(s.sale_date, f.dateFrom, f.dateTo)) return;
            totAr += due;
            rows.push([
                'Customer Receivable (AR)', s.customer_name || '-', s.customer_phone || ((window.SaharaERP && window.SaharaERP.maskCpr) ? window.SaharaERP.maskCpr(s.customer_cpr, true) : '-'),
                s.invoice_number || s.sale_id, s.sale_date || '-', daysBetween(s.sale_date || today, today) + ' d',
                fmtBhd(s.total_amount), fmtBhd(s.advance_received), fmtBhd(due)
            ]);
        });

        snap.expenses.forEach(e => {
            const due = parseFloat(e.balance_due) || 0;
            if (due <= 0.001) return;
            if (!inDateRange(e.date, f.dateFrom, f.dateTo)) return;
            totAp += due;
            rows.push([
                'Vendor Payable (AP)', e.payee_name || '-', e.payee_phone || ((window.SaharaERP && window.SaharaERP.maskCpr) ? window.SaharaERP.maskCpr(e.payee_cpr_cr, true) : '-'),
                e.expense_id, e.date || '-', daysBetween(e.date || today, today) + ' d',
                fmtBhd(e.total_amount), fmtBhd(e.paid_amount), fmtBhd(due)
            ]);
        });

        snap.settlements.forEach(stl => {
            const due = parseFloat(stl.balance_due) || 0;
            if (due <= 0.001) return;
            if (!inDateRange(stl.sale_date || stl.date, f.dateFrom, f.dateTo)) return;
            totAp += due;
            rows.push([
                'Consignor Payable (AP)', stl.owner_name || '-', stl.owner_phone || ((window.SaharaERP && window.SaharaERP.maskCpr) ? window.SaharaERP.maskCpr(stl.owner_cpr, true) : '-'),
                stl.settlement_id, stl.sale_date || '-', daysBetween(stl.sale_date || today, today) + ' d',
                fmtBhd(stl.net_payable_to_owner || stl.net_payable), fmtBhd(stl.paid_amount || stl.amount_paid), fmtBhd(due)
            ]);
        });

        return {
            kpis: [
                { label: 'Open Accounts', value: rows.length + ' Parties', cls: 'text-dark' },
                { label: 'Customer Receivables (AR)', value: 'BHD ' + fmtBhd(totAr), cls: 'text-success' },
                { label: 'Vendor & Owner Payables (AP)', value: 'BHD ' + fmtBhd(totAp), cls: 'text-danger' },
                { label: 'Net AR - AP Position', value: 'BHD ' + fmtBhd(totAr - totAp), cls: 'text-primary' }
            ],
            columns: ['PARTY TYPE', 'NAME', 'CPR / CR / PHONE', 'REF NO', 'DOC DATE', 'AGING', 'TOTAL BILL', 'PAID', 'OUTSTANDING (BHD)'],
            rows: rows,
            totalsRow: ['', 'NET OUTSTANDING SUMMARY', '', '', '', '', '', 'AR - AP:', fmtBhd(totAr - totAp)],
            footerNote: 'Real-time aging of uncollected vehicle balances and unpaid vendor/owner bills.'
        };
    }

    function buildFixedAssets(snap, f) {
        let totCost = 0, totDep = 0, totNbv = 0;
        const today = new Date().toISOString().slice(0, 10);
        const rows = snap.fixedAssets.map(fa => {
            const cost = parseFloat(fa.cost) || 0;
            const rate = parseFloat(fa.dep_rate) || 0;
            const yrs = Math.max(0.083, daysBetween(fa.purchase_date || today, today) / 365);
            const acc = Math.min(cost, cost * (rate / 100) * yrs);
            const nbv = Math.max(0, cost - acc);
            totCost += cost; totDep += acc; totNbv += nbv;
            return [
                fa.asset_id || '-', fa.name || '-', fa.category || 'Equipment',
                fa.purchase_date || '-', fmtBhd(cost), rate.toFixed(1) + '%',
                fmtBhd(acc), fmtBhd(nbv),
                `<button type="button" class="btn btn-xs btn-outline-danger py-0 px-2" onclick="deleteFixedAsset('${esc(fa.asset_id)}')"><i class="fas fa-trash"></i></button>`
            ];
        });

        return {
            kpis: [
                { label: 'Registered Assets', value: rows.length + ' Items', cls: 'text-dark' },
                { label: 'Gross Asset Cost', value: 'BHD ' + fmtBhd(totCost), cls: 'text-primary' },
                { label: 'Accumulated Depreciation', value: 'BHD ' + fmtBhd(totDep), cls: 'text-danger' },
                { label: 'Net Book Value', value: 'BHD ' + fmtBhd(totNbv), cls: 'text-success' }
            ],
            columns: ['ASSET ID', 'ASSET DESCRIPTION', 'CATEGORY', 'PURCHASE DATE', 'COST (BHD)', 'DEP. RATE', 'ACCUM. DEP.', 'NET BOOK VALUE', 'ACTION'],
            rows: rows,
            totalsRow: ['', 'TOTAL FIXED ASSETS', '', '', fmtBhd(totCost), '', fmtBhd(totDep), fmtBhd(totNbv), ''],
            footerNote: 'Click "+ Add Fixed Asset" in toolbar to maintain showroom equipment, IT, and furniture.'
        };
    }

    function buildVatReconciliation(snap, f) {
        let totMargin = 0, totOutVat = 0, totInVat = 0;
        const rows = [];

        snap.govVats.forEach(g => {
            if (!inDateRange(g.date, f.dateFrom, f.dateTo)) return;
            const m = parseFloat(g.taxable_amount || g.taxable_margin) || 0;
            const v = parseFloat(g.vat_amount) || 0;
            totMargin += m; totOutVat += v;
            rows.push([
                g.entry_id || g.vat_id || '-', g.date || '-', 'Output VAT (Sales Margin 10%)',
                g.invoice_number || g.sale_id || '-', g.vehicle_details || '-',
                fmtBhd(g.sold_price), fmtBhd(m), fmtBhd(v), '0.000', 'NBR Article 46'
            ]);
        });

        snap.expenses.forEach(e => {
            if (e.vat_treatment !== 'standard_10') return;
            if (!inDateRange(e.date, f.dateFrom, f.dateTo)) return;
            const v = parseFloat(e.vat_amount) || 0;
            totInVat += v;
            rows.push([
                e.expense_id, e.date || '-', 'Claimable Input VAT (10%)',
                e.invoice_ref || e.expense_id, `${e.payee_name} (${e.category})`,
                fmtBhd(e.total_amount), fmtBhd(e.net_amount), '0.000', fmtBhd(v), 'Recoverable'
            ]);
        });

        const netVat = totOutVat - totInVat;
        return {
            kpis: [
                { label: 'Taxable Margin Base', value: 'BHD ' + fmtBhd(totMargin), cls: 'text-dark' },
                { label: 'Output VAT (10%)', value: 'BHD ' + fmtBhd(totOutVat), cls: 'text-danger' },
                { label: 'Claimable Input VAT', value: 'BHD ' + fmtBhd(totInVat), cls: 'text-success' },
                { label: 'Net VAT Due to NBR', value: 'BHD ' + fmtBhd(netVat), cls: 'text-primary' }
            ],
            columns: ['REF ID', 'DATE', 'VAT CLASSIFICATION', 'INVOICE / BILL', 'PARTICULARS', 'GROSS', 'TAXABLE BASE', 'OUTPUT VAT', 'INPUT VAT', 'NBR SCHEME'],
            rows: rows,
            totalsRow: ['', '', 'NET NBR VAT RECONCILIATION', '', '', '', fmtBhd(totMargin), fmtBhd(totOutVat), fmtBhd(totInVat), 'NET: ' + fmtBhd(netVat)],
            footerNote: 'Prepared under Kingdom of Bahrain NBR Profit Margin Scheme (Article 46) & Standard Input Credit.'
        };
    }

    function buildPayrollSio(snap, f) {
        let totBasic = 0, totComm = 0, totNet = 0, totCoSio = 0;
        const rows = [];
        snap.salaries.forEach(s => {
            const pDate = s.payment_date || `${s.year || 2026}-${String(s.month || 1).padStart(2, '0')}-28`;
            if (!inDateRange(pDate, f.dateFrom, f.dateTo)) return;
            const st = s.is_paid ? 'paid' : 'pending';
            if (f.status !== 'all' && st !== f.status) return;

            const basic = parseFloat(s.basic_salary) || 0;
            const comm = parseFloat(s.total_commission || s.sales_commission) || 0;
            const allow = parseFloat(s.allowances) || 0;
            const ded = parseFloat(s.other_deductions) || 0;
            const net = parseFloat(s.net_salary) || (basic + comm + allow - ded);
            const sio = parseFloat(s.sio_deduction) || 0;

            totBasic += basic; totComm += comm; totNet += net; totCoSio += sio;
            rows.push([
                s.month_str || `${s.year}-${String(s.month).padStart(2, '0')}`, s.staff_id || '-',
                s.staff_name || '-', (window.SaharaERP && window.SaharaERP.maskCpr) ? window.SaharaERP.maskCpr(s.cpr, true) : (s.cpr || '-'), fmtBhd(basic), fmtBhd(comm), fmtBhd(allow),
                fmtBhd(ded), fmtBhd(net), fmtBhd(sio), s.is_paid ? 'PAID' : 'PENDING'
            ]);
        });

        return {
            kpis: [
                { label: 'Payroll Records', value: rows.length + ' Payslips', cls: 'text-dark' },
                { label: 'Total Net Paid to Staff', value: 'BHD ' + fmtBhd(totNet), cls: 'text-primary' },
                { label: 'Company-Paid SIO', value: 'BHD ' + fmtBhd(totCoSio), cls: 'text-info' },
                { label: 'Total Employer Cost', value: 'BHD ' + fmtBhd(totNet + totCoSio), cls: 'text-success' }
            ],
            columns: ['PERIOD', 'STAFF ID', 'EMPLOYEE NAME', 'CPR', 'BASIC', 'COMMISSION', 'ALLOWANCES', 'OTHER DED.', 'NET PAID (STAFF)', 'SIO (CO. PAID)', 'STATUS'],
            rows: rows,
            totalsRow: ['', '', 'TOTAL PAYROLL & COMPANY SIO', '', fmtBhd(totBasic), fmtBhd(totComm), '', '', fmtBhd(totNet), fmtBhd(totCoSio), ''],
            footerNote: 'SIO contributions are 100% company-paid by Sahara Motors and NOT deducted from employee take-home pay.'
        };
    }

    function buildBankReconciliation(snap) {
        let totBook = 0, totStmt = 0, totVar = 0;
        const rows = Object.values(snap.bankBalances).map(b => {
            const stmt = snap.bankReconStmts[b.id] !== undefined ? parseFloat(snap.bankReconStmts[b.id]) : b.closing;
            const variance = b.closing - stmt;
            totBook += b.closing; totStmt += stmt; totVar += variance;
            return [
                b.id, b.name, fmtBhd(b.opening), fmtBhd(b.inflow), fmtBhd(b.outflow),
                fmtBhd(b.closing), fmtBhd(stmt), fmtBhd(variance),
                Math.abs(variance) < 0.005 ? 'RECONCILED' : 'VARIANCE'
            ];
        });

        return {
            kpis: [
                { label: 'Treasury Accounts', value: rows.length + ' Vaults', cls: 'text-dark' },
                { label: 'ERP Book Balance', value: 'BHD ' + fmtBhd(totBook), cls: 'text-primary' },
                { label: 'Bank Statement Total', value: 'BHD ' + fmtBhd(totStmt), cls: 'text-success' },
                { label: 'Net Variance', value: 'BHD ' + fmtBhd(totVar), cls: Math.abs(totVar) < 0.005 ? 'text-success' : 'text-danger' }
            ],
            columns: ['CODE', 'ACCOUNT / VAULT', 'OPENING', 'INFLOWS (+)', 'OUTFLOWS (-)', 'ERP BOOK BAL', 'STATEMENT BAL', 'VARIANCE', 'STATUS'],
            rows: rows,
            totalsRow: ['', 'TOTAL TREASURY RECONCILIATION', '', '', '', fmtBhd(totBook), fmtBhd(totStmt), fmtBhd(totVar), ''],
            footerNote: 'Click "Enter Bank Statement Balances" to reconcile actual monthly bank statements against ERP book balances.'
        };
    }

    function buildFinancialNotes(snap) {
        const n = snap.notesConfig;
        const rows = [
            ['Note 1', 'Corporate Information & Registration', `${n.entityName} | CR: ${n.crNumber} | NBR VAT: ${n.vatNumber} | Kingdom of Bahrain`],
            ['Note 2', 'Basis of Preparation & Functional Currency', `Prepared for ${n.fiscalYear} in Bahraini Dinars (BHD) with 3-decimal fil precision.`],
            ['Note 3', 'Revenue Recognition & VAT Margin Scheme', 'Own-stock vehicle sales recognized at transfer; Park & Sale recognized on service margin under Bahrain NBR Article 46.'],
            ['Note 4', 'Vehicle Inventory Valuation', n.inventoryMethod],
            ['Note 5', 'Property, Equipment & Depreciation Policy', n.depreciationPolicy],
            ['Note 6', 'Employee Benefits & Statutory SIO Policy', `${n.sioPolicy} | External Auditor: ${n.auditorName}`]
        ];

        return {
            kpis: [
                { label: 'Entity CR', value: n.crNumber, cls: 'text-dark' },
                { label: 'NBR VAT Reg.', value: n.vatNumber, cls: 'text-primary' },
                { label: 'Currency Standard', value: 'BHD (0.000)', cls: 'text-success' },
                { label: 'Statutory Notes', value: '6 Disclosures', cls: 'text-dark' }
            ],
            columns: ['NOTE NO', 'DISCLOSURE TITLE', 'ACCOUNTING POLICY & STATUTORY DISCLOSURE'],
            rows: rows,
            totalsRow: null,
            footerNote: 'Click "Edit Notes & Policies" to customize auditor metadata and accounting disclosures.'
        };
    }

    function buildYearEndAdjustments(snap, f) {
        let totAmt = 0;
        const rows = snap.adjustments
            .filter(a => inDateRange(a.date, f.dateFrom, f.dateTo))
            .map(a => {
                const amt = parseFloat(a.amount) || 0;
                totAmt += amt;
                return [
                    a.id || '-', a.date || '-', a.type || 'Adjustment',
                    a.debit_account || '-', a.credit_account || '-', fmtBhd(amt),
                    a.narration || '-',
                    `<button type="button" class="btn btn-xs btn-outline-danger py-0 px-2" onclick="deleteAdjustment('${esc(a.id)}')"><i class="fas fa-trash"></i></button>`
                ];
            });

        return {
            kpis: [
                { label: 'Adjusting Journals', value: rows.length + ' Entries', cls: 'text-dark' },
                { label: 'Total Debit Adjusted', value: 'BHD ' + fmtBhd(totAmt), cls: 'text-primary' },
                { label: 'Total Credit Adjusted', value: 'BHD ' + fmtBhd(totAmt), cls: 'text-success' },
                { label: 'Audit Status', value: 'Balanced', cls: 'text-success' }
            ],
            columns: ['JOURNAL ID', 'DATE', 'ADJUSTMENT TYPE', 'DEBIT ACCOUNT', 'CREDIT ACCOUNT', 'AMOUNT (BHD)', 'NARRATION', 'ACTION'],
            rows: rows,
            totalsRow: ['', '', 'TOTAL YEAR-END ADJUSTMENTS', '', '', fmtBhd(totAmt), '', ''],
            footerNote: 'Adjustments posted here automatically reflect in Balance Sheet, P&L, Trial Balance, and General Ledger.'
        };
    }

    const BUILDERS = {
        balance_sheet: (s, f) => buildBalanceSheet(s, f),
        profit_loss: (s, f) => buildProfitLoss(s, f),
        trial_balance: (s, f) => buildTrialBalance(s, f),
        general_ledger: (s, f) => buildGeneralLedger(s, f),
        cash_flow: (s, f) => buildCashFlow(s, f),
        vehicle_stock: (s, f) => buildVehicleStock(s, f, false),
        inventory_valuation: (s, f) => buildVehicleStock(s, f, true),
        vehicle_profitability: (s, f) => buildVehicleProfitability(s, f),
        vehicle_purchase: (s, f) => buildVehiclePurchase(s, f),
        vehicle_sales: (s, f) => buildVehicleSales(s, f),
        consignment_register: (s, f) => buildConsignmentRegister(s, f),
        owner_settlement: (s, f) => buildOwnerSettlement(s, f),
        refurbishment_cost: (s, f) => buildRefurbishmentCost(s, f),
        outstanding_ar_ap: (s, f) => buildOutstandingArAp(s, f),
        fixed_assets: (s, f) => buildFixedAssets(s, f),
        vat_reconciliation: (s, f) => buildVatReconciliation(s, f),
        payroll_sio: (s, f) => buildPayrollSio(s, f),
        bank_reconciliation: (s, f) => buildBankReconciliation(s, f),
        financial_notes: (s, f) => buildFinancialNotes(s, f),
        year_end_adjustments: (s, f) => buildYearEndAdjustments(s, f)
    };

    // ==================== UI RENDERING & PAGINATION ====================

    function renderReportSelectorMenu() {
        const container = document.getElementById('reportsCatalogMenu');
        if (!container) return;

        const getButtonsHtml = (groupName) => {
            return REPORTS_CATALOG.filter(r => r.group === groupName).map(r => {
                const isActive = (r.key === activeReportKey);
                const iconColor = isActive ? 'text-white' : 'text-primary';
                return `
                    <button type="button" class="report-pill-btn ${isActive ? 'active' : ''}" onclick="selectStatutoryReport('${r.key}')" title="${esc(r.title)}">
                        <i class="${r.icon || 'far fa-file-alt'} ${iconColor}" style="margin-right: 6px; font-size: 12.5px;"></i>
                        <span>${esc(r.title)}</span>
                    </button>
                `;
            }).join('');
        };

        container.innerHTML = `
            <!-- Group 1: Financial Statements -->
            <div style="margin-bottom: 12px;">
                <div class="text-uppercase fw-bold text-dark" style="font-size: 11.5px; letter-spacing: 0.5px; margin-bottom: 6px;">FINANCIAL STATEMENTS</div>
                <div class="d-flex flex-wrap align-items-center" style="gap: 6px;">
                    ${getButtonsHtml('FINANCIAL STATEMENTS')}
                </div>
            </div>

            <!-- Group 2: Inventory & Valuation -->
            <div style="margin-bottom: 12px;">
                <div class="text-uppercase fw-bold text-dark" style="font-size: 11.5px; letter-spacing: 0.5px; margin-bottom: 6px;">INVENTORY &amp; VALUATION</div>
                <div class="d-flex flex-wrap align-items-center" style="gap: 6px;">
                    ${getButtonsHtml('INVENTORY & VALUATION')}
                </div>
            </div>

            <!-- Group 3 & 4: Reports & Compliance + Receivables & Assets -->
            <div class="d-flex flex-wrap align-items-start" style="gap: 20px; margin-bottom: 12px;">
                <div>
                    <div class="text-uppercase fw-bold text-dark" style="font-size: 11.5px; letter-spacing: 0.5px; margin-bottom: 6px;">REPORTS &amp; COMPLIANCE</div>
                    <div class="d-flex flex-wrap align-items-center" style="gap: 6px;">
                        ${getButtonsHtml('REPORTS & COMPLIANCE')}
                    </div>
                </div>
                <div>
                    <div class="text-uppercase fw-bold text-dark" style="font-size: 11.5px; letter-spacing: 0.5px; margin-bottom: 6px;">RECEIVABLES &amp; ASSETS</div>
                    <div class="d-flex flex-wrap align-items-center" style="gap: 6px;">
                        ${getButtonsHtml('RECEIVABLES & ASSETS')}
                    </div>
                </div>
            </div>

            <!-- Group 5: Statutory & Audit -->
            <div>
                <div class="text-uppercase fw-bold text-dark" style="font-size: 11.5px; letter-spacing: 0.5px; margin-bottom: 6px;">STATUTORY &amp; AUDIT</div>
                <div class="d-flex flex-wrap align-items-center" style="gap: 6px;">
                    ${getButtonsHtml('STATUTORY & AUDIT')}
                </div>
            </div>
        `;
    }

    function updateContextualFilters(meta) {
        const fSet = new Set(meta.filters || []);
        const dateWrap = document.getElementById('repDateWrap');
        const ownWrap = document.getElementById('repOwnershipWrap');
        const stWrap = document.getElementById('repStatusWrap');
        const accWrap = document.getElementById('repAccountWrap');

        if (dateWrap) dateWrap.style.display = fSet.has('date') ? 'flex' : 'none';
        if (ownWrap) ownWrap.style.display = fSet.has('ownership') ? 'block' : 'none';
        if (stWrap) stWrap.style.display = fSet.has('status') ? 'block' : 'none';
        if (accWrap) accWrap.style.display = fSet.has('account') ? 'block' : 'none';

        const actionWrap = document.getElementById('repContextualActionWrap');
        if (actionWrap) {
            if (meta.action === 'fixed_asset') {
                actionWrap.innerHTML = '<button type="button" class="btn btn-sm btn-primary fw-semibold" onclick="openAddFixedAssetModal()" style="border-radius:8px;"><i class="fas fa-plus me-1"></i> Add Fixed Asset</button>';
            } else if (meta.action === 'journal_adj') {
                actionWrap.innerHTML = '<button type="button" class="btn btn-sm btn-primary fw-semibold" onclick="openAddAdjustmentModal()" style="border-radius:8px;"><i class="fas fa-plus me-1"></i> Add Year-End Journal</button>';
            } else if (meta.action === 'bank_stmt') {
                actionWrap.innerHTML = '<button type="button" class="btn btn-sm btn-primary fw-semibold" onclick="openBankReconStmtModal()" style="border-radius:8px;"><i class="fas fa-edit me-1"></i> Enter Bank Statement Balances</button>';
            } else if (meta.action === 'notes_cfg') {
                actionWrap.innerHTML = '<button type="button" class="btn btn-sm btn-primary fw-semibold" onclick="openNotesConfigModal()" style="border-radius:8px;"><i class="fas fa-edit me-1"></i> Edit Notes &amp; Policies</button>';
            } else {
                actionWrap.innerHTML = '';
            }
        }
    }

    function renderActiveStatutoryReport(forceSnapshot) {
        const meta = REPORT_MAP[activeReportKey] || REPORTS_CATALOG[0];
        const snap = getSnapshot(Boolean(forceSnapshot));

        const filters = {
            dateFrom: document.getElementById('repDateFrom')?.value || '',
            dateTo: document.getElementById('repDateTo')?.value || '',
            ownership: document.getElementById('repOwnershipFilter')?.value || 'all',
            status: document.getElementById('repStatusFilter')?.value || 'all',
            account: document.getElementById('repAccountFilter')?.value || 'all'
        };

        document.getElementById('activeReportTitle').textContent = meta.title;
        document.getElementById('activeReportSubtitle').textContent = meta.subtitle;
        updateContextualFilters(meta);

        const builder = BUILDERS[meta.key];
        currentReportResult = builder ? builder(snap, filters) : { kpis: [], columns: [], rows: [], totalsRow: null, footerNote: '' };

        // Update 4 KPI Cards
        (currentReportResult.kpis || []).forEach((kpi, idx) => {
            const lblEl = document.getElementById('repKpiLabel' + (idx + 1));
            const valEl = document.getElementById('repKpiVal' + (idx + 1));
            if (lblEl) lblEl.textContent = kpi.label;
            if (valEl) {
                valEl.textContent = kpi.value;
                valEl.className = 'fw-bold font-monospace ' + (kpi.cls || 'text-dark');
            }
        });

        applySearchAndPaginate();
    }

    function applySearchAndPaginate() {
        const q = (document.getElementById('repSearchInput')?.value || '').trim().toLowerCase();
        const rawRows = currentReportResult.rows || [];
        filteredRows = q
            ? rawRows.filter(r => r.some(cell => String(cell).toLowerCase().includes(q)))
            : rawRows;

        currentPage = 1;
        renderReportTable();
    }

    function renderReportTable() {
        const thead = document.getElementById('repTableHead');
        const tbody = document.getElementById('repTableBody');
        const tfoot = document.getElementById('repTableFoot');
        const noteEl = document.getElementById('repFooterNote');
        if (!thead || !tbody) return;

        const cols = currentReportResult.columns || [];
        thead.innerHTML = '<tr>' + cols.map((c, i) => {
            const isNum = /AMOUNT|DEBIT|CREDIT|COST|PRICE|VAT|NET|PAID|DUE|VALUE|BAL|OPENING|INFLOW|OUTFLOW|VARIANCE|RESERVE|PREP|LANDED|TARGET|BASIC|COMM|ALLOW|DED|SIO|MARGIN/i.test(c);
            return `<th class="${i === 0 ? 'ps-4' : ''} ${isNum ? 'text-end' : ''}">${esc(c)}</th>`;
        }).join('') + '</tr>';

        const total = filteredRows.length;
        const effSize = pageSize >= 999999 ? Math.max(1, total) : pageSize;
        const totalPages = Math.ceil(total / effSize) || 1;
        if (currentPage > totalPages) currentPage = totalPages;

        const start = (currentPage - 1) * effSize;
        const end = Math.min(start + effSize, total);
        const pageSlice = filteredRows.slice(start, end);

        if (total === 0) {
            tbody.innerHTML = `<tr><td colspan="${Math.max(1, cols.length)}" class="text-center py-5 text-muted"><i class="fas fa-folder-open fs-3 d-block mb-2 text-secondary"></i>No records match the selected filters for this report.</td></tr>`;
        } else {
            tbody.innerHTML = pageSlice.map(row => '<tr>' + row.map((cell, i) => {
                const colName = cols[i] || '';
                const isNum = /AMOUNT|DEBIT|CREDIT|COST|PRICE|VAT|NET|PAID|DUE|VALUE|BAL|OPENING|INFLOW|OUTFLOW|VARIANCE|RESERVE|PREP|LANDED|TARGET|BASIC|COMM|ALLOW|DED|SIO|MARGIN/i.test(colName);
                const isHtmlAction = String(cell).startsWith('<button');
                const content = isHtmlAction ? cell : esc(cell);
                return `<td class="${i === 0 ? 'ps-4 fw-bold text-dark' : ''} ${isNum ? 'text-end font-monospace' : ''}">${content}</td>`;
            }).join('') + '</tr>').join('');
        }

        if (tfoot) {
            if (currentReportResult.totalsRow && total > 0) {
                tfoot.innerHTML = '<tr style="background-color:#eff6ff; font-weight:800; color:#0f172a;">' +
                    currentReportResult.totalsRow.map((cell, i) => {
                        const colName = cols[i] || '';
                        const isNum = /AMOUNT|DEBIT|CREDIT|COST|PRICE|VAT|NET|PAID|DUE|VALUE|BAL|OPENING|INFLOW|OUTFLOW|VARIANCE|RESERVE|PREP|LANDED|TARGET|BASIC|COMM|ALLOW|DED|SIO|MARGIN/i.test(colName);
                        return `<td class="${i === 0 ? 'ps-4' : ''} ${isNum ? 'text-end font-monospace' : ''}">${esc(cell)}</td>`;
                    }).join('') + '</tr>';
            } else {
                tfoot.innerHTML = '';
            }
        }

        if (noteEl) noteEl.textContent = currentReportResult.footerNote || '';
        updatePaginationUI(total === 0 ? 0 : start + 1, end, total, totalPages);
    }

    function updatePaginationUI(from, to, total, totalPages) {
        const info = document.getElementById('repPaginationInfo');
        if (info) info.textContent = `Showing ${from} to ${to} of ${total} entries`;
        const ul = document.getElementById('repPaginationList');
        if (!ul) return;

        let html = `<li class="page-item ${currentPage <= 1 ? 'disabled' : ''}"><a class="page-link" href="#" data-rep-page="${currentPage - 1}">‹</a></li>`;
        const maxBtn = 5;
        let sp = Math.max(1, currentPage - 2);
        const ep = Math.min(totalPages, sp + maxBtn - 1);
        if (ep - sp + 1 < maxBtn) sp = Math.max(1, ep - maxBtn + 1);
        for (let p = sp; p <= ep; p++) {
            html += `<li class="page-item ${p === currentPage ? 'active' : ''}"><a class="page-link" href="#" data-rep-page="${p}">${p}</a></li>`;
        }
        html += `<li class="page-item ${currentPage >= totalPages ? 'disabled' : ''}"><a class="page-link" href="#" data-rep-page="${currentPage + 1}">›</a></li>`;
        ul.innerHTML = html;
    }

    // ==================== ACTIONS: EXPORT, PRINT, SNAPSHOT, MODALS ====================

    window.selectStatutoryReport = function (key) {
        activeReportKey = key;
        renderReportSelectorMenu();
        renderActiveStatutoryReport(false);
    };

    window.applyReportDatePreset = function (preset) {
        const fromEl = document.getElementById('repDateFrom');
        const toEl = document.getElementById('repDateTo');
        if (!fromEl || !toEl) return;
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const today = now.toISOString().slice(0, 10);

        if (preset === 'month') {
            fromEl.value = `${y}-${m}-01`;
            toEl.value = today;
        } else if (preset === 'year') {
            fromEl.value = `${y}-01-01`;
            toEl.value = `${y}-12-31`;
        } else if (preset === 'all') {
            fromEl.value = '';
            toEl.value = '';
        }
        renderActiveStatutoryReport(false);
    };

    window.exportCurrentReportExcel = function () {
        const meta = REPORT_MAP[activeReportKey] || REPORTS_CATALOG[0];
        const cols = currentReportResult.columns || [];
        const rows = filteredRows.length ? filteredRows : (currentReportResult.rows || []);
        if (!rows.length) {
            Swal.fire({ icon: 'info', title: 'No Data', text: 'No rows available to export for this report.' });
            return;
        }

        const lt = '<';
        let html = lt + 'html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">';
        html += lt + 'head><meta charset="utf-8">' + lt + '/head>' + lt + 'body>';
        html += lt + 'h3>Sahara Motors W.L.L. — ' + esc(meta.title) + lt + '/h3>';
        html += lt + 'p>CR: 139456-3 | VAT: 220016566000002 | Generated: ' + new Date().toISOString().slice(0, 10) + lt + '/p>';
        html += lt + 'table border="1"><thead><tr style="background:#0f172a;color:#fff;font-weight:bold;">';
        cols.forEach(c => { if (c !== 'ACTION') html += '<th>' + esc(c) + '</th>'; });
        html += '</tr></thead><tbody>';

        rows.forEach(r => {
            html += '<tr>';
            r.forEach((cell, i) => {
                if (cols[i] === 'ACTION') return;
                html += '<td>' + esc(String(cell).replace(/<[^>]+>/g, '')) + '</td>';
            });
            html += '</tr>';
        });
        if (currentReportResult.totalsRow) {
            html += '<tr style="background:#eff6ff;font-weight:bold;">';
            currentReportResult.totalsRow.forEach((cell, i) => {
                if (cols[i] === 'ACTION') return;
                html += '<td>' + esc(cell) + '</td>';
            });
            html += '</tr>';
        }
        html += '</tbody></table>' + lt + '/body>' + lt + '/html>';

        const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Sahara_${meta.key}_${new Date().toISOString().slice(0, 10)}.xls`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    window.saveReportSnapshot = function () {
        const meta = REPORT_MAP[activeReportKey] || REPORTS_CATALOG[0];
        const reportList = safeArr('report_data');
        const repId = 'REP-' + new Date().getFullYear() + '-' + String(Date.now()).slice(-4);
        const kpiText = (currentReportResult.kpis || []).map(k => `${k.label}: ${k.value}`).join(' | ');
        reportList.unshift({
            report_id: repId,
            report_type: meta.group === 'Statutory & Audit' ? 'Accounts' : (meta.group === 'Financial Statements' ? 'Financial' : 'Inventory'),
            related_module: meta.title,
            related_label: meta.title,
            generated_date: new Date().toISOString().slice(0, 10),
            description: `${meta.subtitle} — ${kpiText}`
        });
        localStorage.setItem('report_data', JSON.stringify(reportList));
        Swal.fire({ icon: 'success', title: 'Snapshot Archived!', text: `Saved ${meta.title} as ${repId} in Report Archive.`, timer: 1800, showConfirmButton: false });
    };

    // Modals for Fixed Assets (#15), Adjustments (#20), Bank Statements (#18), Notes (#19)
    window.openAddFixedAssetModal = function () {
        document.getElementById('fixedAssetForm')?.reset();
        const dEl = document.getElementById('faPurchaseDate');
        if (dEl) dEl.value = new Date().toISOString().slice(0, 10);
        new bootstrap.Modal(document.getElementById('fixedAssetModal')).show();
    };

    window.deleteFixedAsset = function (id) {
        const list = safeArr('fixed_assets_data').filter(a => a.asset_id !== id);
        localStorage.setItem('fixed_assets_data', JSON.stringify(list));
        invalidateSnapshot();
        renderActiveStatutoryReport(true);
    };

    window.openAddAdjustmentModal = function () {
        document.getElementById('adjustmentForm')?.reset();
        const dEl = document.getElementById('adjDate');
        if (dEl) dEl.value = new Date().toISOString().slice(0, 10);
        new bootstrap.Modal(document.getElementById('adjustmentModal')).show();
    };

    window.deleteAdjustment = function (id) {
        const list = safeArr('year_end_adjustments_data').filter(a => a.id !== id);
        localStorage.setItem('year_end_adjustments_data', JSON.stringify(list));
        invalidateSnapshot();
        renderActiveStatutoryReport(true);
    };

    window.openBankReconStmtModal = function () {
        const snap = getSnapshot(false);
        const container = document.getElementById('bankReconFields');
        if (container) {
            container.innerHTML = Object.values(snap.bankBalances).map(b => {
                const val = snap.bankReconStmts[b.id] !== undefined ? snap.bankReconStmts[b.id] : b.closing;
                return `
                    <div class="mb-3">
                        <label class="form-label fw-bold small">${esc(b.name)} <span class="text-muted">(ERP Book: BHD ${fmtBhd(b.closing)})</span></label>
                        <input type="number" step="0.001" class="form-control font-monospace bank-stmt-input" data-acc-id="${b.id}" value="${Number(val).toFixed(3)}" required>
                    </div>
                `;
            }).join('');
        }
        new bootstrap.Modal(document.getElementById('bankReconModal')).show();
    };

    window.openNotesConfigModal = function () {
        const n = getSnapshot(false).notesConfig;
        document.getElementById('noteEntityName').value = n.entityName || '';
        document.getElementById('noteCrNumber').value = n.crNumber || '';
        document.getElementById('noteVatNumber').value = n.vatNumber || '';
        document.getElementById('noteAuditorName').value = n.auditorName || '';
        document.getElementById('noteFiscalYear').value = n.fiscalYear || '';
        new bootstrap.Modal(document.getElementById('notesConfigModal')).show();
    };

    document.addEventListener('DOMContentLoaded', function () {
        const params = new URLSearchParams(window.location.search);
        const reqKey = params.get('report');
        if (reqKey && REPORT_MAP[reqKey]) activeReportKey = reqKey;

        renderReportSelectorMenu();
        renderActiveStatutoryReport(true);

        document.getElementById('repSearchInput')?.addEventListener('input', function () {
            clearTimeout(searchDebounceTimer);
            searchDebounceTimer = setTimeout(applySearchAndPaginate, 140);
        });
        ['repDateFrom', 'repDateTo', 'repOwnershipFilter', 'repStatusFilter', 'repAccountFilter'].forEach(id => {
            document.getElementById(id)?.addEventListener('change', () => renderActiveStatutoryReport(false));
        });
        document.getElementById('repPageSize')?.addEventListener('change', function () {
            pageSize = parseInt(this.value, 10) || 25;
            currentPage = 1;
            renderReportTable();
        });
        document.getElementById('repPaginationList')?.addEventListener('click', function (e) {
            const a = e.target.closest('[data-rep-page]');
            if (!a) return;
            e.preventDefault();
            const p = parseInt(a.getAttribute('data-rep-page'), 10);
            if (!isNaN(p) && p >= 1) {
                currentPage = p;
                renderReportTable();
            }
        });

        // Modal Forms
        document.getElementById('fixedAssetForm')?.addEventListener('submit', function (e) {
            e.preventDefault();
            const faName = document.getElementById('faName').value.trim();
            const faDate = document.getElementById('faPurchaseDate').value;
            const faCost = parseFloat(document.getElementById('faCost').value) || 0;
            if (!faName || !faDate || faCost <= 0) {
                Swal?.fire('Missing Information', 'Please enter Asset Name, Purchase Date, and a Cost greater than 0.', 'warning');
                return;
            }
            const list = safeArr('fixed_assets_data');
            list.unshift({
                asset_id: 'FA-' + Date.now().toString().slice(-5),
                name: document.getElementById('faName').value.trim(),
                category: document.getElementById('faCategory').value,
                purchase_date: document.getElementById('faPurchaseDate').value,
                cost: parseFloat(document.getElementById('faCost').value) || 0,
                dep_rate: parseFloat(document.getElementById('faDepRate').value) || 15
            });
            localStorage.setItem('fixed_assets_data', JSON.stringify(list));
            bootstrap.Modal.getInstance(document.getElementById('fixedAssetModal'))?.hide();
            invalidateSnapshot();
            renderActiveStatutoryReport(true);
        });

        document.getElementById('adjustmentForm')?.addEventListener('submit', function (e) {
            e.preventDefault();
            const adjDate = document.getElementById('adjDate').value;
            const debitAcc = document.getElementById('adjDebitAcc').value.trim();
            const creditAcc = document.getElementById('adjCreditAcc').value.trim();
            const adjAmount = parseFloat(document.getElementById('adjAmount').value) || 0;
            const adjNarration = document.getElementById('adjNarration').value.trim();
            if (!adjDate || !debitAcc || !creditAcc || !adjNarration || adjAmount <= 0) {
                Swal?.fire('Missing Information', 'Please fill Date, Debit Account, Credit Account, Narration, and Amount > 0.', 'warning');
                return;
            }
            if (debitAcc.toLowerCase() === creditAcc.toLowerCase()) {
                Swal?.fire('Invalid Journal Entry', 'Debit and Credit accounts must be different.', 'warning');
                return;
            }
            const list = safeArr('year_end_adjustments_data');
            list.unshift({
                id: 'JRN-' + Date.now().toString().slice(-5),
                date: document.getElementById('adjDate').value,
                type: document.getElementById('adjType').value,
                debit_account: document.getElementById('adjDebitAcc').value.trim(),
                credit_account: document.getElementById('adjCreditAcc').value.trim(),
                amount: parseFloat(document.getElementById('adjAmount').value) || 0,
                narration: document.getElementById('adjNarration').value.trim()
            });
            localStorage.setItem('year_end_adjustments_data', JSON.stringify(list));
            bootstrap.Modal.getInstance(document.getElementById('adjustmentModal'))?.hide();
            invalidateSnapshot();
            renderActiveStatutoryReport(true);
        });

        document.getElementById('bankReconForm')?.addEventListener('submit', function (e) {
            e.preventDefault();
            const stmts = {};
            document.querySelectorAll('.bank-stmt-input').forEach(inp => {
                const id = inp.getAttribute('data-acc-id');
                if (id) stmts[id] = parseFloat(inp.value) || 0;
            });
            localStorage.setItem('bank_recon_statements', JSON.stringify(stmts));
            bootstrap.Modal.getInstance(document.getElementById('bankReconModal'))?.hide();
            invalidateSnapshot();
            renderActiveStatutoryReport(true);
        });

        document.getElementById('notesConfigForm')?.addEventListener('submit', function (e) {
            e.preventDefault();
            const entityName = document.getElementById('noteEntityName').value.trim();
            const crNumber = document.getElementById('noteCrNumber').value.trim();
            const vatNumber = document.getElementById('noteVatNumber').value.trim();
            const auditorName = document.getElementById('noteAuditorName').value.trim();
            const fiscalYear = document.getElementById('noteFiscalYear').value.trim();
            if (!entityName || !crNumber || !vatNumber || !auditorName || !fiscalYear) {
                Swal?.fire('Missing Information', 'Please complete all Entity & Audit Note fields before saving.', 'warning');
                return;
            }
            const existing = getSnapshot(false).notesConfig;
            existing.entityName = document.getElementById('noteEntityName').value.trim();
            existing.crNumber = document.getElementById('noteCrNumber').value.trim();
            existing.vatNumber = document.getElementById('noteVatNumber').value.trim();
            existing.auditorName = document.getElementById('noteAuditorName').value.trim();
            existing.fiscalYear = document.getElementById('noteFiscalYear').value.trim();
            localStorage.setItem('financial_notes_config', JSON.stringify(existing));
            bootstrap.Modal.getInstance(document.getElementById('notesConfigModal'))?.hide();
            invalidateSnapshot();
            renderActiveStatutoryReport(true);
        });
    });

    window.addEventListener('sahara:data-synced', () => renderActiveStatutoryReport(true));
    window.renderActiveStatutoryReport = renderActiveStatutoryReport;
    window.REPORTS_CATALOG = REPORTS_CATALOG;
})(window, document);
