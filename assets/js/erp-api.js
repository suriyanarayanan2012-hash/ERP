/**
 * Sahara Motors ERP - Laravel 12 Backend API Client Adapter
 * Seamlessly interfaces the Bootstrap 5 / Volt frontend with the Laravel REST API.
 * All frontend views pull live data dynamically from the Laravel backend.
 */
(function (window) {
    'use strict';

    // Immediate purge of all legacy dummy/mock cache so frontend strictly reflects MySQL database
    const PURGE_KEY = 'sahara_db_clean_2026_v15';
    if (localStorage.getItem('sahara_clean_version') !== PURGE_KEY) {
        const legacyKeys = [
            'customer_data',
            'vehicle_data',
            'sale_data',
            'staff_data',
            'salesperson_data',
            'salary_data',
            'lead_data',
            'our_account_data',
            'gov_vat_data',
            'owner_settlement_data',
            'petty_cash_data',
            'insurance_data',
            'report_data',
            'advertisement_data',
            'ad_data',
            'ad_data_version',
            'transaction_data',
            'expense_data',
            'business_expense_data',
            'notification_data'
        ];
        legacyKeys.forEach(k => localStorage.setItem(k, JSON.stringify([])));
        localStorage.setItem('sahara_clean_version', PURGE_KEY);
        console.log('[ErpApi] Hardcoded frontend dummy data purged. Ready for MySQL live sync.');
    }

    const loc = window.location || {};
    const host = (loc.hostname && loc.hostname !== 'localhost') ? loc.hostname : '127.0.0.1';
    const isDevServer = !loc.protocol || loc.protocol === 'file:' || /^(55\d\d|3000|8080)$/.test(loc.port || '');
    const defaultApiUrl = isDevServer
        ? `http://${host}:8000/api`
        : `${loc.origin}/api`;
    const API_BASE_URL = window.ERP_API_BASE_URL || localStorage.getItem('erp_api_base_url') || defaultApiUrl;
    let isConnected = false;
    let offlineRecoveryTimer = null;

    async function request(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;
        const method = String(options.method || 'GET').toUpperCase();
        const isWrite = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';

        if (isWrite && typeof navigator !== 'undefined' && navigator.onLine === false) {
            isConnected = false;
            try { window.dispatchEvent(new CustomEvent('sahara:network-state', { detail: { online: false, reason: 'write-blocked' } })); } catch (e) {}
            const offlineErr = new Error('No internet connection. Please connect to the internet to save changes.');
            offlineErr.isOffline = true;
            throw offlineErr;
        }

        const token = localStorage.getItem('sahara_auth_token') || localStorage.getItem('auth_token') || '';
        const headers = {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            ...(options.headers || {})
        };

        const config = {
            ...options,
            headers
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json().catch(() => null);

            if (!response.ok) {
                const message = (data && data.message) ? data.message : `HTTP ${response.status}: ${response.statusText}`;
                const error = new Error(message);
                error.status = response.status;
                error.data = data;
                throw error;
            }

            return data;
        } catch (err) {
            if (!err.status && typeof navigator !== 'undefined' && navigator.onLine === false) {
                isConnected = false;
                try { window.dispatchEvent(new CustomEvent('sahara:network-state', { detail: { online: false, reason: isWrite ? 'write-blocked' : 'network-error' } })); } catch (e) {}
            }
            console.warn(`[ErpApi] Network request failed for ${url}:`, err.message);
            throw err;
        }
    }

    const ErpApi = {
        baseUrl: API_BASE_URL,

        async checkHealth() {
            if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                isConnected = false;
                try { window.dispatchEvent(new CustomEvent('sahara:network-state', { detail: { online: false, reason: 'browser-offline' } })); } catch (e) {}
                return false;
            }
            try {
                const res = await request('/health', { method: 'GET' });
                isConnected = (res && res.status === 'ok');
                if (isConnected && offlineRecoveryTimer) {
                    clearInterval(offlineRecoveryTimer);
                    offlineRecoveryTimer = null;
                }
                try { window.dispatchEvent(new CustomEvent('sahara:network-state', { detail: { online: isConnected, reason: isConnected ? 'health-ok' : 'health-fail' } })); } catch (e) {}
                return isConnected;
            } catch (e) {
                isConnected = false;
                try { window.dispatchEvent(new CustomEvent('sahara:network-state', { detail: { online: false, reason: 'health-unreachable' } })); } catch (err) {}
                return false;
            }
        },

        isOnline() {
            return isConnected;
        },

        // 1. Vehicle Inventory
        vehicles: {
            async list(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/vehicles${qs ? '?' + qs : ''}`);
            },
            async nextId(date = '') {
                return request(`/vehicles/next-id${date ? '?date=' + encodeURIComponent(date) : ''}`);
            },
            async get(id) {
                return request(`/vehicles/${id}`);
            },
            async create(data) {
                const res = await request('/vehicles', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('vehicles');
                return res;
            },
            async update(id, data) {
                const res = await request(`/vehicles/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('vehicles');
                return res;
            },
            async delete(id) {
                const res = await request(`/vehicles/${id}`, { method: 'DELETE' });
                ErpApi.invalidateCache('vehicles');
                return res;
            },
            async addExpense(id, expenseData) {
                const res = await request(`/vehicles/${id}/expenses`, {
                    method: 'POST',
                    body: JSON.stringify(expenseData)
                });
                ErpApi.invalidateCache('vehicles');
                ErpApi.invalidateCache('accounting');
                return res;
            }
        },

        // 2. Sales & Atomic Transactions
        sales: {
            async list(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/sales${qs ? '?' + qs : ''}`);
            },
            async get(id) {
                return request(`/sales/${id}`);
            },
            async create(salePayload) {
                const res = await request('/sales', {
                    method: 'POST',
                    body: JSON.stringify(salePayload)
                });
                ErpApi.invalidateCache('sales');
                ErpApi.invalidateCache('vehicles');
                ErpApi.invalidateCache('accounting');
                return res;
            },
            async getReceipt(id) {
                return request(`/sales/${id}/receipt`);
            },
            async update(id, data) {
                const res = await request(`/sales/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('sales');
                ErpApi.invalidateCache('accounting');
                return res;
            },
            async delete(id) {
                const res = await request(`/sales/${id}`, { method: 'DELETE' });
                ErpApi.invalidateCache('sales');
                ErpApi.invalidateCache('vehicles');
                ErpApi.invalidateCache('accounting');
                return res;
            }
        },

        // 3. Dual Accounting & Financial Hub
        accounting: {
            async getKpis(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/accounting/kpis${qs ? '?' + qs : ''}`);
            },
            async ourAccountLedger(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/accounting/our-account${qs ? '?' + qs : ''}`);
            },
            async govVatLedger(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/accounting/gov-vat${qs ? '?' + qs : ''}`);
            },
            async consignorSettlements(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/accounting/consignor-settlements${qs ? '?' + qs : ''}`);
            },
            async settleConsignor(id, data = {}) {
                return request(`/accounting/consignor-settlements/${id}/settle`, {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
            },
            async pettyCashList(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/accounting/petty-cash${qs ? '?' + qs : ''}`);
            },
            async recordPettyCash(data) {
                return request('/accounting/petty-cash', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
            },
            async overheads(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/accounting/overheads${qs ? '?' + qs : ''}`);
            },
            async recordOverhead(data) {
                return request('/accounting/overheads', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
            }
        },

        // 4. Staff & Dynamic Volume Commission
        staff: {
            async list(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/staff${qs ? '?' + qs : ''}`);
            },
            async nextStaffId() {
                return request('/staff/next-id');
            },
            async get(id, month) {
                const qs = month ? `?month=${month}` : '';
                return request(`/staff/${id}${qs}`);
            },
            async create(data) {
                return request('/staff', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
            },
            async update(id, data) {
                return request(`/staff/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(data)
                });
            },
            async delete(id) {
                const res = await request(`/staff/${id}`, { method: 'DELETE' });
                ErpApi.invalidateCache('staff');
                return res;
            },
            async commissionPreview(id, month) {
                const qs = month ? `?month=${month}` : '';
                return request(`/staff/${id}/commission-preview${qs}`);
            }
        },

        // 5. Payroll & Bahrain CBB WPS Export
        payroll: {
            async list(month) {
                const qs = month ? `?month=${month}` : '';
                return request(`/payroll${qs}`);
            },
            async generate(month) {
                return request('/payroll/generate', {
                    method: 'POST',
                    body: JSON.stringify({ month })
                });
            },
            async disburse(id, paymentDateOrPayload) {
                const body = (paymentDateOrPayload && typeof paymentDateOrPayload === 'object')
                    ? paymentDateOrPayload
                    : { payment_date: paymentDateOrPayload };
                return request(`/payroll/${id}/disburse`, {
                    method: 'POST',
                    body: JSON.stringify(body)
                });
            },
            async disburseBatch(monthOrPayload) {
                const body = (monthOrPayload && typeof monthOrPayload === 'object')
                    ? monthOrPayload
                    : { month: monthOrPayload };
                return request('/payroll/disburse-batch', {
                    method: 'POST',
                    body: JSON.stringify(body)
                });
            },
            getWpsSifDownloadUrl(month) {
                return `${API_BASE_URL}/payroll/export-wps-sif?month=${encodeURIComponent(month || '')}`;
            }
        },

        // 6. Customers & Leads
        customers: {
            async list(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/customers${qs ? '?' + qs : ''}`);
            },
            async get(id) {
                return request(`/customers/${id}`);
            },
            async create(data) {
                const res = await request('/customers', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('customers');
                ErpApi.invalidateCache('leads');
                return res;
            },
            async update(id, data) {
                const res = await request(`/customers/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('customers');
                return res;
            },
            async delete(id) {
                const res = await request(`/customers/${id}`, { method: 'DELETE' });
                ErpApi.invalidateCache('customers');
                return res;
            },
            async leads(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/crm/leads${qs ? '?' + qs : ''}`);
            },
            async nextLeadId(date = '') {
                return request(`/crm/leads/next-id${date ? '?date=' + encodeURIComponent(date) : ''}`);
            },
            async createLead(data) {
                const res = await request('/crm/leads', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('leads');
                return res;
            },
            async updateLead(id, data) {
                const res = await request(`/crm/leads/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('leads');
                return res;
            },
            async deleteLead(id) {
                const res = await request(`/crm/leads/${id}`, { method: 'DELETE' });
                ErpApi.invalidateCache('leads');
                return res;
            }
        },

        // 7. Admin RBAC, Users, Maker-Checker Approvals & Audit Trail
        admin: {
            async login(username, password) {
                return request('/admin/login', {
                    method: 'POST',
                    body: JSON.stringify({ username, password })
                });
            },
            async listUsers(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/admin/users${qs ? '?' + qs : ''}`);
            },
            async createUser(userData) {
                const res = await request('/admin/users', {
                    method: 'POST',
                    body: JSON.stringify(userData)
                });
                ErpApi.invalidateCache('admin');
                return res;
            },
            async updateUser(id, userData) {
                const res = await request(`/admin/users/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(userData)
                });
                ErpApi.invalidateCache('admin');
                return res;
            },
            async deleteUser(id) {
                const res = await request(`/admin/users/${id}`, { method: 'DELETE' });
                ErpApi.invalidateCache('admin');
                return res;
            },
            async listApprovals(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/admin/approvals${qs ? '?' + qs : ''}`);
            },
            async createApproval(data) {
                const res = await request('/admin/approvals', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('admin');
                return res;
            },
            async reviewApproval(id, data) {
                const res = await request(`/admin/approvals/${id}/review`, {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('admin');
                return res;
            },
            async listAuditLogs(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/admin/audit-logs${qs ? '?' + qs : ''}`);
            },
            async createAuditLog(data) {
                return request('/admin/audit-logs', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
            }
        },

        // 8. Insurance Policies
        insurance: {
            async list(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/insurance${qs ? '?' + qs : ''}`);
            },
            async get(id) {
                return request(`/insurance/${id}`);
            },
            async create(data) {
                const res = await request('/insurance', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('insurance');
                return res;
            },
            async update(id, data) {
                const res = await request(`/insurance/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('insurance');
                return res;
            },
            async delete(id) {
                const res = await request(`/insurance/${id}`, { method: 'DELETE' });
                ErpApi.invalidateCache('insurance');
                return res;
            }
        },

        // 9. Advertisements & Campaigns
        advertisements: {
            async list(params = {}) {
                const qs = new URLSearchParams(params).toString();
                return request(`/advertisements${qs ? '?' + qs : ''}`);
            },
            async create(data) {
                const res = await request('/advertisements', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('advertisements');
                return res;
            },
            async update(id, data) {
                const res = await request(`/advertisements/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(data)
                });
                ErpApi.invalidateCache('advertisements');
                return res;
            },
            async delete(id) {
                const res = await request(`/advertisements/${id}`, { method: 'DELETE' });
                ErpApi.invalidateCache('advertisements');
                return res;
            }
        },

        /**
         * Return HTML string for the Sahara Motors automotive car wheel loader with animated spinning alloy rim.
         */
        getCarWheelHtml(caption = 'Loading live data...') {
            return `
                <div class="sahara-car-wheel-loader text-center">
                    <svg class="sahara-car-wheel-svg" viewBox="0 0 100 100" width="60" height="60" aria-label="Loading...">
                        <!-- Outer Rubber Tire & Tread Notches -->
                        <circle cx="50" cy="50" r="46" stroke="#0f172a" stroke-width="8" fill="#1e293b" />
                        <circle cx="50" cy="50" r="41" stroke="#334155" stroke-width="1.5" fill="none" stroke-dasharray="3 3" />
                        <!-- High-Performance Spinning Alloy Rim & Spokes -->
                        <g class="sahara-wheel-rim-spin">
                            <!-- Outer Rim Lip -->
                            <circle cx="50" cy="50" r="32" stroke="#94a3b8" stroke-width="3.5" fill="#0f172a" />
                            <circle cx="50" cy="50" r="30" stroke="#cbd5e1" stroke-width="1" fill="none" />
                            <!-- 5-Spoke Dual Sport Wheel Design -->
                            <line x1="50" y1="50" x2="50" y2="20" stroke="#f1f5f9" stroke-width="4.5" stroke-linecap="round" />
                            <line x1="50" y1="50" x2="78.5" y2="40.7" stroke="#f1f5f9" stroke-width="4.5" stroke-linecap="round" />
                            <line x1="50" y1="50" x2="67.6" y2="74.3" stroke="#f1f5f9" stroke-width="4.5" stroke-linecap="round" />
                            <line x1="50" y1="50" x2="32.4" y2="74.3" stroke="#f1f5f9" stroke-width="4.5" stroke-linecap="round" />
                            <line x1="50" y1="50" x2="21.5" y2="40.7" stroke="#f1f5f9" stroke-width="4.5" stroke-linecap="round" />
                            <!-- Center Brake Rotor Detail -->
                            <circle cx="50" cy="50" r="14" stroke="#64748b" stroke-width="2" fill="#1e293b" />
                            <!-- Center Hub Cap (Sahara Motors Accent) -->
                            <circle cx="50" cy="50" r="8.5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
                            <!-- Lug Nuts -->
                            <circle cx="50" cy="43" r="1.6" fill="#f8fafc" />
                            <circle cx="56.6" cy="47.8" r="1.6" fill="#f8fafc" />
                            <circle cx="54.1" cy="55.5" r="1.6" fill="#f8fafc" />
                            <circle cx="45.9" cy="55.5" r="1.6" fill="#f8fafc" />
                            <circle cx="43.4" cy="47.8" r="1.6" fill="#f8fafc" />
                        </g>
                    </svg>
                    <div class="sahara-wheel-caption">
                        <span class="pulse-dot"></span>
                        <span>${caption}</span>
                    </div>
                </div>
            `;
        },

        showTableLoader(targetIdOrElement, colSpan = 8, caption = 'Loading live data...') {
            const el = typeof targetIdOrElement === 'string' ? document.getElementById(targetIdOrElement) : targetIdOrElement;
            if (el) {
                const skeletonRows = Array.from({ length: 4 }).map((_, i) => {
                    const w = 65 + ((i * 11) % 30);
                    return `<tr style="opacity:${1 - i * 0.18};"><td colspan="${colSpan}" class="py-2.5 px-3 border-0"><span class="sahara-skeleton-bar" style="width:${w}%;height:13px;"></span></td></tr>`;
                }).join('');
                el.innerHTML = `<tr><td colspan="${colSpan}" class="text-center pt-4 pb-2 border-0">${this.getCarWheelHtml(caption)}</td></tr>${skeletonRows}`;
            }
        },

        // ========================================================
        // SWR (Stale-While-Revalidate) Cache Engine & Synchronizer
        // ========================================================
        _swrTtlMs: 30000, // 30s SWR cache validity to avoid hammering backend
        _lastHealthCheckAt: 0,

        getCacheMeta() {
            try {
                return JSON.parse(sessionStorage.getItem('sahara_swr_meta') || '{}');
            } catch (e) {
                return {};
            }
        },

        setCacheMeta(moduleKey) {
            try {
                const meta = this.getCacheMeta();
                meta[moduleKey] = { lastSynced: Date.now() };
                sessionStorage.setItem('sahara_swr_meta', JSON.stringify(meta));
            } catch (e) {}
        },

        isCacheFresh(moduleKey, ttlMs = 2500) {
            try {
                const meta = this.getCacheMeta();
                const mod = meta[moduleKey];
                if (!mod || !mod.lastSynced) return false;
                return (Date.now() - mod.lastSynced) < ttlMs;
            } catch (e) {
                return false;
            }
        },

        invalidateCache(moduleKey = null) {
            try {
                if (!moduleKey) {
                    sessionStorage.removeItem('sahara_swr_meta');
                } else {
                    const meta = this.getCacheMeta();
                    delete meta[moduleKey];
                    sessionStorage.setItem('sahara_swr_meta', JSON.stringify(meta));
                }
                if (typeof this.broadcastMutation === 'function') {
                    this.broadcastMutation(moduleKey);
                }
                console.log(`[ErpApi] Live sync triggered & broadcast for: ${moduleKey || 'all modules'}`);
            } catch (e) {}
        },

        // --- Granular On-Demand SWR Component Sync Methods ---
        async syncLeads(force = false) {
            const cachedStr = localStorage.getItem('lead_data');
            const hasData = cachedStr && cachedStr !== '[]';

            // SWR Fast-path: return cached data immediately if fresh
            if (!force && hasData && this.isCacheFresh('leads', this._swrTtlMs)) {
                return { data: JSON.parse(cachedStr), hasChanged: false, fromCache: true };
            }

            try {
                const res = await this.customers.leads();
                const rawLeads = (res && Array.isArray(res.data)) ? res.data : [];
                const mappedLeads = rawLeads.map(l => {
                    const c = l.customer || {};
                    const sp = l.assigned_staff || {};
                    return {
                        id: l.id,
                        lead_id: l.lead_id || ('LD-' + String(l.id).padStart(5, '0')),
                        lead_type: l.lead_type || 'buyer',
                        customer_id: c.customer_code || (l.customer_id ? 'CUST-' + l.customer_id : ''),
                        customer_name: l.contact_name || c.full_name || '',
                        customer_phone: l.contact_phone || c.phone || '',
                        interested_vehicle: l.interested_vehicle || '',
                        vehicle_to_sell: l.vehicle_to_sell || '',
                        vehicle_plate_no: l.vehicle_plate_no || '',
                        vehicle_year: l.vehicle_year || '',
                        vehicle_mileage: l.vehicle_mileage || '',
                        budget_limit: parseFloat(l.budget_limit) || 0,
                        payment_preference: l.payment_preference || 'Cash',
                        linked_vehicle_stock_no: l.linked_vehicle_stock_no || '',
                        expected_price: parseFloat(l.expected_price) || 0,
                        seller_arrangement: l.seller_arrangement || 'park_and_sale',
                        car_condition: l.car_condition || '',
                        source: l.source || 'walk_in',
                        linked_ad_id: l.linked_ad_id || '',
                        status: l.status || 'new',
                        assigned_to: sp.full_name || (l.assigned_staff_id ? 'STAFF-' + l.assigned_staff_id : ''),
                        assigned_staff_id: l.assigned_staff_id || null,
                        followup_date: l.followup_date ? l.followup_date.split('T')[0] : '',
                        next_followup_date: l.followup_date ? l.followup_date.split('T')[0] : '',
                        notes: l.notes || '',
                        created_at: l.created_at
                    };
                });

                const newJson = JSON.stringify(mappedLeads);
                const hasChanged = cachedStr !== newJson;

                if (hasChanged) {
                    localStorage.setItem('lead_data', newJson);
                }
                this.setCacheMeta('leads');
                return { data: mappedLeads, hasChanged, fromCache: false };
            } catch (err) {
                console.error('[ErpApi] Failed to revalidate leads:', err);
                return { data: JSON.parse(cachedStr || '[]'), hasChanged: false, fromCache: true };
            }
        },

        async syncStaff(force = false) {
            const cachedStr = localStorage.getItem('staff_data');
            const hasData = cachedStr && cachedStr !== '[]';

            if (!force && hasData && this.isCacheFresh('staff', this._swrTtlMs)) {
                return { data: JSON.parse(cachedStr), hasChanged: false, fromCache: true };
            }

            try {
                const res = await this.staff.list();
                const rawStaff = (res && Array.isArray(res.data)) ? res.data : [];
                const mappedStaff = rawStaff.map(item => ({
                    staff_id: item.staff_code,
                    id: item.id,
                    name: item.full_name,
                    role: item.role,
                    cpr: item.cpr,
                    phone: item.phone,
                    alternate_contact: item.alternate_contact || item.emergency_contact || '',
                    email: item.email,
                    address: item.address || '',
                    address_type: item.address_type || 'Flat',
                    building_number: item.building_number || '',
                    road_number: item.road_number || '',
                    block_number: item.block_number || '',
                    area: item.area || '',
                    join_date: item.joining_date ? String(item.joining_date).split('T')[0] : (item.join_date || ''),
                    joining_date: item.joining_date ? String(item.joining_date).split('T')[0] : (item.join_date || ''),
                    visa_number: item.visa_number || '',
                    rp_expiry_date: item.rp_expiry_date ? String(item.rp_expiry_date).split('T')[0] : '',
                    salary_due_date: item.salary_due_date || '',
                    target_sales: parseFloat(item.target_sales) || 0,
                    basic_salary: parseFloat(item.basic_salary) || 0,
                    sio_deduction: parseFloat(item.sio_deduction) || 0,
                    allowances: parseFloat(item.monthly_allowances) || 0,
                    commission_type: item.commission_type || 'tiered',
                    commission_value: parseFloat(item.commission_value) || 0,
                    tier1_rate: parseFloat(item.tier1_rate) || 20,
                    tier2_rate: parseFloat(item.tier2_rate) || 25,
                    tier3_rate: parseFloat(item.tier3_rate) || 30,
                    bank_name: item.bank_name,
                    iban_number: item.iban,
                    cars_sold_count: item.cars_sold_count || 0,
                    total_commission: parseFloat(item.current_month_commission) || 0,
                    status: item.status || (item.is_active ? 'Active' : 'Inactive'),
                    is_active: item.is_active
                }));

                const newJson = JSON.stringify(mappedStaff);
                const hasChanged = cachedStr !== newJson;

                if (hasChanged) {
                    localStorage.setItem('staff_data', newJson);
                    const salesStaff = mappedStaff.filter(s => {
                        const r = (s.role || '').toLowerCase();
                        return r.includes('sales') || r.includes('executive') || r.includes('consultant') || r.includes('advisor') || r.includes('manager');
                    });
                    localStorage.setItem('salesperson_data', JSON.stringify(salesStaff));
                }
                this.setCacheMeta('staff');
                return { data: mappedStaff, hasChanged, fromCache: false };
            } catch (err) {
                console.error('[ErpApi] Failed to revalidate staff:', err);
                return { data: JSON.parse(cachedStr || '[]'), hasChanged: false, fromCache: true };
            }
        },

        async syncCustomers(force = false) {
            const cachedStr = localStorage.getItem('customer_data');
            const hasData = cachedStr && cachedStr !== '[]';

            if (!force && hasData && this.isCacheFresh('customers', this._swrTtlMs)) {
                return { data: JSON.parse(cachedStr), hasChanged: false, fromCache: true };
            }

            try {
                const res = await this.customers.list({ per_page: 250 });
                const rawCusts = (res && Array.isArray(res.data)) ? res.data : [];
                const mappedCusts = rawCusts.map(c => ({
                    id: c.id,
                    customer_id: c.customer_code || ('CUST-' + String(c.id).padStart(4, '0')),
                    customer_code: c.customer_code,
                    name: c.full_name || '',
                    full_name: c.full_name || '',
                    cpr_id: c.cpr || '',
                    cpr: c.cpr || '',
                    phone: c.phone || '',
                    email: c.email || '',
                    address: c.address || '',
                    address_type: c.address_type || 'Flat',
                    building_number: c.building_number || '',
                    road_number: c.road_number || '',
                    block_number: c.block_number || '',
                    area: c.area || '',
                    nationality: c.nationality || 'Bahraini',
                    customer_type: c.customer_type || 'Buyer',
                    kyc_status: c.kyc_status || 'verified',
                    vat_registration_status: c.vat_registration_status || 'Not Registered',
                    vat_number: c.vat_number || '',
                    linked_vehicle_stock_no: c.linked_vehicle_stock_no || '',
                    notes: c.notes || '',
                    buyer_doc_filename: c.buyer_doc_filename || '',
                    buyer_doc_url: c.buyer_doc_url || '',
                    seller_doc_filename: c.seller_doc_filename || '',
                    seller_doc_url: c.seller_doc_url || '',
                    city: c.city || 'Manama',
                    state: c.state || 'Capital',
                    pincode: c.pincode || '',
                    created_at: c.created_at
                }));

                const newJson = JSON.stringify(mappedCusts);
                const hasChanged = cachedStr !== newJson;

                if (hasChanged) {
                    localStorage.setItem('customer_data', newJson);
                }
                this.setCacheMeta('customers');
                return { data: mappedCusts, hasChanged, fromCache: false };
            } catch (err) {
                console.error('[ErpApi] Failed to revalidate customers:', err);
                return { data: JSON.parse(cachedStr || '[]'), hasChanged: false, fromCache: true };
            }
        },

        async syncVehicles(force = false) {
            const cachedStr = localStorage.getItem('vehicle_data');
            const hasData = cachedStr && cachedStr !== '[]';

            if (!force && hasData && this.isCacheFresh('vehicles', this._swrTtlMs)) {
                return { data: JSON.parse(cachedStr), hasChanged: false, fromCache: true };
            }

            try {
                const res = await this.vehicles.list({ per_page: 250 });
                const rawVehicles = (res && Array.isArray(res.data)) ? res.data : [];
                const mappedVehicles = rawVehicles.map(v => ({
                    id: v.id,
                    stock_no: v.stock_no,
                    vehicle_id: v.vehicle_id || v.stock_no,
                    vin: v.vin,
                    chassis_no: v.vin,
                    plate_no: v.registration_no,
                    registration_no: v.registration_no,
                    plate_number: v.registration_no,
                    make: v.make,
                    model: v.model,
                    variant: v.variant || '',
                    year: v.year,
                    color: v.color,
                    mileage: v.mileage,
                    engine_no: v.engine_no || '',
                    engine_size: v.engine_size || '',
                    fuel_type: v.fuel_type || '',
                    transmission: v.transmission || '',
                    classification: v.classification || 'used',
                    ownership_type: v.ownership_type,
                    purchase_source: v.ownership_type === 'park_and_sale' ? 'park_and_sale' : 'direct',
                    status: v.status,
                    purchase_date: v.purchase_date ? String(v.purchase_date).slice(0, 10) : '',
                    purchase_price: parseFloat(v.purchase_price) || 0,
                    vat_percentage: parseFloat(v.vat_percentage) || 0,
                    vat_amount: parseFloat(v.vat_amount) || 0,
                    agreed_reserve: parseFloat(v.agreed_owner_reserve) || 0,
                    agreed_owner_reserve: parseFloat(v.agreed_owner_reserve) || 0,
                    target_selling_price: parseFloat(v.target_selling_price) || 0,
                    selling_price: parseFloat(v.target_selling_price) || 0,
                    price: parseFloat(v.target_selling_price) || 0,
                    location: v.location || '',
                    assigned_staff: v.assigned_staff || '',
                    total_landed_cost: (parseFloat(v.purchase_price) || parseFloat(v.agreed_owner_reserve) || 0) + (parseFloat(v.total_expenses) || 0),
                    total_expenses: parseFloat(v.total_expenses) || 0,
                    consignor_name: v.consignor_name,
                    consignor_phone: v.consignor_phone,
                    consignor_cpr: v.consignor_cpr,
                    commission_agreement: v.commission_agreement || '',
                    commission_type: v.commission_type || '',
                    commission_value: parseFloat(v.commission_value) || 0,
                    passing_date: v.passing_date ? String(v.passing_date).slice(0, 10) : '',
                    passing_expiry_date: v.passing_expiry_date ? String(v.passing_expiry_date).slice(0, 10) : '',
                    entry_date: v.entry_date ? String(v.entry_date).slice(0, 10) : '',
                    condition_grade: v.condition_grade || '',
                    keys_count: v.keys_count !== undefined && v.keys_count !== null ? parseInt(v.keys_count, 10) : 2,
                    min_selling_price: v.min_selling_price !== undefined && v.min_selling_price !== null ? parseFloat(v.min_selling_price) : 0,
                    consignment_terms: v.consignment_terms || '',
                    insurance_expiry_date: v.insurance_expiry_date ? String(v.insurance_expiry_date).slice(0, 10) : '',
                    insurance_provider: v.insurance_provider || '',
                    insurance_status: v.insurance_status || '',
                    type_of_cover: v.type_of_cover || '',
                    supplier_name: v.supplier_name || '',
                    supplier_cr: v.supplier_cr || '',
                    supplier_phone: v.supplier_phone || '',
                    purchase_payment_status: v.purchase_payment_status || 'Paid',
                    purchase_paid_amount: v.purchase_paid_amount !== undefined && v.purchase_paid_amount !== null ? parseFloat(v.purchase_paid_amount) : 0,
                    purchase_balance_due: v.purchase_balance_due !== undefined && v.purchase_balance_due !== null ? parseFloat(v.purchase_balance_due) : 0,
                    linked_customer_id: v.linked_customer_id || '',
                    documents: v.documents || null,
                    notes: v.notes || ''
                }));

                const newJson = JSON.stringify(mappedVehicles);
                const hasChanged = cachedStr !== newJson;

                if (hasChanged) {
                    localStorage.setItem('vehicle_data', newJson);
                }
                this.setCacheMeta('vehicles');
                return { data: mappedVehicles, hasChanged, fromCache: false };
            } catch (err) {
                console.error('[ErpApi] Failed to revalidate vehicles:', err);
                return { data: JSON.parse(cachedStr || '[]'), hasChanged: false, fromCache: true };
            }
        },

        async syncSales(force = false) {
            const cachedStr = localStorage.getItem('sale_data');
            const hasData = cachedStr && cachedStr !== '[]';

            if (!force && hasData && this.isCacheFresh('sales', this._swrTtlMs)) {
                return { data: JSON.parse(cachedStr), hasChanged: false, fromCache: true };
            }

            try {
                const res = await this.sales.list({ per_page: 250 });
                const rawSales = (res && Array.isArray(res.data)) ? res.data : [];
                let existingList = [];
                try { existingList = JSON.parse(cachedStr || '[]') || []; } catch (_) { existingList = []; }

                const matchedKeys = new Set();
                const mappedSales = rawSales.map(s => {
                    const v = s.vehicle || {};
                    const c = s.customer || {};
                    const sp = s.salesperson || {};
                    const local = existingList.find(l =>
                        (s.sale_id && l.sale_id && String(l.sale_id) === String(s.sale_id)) ||
                        (s.invoice_number && l.invoice_number && String(l.invoice_number) === String(s.invoice_number)) ||
                        (l.id && String(l.id) === String(s.id))
                    );
                    if (local) matchedKeys.add(String(local.sale_id || local.invoice_number || local.id || ''));

                    return Object.assign({}, local || {}, {
                        id: s.id,
                        sale_id: s.sale_id || local?.sale_id || '',
                        invoice_number: s.invoice_number || local?.invoice_number || '',
                        sale_date: s.sale_date ? s.sale_date.split('T')[0] : (local?.sale_date || ''),
                        date: s.sale_date ? s.sale_date.split('T')[0] : (local?.date || local?.sale_date || ''),
                        sale_type: s.sale_type || local?.sale_type || 'own_vehicle_sale',
                        vehicle_details: `${v.make || ''} ${v.model || ''} (${v.year || ''})`.trim() || local?.vehicle_details || '',
                        vehicle_stock_no: v.stock_no || local?.vehicle_stock_no || '',
                        vehicle_reg_no: v.registration_no || v.plate_number || local?.vehicle_reg_no || '',
                        chassis_no: v.vin || v.chassis_no || local?.chassis_no || '',
                        customer_id: c.customer_code || local?.customer_id || '',
                        customer_name: c.full_name || local?.customer_name || '',
                        customer_cpr: c.cpr || local?.customer_cpr || '',
                        customer_phone: c.phone || local?.customer_phone || '',
                        salesperson_id: sp.staff_code || local?.salesperson_id || '',
                        salesperson_name: sp.full_name || local?.salesperson_name || '',
                        owner_name: local?.owner_name || v.consignor_name || '',
                        owner_cpr: local?.owner_cpr || v.consignor_cpr || '',
                        owner_phone: local?.owner_phone || v.consignor_phone || '',
                        agreed_owner_amount: local?.agreed_owner_amount ?? v.agreed_owner_reserve ?? 0,
                        purchase_price: local?.purchase_price ?? v.purchase_price ?? 0,
                        sold_price: parseFloat(s.sold_price ?? local?.sold_price ?? 0) || 0,
                        sale_price: parseFloat(s.sold_price ?? local?.sale_price ?? 0) || 0,
                        taxable_amount: parseFloat(s.taxable_amount ?? local?.taxable_amount ?? 0) || 0,
                        vat_rate: parseFloat(s.vat_rate ?? local?.vat_rate ?? 10) || 10,
                        vat_amount: parseFloat(s.vat_amount ?? local?.vat_amount ?? 0) || 0,
                        ownership_transfer_fee: parseFloat(s.ownership_transfer_fee ?? local?.ownership_transfer_fee ?? 0) || 0,
                        total_amount: parseFloat(s.total_amount ?? local?.total_amount ?? 0) || 0,
                        vehicle_expenses: parseFloat(s.vehicle_expenses ?? local?.vehicle_expenses ?? 0) || 0,
                        payment_mode: s.payment_method || s.payment_mode || local?.payment_mode || 'Cash',
                        payment_status: s.payment_status || local?.payment_status || 'Full Payment',
                        advance_received: parseFloat(s.advance_received ?? local?.advance_received ?? 0) || 0,
                        balance_due: parseFloat(s.balance_due ?? local?.balance_due ?? 0) || 0,
                        has_trade_in: Boolean(s.has_trade_in ?? local?.has_trade_in),
                        trade_in_vehicle_details: s.trade_in_vehicle_details || local?.trade_in_vehicle_details || '',
                        trade_in_plate: s.trade_in_plate || local?.trade_in_plate || '',
                        trade_in_vin: s.trade_in_vin || local?.trade_in_vin || '',
                        trade_in_mileage: s.trade_in_mileage ?? local?.trade_in_mileage ?? null,
                        trade_in_condition: s.trade_in_condition || local?.trade_in_condition || '',
                        trade_in_allowance: parseFloat(s.trade_in_allowance ?? local?.trade_in_allowance ?? 0) || 0,
                        finance_bank: s.finance_bank || local?.finance_bank || '',
                        finance_status: s.finance_status || local?.finance_status || '',
                        finance_approval_ref: s.finance_approval_ref || local?.finance_approval_ref || '',
                        finance_down_payment: parseFloat(s.finance_down_payment ?? local?.finance_down_payment ?? 0) || 0,
                        finance_tenure_months: s.finance_tenure_months ?? local?.finance_tenure_months ?? null,
                        finance_monthly_emi: parseFloat(s.finance_monthly_emi ?? local?.finance_monthly_emi ?? 0) || 0,
                        receipt_type: s.receipt_type || local?.receipt_type || 'Standard Tax Invoice',
                        status: s.status || local?.status || 'completed',
                        delivery_status: s.delivery_status || local?.delivery_status || 'Pending',
                        delivery_date: s.delivery_date ? String(s.delivery_date).slice(0, 10) : (local?.delivery_date || ''),
                        delivery_incharge: s.delivery_incharge || local?.delivery_incharge || '',
                        insurance_company: s.insurance_company || local?.insurance_company || '',
                        policy_number: s.policy_number || local?.policy_number || '',
                        policy_expiry_date: s.policy_expiry_date ? String(s.policy_expiry_date).slice(0, 10) : (local?.policy_expiry_date || ''),
                        checklist: s.checklist || local?.checklist || {},
                        payment_history: s.payment_history || local?.payment_history || [],
                        remarks: s.remarks || s.notes || local?.remarks || ''
                    });
                });

                existingList.forEach(local => {
                    const key = String(local.sale_id || local.invoice_number || local.id || '');
                    if (!local.id && !matchedKeys.has(key)) {
                        mappedSales.unshift(local);
                    }
                });

                const newJson = JSON.stringify(mappedSales);
                const hasChanged = cachedStr !== newJson;

                if (hasChanged) {
                    localStorage.setItem('sale_data', newJson);
                }
                this.setCacheMeta('sales');
                return { data: mappedSales, hasChanged, fromCache: false };
            } catch (err) {
                console.error('[ErpApi] Failed to revalidate sales:', err);
                return { data: JSON.parse(cachedStr || '[]'), hasChanged: false, fromCache: true };
            }
        },

        async syncPayroll(force = false) {
            const cachedStr = localStorage.getItem('payroll_data');
            const hasData = cachedStr && cachedStr !== '[]';

            if (!force && hasData && this.isCacheFresh('payroll', this._swrTtlMs)) {
                return { data: JSON.parse(cachedStr), hasChanged: false, fromCache: true };
            }

            try {
                const res = await this.payroll.list();
                const rawPayroll = (res && Array.isArray(res.data)) ? res.data : [];
                const newJson = JSON.stringify(rawPayroll);
                const hasChanged = cachedStr !== newJson;

                if (hasChanged) {
                    localStorage.setItem('payroll_data', newJson);
                }
                this.setCacheMeta('payroll');
                return { data: rawPayroll, hasChanged, fromCache: false };
            } catch (err) {
                console.error('[ErpApi] Failed to revalidate payroll:', err);
                return { data: JSON.parse(cachedStr || '[]'), hasChanged: false, fromCache: true };
            }
        },

        async syncAccounting(force = false) {
            const hasCached = !!localStorage.getItem('our_account_data');

            if (!force && hasCached && this.isCacheFresh('accounting', this._swrTtlMs)) {
                return { hasChanged: false, fromCache: true };
            }

            try {
                const [ourAccountRes, govVatRes, settlementsRes, pettyCashRes] = await Promise.all([
                    this.accounting.ourAccountLedger({ per_page: 250 }),
                    this.accounting.govVatLedger({ per_page: 250 }),
                    this.accounting.consignorSettlements({ per_page: 250 }),
                    this.accounting.pettyCashList({ per_page: 250 })
                ]);

                // Map Our Account P&L
                const rawOur = (ourAccountRes && Array.isArray(ourAccountRes.data)) ? ourAccountRes.data : [];
                const mappedOur = rawOur.map(item => {
                    const s = item.sale || {};
                    const v = s.vehicle || {};
                    const c = s.customer || {};
                    return {
                        entry_id: item.entry_id || ('OUR-' + (s.sale_id || item.id || '')),
                        sale_id: s.sale_id || item.sale_id || item.entry_id || '-',
                        invoice_number: s.invoice_number || item.entry_id || '-',
                        date: item.transaction_date ? item.transaction_date.split('T')[0] : '',
                        sale_type: s.sale_type || 'own_vehicle_sale',
                        sale_status: s.status || 'completed',
                        payment_status: s.payment_status || 'Full Payment',
                        vehicle_details: `${v.make || ''} ${v.model || ''} (${v.year || ''})`.trim() || item.vehicle_ref,
                        vehicle_stock_no: v.stock_no || '',
                        vehicle_reg_no: v.registration_no || '',
                        vin: v.vin || '',
                        engine_no: v.engine_no || '',
                        vehicle_year: v.year || '',
                        color: v.color || '',
                        mileage: v.mileage || '',
                        seller_name: v.consignor_name || 'Sahara Motors',
                        owner_name: v.consignor_name || '',
                        owner_cpr: v.consignor_cpr || '',
                        owner_phone: v.consignor_phone || '',
                        buyer_name: c.full_name || s.customer_name || '-',
                        buyer_phone: c.phone || '',
                        buyer_cpr: c.cpr || '',
                        buyer_address: c.address || '',
                        sold_price: parseFloat(item.gross_sold_price) || 0,
                        for_owner: (s.sale_type === 'park_and_sale') ? (parseFloat(item.for_owner_or_cost) || 0) : 0,
                        purchase_price: (s.sale_type !== 'park_and_sale') ? (parseFloat(item.for_owner_or_cost) || 0) : 0,
                        expenses: parseFloat(item.expenses) || 0,
                        transfer_fee: parseFloat(item.transfer_fee) || 0,
                        vat_amount: parseFloat(item.vat_amount) || 0,
                        net_profit: parseFloat(item.net_profit) || 0,
                        net_profit_incl_vat: parseFloat(item.net_profit_incl_vat) || 0,
                        payment_mode: s.payment_mode || 'Cash',
                        advance_received: s.advance_received !== undefined && s.advance_received !== null ? (parseFloat(s.advance_received) || 0) : (parseFloat(item.gross_sold_price) || 0),
                        balance_due: parseFloat(s.balance_due) || 0,
                        created_at: item.created_at
                    };
                });
                localStorage.setItem('our_account_data', JSON.stringify(mappedOur));

                // Map Gov VAT
                const rawGov = (govVatRes && Array.isArray(govVatRes.data)) ? govVatRes.data : [];
                const mappedGov = rawGov.map(item => {
                    const s = item.sale || {};
                    const v = s.vehicle || {};
                    const c = s.customer || {};
                    const taxableMargin = parseFloat(item.taxable_margin) || 0;
                    const vatAmt = parseFloat(item.vat_amount) || 0;
                    return {
                        entry_id: item.vat_id || item.entry_id || ('VAT-' + (s.sale_id || item.id || '')),
                        vat_id: item.vat_id || '',
                        sale_id: s.sale_id || item.sale_id || item.vat_id || '-',
                        invoice_number: s.invoice_number || item.vat_id || '-',
                        date: item.transaction_date ? item.transaction_date.split('T')[0] : '',
                        sale_type: s.sale_type || 'own_vehicle_sale',
                        sale_status: s.status || 'completed',
                        payment_status: s.payment_status || 'Full Payment',
                        vehicle_details: `${v.make || ''} ${v.model || ''} (${v.year || ''})`.trim() || item.vehicle_ref || '',
                        vehicle_stock_no: v.stock_no || '',
                        vehicle_reg_no: v.registration_no || '',
                        vin: v.vin || '',
                        engine_no: v.engine_no || '',
                        vehicle_year: v.year || '',
                        color: v.color || '',
                        mileage: v.mileage || '',
                        buyer_name: c.full_name || s.customer_name || '-',
                        buyer_cpr: c.cpr || '',
                        buyer_phone: c.phone || '',
                        buyer_address: c.address || '',
                        owner_name: v.consignor_name || '',
                        owner_cpr: v.consignor_cpr || '',
                        owner_phone: v.consignor_phone || '',
                        sold_price: parseFloat(item.sold_price) || 0,
                        for_owner: parseFloat(item.for_owner) || 0,
                        taxable_margin: taxableMargin,
                        taxable_amount: taxableMargin,
                        vat_rate: parseFloat(item.vat_rate) || 10,
                        vat_amount: vatAmt,
                        transfer_fee: parseFloat(item.transfer_fee) || 0,
                        addition_ex: parseFloat(item.addition_ex) || 0,
                        profit_incl_vat: parseFloat(item.profit_incl_vat) || 0,
                        net_profit_incl_vat: parseFloat(item.profit_incl_vat) || (taxableMargin + vatAmt),
                        payment_mode: s.payment_mode || 'Cash',
                        nbr_filing_status: item.nbr_filing_status || 'Pending'
                    };
                });
                localStorage.setItem('gov_vat_data', JSON.stringify(mappedGov));

                // Map Settlements
                const rawSettle = (settlementsRes && Array.isArray(settlementsRes.data)) ? settlementsRes.data : [];
                const mappedSettle = rawSettle.map(item => {
                    const s = item.sale || {};
                    const v = s.vehicle || {};
                    const agreed = parseFloat(item.agreed_reserve_price) || 0;
                    const expDed = parseFloat(item.expenses_deducted) || 0;
                    const netPay = parseFloat(item.net_payable) || Math.max(0, agreed - expDed);
                    const amtPaid = parseFloat(item.amount_paid) || 0;
                    const balDue = Math.max(0, item.balance_due !== undefined && item.balance_due !== null ? (parseFloat(item.balance_due) || 0) : (netPay - amtPaid));
                    const stStatus = item.settlement_status || (balDue <= 0.001 ? 'Settled' : (amtPaid > 0 ? 'Partial' : 'Pending'));
                    return {
                        id: item.id,
                        settlement_id: item.settlement_id,
                        sale_id: s.sale_id || item.sale_id || '-',
                        invoice_number: s.invoice_number || '-',
                        sale_date: s.sale_date ? s.sale_date.split('T')[0] : '',
                        sale_status: s.status || 'completed',
                        owner_name: item.consignor_name || v.consignor_name || '-',
                        owner_cpr: item.consignor_cpr || v.consignor_cpr || '',
                        owner_phone: item.consignor_phone || v.consignor_phone || '',
                        vehicle_details: `${v.make || ''} ${v.model || ''}`.trim() || '-',
                        vehicle_stock_no: v.stock_no || '',
                        vehicle_reg_no: v.registration_no || '',
                        agreed_reserve: agreed,
                        agreed_reserve_price: agreed,
                        agreed_amount: agreed,
                        expenses_deducted: expDed,
                        net_payable: netPay,
                        net_payable_to_owner: netPay,
                        amount_paid: amtPaid,
                        paid_amount: amtPaid,
                        balance_due: balDue,
                        status: stStatus,
                        settlement_status: stStatus,
                        date: item.created_at ? item.created_at.split('T')[0] : ''
                    };
                });
                localStorage.setItem('owner_settlement_data', JSON.stringify(mappedSettle));

                // Map Petty Cash (preserve both backend & frontend schemas cleanly)
                const rawPetty = (pettyCashRes && Array.isArray(pettyCashRes.data)) ? pettyCashRes.data : [];
                const mappedPetty = rawPetty.map(item => {
                    const amt = parseFloat(item.amount) || 0;
                    const isIn = (item.type || '').toLowerCase() === 'in';
                    return {
                        entry_id: item.entry_id,
                        date: item.entry_date,
                        type: item.type,
                        amount: amt,
                        cash_in: isIn ? amt : 0,
                        cash_out: !isIn ? amt : 0,
                        purpose: item.purpose,
                        person: item.person_name,
                        received_from: isIn ? (item.person_name || '-') : '-',
                        spent_to: !isIn ? (item.person_name || '-') : '-',
                        running_balance: parseFloat(item.running_balance) || 0
                    };
                });
                localStorage.setItem('petty_cash_data', JSON.stringify(mappedPetty));
                this.setCacheMeta('accounting');
                return { hasChanged: true, fromCache: false };
            } catch (err) {
                console.error('[ErpApi] Failed to revalidate accounting:', err);
                return { hasChanged: false, fromCache: true };
            }
        },

        async syncAdmin(force = false) {
            try {
                const [usersRes, approvalsRes, auditRes] = await Promise.all([
                    this.admin.listUsers().catch(() => null),
                    this.admin.listApprovals().catch(() => null),
                    this.admin.listAuditLogs().catch(() => null)
                ]);

                if (usersRes && Array.isArray(usersRes.data) && usersRes.data.length > 0) {
                    let existingUsers = [];
                    try { existingUsers = JSON.parse(localStorage.getItem('erp_users_data') || '[]') || []; } catch (_) {}
                    const mappedUsers = usersRes.data.map(u => {
                        const local = existingUsers.find(x =>
                            (x.id && String(x.id) === String(u.id)) ||
                            (u.username && x.username && x.username.toLowerCase() === u.username.toLowerCase())
                        );
                        return {
                            id: u.id,
                            user_id: u.user_id || local?.user_id || (u.username === 'admin' ? 'USR-SUPER' : ('USR-' + u.id)),
                            username: u.username,
                            staff_id: u.staff_id || local?.staff_id || '',
                            name: u.name,
                            full_name: u.name,
                            email: u.email,
                            phone: u.phone || '',
                            role: u.role || 'sales_exec',
                            status: String(u.status || 'active').toLowerCase() === 'active' ? 'Active' : (u.status || 'Inactive'),
                            permissions: u.permissions || {},
                            maker_checker_enabled: !!u.maker_checker_enabled,
                            created_by: u.created_by || local?.created_by || 'Super Admin',
                            last_login_at: u.last_login_at || local?.last_login_at || null,
                            password_hash: local?.password_hash || '',
                            created_at: u.created_at
                        };
                    });
                    localStorage.setItem('erp_users_data', JSON.stringify(mappedUsers));
                }

                if (approvalsRes && Array.isArray(approvalsRes.data)) {
                    localStorage.setItem('erp_approval_requests', JSON.stringify(approvalsRes.data));
                }

                if (auditRes && Array.isArray(auditRes.data)) {
                    localStorage.setItem('erp_audit_logs', JSON.stringify(auditRes.data));
                }

                this.setCacheMeta('admin');
                return { hasChanged: true, fromCache: false };
            } catch (err) {
                console.error('[ErpApi] Failed to sync admin module:', err);
                return { hasChanged: false, fromCache: true };
            }
        },

        async syncInsurance(force = false) {
            try {
                const res = await this.insurance.list({ per_page: 250 });
                if (res && Array.isArray(res.data)) {
                    let existingList = [];
                    try {
                        existingList = JSON.parse(localStorage.getItem('insurance_data') || '[]') || [];
                    } catch (_) { existingList = []; }

                    const matchedKeys = new Set();
                    const merged = res.data.map(row => {
                        const local = existingList.find(l =>
                            (l.db_id && String(l.db_id) === String(row.id)) ||
                            (l.id && String(l.id) === String(row.id)) ||
                            (row.policy_number && l.insurance_id && String(l.insurance_id) === String(row.policy_number))
                        );
                        if (local) matchedKeys.add(local.insurance_id || String(local.db_id || local.id || ''));

                        const prem = parseFloat(row.premium_amount ?? local?.premium_amount ?? 0) || 0;
                        const comm = parseFloat(row.commission_earned ?? local?.commission ?? 0) || 0;
                        const netAmt = row.net_amount !== undefined && row.net_amount !== null
                            ? parseFloat(row.net_amount)
                            : (local?.net_amount !== undefined ? parseFloat(local.net_amount) : (prem - comm));

                        return Object.assign({}, local || {}, {
                            id: row.id,
                            db_id: row.id,
                            vehicle_id: row.vehicle_id || local?.vehicle_id || null,
                            customer_id: row.customer_id || local?.customer_id || null,
                            insurance_id: row.policy_number || (local && local.insurance_id) || ('INS-' + String(row.id).padStart(4, '0')),
                            policy_number: row.policy_number || (local && local.insurance_id) || '',
                            insurance_co: row.insurance_company || (local && local.insurance_co) || '',
                            insurance_company: row.insurance_company || (local && local.insurance_co) || '',
                            type_of_cover: row.insurance_type || (local && local.type_of_cover) || '',
                            customer_name: row.customer_name || row.customer?.full_name || row.customer?.name || (local && local.customer_name) || 'N/A',
                            cpr_number: row.cpr_number || row.customer?.cpr || (local && local.cpr_number) || '',
                            contact_number: row.contact_number || row.customer?.phone || (local && local.contact_number) || '',
                            email: row.email || row.customer?.email || (local && local.email) || '',
                            make: row.make || row.vehicle?.make || (local && local.make) || '',
                            model: row.model || row.vehicle?.model || (local && local.model) || '',
                            year: row.year || row.vehicle?.year || (local && local.year) || '',
                            reg_number: row.reg_number || row.vehicle?.registration_no || row.vehicle?.plate_number || (local && local.reg_number) || '',
                            chassis_number: row.chassis_number || row.vehicle?.vin || (local && local.chassis_number) || '',
                            engine_size: row.engine_size || row.vehicle?.engine_size || (local && local.engine_size) || '',
                            seat_capacity: row.seat_capacity || (local && local.seat_capacity) || '5',
                            vehicle_value: row.vehicle_value ?? local?.vehicle_value ?? '',
                            start_date: row.start_date ? String(row.start_date).slice(0, 10) : ((local && local.start_date) || ''),
                            end_date: row.expiry_date ? String(row.expiry_date).slice(0, 10) : ((local && local.end_date) || ''),
                            expiry_date: row.expiry_date ? String(row.expiry_date).slice(0, 10) : ((local && local.end_date) || ''),
                            passing_expiry_date: row.passing_expiry_date ? String(row.passing_expiry_date).slice(0, 10) : ((local && local.passing_expiry_date) || ''),
                            premium_amount: prem.toFixed(3),
                            commission: comm.toFixed(3),
                            net_amount: netAmt.toFixed(3),
                            status: String(row.status || (local && local.status) || 'active').toLowerCase(),
                            notify_90: row.notify_90 !== undefined ? !!row.notify_90 : (local?.notify_90 ?? true),
                            notify_30: row.notify_30 !== undefined ? !!row.notify_30 : (local?.notify_30 ?? true),
                            notify_10: row.notify_10 !== undefined ? !!row.notify_10 : (local?.notify_10 ?? true),
                            policy_document_filename: row.policy_document_filename || local?.policy_document_filename || '',
                            policy_document_url: row.policy_document_url || local?.policy_document_url || ''
                        });
                    });

                    // Preserve unsynced local policies
                    existingList.forEach(local => {
                        const key = local.insurance_id || String(local.db_id || local.id || '');
                        if (!local.db_id && !matchedKeys.has(key)) {
                            merged.unshift(local);
                        }
                    });

                    localStorage.setItem('insurance_data', JSON.stringify(merged));
                }
                this.setCacheMeta('insurance');
                return { hasChanged: true, fromCache: false };
            } catch (err) {
                console.error('[ErpApi] Failed to sync insurance:', err);
                return { hasChanged: false, fromCache: true };
            }
        },

        async syncAdvertisements(force = false) {
            const cachedStr = localStorage.getItem('advertisement_data') || localStorage.getItem('ad_data');
            const hasData = cachedStr && cachedStr !== '[]';
            if (!force && hasData && this.isCacheFresh('advertisements', this._swrTtlMs)) {
                return { hasChanged: false, fromCache: true };
            }
            try {
                const res = await this.advertisements.list({ per_page: 250 });
                if (res && Array.isArray(res.data)) {
                    let existingList = [];
                    try {
                        existingList = JSON.parse(localStorage.getItem('advertisement_data') || localStorage.getItem('ad_data') || '[]') || [];
                    } catch (_) { existingList = []; }

                    const matchedLocalKeys = new Set();
                    const merged = res.data.map(row => {
                        const local = existingList.find(l =>
                            (l.db_id && String(l.db_id) === String(row.id)) ||
                            (l.id && String(l.id) === String(row.id)) ||
                            (row.campaign_name && l.display_name && l.display_name === row.campaign_name)
                        );
                        if (local) matchedLocalKeys.add(local.ad_id || String(local.db_id || local.id || ''));

                        const platforms = row.platform
                            ? String(row.platform).split(',').map(s => s.trim()).filter(Boolean)
                            : ((local && Array.isArray(local.platforms)) ? local.platforms : []);

                        return Object.assign({}, local || {}, {
                            id: row.id,
                            db_id: row.id,
                            ad_id: row.ad_id || row.campaign_id || (local && local.ad_id) || ('AD-' + String(row.id).padStart(5, '0')),
                            display_name: row.campaign_name || row.title || (local && local.display_name) || 'Campaign',
                            campaign_name: row.campaign_name || (local && local.display_name) || '',
                            vehicle_stock_no: row.vehicle_stock_no || (local && local.vehicle_stock_no) || '',
                            platform: row.platform || platforms.join(', '),
                            platforms: platforms,
                            budget: parseFloat(row.budget ?? local?.budget ?? 0) || 0,
                            actual_spend: parseFloat(row.actual_spend ?? local?.actual_spend ?? 0) || 0,
                            ad_start_date: row.start_date ? String(row.start_date).slice(0, 10) : ((local && local.ad_start_date) || ''),
                            end_date: row.end_date ? String(row.end_date).slice(0, 10) : ((local && local.end_date) || ''),
                            re_ad_date: row.re_ad_date ? String(row.re_ad_date).slice(0, 10) : ((local && local.re_ad_date) || ''),
                            responsible_person: row.responsible_person || (local && local.responsible_person) || '',
                            leads_generated: parseInt(row.leads_generated ?? local?.leads_generated ?? 0, 10) || 0,
                            views: parseInt(row.views ?? local?.views ?? 0, 10) || 0,
                            inquiries: parseInt(row.inquiries ?? local?.inquiries ?? 0, 10) || 0,
                            calls: parseInt(row.calls ?? local?.calls ?? 0, 10) || 0,
                            whatsapp_clicks: parseInt(row.whatsapp_clicks ?? local?.whatsapp_clicks ?? 0, 10) || 0,
                            sold_conversion: parseInt(row.sold_conversion ?? local?.sold_conversion ?? 0, 10) || 0,
                            status: row.status || (local && local.status) || 'Active',
                            remarks: row.remarks || (local && local.remarks) || '',
                            created_at: row.created_at || (local && local.created_at) || new Date().toISOString()
                        });
                    });

                    // Preserve unsynced local campaigns
                    existingList.forEach(local => {
                        const key = local.ad_id || String(local.db_id || local.id || '');
                        if (!local.db_id && !matchedLocalKeys.has(key)) {
                            merged.unshift(local);
                        }
                    });

                    const json = JSON.stringify(merged);
                    localStorage.setItem('advertisement_data', json);
                    localStorage.setItem('ad_data', json);
                }
                this.setCacheMeta('advertisements');
                return { hasChanged: true, fromCache: false };
            } catch (err) {
                console.error('[ErpApi] Failed to sync advertisements:', err);
                return { hasChanged: false, fromCache: true };
            }
        },

        /**
         * SWR Page Synchronizer:
         * 1. Immediate Render (0ms): If cached data exists in localStorage, UI displays instantly.
         * 2. Silent Revalidation: Queries backend in background if cache expired (> 45s).
         * 3. Zero-Flicker: Only re-renders DOM if backend data actually changed.
         */
        async syncCurrentPage(force = false) {
            if (_inFlightSyncPromise) {
                return _inFlightSyncPromise;
            }

            _inFlightSyncPromise = (async () => {
                try {
                    const now = Date.now();
                    let online = this.isOnline();
                    if (!online || (now - (this._lastHealthCheckAt || 0)) > 30000) {
                        online = await this.checkHealth();
                        this._lastHealthCheckAt = now;
                    }
                    if (!online) {
                        console.warn('[ErpApi] Backend not reachable at ' + API_BASE_URL);
                        return false;
                    }

                    const rawUrl = (window.location.pathname || '') + ' ' + (window.location.href || '');
                    const cleanUrl = rawUrl.toLowerCase().replace(/\\/g, '/');

                    if (cleanUrl.includes('lead-table') || cleanUrl.includes('lead_table')) {
                        const tbody = document.getElementById('leadTableBody');
                        const cached = localStorage.getItem('lead_data');
                        const hasCached = cached && JSON.parse(cached || '[]').length > 0;

                        // Only show spinner if literally NO data in cache yet
                        if (tbody && !hasCached) {
                            this.showTableLoader('leadTableBody', 10, 'Loading Live CRM Leads...');
                        }

                        const [leadsRes, staffRes] = await Promise.all([this.syncLeads(force), this.syncStaff(force)]);

                        // Re-render ONLY if data changed or first load
                        if (leadsRes.hasChanged || !hasCached) {
                            if (typeof window.loadLeads === 'function') {
                                const filterVal = document.getElementById('leadStatusFilter')?.value || 'all';
                                window.loadLeads(filterVal);
                            }
                        } else {
                            console.log('[ErpApi] SWR: Leads up to date (0 DOM mutations).');
                        }
                    } else if (cleanUrl.includes('customer-table') || cleanUrl.includes('customer_table')) {
                        const tbody = document.getElementById('customerTableBody');
                        const cached = localStorage.getItem('customer_data');
                        const hasCached = cached && JSON.parse(cached || '[]').length > 0;

                        if (tbody && !hasCached) {
                            this.showTableLoader('customerTableBody', 8, 'Loading Customer Directory...');
                        }

                        const custRes = await this.syncCustomers(force);
                        if (custRes.hasChanged || !hasCached) {
                            if (typeof window.loadCustomers === 'function') {
                                const type = document.getElementById('customerTypeFilter')?.value || 'all';
                                const kyc = document.getElementById('customerKycFilter')?.value || 'all';
                                window.loadCustomers(type, kyc);
                            }
                        } else {
                            console.log('[ErpApi] SWR: Customers up to date (0 DOM mutations).');
                        }
                    } else if (cleanUrl.includes('customer.html') || cleanUrl.includes('/customer')) {
                        const [staffRes, vehRes] = await Promise.all([this.syncStaff(force), this.syncVehicles(force)]);
                        if (staffRes.hasChanged && typeof window.loadStaffOptions === 'function') window.loadStaffOptions();
                        if (vehRes.hasChanged && typeof window.loadVehicleOptions === 'function') window.loadVehicleOptions();
                    } else if (cleanUrl.includes('vehicle-table') || cleanUrl.includes('vehicle_table')) {
                        const tbody = document.getElementById('vehicleTableBody');
                        const cached = localStorage.getItem('vehicle_data');
                        const hasCached = cached && JSON.parse(cached || '[]').length > 0;

                        if (tbody && !hasCached) {
                            this.showTableLoader('vehicleTableBody', 10, 'Loading Vehicle Fleet...');
                        }

                        const [vehRes, staffRes] = await Promise.all([this.syncVehicles(force), this.syncStaff(force)]);
                        if (vehRes.hasChanged || !hasCached) {
                            if (typeof window.loadVehicleInventoryTable === 'function') {
                                window.loadVehicleInventoryTable();
                            }
                        } else {
                            console.log('[ErpApi] SWR: Vehicles up to date (0 DOM mutations).');
                        }
                    } else if (cleanUrl.includes('vehicle.html') || cleanUrl.includes('/vehicle')) {
                        await Promise.all([this.syncVehicles(force), this.syncStaff(force)]);
                    } else if (cleanUrl.includes('salesperson-table') || cleanUrl.includes('salesperson_table') || cleanUrl.includes('staff-details')) {
                        const tbody = document.getElementById('staffTableBody');
                        const cached = localStorage.getItem('staff_data');
                        const hasCached = cached && JSON.parse(cached || '[]').length > 0;
                        if (tbody && !hasCached) this.showTableLoader('staffTableBody', 11, 'Loading Staff & HR Directory...');

                        const [staffRes, payRes] = await Promise.all([this.syncStaff(force), this.syncPayroll(force), this.syncSales(force)]);
                        if (typeof window.renderStaffDetailsPage === 'function') {
                            window.renderStaffDetailsPage();
                        } else if (staffRes.hasChanged || payRes.hasChanged || !hasCached) {
                            if (typeof window.loadSalespersons === 'function') window.loadSalespersons();
                        }
                    } else if (cleanUrl.includes('payroll')) {
                        const tbody = document.getElementById('payrollTableBody');
                        const cached = localStorage.getItem('salary_data');
                        const hasCached = cached && JSON.parse(cached || '[]').length > 0;
                        if (tbody && !hasCached) this.showTableLoader('payrollTableBody', 10, 'Loading Monthly Payroll...');

                        const [payRes] = await Promise.all([this.syncPayroll(force), this.syncStaff(force)]);
                        if ((payRes.hasChanged || !hasCached) && typeof window.loadMonthlyPayrollData === 'function') {
                            const picker = document.getElementById('payrollMonthPicker');
                            window.loadMonthlyPayrollData(picker ? picker.value : null);
                        }
                    } else if (cleanUrl.includes('sale-table') || cleanUrl.includes('sale_table')) {
                        const tbody = document.getElementById('saleTableBody');
                        const cached = localStorage.getItem('sale_data');
                        const hasCached = cached && JSON.parse(cached || '[]').length > 0;
                        if (tbody && !hasCached) this.showTableLoader('saleTableBody', 10, 'Loading Sales Records...');

                        const [saleRes] = await Promise.all([this.syncSales(force), this.syncVehicles(force), this.syncCustomers(force)]);
                        if ((saleRes.hasChanged || !hasCached) && typeof window.loadSales === 'function') window.loadSales();
                    } else if (cleanUrl.includes('sale.html') || cleanUrl.includes('/sale')) {
                        await Promise.all([this.syncSales(force), this.syncVehicles(force), this.syncCustomers(force)]);
                    } else if (cleanUrl.includes('expense-table') || cleanUrl.includes('expense_table')) {
                        const tbody = document.getElementById('expenseTableBody');
                        const cached = localStorage.getItem('expense_data');
                        const hasCached = cached && JSON.parse(cached || '[]').length > 0;
                        if (tbody && !hasCached) this.showTableLoader('expenseTableBody', 10, 'Loading Expense Ledger...');

                        const accRes = await this.syncAccounting(force);
                        if ((accRes.hasChanged || !hasCached) && typeof window.loadExpenseData === 'function') window.loadExpenseData();
                    } else if (cleanUrl.includes('report-table') || cleanUrl.includes('report_table')) {
                        const tbody = document.getElementById('reportTableBody');
                        const cached = localStorage.getItem('report_data');
                        const hasCached = cached && JSON.parse(cached || '[]').length > 0;
                        if (tbody && !hasCached) this.showTableLoader('reportTableBody', 8, 'Loading Executive Reports...');

                        await Promise.all([this.syncAccounting(force), this.syncSales(force)]);
                        if (typeof window.loadReports === 'function') window.loadReports();
                    } else if (cleanUrl.includes('reports-hub')) {
                        await Promise.all([
                            this.syncAccounting(force),
                            this.syncVehicles(force),
                            this.syncSales(force),
                            this.syncStaff(force),
                            this.syncPayroll(force)
                        ]);
                        if (typeof window.renderActiveStatutoryReport === 'function') {
                            window.renderActiveStatutoryReport(true);
                        }
                    } else if (cleanUrl.includes('bank-cash') || cleanUrl.includes('bank_cash')) {
                        await Promise.all([
                            this.syncAccounting(force),
                            this.syncSales(force),
                            this.syncPayroll(force)
                        ]);
                        if (typeof window.renderBankCashDashboard === 'function') {
                            window.renderBankCashDashboard();
                        }
                    } else if (cleanUrl.includes('accounting') || cleanUrl.includes('transaction') || cleanUrl.includes('vat') || cleanUrl.includes('settlement')) {
                        const govTbody = document.getElementById('govVatTableBody');
                        const txnTbody = document.getElementById('txnTableBody');
                        const vatTbody = document.getElementById('vatTableBody');
                        if (govTbody && !(JSON.parse(localStorage.getItem('gov_vat_data') || '[]').length > 0)) {
                            this.showTableLoader('govVatTableBody', 10, 'Loading Accounting Ledgers...');
                        }
                        if (txnTbody && !(JSON.parse(localStorage.getItem('transaction_data') || '[]').length > 0)) {
                            this.showTableLoader('txnTableBody', 11, 'Loading Transaction Ledger...');
                        }
                        if (vatTbody && !(JSON.parse(localStorage.getItem('gov_vat_data') || '[]').length > 0)) {
                            this.showTableLoader('vatTableBody', 9, 'Loading VAT Returns...');
                        }

                        const accRes = await this.syncAccounting(force);
                        if (accRes.hasChanged && typeof window.renderAllAccountingLedgers === 'function') {
                            window.renderAllAccountingLedgers();
                        }
                        if (typeof window.loadTransactions === 'function') window.loadTransactions();
                    } else if (cleanUrl.includes('admin-')) {
                        const usersTbody = document.getElementById('usersTableBody');
                        const approvalsTbody = document.getElementById('approvalsTableBody');
                        if (usersTbody && !(JSON.parse(localStorage.getItem('erp_users_data') || '[]').length > 0)) {
                            this.showTableLoader('usersTableBody', 8, 'Loading User Directory...');
                        }
                        if (approvalsTbody && !(JSON.parse(localStorage.getItem('erp_approval_requests') || '[]').length > 0)) {
                            this.showTableLoader('approvalsTableBody', 8, 'Loading Approval Queue...');
                        }

                        await this.syncAdmin(force);
                        if (typeof window.renderUsersTable === 'function') window.renderUsersTable();
                        if (typeof window.renderApprovalsTable === 'function') window.renderApprovalsTable();
                        if (typeof window.renderAuditTable === 'function') window.renderAuditTable();
                    } else if (cleanUrl.includes('insurance')) {
                        const tbody = document.getElementById('insuranceTableBody');
                        const cached = localStorage.getItem('insurance_data');
                        const hasCached = cached && JSON.parse(cached || '[]').length > 0;
                        if (tbody && !hasCached) this.showTableLoader('insuranceTableBody', 9, 'Loading Insurance Policies...');

                        await this.syncInsurance(force);
                        if (typeof window.renderInsuranceTable === 'function') window.renderInsuranceTable();
                    } else if (cleanUrl.includes('advertisement') || cleanUrl.includes('campaign')) {
                        const tbody = document.getElementById('adTableBody');
                        const cached = localStorage.getItem('advertisement_data');
                        const hasCached = cached && JSON.parse(cached || '[]').length > 0;
                        if (tbody && !hasCached) this.showTableLoader('adTableBody', 10, 'Loading Ad Campaigns...');

                        await this.syncAdvertisements(force);
                        if (typeof window.renderTable === 'function') window.renderTable();
                        else if (typeof window.renderCampaignTable === 'function') window.renderCampaignTable();
                    } else if (cleanUrl.includes('index.html') || cleanUrl.endsWith('/erp/') || cleanUrl.endsWith('/erp')) {
                        await Promise.all([this.syncVehicles(force), this.syncSales(force), this.syncLeads(force)]);
                        if (typeof window.loadDashboardStats === 'function') window.loadDashboardStats();
                    } else {
                        await Promise.all([this.syncVehicles(force), this.syncStaff(force)]);
                    }

                    window.dispatchEvent(new CustomEvent('sahara:data-synced', {
                        detail: { source: 'swr-sync', url: cleanUrl, timestamp: Date.now() }
                    }));

                    return true;
                } catch (err) {
                    console.error('[ErpApi] Error in syncCurrentPage:', err);
                    return false;
                } finally {
                    if (window.SaharaMotion && typeof window.SaharaMotion.finishProgress === 'function') {
                        window.SaharaMotion.finishProgress();
                    }
                    setTimeout(() => {
                        _inFlightSyncPromise = null;
                    }, 400);
                }
            })();

            return _inFlightSyncPromise;
        },

        async syncFromBackend(force = false) {
            return this.syncCurrentPage(force);
        },

        async syncAllModules() {
            try {
                const online = await this.checkHealth();
                if (!online) return false;
                this.invalidateCache();
                await Promise.all([
                    this.syncAccounting(true),
                    this.syncStaff(true),
                    this.syncPayroll(true),
                    this.syncVehicles(true),
                    this.syncSales(true),
                    this.syncCustomers(true),
                    this.syncLeads(true)
                ]);
                window.dispatchEvent(new CustomEvent('sahara:data-synced', {
                    detail: { source: 'laravel-backend-full', timestamp: Date.now() }
                }));
                return true;
            } catch (err) {
                console.error('[ErpApi] Error in syncAllModules:', err);
                return false;
            }
        }
    };

    let _inFlightSyncPromise = null;

    // Cross-tab instantaneous BroadcastChannel
    if (typeof BroadcastChannel !== 'undefined') {
        try {
            const syncChannel = new BroadcastChannel('sahara_erp_realtime_sync');
            syncChannel.onmessage = function (event) {
                if (event.data && event.data.type === 'DATA_MUTATED') {
                    ErpApi.invalidateCache(event.data.module);
                    ErpApi.syncCurrentPage(true);
                }
            };
            ErpApi.broadcastMutation = function (moduleKey) {
                try {
                    syncChannel.postMessage({ type: 'DATA_MUTATED', module: moduleKey, timestamp: Date.now() });
                } catch (e) {}
            };
        } catch (e) {
            ErpApi.broadcastMutation = function () {};
        }
    } else {
        ErpApi.broadcastMutation = function () {};
    }

    function hasActiveAuthSession() {
        try {
            const p = (window.location && window.location.pathname) ? window.location.pathname.split('/').pop() : '';
            if (p === 'login.html') return false;
            if (localStorage.getItem('erp_logged_out') === '1') return false;
            const raw = localStorage.getItem('erp_active_session');
            if (!raw) return false;
            const sess = JSON.parse(raw);
            if (!sess || !sess.username || !sess.role) return false;
            if (sess.expires_at && Date.now() > Number(sess.expires_at)) return false;
            if (window.location && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
                const hasCookie = document.cookie.split(';').some(c => c.trim().indexOf('sahara_erp_live=1') === 0);
                if (!hasCookie) return false;
            }
            return true;
        } catch (e) {
            return false;
        }
    }

    // Multi-User Zero-Delay Engine & Network Recovery Setup
    function startOfflineRecoveryPoll() {
        if (offlineRecoveryTimer) return;
        offlineRecoveryTimer = setInterval(function () {
            if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
            ErpApi.checkHealth().then(ok => {
                if (ok) {
                    clearInterval(offlineRecoveryTimer);
                    offlineRecoveryTimer = null;
                    if (hasActiveAuthSession()) ErpApi.syncCurrentPage(true);
                }
            });
        }, 10000);
    }

    window.addEventListener('online', function () {
        ErpApi.checkHealth().then(ok => {
            if (ok && hasActiveAuthSession()) {
                ErpApi.syncCurrentPage(true);
            }
        });
    });

    window.addEventListener('offline', function () {
        isConnected = false;
        try { window.dispatchEvent(new CustomEvent('sahara:network-state', { detail: { online: false, reason: 'browser-offline' } })); } catch (e) {}
        startOfflineRecoveryPoll();
    });

    ErpApi.checkHealth().then(connected => {
        if (connected) {
            console.log('%c[Sahara ERP] Zero-Delay Multi-User Engine Active (Instant Sync + Live Heartbeat)', 'color: #10B981; font-weight: bold;');
            if (!hasActiveAuthSession()) return;
            ErpApi.syncCurrentPage(true);

            // Revalidate on tab focus / app switch (throttled & deduplicated)
            let lastFocusSync = Date.now();
            const handleTabWake = () => {
                if (!hasActiveAuthSession()) return;
                const now = Date.now();
                if (now - lastFocusSync < 5000) return;
                lastFocusSync = now;
                if (document.visibilityState === 'visible') {
                    ErpApi.syncCurrentPage(false);
                }
            };
            window.addEventListener('focus', handleTabWake);
            document.addEventListener('visibilitychange', handleTabWake);

            // Background Heartbeat: Polls every 60 seconds when tab is visible
            setInterval(function () {
                if (document.visibilityState === 'visible' && ErpApi.isOnline() && hasActiveAuthSession()) {
                    ErpApi.syncCurrentPage(false);
                }
            }, 60000);
        } else {
            console.warn('[Sahara ERP] Backend/Internet offline. Entering View-Only Mode until connected.');
            startOfflineRecoveryPoll();
        }
    });

    /**
     * Upload a single file to POST /api/upload and return { url, path, name, size }
     */
    ErpApi.uploadFile = async function (file, folder = 'general') {
        if (!file) return null;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            try { window.dispatchEvent(new CustomEvent('sahara:network-state', { detail: { online: false, reason: 'write-blocked' } })); } catch (e) {}
            throw new Error('Internet connection required to upload files.');
        }
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', folder);
        const base = (ErpApi.baseUrl || '/api').replace(/\/+$/, '');
        const token = localStorage.getItem('sahara_auth_token') || localStorage.getItem('auth_token') || '';
        const headers = token ? { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' } : { 'Accept': 'application/json' };
        const res = await fetch(`${base}/upload`, { method: 'POST', headers, body: fd });
        if (!res.ok) throw new Error(`Upload failed (${res.status})`);
        return await res.json();
    };

    /**
     * Upload a FileList / Array of Files and return array of { name, url, path, size }
     */
    ErpApi.uploadFiles = async function (files, folder = 'general') {
        if (!files || !files.length) return [];
        const list = Array.from(files);
        const results = [];
        for (const f of list) {
            const uploaded = await ErpApi.uploadFile(f, folder);
            if (uploaded && uploaded.url) {
                results.push({ name: uploaded.name || f.name, url: uploaded.url, path: uploaded.path, size: uploaded.size || f.size });
            }
        }
        return results;
    };

    window.ErpApi = ErpApi;
    window.SaharaAPI = ErpApi;
})(window);
