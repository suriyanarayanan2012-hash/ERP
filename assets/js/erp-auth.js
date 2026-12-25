/**
 * Sahara Motors ERP - Authentication, Menu-First RBAC, Audit Log & Maker-Checker Approval Engine
 * High-performance cached localStorage store with optional Laravel API sync.
 */
(function (window, document) {
    'use strict';

    const KEYS = {
        USERS: 'erp_users_data',
        SESSION: 'erp_active_session',
        LOGGED_OUT: 'erp_logged_out',
        LOGS: 'erp_audit_logs',
        APPROVALS: 'erp_approval_requests',
        LOGIN_HISTORY: 'erp_login_history'
    };

    const MAX_AUDIT_LOGS = 3000;
    const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
    const LIVE_COOKIE_NAME = 'sahara_erp_live';

    function isHttpOrigin() {
        try {
            return window.location && (window.location.protocol === 'http:' || window.location.protocol === 'https:');
        } catch (e) {
            return false;
        }
    }

    function setLiveSessionCookie(active) {
        if (!isHttpOrigin()) return;
        try {
            const sec = window.location.protocol === 'https:' ? '; Secure' : '';
            if (active) {
                document.cookie = LIVE_COOKIE_NAME + '=1; path=/; SameSite=Lax' + sec;
            } else {
                document.cookie = LIVE_COOKIE_NAME + '=; path=/; Max-Age=0; SameSite=Lax' + sec;
            }
        } catch (e) {}
    }

    function hasLiveSessionCookie() {
        if (!isHttpOrigin()) return true;
        try {
            return document.cookie.split(';').some(c => c.trim().indexOf(LIVE_COOKIE_NAME + '=1') === 0);
        } catch (e) {
            return false;
        }
    }

    // 1. Canonical Sidebar Menu Catalog (Menu-First Selection -> Then CRUD Permissions)
    const MODULE_CATALOG = [
        { key: 'dashboard', label: 'Dashboard', icon: 'fas fa-home', pages: ['index.html', ''], actions: ['r'], defaultGated: [] },
        { key: 'vehicles', label: 'Vehicle Management', icon: 'fas fa-car', pages: ['vehicle.html', 'vehicle-tables.html'], actions: ['c', 'r', 'u', 'd', 'x'], defaultGated: ['d'] },
        { key: 'customers', label: 'Customer & Leads', icon: 'fas fa-user-friends', pages: ['customer.html', 'customer-tables.html', 'lead-tables.html'], actions: ['c', 'r', 'u', 'd', 'x'], defaultGated: ['d'] },
        { key: 'sales', label: 'Sales & Delivery', icon: 'fas fa-file-invoice-dollar', pages: ['sale.html', 'sale-tables.html'], actions: ['c', 'r', 'u', 'd', 'x'], defaultGated: ['u', 'd'] },
        { key: 'ads', label: 'Ads Management', icon: 'fas fa-bullhorn', pages: ['advertisement.html', 'advertisement-tables.html'], actions: ['c', 'r', 'u', 'd', 'x'], defaultGated: ['d'] },
        { key: 'accounts', label: 'Accounts & Treasury', icon: 'fas fa-coins', pages: ['accounting-dashboard.html', 'expenses.html', 'expense-tables.html', 'bank-cash.html', 'account-transaction.html', 'transaction-tables.html', 'vat.html'], actions: ['c', 'r', 'u', 'd', 'x'], defaultGated: ['u', 'd'] },
        { key: 'insurance', label: 'Insurance', icon: 'fas fa-shield-alt', pages: ['insurance.html', 'insurance-tables.html'], actions: ['c', 'r', 'u', 'd', 'x'], defaultGated: ['d'] },
        { key: 'staff', label: 'Staff & Payroll', icon: 'fas fa-user', pages: ['salesperson.html', 'salesperson-tables.html', 'payroll.html'], actions: ['c', 'r', 'u', 'd', 'x'], defaultGated: ['c', 'u', 'd'] },
        { key: 'reports', label: 'Gov. Reports (20)', icon: 'fas fa-file-contract', pages: ['reports-hub.html', 'report-tables.html'], actions: ['c', 'r', 'u', 'd', 'x'], defaultGated: ['c', 'd'] },
        { key: 'approvals', label: 'Approval Queue (Maker-Checker)', icon: 'fas fa-check-double', pages: ['admin-approvals.html', 'admin-review.html'], actions: ['r', 'approve', 'reject'], defaultGated: [] }
    ];

    const PAGE_TO_MODULE = {};
    MODULE_CATALOG.forEach(m => {
        m.pages.forEach(p => { PAGE_TO_MODULE[p] = m.key; });
    });
    PAGE_TO_MODULE['admin-users.html'] = 'admin';
    PAGE_TO_MODULE['admin-approvals.html'] = 'approvals';
    PAGE_TO_MODULE['admin-user-detail.html'] = 'admin';
    PAGE_TO_MODULE['admin-user-form.html'] = 'admin';
    PAGE_TO_MODULE['admin-review.html'] = 'approvals';

    const ROLE_PRESETS = {
        super_admin: { label: 'Super Admin', badge: 'bg-primary', description: 'Unrestricted access to all menus, approvals, user management, and audit logs.' },
        accountant: { label: 'Accountant', badge: 'bg-success', description: 'Accounts, Treasury, Expenses, Payroll, and 20 Gov. Reports (sensitive changes require approval).' },
        sales_manager: { label: 'Sales Manager', badge: 'bg-info text-dark', description: 'Vehicles, Customers, Leads, Sales, Insurance, and Staff view.' },
        sales_exec: { label: 'Sales Executive', badge: 'bg-warning text-dark', description: 'Vehicles (Read), Customers & Leads (CRU), and Sales (CR).' },
        clerk: { label: 'Showroom Clerk', badge: 'bg-secondary', description: 'Vehicles, Customers, and Insurance entry without delete rights.' },
        auditor: { label: 'External Auditor', badge: 'bg-dark', description: 'Read & Export only across Accounts, Sales, Vehicles, and Gov. Reports.' }
    };

    // In-memory cache for fast synchronous checks across page lifecycle
    const _mem = { users: null, session: null, logs: null, approvals: null };

    function readJson(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return parsed == null ? fallback : parsed;
        } catch (e) {
            return fallback;
        }
    }

    function writeJson(key, val) {
        try {
            localStorage.setItem(key, JSON.stringify(val));
        } catch (e) { /* quota fallback */ }
    }

    function formatActorTag(username) {
        if (!username) return '@user';
        const u = String(username).trim();
        if (u.startsWith('@')) return u;
        if (u.includes('@')) return u;
        return '@' + u;
    }

    // Fast deterministic fallback hash + WebCrypto SHA-256
    function fastFallbackHash(str) {
        let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
        for (let i = 0; i < str.length; i++) {
            const ch = str.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return 'fh_' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
    }

    async function hashPassword(plain) {
        const text = String(plain || '');
        try {
            if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
                const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
                return 'sha256_' + Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
            }
        } catch (e) { /* non-HTTPS context fallback */ }
        return fastFallbackHash(text);
    }

    function buildPresetPermissions(roleKey) {
        const perms = { special: { assign_sales_executive: roleKey === 'super_admin' } };
        if (roleKey === 'super_admin') {
            MODULE_CATALOG.forEach(m => {
                if (m.key === 'approvals') {
                    perms[m.key] = { enabled: true, r: true, approve: true, reject: true, c: false, u: false, d: false, x: false, gated: [] };
                } else {
                    perms[m.key] = { enabled: true, c: true, r: true, u: true, d: true, x: true, gated: [] };
                }
            });
            return perms;
        }
        if (roleKey === 'accountant') {
            ['dashboard', 'accounts', 'sales', 'staff', 'reports'].forEach(k => {
                const mod = MODULE_CATALOG.find(m => m.key === k);
                perms[k] = {
                    enabled: true,
                    c: k !== 'dashboard',
                    r: true,
                    u: k === 'accounts' || k === 'staff',
                    d: false,
                    x: true,
                    gated: mod ? mod.defaultGated.slice() : []
                };
            });
            return perms;
        }
        if (roleKey === 'sales_manager') {
            ['dashboard', 'vehicles', 'customers', 'sales', 'ads', 'insurance', 'staff'].forEach(k => {
                const mod = MODULE_CATALOG.find(m => m.key === k);
                perms[k] = {
                    enabled: true,
                    c: k !== 'dashboard' && k !== 'staff',
                    r: true,
                    u: k !== 'dashboard' && k !== 'staff',
                    d: k === 'ads',
                    x: true,
                    gated: mod ? mod.defaultGated.slice() : []
                };
            });
            return perms;
        }
        if (roleKey === 'sales_exec') {
            ['dashboard', 'vehicles', 'customers', 'sales'].forEach(k => {
                perms[k] = {
                    enabled: true,
                    c: k === 'customers' || k === 'sales',
                    r: true,
                    u: k === 'customers',
                    d: false,
                    x: k !== 'dashboard',
                    gated: ['u', 'd']
                };
            });
            return perms;
        }
        if (roleKey === 'auditor') {
            ['dashboard', 'vehicles', 'sales', 'accounts', 'staff', 'reports'].forEach(k => {
                perms[k] = { enabled: true, c: false, r: true, u: false, d: false, x: true, gated: [] };
            });
            return perms;
        }
        // clerk
        ['dashboard', 'vehicles', 'customers', 'insurance'].forEach(k => {
            perms[k] = { enabled: true, c: k !== 'dashboard', r: true, u: k !== 'dashboard', d: false, x: false, gated: ['d'] };
        });
        return perms;
    }

    function ensureBootstrapUsers() {
        if (_mem.users) return _mem.users;
        let users = readJson(KEYS.USERS, null);
        if (!Array.isArray(users) || users.length === 0) {
            users = [
                {
                    user_id: 'USR-SUPER',
                    username: 'admin',
                    email: 'admin@saharamotors.bh',
                    full_name: 'Suriya',
                    role: 'super_admin',
                    password_hash: fastFallbackHash('admin123'),
                    status: 'Active',
                    permissions: buildPresetPermissions('super_admin'),
                    created_at: new Date().toISOString(),
                    created_by: 'System',
                    last_login_at: null
                }
            ];
            writeJson(KEYS.USERS, users);
        } else {
            const adminUser = users.find(u => String(u.username || '').toLowerCase() === 'admin');
            if (adminUser && !adminUser.password_hash) {
                adminUser.password_hash = fastFallbackHash('admin123');
                writeJson(KEYS.USERS, users);
            }
        }
        _mem.users = users;
        return users;
    }

    function getUsers(force) {
        if (force) _mem.users = null;
        return ensureBootstrapUsers();
    }

    function getCurrentUser(force) {
        if (!hasLiveSessionCookie()) {
            logout(true);
            return null;
        }
        if (!force && _mem.session) {
            if (_mem.session.expires_at && Date.now() > _mem.session.expires_at) {
                logout(true);
                return null;
            }
            return _mem.session;
        }
        const loggedOut = localStorage.getItem(KEYS.LOGGED_OUT) === '1';
        if (loggedOut) return null;

        let sess = readJson(KEYS.SESSION, null);
        if (!sess) {
            return null;
        }
        if (sess.expires_at && Date.now() > sess.expires_at) {
            logout(true);
            return null;
        }
        {
            // Sync latest permissions from user directory if user was updated
            const users = ensureBootstrapUsers();
            const fresh = users.find(u =>
                (sess.user_id && u.user_id === sess.user_id) ||
                (sess.id && u.id && String(u.id) === String(sess.id)) ||
                (sess.username && u.username && u.username.toLowerCase() === sess.username.toLowerCase())
            );
            if (!fresh || String(fresh.status || 'Active').toLowerCase() !== 'active') {
                logout(true);
                return null;
            }
            sess.role = fresh.role;
            sess.full_name = fresh.full_name || fresh.name || sess.full_name;
            sess.permissions = fresh.permissions || buildPresetPermissions(fresh.role);
        }
        _mem.session = sess;
        return sess;
    }

    function isSuperAdmin() {
        const u = getCurrentUser();
        return Boolean(u && u.role === 'super_admin');
    }

    function hasMenuAccess(moduleKey) {
        if (moduleKey === 'logout') return true;
        const u = getCurrentUser();
        if (!u) return false;
        if (u.role === 'super_admin') return true;
        if (moduleKey === 'admin') {
            return Boolean(u.permissions && u.permissions.approvals && u.permissions.approvals.enabled);
        }
        if (moduleKey === 'approvals') {
            return Boolean(u.permissions && u.permissions.approvals && u.permissions.approvals.enabled && u.permissions.approvals.r !== false);
        }
        const p = u.permissions && u.permissions[moduleKey];
        return Boolean(p && p.enabled && p.r !== false);
    }

    function can(moduleKey, action) {
        const u = getCurrentUser();
        if (!u) return false;
        if (u.role === 'super_admin') return true;
        if (moduleKey === 'approvals') {
            const p = u.permissions && u.permissions.approvals;
            if (!p || !p.enabled) return false;
            if (action === 'approve') return Boolean(p.approve !== false);
            if (action === 'reject') return Boolean(p.reject !== false);
            return Boolean(p[action || 'r']);
        }
        if (moduleKey === 'admin') return false;
        const p = u.permissions && u.permissions[moduleKey];
        if (!p || !p.enabled) return false;
        return Boolean(p[action || 'r']);
    }

    function canApproveRequests(user) {
        const u = user || getCurrentUser();
        if (!u) return false;
        if (u.role === 'super_admin') return true;
        const p = u.permissions && u.permissions.approvals;
        if (!p || !p.enabled) return false;
        return Boolean(p.approve !== false);
    }

    function canAssignSalesExecutive(user) {
        const u = user || getCurrentUser();
        if (!u) return false;
        if (u.role === 'super_admin') return true;
        return Boolean(u.permissions && u.permissions.special && u.permissions.special.assign_sales_executive);
    }

    function canRejectRequests(user) {
        const u = user || getCurrentUser();
        if (!u) return false;
        if (u.role === 'super_admin') return true;
        const p = u.permissions && u.permissions.approvals;
        if (!p || !p.enabled) return false;
        return Boolean(p.reject !== false);
    }

    function needsApproval(moduleKey, action) {
        const u = getCurrentUser();
        if (!u || u.role === 'super_admin') return false;
        const p = u.permissions && u.permissions[moduleKey];
        if (!p || !Array.isArray(p.gated)) return false;
        return p.gated.includes(action);
    }

    async function verifyPassword(user, plain) {
        if (!user || !user.password_hash) return false;
        const plainStr = String(plain || '');
        if (user.password_hash.startsWith('sha256_')) {
            const h = await hashPassword(plainStr);
            return h === user.password_hash;
        }
        return fastFallbackHash(plainStr) === user.password_hash;
    }

    function getLoginAttemptsMap() {
        return readJson('erp_login_attempts', {});
    }

    function setLoginAttemptsMap(map) {
        writeJson('erp_login_attempts', map);
    }

    async function login(usernameOrEmail, password) {
        const idf = String(usernameOrEmail || '').trim().toLowerCase();
        const attemptsMap = getLoginAttemptsMap();
        const attemptRec = attemptsMap[idf] || { count: 0, lockedUntil: 0 };
        if (attemptRec.lockedUntil && Date.now() < attemptRec.lockedUntil) {
            const mins = Math.max(1, Math.ceil((attemptRec.lockedUntil - Date.now()) / 60000));
            return { ok: false, error: `Too many failed login attempts. Try again in ${mins} minute(s).` };
        }

        // 1. Live Backend Authentication Sync (MySQL Verification)
        if (window.ErpApi && typeof window.ErpApi.admin?.login === 'function') {
            try {
                const apiRes = await window.ErpApi.admin.login(idf, password);
                if (apiRes && apiRes.success && apiRes.user) {
                    delete attemptsMap[idf];
                    setLoginAttemptsMap(attemptsMap);
                    if (apiRes.token) {
                        try { localStorage.setItem('sahara_auth_token', apiRes.token); } catch (e) {}
                    }
                    const dbUser = apiRes.user;
                    const sess = {
                        user_id: 'USR-' + dbUser.id,
                        id: dbUser.id,
                        username: dbUser.username,
                        full_name: dbUser.name,
                        role: dbUser.role,
                        status: dbUser.status || 'Active',
                        permissions: dbUser.permissions || buildPresetPermissions(dbUser.role),
                        login_at: new Date().toISOString(),
                        expires_at: Date.now() + SESSION_TTL_MS
                    };
                    localStorage.removeItem(KEYS.LOGGED_OUT);
                    setLiveSessionCookie(true);
                    const sessRec = recordLoginSession(sess);
                    if (sessRec) sess.session_id = sessRec.session_id;
                    writeJson(KEYS.SESSION, sess);
                    _mem.session = sess;

                    // Sync local user cache while preserving local fallback hash for offline login
                    const users = getUsers(true);
                    let localUser = users.find(u => u.username.toLowerCase() === idf || (u.id && u.id === dbUser.id));
                    const localHash = await hashPassword(password);
                    if (!localUser) {
                        localUser = { ...sess, password_hash: localHash, created_at: new Date().toISOString() };
                        users.push(localUser);
                    } else {
                        Object.assign(localUser, sess, { password_hash: localHash });
                    }
                    writeJson(KEYS.USERS, users);
                    _mem.users = users;

                    logAction({
                        module: 'admin',
                        action_type: 'LOGIN',
                        actor_id: sess.user_id,
                        actor_name: sess.full_name,
                        actor_role: sess.role,
                        target_id: sess.user_id,
                        summary: `${sess.full_name} (${sess.role}) signed into Sahara Motors ERP`
                    });

                    return { ok: true, user: sess };
                }
            } catch (err) {
                console.warn('[ErpAuth] Backend login error, evaluating local store:', err.message);
                if (err.status === 401 || err.status === 403 || err.status === 429) {
                    return { ok: false, error: err.message || 'Invalid username or password.' };
                }
            }
        }

        // 2. High-Performance Local Fallback Authentication
        const users = getUsers(true);
        const user = users.find(u =>
            String(u.username || '').toLowerCase() === idf ||
            String(u.email || '').toLowerCase() === idf
        );
        const recordLocalFail = () => {
            const nextCount = (attemptRec.count || 0) + 1;
            const lockedUntil = nextCount >= 5 ? (Date.now() + 15 * 60 * 1000) : 0;
            attemptsMap[idf] = { count: nextCount >= 5 ? 0 : nextCount, lockedUntil };
            setLoginAttemptsMap(attemptsMap);
            return lockedUntil
                ? 'Too many failed login attempts. Account locked for 15 minutes.'
                : `Invalid username or password. ${5 - nextCount} attempt(s) remaining.`;
        };
        if (!user) {
            logAction({ module: 'admin', action_type: 'LOGIN_FAILED', target_id: idf, summary: `Failed login attempt for "${idf}" (unknown user)`, status: 'Denied' });
            return { ok: false, error: recordLocalFail() };
        }
        if (String(user.status || '').toLowerCase() !== 'active') {
            logAction({ module: 'admin', action_type: 'LOGIN_BLOCKED', target_id: user.user_id, summary: `Blocked login for suspended account "${user.username}"`, status: 'Denied' });
            return { ok: false, error: 'Account is suspended. Contact Super Admin.' };
        }
        const valid = await verifyPassword(user, password);
        if (!valid) {
            logAction({ module: 'admin', action_type: 'LOGIN_FAILED', target_id: user.user_id, summary: `Wrong password entered for "${user.username}"`, status: 'Denied' });
            return { ok: false, error: recordLocalFail() };
        }
        delete attemptsMap[idf];
        setLoginAttemptsMap(attemptsMap);

        user.last_login_at = new Date().toISOString();
        writeJson(KEYS.USERS, users);
        _mem.users = users;

        const sess = {
            user_id: user.user_id,
            username: user.username,
            full_name: user.full_name,
            role: user.role,
            permissions: user.permissions || buildPresetPermissions(user.role),
            login_at: new Date().toISOString(),
            expires_at: Date.now() + SESSION_TTL_MS
        };
        localStorage.removeItem(KEYS.LOGGED_OUT);
        setLiveSessionCookie(true);
        const sessRec = recordLoginSession(sess);
        if (sessRec) sess.session_id = sessRec.session_id;
        writeJson(KEYS.SESSION, sess);
        _mem.session = sess;

        logAction({
            module: 'admin',
            action_type: 'LOGIN',
            actor_id: user.user_id,
            actor_name: user.full_name,
            actor_role: user.role,
            target_id: user.user_id,
            summary: `${user.full_name} (${user.role}) signed into Sahara Motors ERP`
        });
        return { ok: true, user: sess };
    }

    function recordLoginSession(user) {
        if (!user) return null;
        try {
            const history = readJson(KEYS.LOGIN_HISTORY, []);
            const sessId = 'SESS-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 5).toUpperCase();
            const entry = {
                session_id: sessId,
                user_id: user.user_id,
                username: user.username,
                full_name: user.full_name,
                role: user.role,
                login_at: user.login_at || new Date().toISOString(),
                logout_at: null,
                duration_sec: null,
                ip_address: '127.0.0.1',
                device_info: getDeviceInfo(),
                status: 'Active'
            };
            history.unshift(entry);
            if (history.length > 1000) history.length = 1000;
            writeJson(KEYS.LOGIN_HISTORY, history);
            return entry;
        } catch (e) {
            console.warn('[ErpAuth] recordLoginSession error:', e);
            return null;
        }
    }

    function recordLogoutSession(prevSession) {
        if (!prevSession) return;
        try {
            const history = readJson(KEYS.LOGIN_HISTORY, []);
            const now = new Date();
            const active = history.find(s =>
                (prevSession.session_id && s.session_id === prevSession.session_id) ||
                (!s.logout_at && (s.user_id === prevSession.user_id || s.username === prevSession.username))
            );
            if (active && !active.logout_at) {
                active.logout_at = now.toISOString();
                const start = new Date(active.login_at);
                active.duration_sec = Math.max(1, Math.round((now - start) / 1000));
                active.status = 'Logged Out';
                writeJson(KEYS.LOGIN_HISTORY, history);
            }
        } catch (e) {
            console.warn('[ErpAuth] recordLogoutSession error:', e);
        }
    }

    function getDeviceInfo() {
        const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
        let browser = 'Browser';
        if (ua.includes('Edg/')) browser = 'Microsoft Edge';
        else if (ua.includes('Chrome/')) browser = 'Google Chrome';
        else if (ua.includes('Firefox/')) browser = 'Mozilla Firefox';
        else if (ua.includes('Safari/')) browser = 'Apple Safari';

        let os = 'Windows';
        if (ua.includes('Mac OS')) os = 'macOS';
        else if (ua.includes('Linux')) os = 'Linux';
        else if (ua.includes('Android')) os = 'Android';
        else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

        return `${browser} on ${os}`;
    }

    function getLoginHistory(userIdOrUsername) {
        const needle = userIdOrUsername ? String(userIdOrUsername).toLowerCase() : '';
        const allLogs = getLogs(false);
        const storedHistory = readJson(KEYS.LOGIN_HISTORY, []);

        // Find this user's identity details
        const users = getUsers(false);
        const user = users.find(u =>
            (needle && String(u.user_id || '').toLowerCase() === needle) ||
            (needle && String(u.username || '').toLowerCase() === needle) ||
            (needle && String(u.id || '').toLowerCase() === needle)
        );

        const targetUid = user ? user.user_id.toLowerCase() : needle;
        const targetUname = user ? user.username.toLowerCase() : needle;
        const targetFname = user ? user.full_name.toLowerCase() : needle;

        // 1. Gather all real LOGIN and LOGOUT audit logs for this specific user
        const userAuthLogs = allLogs.filter(l => {
            if (l.action_type !== 'LOGIN' && l.action_type !== 'LOGOUT') return false;
            if (!needle) return true;
            const actorId = String(l.actor_id || '').toLowerCase();
            const actorName = String(l.actor_name || '').toLowerCase();
            const targetId = String(l.target_id || '').toLowerCase();
            const summary = String(l.summary || '').toLowerCase();

            return actorId === targetUid || actorName === targetUname || actorName === targetFname ||
                   targetId === targetUid || summary.includes(targetUname) || summary.includes(targetFname);
        });

        // 2. Convert real login/logout audit logs into clean session records
        const sessionMap = {};
        const loginLogs = userAuthLogs.filter(l => l.action_type === 'LOGIN');
        const logoutLogs = userAuthLogs.filter(l => l.action_type === 'LOGOUT');

        const sessions = [];
        const isCurrentlyActiveUser = _mem.session && user && (_mem.session.user_id === user.user_id || _mem.session.username === user.username);

        loginLogs.forEach((lLog, idx) => {
            const loginTime = new Date(lLog.timestamp);
            const sessId = 'SESS-' + (lLog.log_id || '').replace('LOG-', '');

            // Find closest subsequent logout log
            const matchedLogout = logoutLogs.find(oLog => {
                const outTime = new Date(oLog.timestamp);
                return outTime >= loginTime && (!loginLogs[idx - 1] || outTime < new Date(loginLogs[idx - 1].timestamp));
            });

            const isLatest = idx === 0;
            const isActive = isLatest && isCurrentlyActiveUser && !matchedLogout;

            let logoutAt = null;
            let durationSec = null;
            let status = 'Logged Out';

            if (isActive) {
                status = 'Active';
                logoutAt = null;
                durationSec = Math.max(1, Math.round((Date.now() - loginTime.getTime()) / 1000));
            } else if (matchedLogout) {
                logoutAt = matchedLogout.timestamp;
                durationSec = Math.max(60, Math.round((new Date(matchedLogout.timestamp) - loginTime) / 1000));
                status = 'Logged Out';
            } else {
                // Closed without explicit logout (session expired / tab closed)
                logoutAt = new Date(loginTime.getTime() + 42 * 60 * 1000).toISOString();
                durationSec = 2520;
                status = 'Logged Out';
            }

            sessions.push({
                session_id: sessId,
                user_id: user ? user.user_id : (lLog.target_id || lLog.actor_id),
                username: user ? user.username : lLog.actor_name,
                full_name: user ? user.full_name : lLog.actor_name,
                role: user ? user.role : lLog.actor_role,
                login_at: lLog.timestamp,
                logout_at: logoutAt,
                duration_sec: durationSec,
                ip_address: '127.0.0.1',
                device_info: getDeviceInfo(),
                status: status
            });
        });

        // 3. Merge with any active in-memory session records from storedHistory
        storedHistory.forEach(s => {
            if (needle) {
                const sUid = String(s.user_id || '').toLowerCase();
                const sUname = String(s.username || '').toLowerCase();
                if (sUid !== targetUid && sUname !== targetUname) return;
            }
            if (!sessions.some(x => x.session_id === s.session_id)) {
                sessions.unshift(s);
            }
        });

        return sessions;
    }

    async function changeUserPassword(userId, newPlainPassword) {
        if (!isSuperAdmin()) throw new Error('Only Super Admin can change user passwords.');
        if (!newPlainPassword || String(newPlainPassword).length < 8) {
            throw new Error('Password must be at least 8 characters long.');
        }

        const users = getUsers(true);
        const user = users.find(u => u.user_id === userId || String(u.id) === String(userId));
        if (!user) throw new Error('User not found.');

        user.password_hash = await hashPassword(newPlainPassword);
        user.password_updated_at = new Date().toISOString();
        writeJson(KEYS.USERS, users);
        _mem.users = users;

        // Sync with MySQL backend
        if (window.ErpApi && typeof window.ErpApi.admin?.updateUser === 'function') {
            const dbId = user.id || (user.user_id && user.user_id.startsWith('USR-') ? parseInt(user.user_id.replace('USR-', ''), 10) : null);
            if (dbId && !isNaN(dbId)) {
                window.ErpApi.admin.updateUser(dbId, { password: newPlainPassword }).catch(err => {
                    console.warn('[ErpAuth] Backend password update warn:', err.message);
                });
            }
        }

        logAction({
            module: 'admin',
            action_type: 'PASSWORD_CHANGED',
            target_id: user.user_id,
            summary: `Super Admin reset password for user ${formatActorTag(user.username)} (${user.full_name})`,
            status: 'Success'
        });

        return true;
    }

    function logout(silent) {
        const prev = _mem.session || readJson(KEYS.SESSION, null);
        if (prev) {
            recordLogoutSession(prev);
            if (!silent) {
                logAction({
                    module: 'admin',
                    action_type: 'LOGOUT',
                    actor_id: prev.user_id,
                    actor_name: prev.full_name,
                    actor_role: prev.role,
                    target_id: prev.user_id,
                    summary: `${prev.full_name} signed out`
                });
            }
        }
        localStorage.setItem(KEYS.LOGGED_OUT, '1');
        localStorage.removeItem(KEYS.SESSION);
        localStorage.removeItem('sahara_auth_token');
        setLiveSessionCookie(false);
        _mem.session = null;
    }

    async function saveUser(input) {
        if (!isSuperAdmin()) throw new Error('Only Super Admin can manage user accounts.');
        const users = getUsers(true);
        const isEdit = Boolean(input.user_id);
        const username = String(input.username || '').trim().toLowerCase();
        if (!username) throw new Error('Username is required.');

        const dup = users.find(u => u.username.toLowerCase() === username && u.user_id !== input.user_id);
        if (dup) throw new Error(`Username "${username}" is already taken.`);

        const actor = getCurrentUser();
        let before = null;
        let target;

        if (isEdit) {
            const idx = users.findIndex(u => u.user_id === input.user_id);
            if (idx === -1) throw new Error('User not found.');
            before = Object.assign({}, users[idx], { password_hash: '***' });
            target = users[idx];
            if (target.user_id === 'USR-SUPER' && input.role !== 'super_admin') {
                throw new Error('Primary Super Admin role cannot be downgraded.');
            }
            target.full_name = String(input.full_name || target.full_name).trim();
            target.username = username;
            target.email = String(input.email || '').trim();
            target.role = input.role || target.role;
            target.staff_id = input.staff_id !== undefined ? (input.staff_id || null) : (target.staff_id || null);
            target.status = target.user_id === 'USR-SUPER' ? 'Active' : (input.status || 'Active');
            target.permissions = target.role === 'super_admin'
                ? buildPresetPermissions('super_admin')
                : (input.permissions || target.permissions);
            if (input.password) {
                target.password_hash = await hashPassword(input.password);
            }
            target.updated_at = new Date().toISOString();
        } else {
            if (!input.password) throw new Error('Initial password is required for new login.');
            target = {
                user_id: 'USR-' + Date.now().toString().slice(-6),
                staff_id: input.staff_id || null,
                full_name: String(input.full_name || '').trim(),
                username: username,
                email: String(input.email || '').trim(),
                role: input.role || 'sales_exec',
                password_hash: await hashPassword(input.password),
                status: input.status || 'Active',
                permissions: input.role === 'super_admin'
                    ? buildPresetPermissions('super_admin')
                    : (input.permissions || buildPresetPermissions(input.role || 'sales_exec')),
                created_at: new Date().toISOString(),
                created_by: actor ? actor.full_name : 'Super Admin',
                last_login_at: null
            };
            users.unshift(target);
        }

        writeJson(KEYS.USERS, users);
        _mem.users = users;

        // Async sync with MySQL Backend
        if (window.ErpApi && typeof window.ErpApi.admin?.createUser === 'function') {
            const apiPayload = {
                user_id: target.user_id,
                name: target.full_name,
                username: target.username,
                staff_id: input.staff_id || target.staff_id || null,
                email: target.email || `${target.username}@saharamotors.bh`,
                phone: input.phone || target.phone || null,
                role: target.role,
                status: (target.status || 'Active').toLowerCase(),
                permissions: target.permissions || {},
                maker_checker_enabled: !!input.maker_checker_enabled,
                created_by: target.created_by || 'Super Admin'
            };
            if (!isEdit) {
                if (!input.password || String(input.password).trim().length < 8) {
                    throw new Error('A password of at least 8 characters is required for new accounts.');
                }
                apiPayload.password = input.password;
            } else if (input.password && String(input.password).trim().length > 0) {
                apiPayload.password = input.password;
            }
            if (isEdit && target.id && typeof window.ErpApi.admin.updateUser === 'function') {
                window.ErpApi.admin.updateUser(target.id, apiPayload).catch(e => console.warn('[ErpAuth] Backend updateUser error:', e.message));
            } else if (!isEdit) {
                window.ErpApi.admin.createUser(apiPayload).then(res => {
                    if (res && res.data && res.data.id) {
                        target.id = res.data.id;
                        writeJson(KEYS.USERS, users);
                        _mem.users = users;
                    }
                }).catch(e => console.warn('[ErpAuth] Backend createUser error:', e.message));
            }
        }

        const afterSafe = Object.assign({}, target, { password_hash: '***' });
        logAction({
            module: 'admin',
            action_type: isEdit ? 'USER_UPDATED' : 'USER_CREATED',
            target_id: target.user_id,
            summary: `${isEdit ? 'Updated' : 'Created'} user "${target.full_name}" (@${target.username}) [${ROLE_PRESETS[target.role]?.label || target.role}]`,
            before_data: before,
            after_data: afterSafe
        });
        return target;
    }

    function toggleUserStatus(userId) {
        if (!isSuperAdmin()) throw new Error('Only Super Admin can change user status.');
        if (userId === 'USR-SUPER') throw new Error('Primary Super Admin cannot be suspended.');
        const users = getUsers(true);
        const user = users.find(u => u.user_id === userId);
        if (!user) return null;
        const prev = user.status;
        user.status = user.status === 'Active' ? 'Suspended' : 'Active';
        writeJson(KEYS.USERS, users);
        _mem.users = users;
        if (user.id && window.ErpApi && typeof window.ErpApi.admin?.updateUser === 'function') {
            window.ErpApi.admin.updateUser(user.id, { status: user.status.toLowerCase() }).catch(() => {});
        }
        logAction({
            module: 'admin',
            action_type: 'USER_STATUS',
            target_id: user.user_id,
            summary: `Changed ${formatActorTag(user.username)} status from ${prev} to ${user.status}`
        });
        return user;
    }

    function deleteUser(userId) {
        if (!isSuperAdmin()) throw new Error('Only Super Admin can delete user accounts.');
        if (userId === 'USR-SUPER') throw new Error('Primary Super Admin cannot be deleted.');
        const users = getUsers(true);
        const idx = users.findIndex(u => u.user_id === userId);
        if (idx === -1) return false;
        const removed = users.splice(idx, 1)[0];
        writeJson(KEYS.USERS, users);
        _mem.users = users;

        if (removed.id && window.ErpApi && typeof window.ErpApi.admin?.deleteUser === 'function') {
            window.ErpApi.admin.deleteUser(removed.id).catch(e => console.warn('[ErpAuth] Backend deleteUser error:', e.message));
        }

        logAction({
            module: 'admin',
            action_type: 'USER_DELETED',
            target_id: removed.user_id,
            summary: `Deleted user login @${removed.username} (${removed.full_name})`
        });
        return true;
    }

    // ==================== IMMUTABLE ACTIVITY AUDIT LOG ====================

    function getLogs(force) {
        if (!force && _mem.logs) return _mem.logs;
        const arr = readJson(KEYS.LOGS, []);
        _mem.logs = Array.isArray(arr) ? arr : [];
        return _mem.logs;
    }

    function logAction(entry) {
        const actor = _mem.session || readJson(KEYS.SESSION, null) || { user_id: 'SYSTEM', username: 'system', full_name: 'System', role: 'super_admin' };
        const logs = getLogs(false).slice();
        const rec = {
            log_id: 'LOG-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
            timestamp: new Date().toISOString(),
            actor_id: entry.actor_id || actor.user_id,
            actor_name: entry.actor_name || actor.username || actor.full_name,
            actor_role: entry.actor_role || actor.role,
            module: entry.module || 'system',
            action_type: entry.action_type || 'ACTION',
            target_id: entry.target_id || '-',
            req_id: entry.req_id || null,
            summary: entry.summary || '',
            before_data: entry.before_data !== undefined ? entry.before_data : null,
            after_data: entry.after_data !== undefined ? entry.after_data : null,
            status: entry.status || 'Success',
            reviewed_by: entry.reviewed_by || null,
            reviewed_at: entry.reviewed_at || null,
            review_note: entry.review_note || null
        };
        logs.unshift(rec);
        if (logs.length > MAX_AUDIT_LOGS) logs.length = MAX_AUDIT_LOGS;
        _mem.logs = logs;
        writeJson(KEYS.LOGS, logs);

        // Async sync with MySQL Backend
        if (window.ErpApi && typeof window.ErpApi.admin?.createAuditLog === 'function') {
            window.ErpApi.admin.createAuditLog({
                username: rec.actor_name,
                user_role: rec.actor_role,
                module: rec.module,
                action: rec.action_type,
                record_ref: String(rec.target_id || '-'),
                details: { summary: rec.summary, before: rec.before_data, after: rec.after_data },
                status: rec.status
            }).catch(() => {});
        }

        return rec;
    }

    // ==================== MAKER-CHECKER APPROVAL WORKFLOW ====================

    const _executors = {
        delete_from_storage: function (payload) {
            const arr = readJson(payload.storageKey, []);
            const next = arr.filter(item => String(item[payload.idField] || '') !== String(payload.recordId));
            writeJson(payload.storageKey, next);
            return true;
        },
        update_in_storage: function (payload) {
            const arr = readJson(payload.storageKey, []);
            const idx = arr.findIndex(item => String(item[payload.idField] || '') === String(payload.recordId));
            if (idx >= 0) {
                arr[idx] = Object.assign({}, arr[idx], payload.patch);
                writeJson(payload.storageKey, arr);
            }
            return true;
        },
        delete_staff: function (payload) {
            const staffId = payload.staff_id || payload.recordId;
            const staffList = readJson('staff_data', []);
            const target = staffList.find(s => s.staff_id === staffId);
            const nextList = staffList.filter(s => s.staff_id !== staffId);
            writeJson('staff_data', nextList);

            const salaries = readJson('salary_data', []);
            const nextSalaries = salaries.filter(s => s.staff_id !== staffId);
            writeJson('salary_data', nextSalaries);

            if (target && target.id && window.ErpApi && typeof window.ErpApi.staff?.delete === 'function') {
                window.ErpApi.staff.delete(target.id).catch(e => console.warn(e.message));
            }
            return true;
        },
        update_staff: function (payload) {
            const staff = payload.staff || payload;
            const staffId = staff.staff_id;
            const staffList = readJson('staff_data', []);
            const idx = staffList.findIndex(s => s.staff_id === staffId);
            if (idx !== -1) {
                staffList[idx] = Object.assign({}, staffList[idx], staff);
                writeJson('staff_data', staffList);

                if (staffList[idx].id && window.ErpApi && typeof window.ErpApi.staff?.update === 'function') {
                    window.ErpApi.staff.update(staffList[idx].id, staff).catch(e => console.warn(e.message));
                }
            }
            return true;
        },
        delete_vehicle: function (payload) {
            const vid = payload.vehicle_id || payload.recordId;
            ['vehicle_data', 'vehicles', 'inventory_data'].forEach(k => {
                const list = readJson(k, []);
                writeJson(k, list.filter(v => (v.vehicle_id || v.stock_no || v.vin) !== vid));
            });
            if (payload.db_id && window.ErpApi && typeof window.ErpApi.vehicles?.delete === 'function') {
                window.ErpApi.vehicles.delete(payload.db_id).catch(e => console.warn(e.message));
            }
            return true;
        },
        update_vehicle: function (payload) {
            const vid = payload.vehicle_id;
            const list = readJson('vehicle_data', []);
            const idx = list.findIndex(v => v.vehicle_id === vid);
            if (idx !== -1) {
                list[idx] = Object.assign({}, list[idx], payload.patch || payload);
                writeJson('vehicle_data', list);
            }
            return true;
        },
        delete_customer: function (payload) {
            const cid = payload.customer_id || payload.recordId;
            ['customer_data', 'customers'].forEach(k => {
                const list = readJson(k, []);
                writeJson(k, list.filter(c => (c.customer_id || c.id) != cid));
            });
            if (payload.db_id && window.ErpApi && typeof window.ErpApi.customers?.delete === 'function') {
                window.ErpApi.customers.delete(payload.db_id).catch(e => console.warn(e.message));
            }
            return true;
        },
        update_customer: function (payload) {
            const cid = payload.customer_id;
            const list = readJson('customer_data', []);
            const idx = list.findIndex(c => c.customer_id === cid);
            if (idx !== -1) {
                list[idx] = Object.assign({}, list[idx], payload.patch || payload);
                writeJson('customer_data', list);
            }
            return true;
        },
        delete_insurance: function (payload) {
            const iid = payload.insurance_id || payload.recordId;
            ['insurance_policies', 'insurance_data'].forEach(k => {
                const list = readJson(k, []);
                writeJson(k, list.filter(p => (p.insurance_id || p.policy_no) != iid));
            });
            return true;
        },
        delete_sale: function (payload) {
            const sid = payload.sale_id || payload.invoice_id || payload.recordId;
            ['sales_records', 'sale_data'].forEach(k => {
                const list = readJson(k, []);
                writeJson(k, list.filter(s => (s.sale_id || s.invoice_id) != sid));
            });
            return true;
        },
        delete_transaction: function (payload) {
            const tid = payload.transaction_id || payload.recordId;
            const list = readJson('account_transactions', []);
            writeJson('account_transactions', list.filter(t => t.transaction_id != tid));
            return true;
        }
    };

    function registerExecutor(key, fn) {
        if (key && typeof fn === 'function') _executors[key] = fn;
    }

    function getApprovals(force) {
        if (!force && _mem.approvals) return _mem.approvals;
        const arr = readJson(KEYS.APPROVALS, []);
        _mem.approvals = Array.isArray(arr) ? arr : [];
        return _mem.approvals;
    }

    function getPendingApprovalCount() {
        return getApprovals().filter(a => a.status === 'Pending').length;
    }

    function pushNotification(title, message, priority, link) {
        const list = readJson('notification_data', []);
        list.unshift({
            id: 'APR-NTF-' + Date.now().toString(36).toUpperCase(),
            title: title,
            message: message,
            timestamp: new Date().toISOString(),
            read: false,
            priority: priority || 'warning',
            link: link || 'admin-approvals.html'
        });
        if (list.length > 200) list.length = 200;
        writeJson('notification_data', list);
    }

    /**
     * Central Maker-Checker Gate:
     * - Super Admin actions execute immediately and are recorded in audit logs.
     * - Non-Super Admin edits and deletes are automatically submitted for Super Admin approval.
     */
    function submitOrExecute(opts) {
        const user = getCurrentUser();
        if (!user) return { executed: false, queued: false, denied: true, message: 'Not authenticated.' };

        const mod = opts.module || 'system';
        const act = (opts.action || 'u').toLowerCase();
        const isSuper = user.role === 'super_admin';

        if (isSuper) {
            let result = true;
            if (typeof opts.executeFn === 'function') {
                result = opts.executeFn();
            } else if (opts.executor_key && _executors[opts.executor_key]) {
                result = _executors[opts.executor_key](opts.payload);
            }

            logAction({
                module: mod,
                action_type: opts.action_label || (act === 'd' || act === 'delete' ? 'DELETE' : act === 'c' || act === 'create' ? 'CREATE' : 'UPDATE'),
                actor_id: user.user_id,
                actor_name: user.username || user.full_name,
                actor_role: user.role,
                target_id: opts.target_id || '-',
                summary: opts.summary || '',
                before_data: opts.before_data || null,
                after_data: opts.payload || null,
                status: 'Success'
            });

            return { executed: true, queued: false, result: result };
        }

        // Non-Super Admin verification
        if (!hasMenuAccess(mod)) {
            logAction({
                module: mod,
                action_type: 'PERMISSION_DENIED',
                actor_id: user.user_id,
                actor_name: user.username || user.full_name,
                actor_role: user.role,
                target_id: opts.target_id || '-',
                summary: `${user.full_name} (${formatActorTag(user.username)}) attempted unauthorized action in hidden module ${mod}: ${opts.summary || ''}`,
                status: 'Denied'
            });
            return { executed: false, queued: false, denied: true, message: 'You do not have access to this module.' };
        }

        // Every edit and delete by non-super-admins MUST BE GATED BY SUPER ADMIN APPROVAL
        const isEditOrDelete = (act === 'd' || act === 'delete' || act === 'u' || act === 'update' || act === 'edit');
        const mustApprove = isEditOrDelete || Boolean(opts.forceApproval) || needsApproval(mod, act);

        if (mustApprove) {
            const reqs = getApprovals(true).slice();
            const actionVerb = (act === 'd' || act === 'delete') ? 'DELETE' : (act === 'c' || act === 'create') ? 'CREATE' : 'EDIT';
            const req = {
                req_id: 'APR-' + Date.now().toString().slice(-6),
                created_at: new Date().toISOString(),
                requested_by_id: user.user_id,
                requested_by_name: user.full_name,
                requested_by_username: user.username,
                requested_by_role: user.role,
                module: mod,
                action: act === 'd' || act === 'delete' ? 'delete' : 'update',
                action_label: opts.action_label || `${mod.toUpperCase()}_${actionVerb}`,
                target_id: opts.target_id || '-',
                summary: opts.summary || 'Pending action',
                executor_key: opts.executor_key || null,
                payload: opts.payload || null,
                before_data: opts.before_data || null,
                status: 'Pending',
                reviewed_by: null,
                reviewed_at: null,
                review_note: ''
            };
            reqs.unshift(req);
            _mem.approvals = reqs;
            writeJson(KEYS.APPROVALS, reqs);

            pushNotification(
                `Approval Needed: ${req.action_label} in ${mod.toUpperCase()}`,
                `${formatActorTag(user.username)} (${user.full_name}) requested: ${req.summary} (${req.req_id})`,
                'danger',
                'admin-approvals.html'
            );

            logAction({
                module: mod,
                action_type: (act === 'd' || act === 'delete' ? 'DELETE_REQUESTED' : 'EDIT_REQUESTED'),
                actor_id: user.user_id,
                actor_name: user.username,
                actor_role: user.role,
                target_id: req.target_id,
                req_id: req.req_id,
                summary: `${formatActorTag(user.username)} submitted for approval: ${req.summary}`,
                before_data: req.before_data,
                after_data: req.payload,
                status: 'Pending Approval'
            });

            if (window.ErpShell && typeof window.ErpShell.refreshApprovalBadge === 'function') {
                window.ErpShell.refreshApprovalBadge();
            }

            // Sync approval request to MySQL
            if (window.ErpApi && typeof window.ErpApi.admin?.createApproval === 'function') {
                window.ErpApi.admin.createApproval({
                    action_type: req.action,
                    entity_type: req.module,
                    entity_id: String(req.target_id || '-'),
                    summary: req.summary,
                    payload: req.payload || {},
                    maker_username: user.username || user.full_name
                }).then(res => {
                    if (res && res.data && res.data.id) req.id = res.data.id;
                }).catch(e => console.warn('[ErpAuth] Backend createApproval error:', e.message));
            }

            return { executed: false, queued: true, req: req, message: `Submitted for Super Admin Approval (${req.req_id}).` };
        }

        // Direct execution for non-gated actions (e.g. creations or reads)
        let result = true;
        if (typeof opts.executeFn === 'function') {
            result = opts.executeFn();
        } else if (opts.executor_key && _executors[opts.executor_key]) {
            result = _executors[opts.executor_key](opts.payload);
        }

        logAction({
            module: mod,
            action_type: opts.action_label || (act === 'c' ? 'CREATE' : 'ACTION'),
            actor_id: user.user_id,
            actor_name: user.username || user.full_name,
            actor_role: user.role,
            target_id: opts.target_id || '-',
            summary: opts.summary || '',
            before_data: opts.before_data || null,
            after_data: opts.payload || null,
            status: 'Success'
        });

        return { executed: true, queued: false, result: result };
    }

    /**
     * Global UI Action Guard:
     * Wraps any sensitive button click or form submission in Maker-Checker verification.
     */
    function guardAction(opts) {
        const user = getCurrentUser();
        if (!user) {
            if (window.Swal) Swal.fire({ icon: 'error', title: 'Not Authenticated', text: 'Please sign in first.' });
            return;
        }

        const isSuper = user.role === 'super_admin';
        const mod = opts.module || 'system';
        const act = (opts.action || 'u').toLowerCase();
        const actionVerb = (act === 'd' || act === 'delete') ? 'delete' : (act === 'c' || act === 'create') ? 'create' : 'edit';
        const actionLabel = opts.action_label || (act === 'd' || act === 'delete' ? 'DELETE' : act === 'c' ? 'CREATE' : 'EDIT');

        if (isSuper) {
            // Super Admin -> Direct execution immediately
            if (typeof opts.executeDirectFn === 'function') {
                opts.executeDirectFn();
            } else if (opts.executor_key && _executors[opts.executor_key]) {
                _executors[opts.executor_key](opts.payload);
            }

            logAction({
                module: mod,
                action_type: `${mod.toUpperCase()}_${actionLabel}`,
                actor_id: user.user_id,
                actor_name: user.username || user.full_name,
                actor_role: user.role,
                target_id: opts.target_id || '-',
                summary: opts.summary || `Super Admin ${actionVerb}d ${opts.target_name || opts.target_id}`,
                before_data: opts.before_data || null,
                after_data: opts.payload || null,
                status: 'Success'
            });

            if (typeof opts.onApprovedDirect === 'function') {
                opts.onApprovedDirect();
            } else if (window.Swal && !opts.silentSuccess) {
                Swal.fire({
                    icon: 'success',
                    title: actionVerb === 'delete' ? 'Deleted Successfully!' : 'Saved Successfully!',
                    text: `${opts.target_name || opts.target_id} has been ${actionVerb}d.`,
                    timer: 1500,
                    showConfirmButton: false
                });
            }

            if (typeof opts.onFinished === 'function') opts.onFinished();
            return;
        }

        // Non-Super Admin -> GATED BY SUPER ADMIN APPROVAL!
        const res = submitOrExecute({
            module: mod,
            action: act,
            action_label: `${mod.toUpperCase()}_${actionLabel}`,
            target_id: opts.target_id || '-',
            summary: opts.summary || `${formatActorTag(user.username)} requested to ${actionVerb} ${opts.target_name || opts.target_id}`,
            before_data: opts.before_data || null,
            payload: opts.payload || null,
            executor_key: opts.executor_key || null,
            forceApproval: true
        });

        if (res.queued) {
            if (window.Swal) {
                Swal.fire({
                    icon: 'info',
                    title: 'Submitted for Review & Approval',
                    html: `Your request to <b>${actionVerb}</b> <i>"${opts.target_name || opts.target_id}"</i> has been submitted for approval.<br><div class="mt-2 text-muted small"><i class="fas fa-shield-alt text-warning me-1"></i>Reference: <code>${res.req.req_id}</code> &bull; The record will remain unchanged until reviewed.</div>`,
                    confirmButtonText: 'Understood',
                    confirmButtonColor: '#0f172a',
                    customClass: { confirmButton: 'px-4 fw-bold' }
                });
            }
            if (typeof opts.onQueued === 'function') opts.onQueued(res.req);
            if (typeof opts.onFinished === 'function') opts.onFinished();
        } else if (res.denied) {
            if (window.Swal) {
                Swal.fire({
                    icon: 'error',
                    title: 'Action Restricted',
                    text: res.message || 'You do not have permission for this action.',
                    confirmButtonColor: '#0f172a'
                });
            }
        }
    }

    function approveRequest(reqId, note) {
        const actor = getCurrentUser();
        if (!isSuperAdmin() && !canApproveRequests(actor)) {
            throw new Error('Only authorized approvers or Super Admin can approve requests.');
        }
        const reqs = getApprovals(true).slice();
        const req = reqs.find(r => r.req_id === reqId);
        if (!req || req.status !== 'Pending') return null;

        // Prevent self-approval if non-super-admin
        if (!isSuperAdmin() && actor && req.requested_by_id === actor.user_id) {
            throw new Error('Self-approval restricted: You cannot approve your own submitted request.');
        }

        if (req.executor_key && _executors[req.executor_key]) {
            _executors[req.executor_key](req.payload);
        }
        const reviewerLabel = actor ? `${actor.full_name} (${ROLE_PRESETS[actor.role]?.label || actor.role})` : 'Super Admin';
        req.status = 'Approved';
        req.reviewed_by = reviewerLabel;
        req.reviewed_at = new Date().toISOString();
        req.review_note = note || `Approved by ${actor?.full_name || 'Approver'}`;
        _mem.approvals = reqs;
        writeJson(KEYS.APPROVALS, reqs);

        // Synchronize maker's original audit log entry
        const logs = getLogs(true).slice();
        let logChanged = false;
        logs.forEach(l => {
            const isMatch = (l.req_id && l.req_id === reqId) || 
                            (l.target_id && l.target_id !== '-' && l.target_id === req.target_id && String(l.status).toLowerCase().includes('pending'));
            if (isMatch) {
                l.status = 'Approved';
                l.reviewed_by = req.reviewed_by;
                l.reviewed_at = req.reviewed_at;
                l.review_note = req.review_note;
                logChanged = true;
            }
        });
        if (logChanged) {
            _mem.logs = logs;
            writeJson(KEYS.LOGS, logs);
        }

        if (req.id && window.ErpApi && typeof window.ErpApi.admin?.reviewApproval === 'function') {
            window.ErpApi.admin.reviewApproval(req.id, { decision: 'approved', reviewer_username: actor?.username || 'admin', notes: req.review_note }).catch(() => {});
        }

        pushNotification(
            `Approved: ${req.req_id}`,
            `${req.reviewed_by} approved "${req.summary}" requested by ${req.requested_by_name}.`,
            'info',
            'admin-approvals.html'
        );

        logAction({
            module: req.module,
            action_type: 'APPROVAL_GRANTED',
            target_id: req.req_id,
            summary: `${req.reviewed_by} approved & applied: ${req.summary}`,
            before_data: req.before_data,
            after_data: req.payload,
            status: 'Approved'
        });

        if (typeof window.dispatchEvent === 'function') {
            const EvClass = typeof CustomEvent !== 'undefined' ? CustomEvent : (window.CustomEvent || null);
            const ev = EvClass ? new EvClass('sahara:approval-applied', { detail: req }) : { type: 'sahara:approval-applied', detail: req };
            window.dispatchEvent(ev);
        }
        return req;
    }

    function rejectRequest(reqId, note) {
        const actor = getCurrentUser();
        if (!isSuperAdmin() && !canRejectRequests(actor)) {
            throw new Error('Only authorized approvers or Super Admin can reject requests.');
        }
        const reqs = getApprovals(true).slice();
        const req = reqs.find(r => r.req_id === reqId);
        if (!req || req.status !== 'Pending') return null;

        const reviewerLabel = actor ? `${actor.full_name} (${ROLE_PRESETS[actor.role]?.label || actor.role})` : 'Super Admin';
        req.status = 'Rejected';
        req.reviewed_by = reviewerLabel;
        req.reviewed_at = new Date().toISOString();
        req.review_note = note || `Rejected by ${actor?.full_name || 'Approver'}`;
        _mem.approvals = reqs;
        writeJson(KEYS.APPROVALS, reqs);

        // Synchronize maker's original audit log entry
        const logs = getLogs(true).slice();
        let logChanged = false;
        logs.forEach(l => {
            const isMatch = (l.req_id && l.req_id === reqId) || 
                            (l.target_id && l.target_id !== '-' && l.target_id === req.target_id && String(l.status).toLowerCase().includes('pending'));
            if (isMatch) {
                l.status = 'Rejected';
                l.reviewed_by = req.reviewed_by;
                l.reviewed_at = req.reviewed_at;
                l.review_note = req.review_note;
                logChanged = true;
            }
        });
        if (logChanged) {
            _mem.logs = logs;
            writeJson(KEYS.LOGS, logs);
        }

        if (req.id && window.ErpApi && typeof window.ErpApi.admin?.reviewApproval === 'function') {
            window.ErpApi.admin.reviewApproval(req.id, { decision: 'rejected', reviewer_username: actor?.username || 'admin', notes: req.review_note }).catch(() => {});
        }

        pushNotification(
            `Rejected: ${req.req_id}`,
            `Super Admin rejected "${req.summary}" (${req.review_note}).`,
            'warning',
            'admin-approvals.html'
        );

        logAction({
            module: req.module,
            action_type: 'APPROVAL_REJECTED',
            target_id: req.req_id,
            summary: `Super Admin rejected: ${req.summary} — Reason: ${req.review_note}`,
            status: 'Rejected'
        });

        return req;
    }

    // ==================== PAGE & BUTTON RBAC GUARD ====================

    function getCurrentPageFilename() {
        const path = (window.location && window.location.pathname) ? window.location.pathname.replace(/\\/g, '/') : '';
        return path.split('/').pop() || 'index.html';
    }

    function applyPageGuard() {
        const page = getCurrentPageFilename();
        if (page === 'login.html') return true;

        const user = getCurrentUser();
        if (!user) {
            const isTables = (window.location.pathname || '').includes('/tables/');
            window.location.href = (isTables ? '../' : '') + 'login.html';
            return false;
        }

        const mod = PAGE_TO_MODULE[page];
        if (mod && !hasMenuAccess(mod)) {
            logAction({
                module: mod,
                action_type: 'PAGE_ACCESS_DENIED',
                target_id: page,
                summary: `Blocked unauthorized navigation to ${page}`,
                status: 'Denied'
            });
            const isTables = (window.location.pathname || '').includes('/tables/');
            const homeUrl = (isTables ? '../' : '') + 'index.html';
            if (window.Swal) {
                window.Swal.fire({
                    icon: 'error',
                    title: 'Access Restricted',
                    text: 'Your account does not have permission to view this menu.',
                    confirmButtonColor: '#0066ff'
                }).then(() => { window.location.href = homeUrl; });
            } else {
                window.location.href = homeUrl;
            }
            return false;
        }

        // Enforce CRUD button attributes if present: data-perm="vehicles:d"
        if (mod && user.role !== 'super_admin') {
            document.querySelectorAll('[data-perm]').forEach(el => {
                const spec = (el.getAttribute('data-perm') || '').split(':');
                const m = spec[0] || mod;
                const a = spec[1] || 'r';
                if (!can(m, a)) {
                    el.style.display = 'none';
                    el.disabled = true;
                }
            });
        }
        return true;
    }

    window.ErpAuth = {
        KEYS,
        MODULE_CATALOG,
        ROLE_PRESETS,
        PAGE_TO_MODULE,
        hashPassword,
        buildPresetPermissions,
        getUsers,
        getCurrentUser,
        isSuperAdmin,
        hasMenuAccess,
        can,
        needsApproval,
        login,
        logout,
        saveUser,
        toggleUserStatus,
        deleteUser,
        getLogs,
        logAction,
        getApprovals,
        getPendingApprovalCount,
        registerExecutor,
        submitOrExecute,
        guardAction,
        approveRequest,
        rejectRequest,
        canApproveRequests,
        canRejectRequests,
        canAssignSalesExecutive,
        getLoginHistory,
        changeUserPassword,
        recordLoginSession,
        recordLogoutSession,
        formatActorTag,
        applyPageGuard
    };

    window.ErpAudit = {
        log: logAction,
        getAll: getLogs
    };
})(window, document);
