/**
 * Sahara Motors ERP - Bank Accounts & Cash Treasury Controller
 * Unified cashflow aggregator across Sales, Expenses, Consignor Settlements,
 * Payroll, Petty Cash Till, and Inter-Account Treasury Transfers.
 */
(function (window, document) {
    'use strict';

    const STORAGE_CONFIG_KEY = 'bank_accounts_config';
    const STORAGE_TREASURY_KEY = 'bank_treasury_data';

    const TREASURY_ACCOUNTS = [
        {
            id: 'SHOWROOM_TILL',
            name: 'Showroom Cash & Petty Till',
            shortName: 'Cash Till',
            accountNo: 'Imprest Safe & Drawer',
            defaultOpening: 500.000,
            icon: 'fas fa-cash-register',
            bgGradient: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
            iconBg: '#a7f3d0',
            accentColor: '#059669'
        },
        {
            id: 'AUB_MAIN',
            name: 'Ahli United Bank (AUB)',
            shortName: 'AUB - 441029',
            accountNo: 'A/C 441029',
            defaultOpening: 25000.000,
            icon: 'fas fa-university',
            bgGradient: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
            iconBg: '#bfdbfe',
            accentColor: '#1d4ed8'
        },
        {
            id: 'NBB_MAIN',
            name: 'National Bank of Bahrain (NBB)',
            shortName: 'NBB - 1002345',
            accountNo: 'A/C 1002345',
            defaultOpening: 18500.000,
            icon: 'fas fa-landmark',
            bgGradient: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
            iconBg: '#bae6fd',
            accentColor: '#0369a1'
        },
        {
            id: 'BBK_MAIN',
            name: 'Bank of Bahrain & Kuwait (BBK)',
            shortName: 'BBK - 991204',
            accountNo: 'A/C 991204',
            defaultOpening: 12000.000,
            icon: 'fas fa-building',
            bgGradient: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
            iconBg: '#ddd6fe',
            accentColor: '#6d28d9'
        },
        {
            id: 'BENEFIT_CORP',
            name: 'BenefitPay Corporate',
            shortName: 'BenefitPay - 39112233',
            accountNo: 'ID #39112233',
            defaultOpening: 4500.000,
            icon: 'fas fa-mobile-alt',
            bgGradient: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
            iconBg: '#fde68a',
            accentColor: '#b45309'
        }
    ];

    const ACCOUNT_MAP = {};
    TREASURY_ACCOUNTS.forEach(a => { ACCOUNT_MAP[a.id] = a; });

    let allLedgerEntries = [];
    let filteredEntries = [];
    let currentPage = 1;
    let pageSize = 10;

    function formatBhd(val) {
        const num = parseFloat(val) || 0;
        return num.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    }

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function safeReadArray(key) {
        try {
            const raw = localStorage.getItem(key);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    function getAccountConfigs() {
        let saved = {};
        try {
            saved = JSON.parse(localStorage.getItem(STORAGE_CONFIG_KEY)) || {};
        } catch (e) {
            saved = {};
        }
        return TREASURY_ACCOUNTS.map(acc => ({
            ...acc,
            openingBalance: saved[acc.id] !== undefined ? (parseFloat(saved[acc.id]) || 0) : acc.defaultOpening
        }));
    }

    /**
     * Resolve a payment method and optional bank label into a canonical Treasury Account ID.
     */
    function resolveAccountId(method, bankString) {
        const b = (bankString || '').toLowerCase();
        const m = (method || '').toLowerCase();

        if (b) {
            if (b.includes('aub') || b.includes('ahli')) return 'AUB_MAIN';
            if (b.includes('nbb') || b.includes('national bank')) return 'NBB_MAIN';
            if (b.includes('bbk') || b.includes('kuwait')) return 'BBK_MAIN';
            if (b.includes('benefit')) return 'BENEFIT_CORP';
            if (b.includes('till') || b.includes('cash') || b.includes('drawer')) return 'SHOWROOM_TILL';
        }

        if (m.includes('cash') || m.includes('petty')) return 'SHOWROOM_TILL';
        if (m.includes('benefit')) return 'BENEFIT_CORP';
        if (m.includes('cheque') || m.includes('check')) return 'BBK_MAIN';
        if (m.includes('card')) return 'AUB_MAIN';
        return 'NBB_MAIN';
    }

    /**
     * Normalize date string to YYYY-MM-DD when possible for clean chronological sorting.
     */
    function normalizeDate(dt) {
        if (!dt) return new Date().toISOString().slice(0, 10);
        const s = String(dt).trim();
        if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
        const parsed = new Date(s);
        return isNaN(parsed.getTime()) ? new Date().toISOString().slice(0, 10) : parsed.toISOString().slice(0, 10);
    }

    /**
     * Recalculate running_balance sequentially across petty_cash_data (newest at index 0).
     */
    function recalculatePettyCashRunningBalances(pettyList) {
        if (!Array.isArray(pettyList) || pettyList.length === 0) return [];
        const chronological = pettyList.slice().reverse();
        let balance = 0;
        chronological.forEach(item => {
            const inAmt = parseFloat(item.cash_in) || (item.type === 'in' ? (parseFloat(item.amount) || 0) : 0);
            const outAmt = parseFloat(item.cash_out) || (item.type === 'out' ? (parseFloat(item.amount) || 0) : 0);
            balance += (inAmt - outAmt);
            item.running_balance = balance;
        });
        return chronological.reverse();
    }

    /**
     * Aggregate deduplicated inflows, outflows, and transfers from every ERP module.
     */
    function buildUnifiedTreasuryEntries() {
        const entries = [];
        const sales = safeReadArray('sale_data');
        const expenses = safeReadArray('expense_data');
        const settlements = safeReadArray('owner_settlement_data');
        const salaries = safeReadArray('salary_data');
        const pettyCash = safeReadArray('petty_cash_data');
        const treasuryManual = safeReadArray(STORAGE_TREASURY_KEY);

        // 1-to-1 petty cash matching pool to prevent double-counting OR under-counting across Expenses & Settlements
        const pettyMatchPool = pettyCash.map(p => ({
            purpose: (p.purpose || '').toLowerCase(),
            out: parseFloat(p.cash_out) || (p.type === 'out' ? (parseFloat(p.amount) || 0) : 0),
            used: false
        }));
        function claimPettyMatch(keywordLower, amt) {
            const match = pettyMatchPool.find(p => !p.used && p.purpose.includes(keywordLower) && Math.abs(p.out - amt) < 0.002);
            if (match) {
                match.used = true;
                return true;
            }
            return false;
        }
        const pettyEntryIds = new Set(pettyCash.map(p => p.entry_id).filter(Boolean));
        const linkedPettyIdsFromTransfers = new Set(
            treasuryManual.map(t => t.linked_pc_id).filter(Boolean)
        );

        // 1. Vehicle Sales Receipts (Inflows - exclude cancelled sales and respect 0 advance_received)
        const cancelledSaleIds = new Set(
            sales
                .filter(s => ['cancelled'].includes(String(s.status || '').toLowerCase()) || ['cancelled'].includes(String(s.payment_status || '').toLowerCase()))
                .map(s => String(s.sale_id || ''))
                .filter(Boolean)
        );
        sales.forEach(sale => {
            if ((sale.status || '').toLowerCase() === 'cancelled' || (sale.sale_status || '').toLowerCase() === 'cancelled' || (sale.payment_status || '').toLowerCase() === 'cancelled') return;
            const vehicleTitle = sale.vehicle_details || sale.vehicle_stock_no || 'Vehicle Sale';
            const buyer = sale.customer_name || 'Customer';
            const inv = sale.invoice_number || sale.sale_id || '-';

            if (Array.isArray(sale.payment_history) && sale.payment_history.length > 0) {
                sale.payment_history.forEach((pay, idx) => {
                    const amt = parseFloat(pay.amount) || 0;
                    if (amt <= 0) return;
                    const mode = pay.payment_mode || sale.payment_mode || sale.payment_type || 'BenefitPay';
                    entries.push({
                        id: pay.receipt_no || `${inv}-${idx + 1}`,
                        date: normalizeDate(pay.date || sale.sale_date),
                        accountId: resolveAccountId(mode, pay.bank),
                        sourceModule: 'Vehicle Sales',
                        flowType: 'in',
                        party: buyer,
                        particulars: `${pay.type || 'Sale Receipt'}: ${vehicleTitle} (${inv})`,
                        mode: mode,
                        reference: pay.reference || inv,
                        inflow: amt,
                        outflow: 0,
                        canDelete: false,
                        rawRecord: { module: 'Vehicle Sales', saleId: sale.sale_id, invoice: inv, payment: pay }
                    });
                });
            } else {
                const hasAdv = sale.advance_received !== undefined && sale.advance_received !== null && sale.advance_received !== '';
                const amt = hasAdv ? (parseFloat(sale.advance_received) || 0) : (parseFloat(sale.total_amount) || 0);
                if (amt > 0) {
                    const mode = sale.payment_mode || sale.payment_type || 'BenefitPay';
                    entries.push({
                        id: inv,
                        date: normalizeDate(sale.sale_date),
                        accountId: resolveAccountId(mode, ''),
                        sourceModule: 'Vehicle Sales',
                        flowType: 'in',
                        party: buyer,
                        particulars: `Vehicle Sale Receipt: ${vehicleTitle} (${inv})`,
                        mode: mode,
                        reference: inv,
                        inflow: amt,
                        outflow: 0,
                        canDelete: false,
                        rawRecord: { module: 'Vehicle Sales', saleId: sale.sale_id, invoice: inv }
                    });
                }
            }
        });

        // 2. Expense Disbursements (Outflows - excluding EXP-SAL-* read directly from salary_data)
        expenses.forEach(exp => {
            if (!exp || !exp.expense_id || String(exp.expense_id).startsWith('EXP-SAL-')) return;
            const expIdLower = String(exp.expense_id).toLowerCase();
            const payee = exp.payee_name || exp.vendor || 'Vendor';
            const category = exp.category || exp.type_label || 'Expense';

            if (Array.isArray(exp.payments) && exp.payments.length > 0) {
                exp.payments.forEach((pay, idx) => {
                    const amt = parseFloat(pay.amount) || 0;
                    if (amt <= 0) return;
                    const accId = resolveAccountId(pay.method, pay.bank);

                    // Skip if this Petty Cash Till payout was already logged inside petty_cash_data
                    if (accId === 'SHOWROOM_TILL' && claimPettyMatch(expIdLower, amt)) {
                        return;
                    }

                    entries.push({
                        id: `${exp.expense_id}-${pay.payment_id || idx + 1}`,
                        date: normalizeDate(pay.date || exp.date),
                        accountId: accId,
                        sourceModule: 'Expenses',
                        flowType: 'out',
                        party: payee,
                        particulars: `${category}${exp.vehicle_title ? ' — ' + exp.vehicle_title : ''}`,
                        mode: pay.method || 'Bank Transfer',
                        reference: pay.reference || exp.invoice_ref || exp.expense_id,
                        inflow: 0,
                        outflow: amt,
                        canDelete: false,
                        rawRecord: { module: 'Expenses', expenseId: exp.expense_id, payment: pay, expense: exp }
                    });
                });
            } else {
                const hasPaidField = exp.paid_amount !== undefined && exp.paid_amount !== null && exp.paid_amount !== '';
                const paid = hasPaidField ? (parseFloat(exp.paid_amount) || 0) : (parseFloat(exp.amount) || 0);
                if (paid > 0) {
                    const accId = resolveAccountId(exp.payment_method, exp.bank_account);
                    if (accId === 'SHOWROOM_TILL' && claimPettyMatch(expIdLower, paid)) {
                        return;
                    }
                    entries.push({
                        id: exp.expense_id,
                        date: normalizeDate(exp.date || exp.expense_date),
                        accountId: accId,
                        sourceModule: 'Expenses',
                        flowType: 'out',
                        party: payee,
                        particulars: category,
                        mode: exp.payment_method || 'Bank Transfer',
                        reference: exp.invoice_ref || exp.reference_no || exp.expense_id,
                        inflow: 0,
                        outflow: paid,
                        canDelete: false,
                        rawRecord: { module: 'Expenses', expenseId: exp.expense_id, expense: exp }
                    });
                }
            }
        });

        // 3. Consignor Owner Settlement Payouts (Outflows - exclude cancelled sales)
        settlements.forEach(stl => {
            if (!stl) return;
            if (String(stl.sale_status || '').toLowerCase() === 'cancelled') return;
            if (stl.sale_id && cancelledSaleIds.has(String(stl.sale_id))) return;
            const owner = stl.owner_name || 'Vehicle Consignor';
            const veh = stl.vehicle_details || stl.vehicle_stock_no || '';

            if (Array.isArray(stl.payments) && stl.payments.length > 0) {
                stl.payments.forEach((pay, idx) => {
                    const amt = parseFloat(pay.amount) || 0;
                    if (amt <= 0) return;
                    const accId = resolveAccountId(pay.method, pay.bank);
                    // Avoid double-count if cash payout already lives in petty_cash_data
                    if (accId === 'SHOWROOM_TILL' && claimPettyMatch(owner.toLowerCase(), amt)) {
                        return;
                    }
                    entries.push({
                        id: pay.payment_id || `${stl.settlement_id}-${idx + 1}`,
                        date: normalizeDate(pay.date || stl.sale_date),
                        accountId: accId,
                        sourceModule: 'Consignor Settlements',
                        flowType: 'out',
                        party: owner,
                        particulars: `Owner Reserve Payout: ${veh}`,
                        mode: pay.method || 'Bank Transfer',
                        reference: pay.reference || stl.settlement_id,
                        inflow: 0,
                        outflow: amt,
                        canDelete: false,
                        rawRecord: { module: 'Consignor Settlements', settlement: stl, payment: pay }
                    });
                });
            } else {
                const paidAmt = parseFloat(stl.paid_amount || stl.amount_paid) || 0;
                if (paidAmt > 0) {
                    const hasCashPc = claimPettyMatch(owner.toLowerCase(), paidAmt);
                    if (!hasCashPc) {
                        entries.push({
                            id: stl.settlement_id,
                            date: normalizeDate(stl.settlement_date !== '-' ? stl.settlement_date : stl.sale_date),
                            accountId: 'AUB_MAIN',
                            sourceModule: 'Consignor Settlements',
                            flowType: 'out',
                            party: owner,
                            particulars: `Owner Reserve Payout: ${veh}`,
                            mode: 'Bank Transfer',
                            reference: stl.settlement_id,
                            inflow: 0,
                            outflow: paidAmt,
                            canDelete: false,
                            rawRecord: { module: 'Consignor Settlements', settlement: stl }
                        });
                    }
                }
            }
        });

        // 4. Staff Payroll Disbursements (Outflows)
        salaries.forEach(sal => {
            if (!sal || !sal.is_paid) return;
            const amt = parseFloat(sal.net_salary) || 0;
            if (amt <= 0) return;
            const method = sal.payment_method || 'Bank Transfer (IBAN)';
            const accId = resolveAccountId(method, sal.bank_account);

            if (accId === 'SHOWROOM_TILL' && pettyEntryIds.has('PC-SAL-' + sal.salary_id)) {
                return;
            }

            entries.push({
                id: sal.reference_no || sal.salary_id,
                date: normalizeDate(sal.payment_date || `${sal.year}-${String(sal.month || 1).padStart(2, '0')}-28`),
                accountId: accId,
                sourceModule: 'Staff Payroll',
                flowType: 'out',
                party: sal.staff_name || sal.staff_id || 'Staff',
                particulars: `Monthly Salary (${sal.month}/${sal.year}) — ${sal.role || 'Staff'}`,
                mode: method,
                reference: sal.reference_no || sal.salary_id,
                inflow: 0,
                outflow: amt,
                canDelete: false,
                rawRecord: { module: 'Staff Payroll', salary: sal }
            });
        });

        // 5. Petty Cash Till Ledger (Imprest & Till Movements)
        pettyCash.forEach(pc => {
            if (!pc) return;
            // Skip petty cash entries created automatically by a treasury transfer in bank_treasury_data
            if (pc.entry_id && linkedPettyIdsFromTransfers.has(pc.entry_id)) {
                return;
            }
            const inAmt = parseFloat(pc.cash_in) || (pc.type === 'in' ? (parseFloat(pc.amount) || 0) : 0);
            const outAmt = parseFloat(pc.cash_out) || (pc.type === 'out' ? (parseFloat(pc.amount) || 0) : 0);
            if (inAmt <= 0 && outAmt <= 0) return;

            const person = (inAmt > 0 ? pc.received_from : pc.spent_to) || pc.person || pc.person_name || 'Showroom Till';
            entries.push({
                id: pc.entry_id || ('PC-' + Math.random().toString(36).slice(2, 7)),
                date: normalizeDate(pc.date || pc.entry_date),
                accountId: 'SHOWROOM_TILL',
                sourceModule: 'Petty Cash Till',
                flowType: inAmt > 0 ? 'in' : 'out',
                party: person === '-' ? 'Showroom Cashier' : person,
                particulars: pc.purpose || 'Petty Cash Entry',
                mode: 'Petty Cash Till',
                reference: pc.entry_id || '-',
                inflow: inAmt,
                outflow: outAmt,
                canDelete: false,
                rawRecord: { module: 'Petty Cash Till', petty: pc }
            });
        });

        // 6. Direct Treasury Transfers & Adjustments (from bank_treasury_data)
        treasuryManual.forEach(tr => {
            if (!tr) return;
            const amt = parseFloat(tr.amount) || 0;
            if (amt <= 0) return;

            if (tr.kind === 'transfer') {
                const fromAcc = ACCOUNT_MAP[tr.from_account] ? ACCOUNT_MAP[tr.from_account].shortName : tr.from_account;
                const toAcc = ACCOUNT_MAP[tr.to_account] ? ACCOUNT_MAP[tr.to_account].shortName : tr.to_account;

                // Outflow from source account
                entries.push({
                    id: tr.id + '-OUT',
                    treasuryId: tr.id,
                    date: normalizeDate(tr.date),
                    accountId: tr.from_account,
                    sourceModule: 'Treasury Transfer',
                    flowType: 'transfer',
                    party: `To: ${toAcc}`,
                    particulars: tr.notes || `Inter-Account Transfer (${fromAcc} → ${toAcc})`,
                    mode: 'Internal Transfer',
                    reference: tr.reference || tr.id,
                    inflow: 0,
                    outflow: amt,
                    canDelete: true,
                    rawRecord: { module: 'Treasury Transfer', transfer: tr }
                });

                // Inflow to destination account
                entries.push({
                    id: tr.id + '-IN',
                    treasuryId: tr.id,
                    date: normalizeDate(tr.date),
                    accountId: tr.to_account,
                    sourceModule: 'Treasury Transfer',
                    flowType: 'transfer',
                    party: `From: ${fromAcc}`,
                    particulars: tr.notes || `Inter-Account Deposit (${fromAcc} → ${toAcc})`,
                    mode: 'Internal Transfer',
                    reference: tr.reference || tr.id,
                    inflow: amt,
                    outflow: 0,
                    canDelete: true,
                    rawRecord: { module: 'Treasury Transfer', transfer: tr }
                });
            } else {
                const isIn = tr.flow === 'in';
                entries.push({
                    id: tr.id,
                    treasuryId: tr.id,
                    date: normalizeDate(tr.date),
                    accountId: tr.account_id,
                    sourceModule: 'Treasury Adjustment',
                    flowType: isIn ? 'in' : 'out',
                    party: tr.party || 'Management / Bank',
                    particulars: tr.notes || (isIn ? 'Direct Deposit / Capital' : 'Bank Charge / Adjustment'),
                    mode: tr.method || 'Treasury Direct',
                    reference: tr.reference || tr.id,
                    inflow: isIn ? amt : 0,
                    outflow: !isIn ? amt : 0,
                    canDelete: true,
                    rawRecord: { module: 'Treasury Adjustment', entry: tr }
                });
            }
        });

        // Sort newest date first
        entries.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        return entries;
    }

    function renderBankCashDashboard() {
        allLedgerEntries = buildUnifiedTreasuryEntries();
        const configs = getAccountConfigs();

        // Compute per-account totals
        const stats = {};
        configs.forEach(acc => {
            stats[acc.id] = {
                ...acc,
                totalIn: 0,
                totalOut: 0,
                currentBalance: acc.openingBalance,
                txCount: 0
            };
        });

        const todayStr = new Date().toISOString().slice(0, 10);
        let todayIn = 0;
        let todayOut = 0;

        allLedgerEntries.forEach(item => {
            if (!stats[item.accountId]) return;
            stats[item.accountId].totalIn += item.inflow;
            stats[item.accountId].totalOut += item.outflow;
            stats[item.accountId].currentBalance += (item.inflow - item.outflow);
            stats[item.accountId].txCount++;

            if (item.date === todayStr && item.flowType !== 'transfer') {
                todayIn += item.inflow;
                todayOut += item.outflow;
            }
        });

        // Update Top 4 KPI Cards
        const cashTillBal = stats['SHOWROOM_TILL'] ? stats['SHOWROOM_TILL'].currentBalance : 0;
        let bankTotalBal = 0;
        Object.values(stats).forEach(s => {
            if (s.id !== 'SHOWROOM_TILL') bankTotalBal += s.currentBalance;
        });
        const totalLiquid = cashTillBal + bankTotalBal;
        const todayNet = todayIn - todayOut;

        const elTotal = document.getElementById('kpiTotalTreasury');
        const elCash = document.getElementById('kpiCashTill');
        const elBank = document.getElementById('kpiTotalBanks');
        const elNet = document.getElementById('kpiTodayNet');

        if (elTotal) elTotal.textContent = 'BHD ' + formatBhd(totalLiquid);
        if (elCash) elCash.textContent = 'BHD ' + formatBhd(cashTillBal);
        if (elBank) elBank.textContent = 'BHD ' + formatBhd(bankTotalBal);
        if (elNet) {
            elNet.textContent = (todayNet >= 0 ? '+BHD ' : '-BHD ') + formatBhd(Math.abs(todayNet));
            elNet.className = 'fw-bold font-monospace ' + (todayNet >= 0 ? 'text-success' : 'text-danger');
        }

        // Render 5 Interactive Account Cards + Overdraft Alert Banner
        const accountsRow = document.getElementById('treasuryAccountsRow');
        const activeFilter = document.getElementById('treasuryAccountFilter')?.value || 'all';
        if (accountsRow) {
            const negativeAccounts = Object.values(stats).filter(a => a.currentBalance < -0.001);
            const alertBannerHtml = negativeAccounts.length > 0
                ? `<div class="col-12">
                    <div class="alert alert-danger d-flex align-items-center justify-content-between gap-2 mb-1 shadow-sm" role="alert" style="border-left: 4px solid #dc2626;">
                        <div>
                            <i class="fas fa-exclamation-triangle me-2"></i>
                            <strong>Negative Balance / Overdraft Warning:</strong>
                            ${negativeAccounts.map(a => `${escapeHtml(a.shortName)} (<strong>-BHD ${formatBhd(Math.abs(a.currentBalance))}</strong>)`).join(', ')}
                        </div>
                        <small class="text-danger-emphasis fw-semibold">Verify opening balance or inter-bank transfer</small>
                    </div>
                </div>`
                : '';

            accountsRow.innerHTML = alertBannerHtml + Object.values(stats).map(acc => {
                const isSelected = activeFilter === acc.id;
                const isNegative = acc.currentBalance < -0.001;
                return `
                    <div class="col-12 col-sm-6 col-xl">
                        <div class="treasury-account-card ${isSelected ? 'selected' : ''}" onclick="filterByTreasuryAccount('${acc.id}')" title="Click to filter ledger to ${escapeHtml(acc.name)}" style="${isNegative ? 'border-color:#fca5a5; background:linear-gradient(135deg,#fff5f5 0%,#fee2e2 100%);' : ''}">
                            <div class="d-flex justify-content-between align-items-start mb-2">
                                <div class="d-flex align-items-center gap-2">
                                    <div class="d-flex align-items-center justify-content-center rounded-3" style="width: 34px; height: 34px; background-color: ${isNegative ? '#fecaca' : acc.iconBg}; color: ${isNegative ? '#dc2626' : acc.accentColor};">
                                        <i class="${acc.icon}"></i>
                                    </div>
                                    <div>
                                        <div class="fw-bold text-dark" style="font-size: 13px; line-height: 1.2;">${escapeHtml(acc.shortName)}</div>
                                        <div class="text-muted" style="font-size: 11px;">${escapeHtml(acc.accountNo)}</div>
                                    </div>
                                </div>
                                <div class="d-flex flex-column align-items-end gap-1">
                                    <span class="badge bg-light text-secondary border" style="font-size: 10.5px;">${acc.txCount} Txns</span>
                                    ${isNegative ? '<span class="badge bg-danger" style="font-size: 9.5px;">OVERDRAFT</span>' : ''}
                                </div>
                            </div>
                            <div class="fw-bold font-monospace my-1" style="font-size: 18px; color: ${isNegative ? '#dc2626' : '#0f172a'};">
                                ${isNegative ? '-BHD ' + formatBhd(Math.abs(acc.currentBalance)) : 'BHD ' + formatBhd(acc.currentBalance)}
                            </div>
                            <div class="d-flex justify-content-between text-muted" style="font-size: 11px; border-top: 1px dashed #e2e8f0; padding-top: 6px; margin-top: 6px;">
                                <span class="text-success fw-semibold">+${formatBhd(acc.totalIn)}</span>
                                <span class="text-danger fw-semibold">-${formatBhd(acc.totalOut)}</span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        const badgeEl = document.getElementById('treasuryCountBadge');
        if (badgeEl) {
            badgeEl.textContent = allLedgerEntries.length + ' Entries';
        }

        applyTreasuryFilters();
    }

    window.filterByTreasuryAccount = function (accountId) {
        const selectEl = document.getElementById('treasuryAccountFilter');
        if (!selectEl) return;
        selectEl.value = (selectEl.value === accountId) ? 'all' : accountId;
        renderBankCashDashboard();
    };

    function applyTreasuryFilters() {
        const searchTerm = (document.getElementById('treasurySearchInput')?.value || '').trim().toLowerCase();
        const accountFilter = document.getElementById('treasuryAccountFilter')?.value || 'all';
        const flowFilter = document.getElementById('treasuryFlowFilter')?.value || 'all';
        const sourceFilter = document.getElementById('treasurySourceFilter')?.value || 'all';
        const dateFrom = document.getElementById('treasuryDateFrom')?.value || '';
        const dateTo = document.getElementById('treasuryDateTo')?.value || '';

        filteredEntries = allLedgerEntries.filter(item => {
            if (accountFilter !== 'all' && item.accountId !== accountFilter) return false;
            if (flowFilter !== 'all' && item.flowType !== flowFilter) return false;
            if (sourceFilter !== 'all' && item.sourceModule !== sourceFilter) return false;

            if (dateFrom && item.date < dateFrom) return false;
            if (dateTo && item.date > dateTo) return false;

            if (searchTerm) {
                const accName = ACCOUNT_MAP[item.accountId] ? ACCOUNT_MAP[item.accountId].name : '';
                const haystack = `${item.id} ${item.date} ${accName} ${item.sourceModule} ${item.party} ${item.particulars} ${item.mode} ${item.reference}`.toLowerCase();
                if (!haystack.includes(searchTerm)) return false;
            }
            return true;
        });

        currentPage = 1;
        renderTreasuryTable();
    }

    function renderTreasuryTable() {
        const tbody = document.getElementById('treasuryTableBody');
        if (!tbody) return;

        if (filteredEntries.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" class="text-center py-5 text-muted"><i class="fas fa-university fs-3 d-block mb-2 text-secondary"></i>No bank or cash transactions found matching your filters.</td></tr>';
            updateTreasuryPagination(0, 0, 0);
            return;
        }

        const totalItems = filteredEntries.length;
        const totalPages = Math.ceil(totalItems / pageSize) || 1;
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        const startIdx = (currentPage - 1) * pageSize;
        const endIdx = Math.min(startIdx + pageSize, totalItems);
        const pageItems = filteredEntries.slice(startIdx, endIdx);

        const sourceBadgeStyles = {
            'Vehicle Sales': 'background:#ecfdf5; color:#047857; border:1px solid #a7f3d0;',
            'Expenses': 'background:#fef2f2; color:#b91c1c; border:1px solid #fecaca;',
            'Petty Cash Till': 'background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0;',
            'Consignor Settlements': 'background:#fffbeb; color:#b45309; border:1px solid #fde68a;',
            'Staff Payroll': 'background:#eef2ff; color:#4338ca; border:1px solid #c7d2fe;',
            'Treasury Transfer': 'background:#f0f9ff; color:#0369a1; border:1px solid #bae6fd;',
            'Treasury Adjustment': 'background:#f8fafc; color:#334155; border:1px solid #cbd5e1;'
        };

        tbody.innerHTML = '';
        pageItems.forEach((item, localIdx) => {
            const globalIdx = startIdx + localIdx;
            const acc = ACCOUNT_MAP[item.accountId] || { shortName: item.accountId, accentColor: '#334155' };
            const sStyle = sourceBadgeStyles[item.sourceModule] || 'background:#f1f5f9; color:#334155; border:1px solid #cbd5e1;';

            const tr = document.createElement('tr');
            tr.className = 'clickable-treasury-row';
            tr.innerHTML = `
                <td class="ps-4 fw-bold"><span class="badge bg-light text-primary border font-monospace px-2 py-1">${escapeHtml(item.id)}</span></td>
                <td class="font-monospace text-dark" style="font-size: 13px;">${escapeHtml(item.date)}</td>
                <td>
                    <span class="fw-bold" style="color: ${acc.accentColor}; font-size: 13px;">${escapeHtml(acc.shortName)}</span>
                </td>
                <td><span class="badge rounded-pill px-2.5 py-1 fw-bold" style="${sStyle} font-size: 11.5px;">${escapeHtml(item.sourceModule)}</span></td>
                <td>
                    <div class="fw-bold text-dark" style="font-size: 13.5px;">${escapeHtml(item.party)}</div>
                    <div class="text-muted text-truncate" style="max-width: 280px; font-size: 12px;" title="${escapeHtml(item.particulars)}">${escapeHtml(item.particulars)}</div>
                </td>
                <td>
                    <span class="badge bg-light text-dark border px-2 py-1">${escapeHtml(item.mode)}</span>
                    <div class="small text-muted font-monospace mt-0.5">${escapeHtml(item.reference)}</div>
                </td>
                <td class="text-end font-monospace ${item.inflow > 0 ? 'text-success fw-bold' : 'text-muted'}" style="font-size: 13.5px;">
                    ${item.inflow > 0 ? '+' + formatBhd(item.inflow) : '-'}
                </td>
                <td class="text-end font-monospace ${item.outflow > 0 ? 'text-danger fw-bold' : 'text-muted'}" style="font-size: 13.5px;">
                    ${item.outflow > 0 ? '-' + formatBhd(item.outflow) : '-'}
                </td>
                <td class="text-end pe-4 text-nowrap" onclick="event.stopPropagation();">
                    <button type="button" class="btn btn-sm btn-outline-primary me-1 shadow-sm" onclick="viewTreasuryEntry(${globalIdx})" style="padding: 4px 10px; font-size: 12.5px; border-radius: 6px;">
                        <i class="bi bi-eye me-1"></i> View
                    </button>
                    ${item.canDelete ? `
                        <button type="button" class="btn btn-sm btn-outline-danger shadow-sm" onclick="deleteTreasuryEntry('${escapeHtml(item.treasuryId)}')" style="padding: 4px 10px; font-size: 12.5px; border-radius: 6px;">
                            <i class="bi bi-trash me-1"></i> Delete
                        </button>
                    ` : ''}
                </td>
            `;

            tr.addEventListener('click', () => viewTreasuryEntry(globalIdx));
            tbody.appendChild(tr);
        });

        updateTreasuryPagination(startIdx + 1, endIdx, totalItems);
    }

    function updateTreasuryPagination(from, to, total) {
        const infoEl = document.getElementById('treasuryPaginationInfo');
        if (infoEl) infoEl.textContent = `Showing ${from} to ${to} of ${total} entries`;

        const listEl = document.getElementById('treasuryPaginationList');
        if (!listEl) return;
        listEl.innerHTML = '';

        const totalPages = Math.ceil(total / pageSize) || 1;

        const prevLi = document.createElement('li');
        prevLi.className = 'page-item' + (currentPage <= 1 ? ' disabled' : '');
        prevLi.innerHTML = '<a class="page-link" href="#">‹</a>';
        if (currentPage > 1) {
            prevLi.addEventListener('click', e => {
                e.preventDefault();
                currentPage--;
                renderTreasuryTable();
            });
        }
        listEl.appendChild(prevLi);

        const maxButtons = 5;
        let startP = Math.max(1, currentPage - Math.floor(maxButtons / 2));
        const endP = Math.min(totalPages, startP + maxButtons - 1);
        if (endP - startP + 1 < maxButtons) startP = Math.max(1, endP - maxButtons + 1);

        for (let p = startP; p <= endP; p++) {
            const pLi = document.createElement('li');
            pLi.className = 'page-item' + (p === currentPage ? ' active' : '');
            pLi.innerHTML = `<a class="page-link" href="#">${p}</a>`;
            pLi.addEventListener('click', e => {
                e.preventDefault();
                currentPage = p;
                renderTreasuryTable();
            });
            listEl.appendChild(pLi);
        }

        const nextLi = document.createElement('li');
        nextLi.className = 'page-item' + (currentPage >= totalPages ? ' disabled' : '');
        nextLi.innerHTML = '<a class="page-link" href="#">›</a>';
        if (currentPage < totalPages) {
            nextLi.addEventListener('click', e => {
                e.preventDefault();
                currentPage++;
                renderTreasuryTable();
            });
        }
        listEl.appendChild(nextLi);
    }

    // View Transaction Dossier
    window.viewTreasuryEntry = function (filteredIdx) {
        const item = filteredEntries[filteredIdx];
        if (!item) return;
        const acc = ACCOUNT_MAP[item.accountId] || { name: item.accountId };
        const isFlowIn = item.inflow > 0;
        const netText = isFlowIn ? `+BHD ${formatBhd(item.inflow)}` : `-BHD ${formatBhd(item.outflow)}`;

        if (window.SaharaERP && window.SaharaERP.showLandscapeModal) {
            window.SaharaERP.showLandscapeModal({
                title: `Treasury Entry: ${item.id}`,
                subtitle: `${item.sourceModule} &bull; Date: ${item.date} &bull; Sahara Motors Treasury`,
                badge: isFlowIn ? 'INFLOW (+)' : 'OUTFLOW (-)',
                badgeClass: isFlowIn ? 'bg-success text-white' : 'bg-danger text-white',
                sections: [
                    {
                        title: 'Account & Source Traceability',
                        fields: [
                            ['Account / Vault', acc.name],
                            ['Source Module', item.sourceModule],
                            ['Transaction Date', item.date],
                            ['Reference No.', item.reference || '-']
                        ]
                    },
                    {
                        title: 'Amount & Counterparty',
                        fields: [
                            ['Party / Counterparty', item.party],
                            ['Payment Mode', item.mode],
                            ['Net Treasury Impact', `<span class="fw-bold font-monospace ${isFlowIn ? 'text-success' : 'text-danger'}">${netText}</span>`],
                            ['Particulars', item.particulars]
                        ]
                    }
                ]
            });
        }
    };

    // Delete Manual Treasury Entry / Transfer (also cleans linked petty cash entry)
    window.deleteTreasuryEntry = function (treasuryId) {
        Swal.fire({
            title: 'Delete Treasury Record?',
            text: 'This manual treasury transfer/adjustment will be removed and account balances recalculated.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#0f172a',
            cancelButtonColor: '#dc2626',
            confirmButtonText: 'Yes, Delete',
            cancelButtonText: 'Cancel',
            customClass: { cancelButton: 'btn-cancel-red' }
        }).then(result => {
            if (!result.isConfirmed) return;
            const list = safeReadArray(STORAGE_TREASURY_KEY);
            const target = list.find(t => t.id === treasuryId);
            const remaining = list.filter(t => t.id !== treasuryId);
            localStorage.setItem(STORAGE_TREASURY_KEY, JSON.stringify(remaining));

            if (target && target.linked_pc_id) {
                const pettyList = safeReadArray('petty_cash_data').filter(p => p.entry_id !== target.linked_pc_id);
                localStorage.setItem('petty_cash_data', JSON.stringify(recalculatePettyCashRunningBalances(pettyList)));
            }

            renderBankCashDashboard();
            Swal.fire({ icon: 'success', title: 'Deleted', text: 'Treasury record removed.', timer: 1400, showConfirmButton: false });
        });
    };

    // Open Modals
    window.openTreasuryTransferModal = function (preset) {
        const form = document.getElementById('treasuryTransferForm');
        if (form) form.reset();
        const dateEl = document.getElementById('transferDate');
        if (dateEl) dateEl.value = new Date().toISOString().slice(0, 10);

        const fromEl = document.getElementById('transferFromAccount');
        const toEl = document.getElementById('transferToAccount');
        const notesEl = document.getElementById('transferNotes');

        if (preset === 'deposit_to_bank') {
            if (fromEl) fromEl.value = 'SHOWROOM_TILL';
            if (toEl) toEl.value = 'AUB_MAIN';
            if (notesEl) notesEl.value = 'Cash Sales Drawer Deposit to Bank';
        } else if (preset === 'replenish_till') {
            if (fromEl) fromEl.value = 'NBB_MAIN';
            if (toEl) toEl.value = 'SHOWROOM_TILL';
            if (notesEl) notesEl.value = 'Petty Cash Drawer Imprest Replenishment';
        }

        const modalEl = document.getElementById('treasuryTransferModal');
        if (modalEl) new bootstrap.Modal(modalEl).show();
    };

    window.openTreasuryEntryModal = function () {
        const form = document.getElementById('treasuryEntryForm');
        if (form) form.reset();
        const dateEl = document.getElementById('entryDate');
        if (dateEl) dateEl.value = new Date().toISOString().slice(0, 10);

        const modalEl = document.getElementById('treasuryEntryModal');
        if (modalEl) new bootstrap.Modal(modalEl).show();
    };

    window.openOpeningBalancesModal = function () {
        const configs = getAccountConfigs();
        const container = document.getElementById('openingBalancesFields');
        if (container) {
            container.innerHTML = configs.map(acc => `
                <div class="mb-3">
                    <label class="form-label fw-bold small text-dark">${escapeHtml(acc.name)} <span class="text-muted">(${escapeHtml(acc.accountNo)})</span></label>
                    <div class="input-group input-group-sm">
                        <span class="input-group-text bg-light fw-bold">BHD</span>
                        <input type="number" step="0.001" class="form-control font-monospace fw-bold opening-bal-input" data-account-id="${acc.id}" value="${acc.openingBalance.toFixed(3)}" required>
                    </div>
                </div>
            `).join('');
        }
        const modalEl = document.getElementById('openingBalancesModal');
        if (modalEl) new bootstrap.Modal(modalEl).show();
    };

    // Export Treasury Ledger to Excel
    window.exportTreasuryToExcel = function () {
        const list = filteredEntries.length ? filteredEntries : allLedgerEntries;
        if (!list.length) {
            Swal.fire({ icon: 'info', title: 'No Data', text: 'There are no bank or cash entries to export.' });
            return;
        }

        let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"></head><body>';
        html += '<table border="1"><thead><tr style="background:#0f172a;color:#fff;font-weight:bold;">';
        html += '<th>Ref / ID</th><th>Date</th><th>Account</th><th>Source Module</th><th>Party</th><th>Particulars</th><th>Mode</th><th>Reference</th><th>Inflow (BHD)</th><th>Outflow (BHD)</th>';
        html += '</tr></thead><tbody>';

        list.forEach(item => {
            const acc = ACCOUNT_MAP[item.accountId] || { name: item.accountId };
            html += '<tr>';
            html += `<td>${escapeHtml(item.id)}</td>`;
            html += `<td>${escapeHtml(item.date)}</td>`;
            html += `<td>${escapeHtml(acc.name)}</td>`;
            html += `<td>${escapeHtml(item.sourceModule)}</td>`;
            html += `<td>${escapeHtml(item.party)}</td>`;
            html += `<td>${escapeHtml(item.particulars)}</td>`;
            html += `<td>${escapeHtml(item.mode)}</td>`;
            html += `<td>${escapeHtml(item.reference)}</td>`;
            html += `<td>${item.inflow > 0 ? item.inflow.toFixed(3) : '0.000'}</td>`;
            html += `<td>${item.outflow > 0 ? item.outflow.toFixed(3) : '0.000'}</td>`;
            html += '</tr>';
        });

        html += '</tbody></table></body></html>';
        const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Sahara_Bank_Cash_Treasury_${new Date().toISOString().slice(0, 10)}.xls`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    document.addEventListener('DOMContentLoaded', function () {
        renderBankCashDashboard();

        const searchEl = document.getElementById('treasurySearchInput');
        const accEl = document.getElementById('treasuryAccountFilter');
        const flowEl = document.getElementById('treasuryFlowFilter');
        const srcEl = document.getElementById('treasurySourceFilter');
        const fromEl = document.getElementById('treasuryDateFrom');
        const toEl = document.getElementById('treasuryDateTo');
        const resetDateBtn = document.getElementById('treasuryDateReset');
        const sizeEl = document.getElementById('treasuryPageSize');

        if (searchEl) searchEl.addEventListener('input', applyTreasuryFilters);
        if (accEl) accEl.addEventListener('change', renderBankCashDashboard);
        if (flowEl) flowEl.addEventListener('change', applyTreasuryFilters);
        if (srcEl) srcEl.addEventListener('change', applyTreasuryFilters);
        if (fromEl) fromEl.addEventListener('change', applyTreasuryFilters);
        if (toEl) toEl.addEventListener('change', applyTreasuryFilters);
        if (resetDateBtn) {
            resetDateBtn.addEventListener('click', () => {
                if (fromEl) fromEl.value = '';
                if (toEl) toEl.value = '';
                applyTreasuryFilters();
            });
        }
        if (sizeEl) {
            sizeEl.addEventListener('change', function () {
                pageSize = parseInt(this.value, 10) || 10;
                currentPage = 1;
                renderTreasuryTable();
            });
        }

        // Submit Inter-Account Deposit / Transfer Form
        const transferForm = document.getElementById('treasuryTransferForm');
        if (transferForm) {
            transferForm.addEventListener('submit', function (e) {
                e.preventDefault();
                const fromAcc = document.getElementById('transferFromAccount').value;
                const toAcc = document.getElementById('transferToAccount').value;
                const amount = parseFloat(document.getElementById('transferAmount').value) || 0;
                const date = document.getElementById('transferDate').value || new Date().toISOString().slice(0, 10);
                const ref = document.getElementById('transferRef').value.trim();
                const notes = document.getElementById('transferNotes').value.trim();

                if (fromAcc === toAcc) {
                    Swal.fire('Invalid Accounts', 'Source and destination accounts cannot be the same.', 'warning');
                    return;
                }
                if (amount <= 0) {
                    Swal.fire('Invalid Amount', 'Please enter a valid BHD amount greater than 0.', 'warning');
                    return;
                }
                if (!fromAcc || !toAcc || !date) {
                    Swal.fire('Missing Information', 'Please select Source Account, Destination Account, and Date.', 'warning');
                    return;
                }

                const trId = 'TR-' + Date.now().toString().slice(-6);
                let linkedPcId = null;

                // Synchronize Showroom Cash Till with Accounting Dashboard Petty Cash Register
                if (fromAcc === 'SHOWROOM_TILL' || toAcc === 'SHOWROOM_TILL') {
                    const pettyList = safeReadArray('petty_cash_data');
                    linkedPcId = 'PC-TR-' + Date.now().toString().slice(-6);
                    const isOut = fromAcc === 'SHOWROOM_TILL';
                    const otherName = ACCOUNT_MAP[isOut ? toAcc : fromAcc]?.shortName || 'Bank';
                    pettyList.unshift({
                        entry_id: linkedPcId,
                        date: date,
                        type: isOut ? 'out' : 'in',
                        amount: amount,
                        cash_in: isOut ? 0 : amount,
                        cash_out: isOut ? amount : 0,
                        purpose: notes || (isOut ? `Cash Deposit to ${otherName}` : `Till Replenishment from ${otherName}`),
                        received_from: isOut ? '-' : otherName,
                        spent_to: isOut ? otherName : '-',
                        running_balance: 0
                    });
                    localStorage.setItem('petty_cash_data', JSON.stringify(recalculatePettyCashRunningBalances(pettyList)));
                }

                const list = safeReadArray(STORAGE_TREASURY_KEY);
                list.unshift({
                    id: trId,
                    kind: 'transfer',
                    date: date,
                    from_account: fromAcc,
                    to_account: toAcc,
                    amount: amount,
                    reference: ref || trId,
                    notes: notes,
                    linked_pc_id: linkedPcId,
                    created_at: new Date().toISOString()
                });
                localStorage.setItem(STORAGE_TREASURY_KEY, JSON.stringify(list));

                const modalEl = document.getElementById('treasuryTransferModal');
                const modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();

                renderBankCashDashboard();
                Swal.fire({ icon: 'success', title: 'Transfer Recorded', text: `Moved BHD ${formatBhd(amount)} successfully.`, timer: 1800, showConfirmButton: false });
            });
        }

        // Submit Direct Treasury Entry / Adjustment Form
        const entryForm = document.getElementById('treasuryEntryForm');
        if (entryForm) {
            entryForm.addEventListener('submit', function (e) {
                e.preventDefault();
                const accId = document.getElementById('entryAccount').value;
                const flow = document.getElementById('entryFlow').value;
                const amount = parseFloat(document.getElementById('entryAmount').value) || 0;
                const date = document.getElementById('entryDate').value || new Date().toISOString().slice(0, 10);
                const party = document.getElementById('entryParty').value.trim();
                const ref = document.getElementById('entryRef').value.trim();
                const notes = document.getElementById('entryNotes').value.trim();

                if (amount <= 0) {
                    Swal.fire('Invalid Amount', 'Please enter a valid BHD amount greater than 0.', 'warning');
                    return;
                }
                if (!accId || !flow || !date || !party || !notes) {
                    Swal.fire('Missing Information', 'Please fill Account, Flow, Date, Counterparty, and Notes.', 'warning');
                    return;
                }

                const entryId = 'BT-' + Date.now().toString().slice(-6);
                let linkedPcId = null;

                if (accId === 'SHOWROOM_TILL') {
                    const pettyList = safeReadArray('petty_cash_data');
                    linkedPcId = 'PC-BT-' + Date.now().toString().slice(-6);
                    const isIn = flow === 'in';
                    pettyList.unshift({
                        entry_id: linkedPcId,
                        date: date,
                        type: flow,
                        amount: amount,
                        cash_in: isIn ? amount : 0,
                        cash_out: !isIn ? amount : 0,
                        purpose: notes || (isIn ? 'Direct Cash Inflow' : 'Direct Cash Outflow'),
                        received_from: isIn ? (party || 'Cash Deposit') : '-',
                        spent_to: !isIn ? (party || 'Cash Disbursement') : '-',
                        running_balance: 0
                    });
                    localStorage.setItem('petty_cash_data', JSON.stringify(recalculatePettyCashRunningBalances(pettyList)));
                }

                const list = safeReadArray(STORAGE_TREASURY_KEY);
                list.unshift({
                    id: entryId,
                    kind: 'adjustment',
                    account_id: accId,
                    flow: flow,
                    amount: amount,
                    date: date,
                    party: party || 'Management',
                    method: accId === 'SHOWROOM_TILL' ? 'Petty Cash Till' : 'Bank Entry',
                    reference: ref || entryId,
                    notes: notes,
                    linked_pc_id: linkedPcId,
                    created_at: new Date().toISOString()
                });
                localStorage.setItem(STORAGE_TREASURY_KEY, JSON.stringify(list));

                const modalEl = document.getElementById('treasuryEntryModal');
                const modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();

                renderBankCashDashboard();
                Swal.fire({ icon: 'success', title: 'Entry Saved', text: `Treasury ${flow === 'in' ? 'inflow' : 'outflow'} of BHD ${formatBhd(amount)} posted.`, timer: 1800, showConfirmButton: false });
            });
        }

        // Submit Opening Balances Config
        const openBalForm = document.getElementById('openingBalancesForm');
        if (openBalForm) {
            openBalForm.addEventListener('submit', function (e) {
                e.preventDefault();
                const saved = {};
                document.querySelectorAll('.opening-bal-input').forEach(inp => {
                    const id = inp.getAttribute('data-account-id');
                    if (id) saved[id] = parseFloat(inp.value) || 0;
                });
                localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(saved));

                const modalEl = document.getElementById('openingBalancesModal');
                const modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();

                renderBankCashDashboard();
                Swal.fire({ icon: 'success', title: 'Balances Updated', text: 'Opening account balances saved.', timer: 1600, showConfirmButton: false });
            });
        }
    });

    window.renderBankCashDashboard = renderBankCashDashboard;
    window.buildUnifiedTreasuryEntries = buildUnifiedTreasuryEntries;
})(window, document);
