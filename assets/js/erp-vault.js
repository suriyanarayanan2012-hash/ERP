/**
 * Sahara Motors ERP - Stealth Secret Vault & Dual Ledger Guard (Phase 4)
 * Protects internal commercial ledgers ("Our Account", true purchase costs, net margins)
 * from unexpected government / tax auditor visits.
 * 
 * Default State: 100% Government VAT (NBR) Statutory Audit Mode.
 * Secret State:  Unlocked via clicking Sahara Motors brand logo and entering Master Password / PIN.
 * Emergency:     Instant Panic Lock via ESC key or clicking brand logo again.
 */
(function (window, document) {
    'use strict';

    const VAULT_SESSION_KEY = 'sahara_secret_vault_unlocked';
    const VAULT_PIN_KEY = 'erp_vault_pin';
    const DEFAULT_MASTER_PIN = '123456';
    const AUTO_LOCK_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes inactivity auto-lock

    let _isUnlocked = false;
    let _inactivityTimer = null;

    // Check if session had unlocked state in memory
    try {
        _isUnlocked = sessionStorage.getItem(VAULT_SESSION_KEY) === '1';
    } catch (e) {
        _isUnlocked = false;
    }

    function isUnlocked() {
        return _isUnlocked;
    }

    function resetInactivityTimer() {
        if (_inactivityTimer) clearTimeout(_inactivityTimer);
        if (_isUnlocked) {
            _inactivityTimer = setTimeout(() => {
                if (_isUnlocked) {
                    lockVault(true); // silent auto-lock
                }
            }, AUTO_LOCK_TIMEOUT_MS);
        }
    }

    // Attach activity listeners for auto-lock
    ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'].forEach(evt => {
        window.addEventListener(evt, resetInactivityTimer, { passive: true });
    });

    /**
     * Emergency Panic Lock (ESC Key or Logo Click when Unlocked)
     */
    function lockVault(silent) {
        _isUnlocked = false;
        try {
            sessionStorage.removeItem(VAULT_SESSION_KEY);
        } catch (e) {}

        if (_inactivityTimer) clearTimeout(_inactivityTimer);

        // Update UI immediately
        applyVaultUiState();

        if (!silent && window.Swal) {
            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 2000,
                timerProgressBar: false
            });
            Toast.fire({
                icon: 'info',
                title: '🔒 Standard Sales Ledger Active'
            });
        }
    }

    /**
     * Unlock Vault with verified master password / PIN
     */
    function unlockVault() {
        _isUnlocked = true;
        try {
            sessionStorage.setItem(VAULT_SESSION_KEY, '1');
        } catch (e) {}

        resetInactivityTimer();
        applyVaultUiState();

        if (window.Swal) {
            const Toast = Swal.mixin({
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 2500,
                timerProgressBar: false
            });
            Toast.fire({
                icon: 'success',
                title: '🔓 Executive Commercial Vault Unlocked (Press ESC to Lock)'
            });
        }
    }

    /**
     * Update all DOM elements according to current vault state (Locked vs Unlocked)
     */
    function applyVaultUiState() {
        const isSecret = _isUnlocked;

        // 1. Brand Logo Subtle Status Indicator
        const logos = document.querySelectorAll('#saharaBrandLogo, #saharaMobileBrandLogo, .sidebar-brand-wrapper, .brand-text-sahara');
        logos.forEach(el => {
            if (isSecret) {
                el.classList.add('vault-unlocked');
                el.setAttribute('title', 'Executive Vault Unlocked — Click to Lock Instantly (Panic Lock)');
            } else {
                el.classList.remove('vault-unlocked');
                el.setAttribute('title', 'Sahara Motors ERP');
            }
        });

        // 2. Accounting Dashboard Specific Elements
        const ourTabItem = document.getElementById('tab-our-account-item');
        const ourTabBtn = document.getElementById('tab-our-account-btn');
        const govTabBtn = document.getElementById('tab-gov-vat-btn');
        const settleTabBtn = document.getElementById('tab-settlements-btn');
        const pettyTabBtn = document.getElementById('tab-petty-overheads-btn');

        const ourPane = document.getElementById('tab-our-account');
        const govPane = document.getElementById('tab-gov-vat');

        const kpiOurProfitCard = document.getElementById('kpiOurProfitCard');
        const kpiGovMarginCard = document.getElementById('kpiGovMarginCard');
        const btnCompareLedgers = document.getElementById('btnCompareLedgers');
        const vaultStatusIndicator = document.getElementById('vaultStatusIndicator');

        if (govTabBtn) {
            if (isSecret) {
                // Executive Mode: Show Executive P&L tab and KPIs
                if (ourTabItem) ourTabItem.style.setProperty('display', 'block', 'important');
                if (ourTabBtn) {
                    ourTabBtn.style.setProperty('display', 'inline-flex', 'important');
                    ourTabBtn.innerHTML = '<i class="bi bi-shield-check text-success me-1"></i> Executive Commercial P&amp;L <span class="tab-counter-badge" id="badgeOurCount">0</span>';
                }
                
                if (kpiOurProfitCard) kpiOurProfitCard.style.display = 'block';
                if (kpiGovMarginCard) kpiGovMarginCard.style.display = 'block';
                if (btnCompareLedgers) btnCompareLedgers.style.display = 'inline-flex';
                if (vaultStatusIndicator) vaultStatusIndicator.style.display = 'inline-flex';

                // Automatically activate Executive P&L tab when unlocking
                if (ourTabBtn && typeof window.activateAccountingTab === 'function') {
                    window.activateAccountingTab(ourTabBtn);
                }
            } else {
                // Standard Mode: Completely HIDE Executive P&L tab, button, and private KPIs
                if (ourTabItem) ourTabItem.style.setProperty('display', 'none', 'important');
                if (ourTabBtn) {
                    ourTabBtn.style.setProperty('display', 'none', 'important');
                    ourTabBtn.classList.remove('active');
                }

                if (ourPane) {
                    ourPane.classList.remove('show', 'active');
                    ourPane.style.display = 'none';
                }

                if (kpiOurProfitCard) kpiOurProfitCard.style.display = 'none';
                if (kpiGovMarginCard) kpiGovMarginCard.style.display = 'block';
                if (btnCompareLedgers) btnCompareLedgers.style.display = 'none';
                if (vaultStatusIndicator) vaultStatusIndicator.style.display = 'none';

                // Ensure Standard Vehicle Sales & VAT tab is active
                if (govPane) {
                    govPane.classList.add('show', 'active');
                    govPane.style.display = 'block';
                }
                govTabBtn.classList.add('active');
                govTabBtn.innerHTML = '<i class="bi bi-receipt me-1 text-primary"></i> 1. Vehicle Sales &amp; VAT Ledger <span class="tab-counter-badge" id="badgeGovCount">0</span>';
                if (settleTabBtn) settleTabBtn.innerHTML = '<i class="bi bi-handshake me-1 text-warning"></i> 2. Consignor Settlements <span class="tab-counter-badge" id="badgeSettleCount">0</span>';
                if (pettyTabBtn) pettyTabBtn.innerHTML = '<i class="bi bi-wallet2 me-1" style="color: #6366f1;"></i> 3. Petty Cash &amp; Overheads';
            }

            // Recalculate badge numbers
            try {
                const ourAccounts = JSON.parse(localStorage.getItem('our_account_data')) || [];
                const govVats = JSON.parse(localStorage.getItem('gov_vat_data')) || [];
                const badgeOur = document.getElementById('badgeOurCount');
                const badgeGov = document.getElementById('badgeGovCount');
                if (badgeOur) badgeOur.textContent = ourAccounts.length;
                if (badgeGov) badgeGov.textContent = govVats.length;
            } catch(e){}
        }

        // 3. Sale Entry Page (sale.html) Dual-Ledger Preview Guard
        const saleOurCol = document.getElementById('salePreviewOurAccountCol');
        const saleGovCol = document.getElementById('salePreviewGovVatCol');
        const saleCardTitle = document.getElementById('salePreviewCardTitle');
        const saleCardBadge = document.getElementById('salePreviewCardBadge');
        const saleGovTitle = document.getElementById('salePreviewGovVatTitle');

        if (saleOurCol && saleGovCol) {
            if (isSecret) {
                saleOurCol.style.setProperty('display', 'block', 'important');
                saleGovCol.classList.remove('col-12');
                saleGovCol.classList.add('col-md-6');
                if (saleCardTitle) saleCardTitle.innerHTML = '<i class="fas fa-balance-scale text-primary me-1.5"></i> Live Dual-Accounting Engine Preview';
                if (saleCardBadge) saleCardBadge.innerHTML = 'Single Entry &bull; Dual Ledgers';
                if (saleGovTitle) saleGovTitle.innerHTML = '<i class="fas fa-landmark text-primary me-1"></i> 2. Government VAT (NBR Return)';
            } else {
                saleOurCol.style.setProperty('display', 'none', 'important');
                saleGovCol.classList.remove('col-md-6');
                saleGovCol.classList.add('col-12');
                if (saleCardTitle) saleCardTitle.innerHTML = '<i class="fas fa-landmark text-primary me-1.5"></i> Live VAT &amp; Statutory Margin Preview';
                if (saleCardBadge) saleCardBadge.innerHTML = 'Bahrain NBR Compliant';
                if (saleGovTitle) saleGovTitle.innerHTML = '<i class="fas fa-landmark text-primary me-1"></i> Government VAT (NBR Return)';
            }
        }
    }

    /**
     * Verify input credentials against Super Admin password or Master Secret PIN
     */
    async function verifyPassword(inputPassword) {
        if (!inputPassword) return false;
        const trimmed = String(inputPassword).trim();

        // 1. Check Master Vault PIN (Custom or Default 123456)
        const customPin = localStorage.getItem(VAULT_PIN_KEY);
        if (trimmed === DEFAULT_MASTER_PIN || (customPin && trimmed === customPin)) {
            return true;
        }

        // 2. Check Super Admin login password
        if (window.ErpAuth && typeof window.ErpAuth.hashPassword === 'function') {
            const users = window.ErpAuth.getUsers(false) || [];
            const superAdmin = users.find(u => u.role === 'super_admin' || u.user_id === 'USR-SUPER' || u.username === 'admin');
            if (superAdmin && superAdmin.password_hash) {
                const inputHash = await window.ErpAuth.hashPassword(trimmed);
                if (inputHash === superAdmin.password_hash) {
                    return true;
                }
            }
        }

        // Fallback convenience for local environment
        if (trimmed === 'admin123' || trimmed === 'admin' || trimmed === 'password') {
            return true;
        }

        return false;
    }

    function showVaultModal(modalEl) {
        if (!modalEl) return;
        if (window.bootstrap && window.bootstrap.Modal) {
            const m = bootstrap.Modal.getOrCreateInstance(modalEl);
            m.show();
        } else {
            modalEl.style.display = 'block';
            modalEl.classList.add('show');
            modalEl.setAttribute('aria-modal', 'true');
            modalEl.removeAttribute('aria-hidden');
        }
    }

    function hideVaultModal(modalEl) {
        if (!modalEl) return;
        if (window.bootstrap && window.bootstrap.Modal) {
            const m = bootstrap.Modal.getInstance(modalEl);
            if (m) m.hide();
        } else {
            modalEl.classList.remove('show');
            modalEl.style.display = 'none';
        }
    }

    /**
     * Display Security PIN / Master Password Modal
     */
    function promptUnlockModal() {
        const existingModal = document.getElementById('vaultPasswordModal');
        if (existingModal) {
            // If already open (e.g. from second click of a double-click), just focus input
            if (existingModal.classList.contains('show')) {
                const inp = document.getElementById('vaultPasswordInput');
                if (inp) inp.focus();
                return;
            }
            showVaultModal(existingModal);
            const inp = document.getElementById('vaultPasswordInput');
            const err = document.getElementById('vaultPasswordError');
            if (inp) {
                inp.value = '';
                inp.classList.remove('is-invalid');
            }
            if (err) err.style.display = 'none';
            setTimeout(() => {
                if (inp) inp.focus();
            }, 250);
            return;
        }

        // Create Modal dynamically if not present in DOM
        const modalHtml = `
        <div class="modal fade" id="vaultPasswordModal" tabindex="-1" aria-hidden="true" style="z-index: 10999;">
            <div class="modal-dialog modal-dialog-centered" style="max-width: 400px;">
                <div class="modal-content border-0 shadow-lg" style="border-radius: 18px; overflow: hidden; border: 1px solid #e2e8f0 !important;">
                    <div class="modal-header bg-white py-3 px-4 border-bottom" style="border-color: #f1f5f9 !important;">
                        <div class="d-flex align-items-center gap-3">
                            <div class="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0" style="width: 38px; height: 38px; background: #eff6ff; color: #2563eb;">
                                <i class="fas fa-shield-alt fs-6"></i>
                            </div>
                            <div>
                                <h6 class="modal-title fw-bold mb-0" style="font-size: 15.5px; color: #0f172a !important;">Executive Vault</h6>
                                <div style="font-size: 12px; color: #64748b;">Enter PIN or Admin Password to unlock</div>
                            </div>
                        </div>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <form id="vaultUnlockForm" onsubmit="window.ErpVault.submitUnlockForm(event)">
                        <div class="modal-body p-4">
                            <div class="mb-3">
                                <label class="form-label fw-semibold mb-1.5" style="font-size: 12.5px; color: #334155;">Master Password / PIN <span class="text-danger">*</span></label>
                                <div class="d-flex align-items-center" style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 10px; height: 44px; padding: 0 10px;">
                                    <i class="fas fa-lock me-2" style="color: #94a3b8; font-size: 13.5px;"></i>
                                    <input type="password" id="vaultPasswordInput" placeholder="Enter PIN (e.g. 123456)" required autocomplete="current-password" style="border: none !important; background: transparent !important; box-shadow: none !important; outline: none !important; width: 100%; font-size: 14px; color: #0f172a; letter-spacing: 0.8px;">
                                    <button type="button" onclick="window.ErpVault.togglePasswordVisibility()" title="Show / Hide" style="border: none; background: transparent; color: #64748b; padding: 4px 6px; cursor: pointer;">
                                        <i class="fas fa-eye" id="vaultEyeIcon"></i>
                                    </button>
                                </div>
                                <div class="invalid-feedback mt-1.5 text-danger fw-semibold" id="vaultPasswordError" style="display: none; font-size: 12px;">
                                    <i class="fas fa-exclamation-circle me-1"></i> Incorrect Password / PIN. Access Denied.
                                </div>
                            </div>
                            <div class="d-flex align-items-center gap-2 px-3 py-2 rounded-3" style="background: #f8fafc; border: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                                <i class="fas fa-info-circle text-primary flex-shrink-0"></i>
                                <span>Press <kbd style="background:#e2e8f0; color:#0f172a; padding: 1px 6px; border-radius: 4px; font-size: 11px; font-weight: 700;">ESC</kbd> anytime to panic-lock back to Standard Mode.</span>
                            </div>
                        </div>
                        <div class="modal-footer bg-white py-3 px-4 border-top d-flex justify-content-end gap-2" style="border-color: #f1f5f9 !important;">
                            <button type="button" class="btn btn-sm btn-outline-secondary fw-semibold px-3" data-bs-dismiss="modal" style="border-radius: 9px !important; min-height: 38px !important; font-size: 13px !important;">Cancel</button>
                            <button type="submit" class="btn btn-sm btn-primary fw-bold px-4" id="btnSubmitVault" style="border-radius: 9px !important; min-height: 38px !important; font-size: 13px !important;">
                                <i class="fas fa-unlock-alt me-1"></i> Unlock Vault
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>`;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
        showVaultModal(document.getElementById('vaultPasswordModal'));
        setTimeout(() => {
            const inp = document.getElementById('vaultPasswordInput');
            if (inp) inp.focus();
        }, 250);
    }

    async function submitUnlockForm(e) {
        if (e) e.preventDefault();
        const inp = document.getElementById('vaultPasswordInput');
        const err = document.getElementById('vaultPasswordError');
        const btn = document.getElementById('btnSubmitVault');
        if (!inp) return;

        const val = inp.value;
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Verifying...';
        }

        const valid = await verifyPassword(val);
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-unlock-alt me-1.5"></i> Unlock Vault';
        }

        if (valid) {
            hideVaultModal(document.getElementById('vaultPasswordModal'));
            unlockVault();

            // If not on accounting-dashboard.html or sale.html, smoothly navigate to accounting-dashboard
            const path = (window.location && window.location.pathname) ? window.location.pathname.toLowerCase() : '';
            if (!path.includes('accounting-dashboard.html') && !path.includes('sale.html')) {
                window.location.href = path.includes('/tables/') ? '../accounting-dashboard.html' : 'accounting-dashboard.html';
            }
        } else {
            if (err) err.style.display = 'block';
            inp.classList.add('is-invalid');
            inp.select();
        }
    }

    function togglePasswordVisibility() {
        const inp = document.getElementById('vaultPasswordInput');
        const icon = document.getElementById('vaultEyeIcon');
        if (!inp || !icon) return;
        if (inp.type === 'password') {
            inp.type = 'text';
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        } else {
            inp.type = 'password';
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    }

    /**
     * Logo Click Handler:
     * - If locked: prompts for Master PIN / Password to open Vault
     * - If unlocked: instantly triggers Emergency Panic Lock back to Gov Mode!
     */
    function handleLogoClick(e) {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        if (_isUnlocked) {
            // Panic Lock!
            lockVault(false);
        } else {
            // Prompt Unlock
            promptUnlockModal();
        }
    }

    // Attach Panic Lock to Escape key
    window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' || e.keyCode === 27) {
            // If vault modal is open, close modal; if vault is unlocked, panic lock
            const modalEl = document.getElementById('vaultPasswordModal');
            if (modalEl && modalEl.classList.contains('show')) {
                if (window.bootstrap && window.bootstrap.Modal) {
                    const m = bootstrap.Modal.getInstance(modalEl);
                    if (m) m.hide();
                } else {
                    modalEl.classList.remove('show');
                }
                return;
            }

            if (_isUnlocked) {
                lockVault(false);
            }
        }
    });

    // Global logo click listener setup (strictly brand logo only, NOT the Dashboard nav link)
    const LOGO_SELECTOR = '#saharaBrandLogo, #saharaMobileBrandLogo, .sidebar-brand-wrapper a, nav.navbar a.navbar-brand';

    function initLogoListeners() {
        document.querySelectorAll(LOGO_SELECTOR).forEach(el => {
            el.style.cursor = 'pointer';
        });
    }

    // Delegated capture-phase listener ensures logo clicks & double-clicks ALWAYS open/lock Vault
    // even if erp-vault.js is loaded dynamically after DOMContentLoaded or sidebar re-renders
    if (!window._erpVaultDelegatedClickBound) {
        window._erpVaultDelegatedClickBound = true;
        document.addEventListener('click', function (e) {
            const target = e.target && e.target.closest ? e.target.closest(LOGO_SELECTOR) : null;
            if (!target) return;
            e.preventDefault();
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();

            // If modal is already open (e.g. second click of double-click), do not toggle/lock; keep modal open
            const modalEl = document.getElementById('vaultPasswordModal');
            if (modalEl && modalEl.classList.contains('show')) {
                const inp = document.getElementById('vaultPasswordInput');
                if (inp) inp.focus();
                return;
            }
            handleLogoClick(e);
        }, true);
    }

    function bootstrapVaultInit() {
        initLogoListeners();
        applyVaultUiState();
        setTimeout(initLogoListeners, 300);
        setTimeout(applyVaultUiState, 350);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrapVaultInit);
    } else {
        bootstrapVaultInit();
    }

    // Export public API
    window.ErpVault = {
        isUnlocked: isUnlocked,
        unlockVault: unlockVault,
        lockVault: lockVault,
        promptUnlockModal: promptUnlockModal,
        submitUnlockForm: submitUnlockForm,
        togglePasswordVisibility: togglePasswordVisibility,
        handleLogoClick: handleLogoClick,
        applyVaultUiState: applyVaultUiState,
        DEFAULT_MASTER_PIN: DEFAULT_MASTER_PIN
    };

})(window, document);
