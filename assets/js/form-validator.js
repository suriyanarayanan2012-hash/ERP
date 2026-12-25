/**
 * Sahara Motors ERP - Universal Form Input Validator
 * Validates Bahrain phone numbers, emails, CPRs, numbers, dates, and required fields
 * across all ERP forms before submission.
 */
(function () {
    'use strict';

    function isValidBahrainPhone(val) {
        const cleaned = String(val || '').replace(/[\s\-().]/g, '');
        if (!cleaned) return false;
        // Accepts: +973XXXXXXXX, 973XXXXXXXX, 00973XXXXXXXX, or 8-digit local (3/6/1/7/8/9)
        return /^(?:\+?973|00973)?[136789]\d{7}$/.test(cleaned);
    }

    function isValidEmail(val) {
        const s = String(val || '').trim();
        if (!s) return false;
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
    }

    function isValidCPR(val) {
        const cleaned = String(val || '').replace(/[\s\-]/g, '');
        return /^\d{9}$/.test(cleaned);
    }

    function isVisible(el) {
        if (!el || el.disabled || el.type === 'hidden') return false;
        return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    }

    function clearFieldError(el) {
        el.classList.remove('is-invalid');
        const group = el.closest('.input-group') || el.parentElement;
        if (group) {
            const parent = el.closest('.input-group') ? group.parentElement : group;
            const fb = parent ? parent.querySelector('.sahara-invalid-feedback') : null;
            if (fb) fb.remove();
        }
    }

    function showFieldError(el, message) {
        clearFieldError(el);
        el.classList.add('is-invalid');
        const fb = document.createElement('div');
        fb.className = 'invalid-feedback d-block sahara-invalid-feedback';
        fb.style.fontSize = '12px';
        fb.textContent = (window.SaharaI18n && typeof window.SaharaI18n.t === 'function')
            ? window.SaharaI18n.t(message)
            : message;

        const inputGroup = el.closest('.input-group');
        if (inputGroup && inputGroup.parentElement) {
            inputGroup.insertAdjacentElement('afterend', fb);
        } else if (el.parentElement) {
            el.insertAdjacentElement('afterend', fb);
        }
    }

    function validateField(el) {
        if (!isVisible(el)) return true;

        const tag = el.tagName.toLowerCase();
        const type = (el.getAttribute('type') || '').toLowerCase();
        const name = (el.getAttribute('name') || el.id || '').toLowerCase();
        const val = String(el.value || '').trim();
        const isRequired = el.hasAttribute('required');

        clearFieldError(el);

        if (isRequired && !val) {
            showFieldError(el, 'This field is required.');
            return false;
        }

        if (!val) return true; // Optional empty field

        // Bahrain Phone / Mobile / Contact / WhatsApp
        if (type === 'tel' || /(phone|mobile|contact|whatsapp)/.test(name)) {
            if (!isValidBahrainPhone(val)) {
                showFieldError(el, 'Enter a valid Bahrain phone number (8 digits, e.g. +973 3312 3456).');
                return false;
            }
        }

        // Email
        if (type === 'email' || /email/.test(name)) {
            if (!isValidEmail(val)) {
                showFieldError(el, 'Enter a valid email address (e.g. name@example.com).');
                return false;
            }
        }

        // Bahrain CPR / National ID
        if (/(cpr|national_id)/.test(name)) {
            if (!isValidCPR(val)) {
                showFieldError(el, 'Enter a valid 9-digit Bahrain CPR number.');
                return false;
            }
        }

        // Bahrain Plate / Registration Number (up to 6 digits)
        if (/(plate_no|plate_number|reg_no|reg_number)/.test(name)) {
            if (!/^\d{1,6}$/.test(val)) {
                showFieldError(el, 'Enter a valid Bahrain plate number (up to 6 digits).');
                return false;
            }
        }

        // Bahrain Vehicle Mileage (km whole integer)
        if (/mileage/.test(name)) {
            if (!/^\d{1,7}$/.test(val)) {
                showFieldError(el, 'Enter a valid mileage in km (whole number, e.g. 19859).');
                return false;
            }
        }

        // Bahrain Engine Size (cc integer, 50-10000)
        if (/engine_size/.test(name)) {
            const cc = Number(val);
            if (!/^\d{2,5}$/.test(val) || cc < 50 || cc > 10000) {
                showFieldError(el, 'Enter a valid engine size in cc (whole number, e.g. 1500).');
                return false;
            }
        }

        // Bahrain Year fields
        if (/(^|_)year($|_)/.test(name)) {
            const yr = Number(val);
            const maxYr = new Date().getFullYear() + 2;
            if (!/^\d{4}$/.test(val) || yr < 1950 || yr > maxYr) {
                showFieldError(el, `Enter a valid 4-digit year (1950–${maxYr}).`);
                return false;
            }
        }

        // Bahrain IBAN
        if (/iban/.test(name)) {
            if (!/^BH[A-Z0-9]{20}$/i.test(val.replace(/\s+/g, ''))) {
                showFieldError(el, 'Enter a valid 22-character Bahrain IBAN (starts with BH).');
                return false;
            }
        }

        // Numeric fields
        if (type === 'number' && tag === 'input') {
            const num = Number(val);
            if (Number.isNaN(num)) {
                showFieldError(el, 'Enter a valid number.');
                return false;
            }
            if (el.hasAttribute('min') && el.getAttribute('min') !== '') {
                const minVal = Number(el.getAttribute('min'));
                if (!Number.isNaN(minVal) && num < minVal) {
                    showFieldError(el, `Value must be at least ${minVal}.`);
                    return false;
                }
            }
            if (el.hasAttribute('max') && el.getAttribute('max') !== '') {
                const maxVal = Number(el.getAttribute('max'));
                if (!Number.isNaN(maxVal) && num > maxVal) {
                    showFieldError(el, `Value must be at most ${maxVal}.`);
                    return false;
                }
            }
        }

        // Date fields
        if (type === 'date' && tag === 'input') {
            if (Number.isNaN(Date.parse(val))) {
                showFieldError(el, 'Enter a valid date.');
                return false;
            }
        }

        return true;
    }

    function validateForm(form) {
        if (!form) return true;
        const fields = form.querySelectorAll('input, select, textarea');
        let firstInvalid = null;
        let allValid = true;

        fields.forEach(el => {
            if (!validateField(el)) {
                allValid = false;
                if (!firstInvalid) firstInvalid = el;
            }
        });

        if (firstInvalid) {
            firstInvalid.focus();
            firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return allValid;
    }

    // Intercept form submissions in capture phase so invalid forms never submit
    document.addEventListener('submit', function (e) {
        const form = e.target;
        if (!form || form.tagName !== 'FORM') return;
        if (form.hasAttribute('data-no-validate') || form.id === 'loginForm') return;

        if (!validateForm(form)) {
            e.preventDefault();
            e.stopImmediatePropagation();
        }
    }, true);

    // Enforce max length / format & validate live as user types, blurs, or changes selection
    document.addEventListener('input', function (e) {
        const el = e.target;
        if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return;

        const type = (el.getAttribute('type') || '').toLowerCase();
        const name = (el.getAttribute('name') || el.id || '').toLowerCase();

        if (type === 'tel' || /(phone|mobile|contact|whatsapp)/.test(name)) {
            let v = el.value;
            if (/^\+?973/.test(v.replace(/\s+/g, ''))) {
                const hasPlus = v.trim().startsWith('+');
                const digits = v.replace(/\D/g, '').slice(0, 11); // 973 + 8 digits
                el.value = (hasPlus ? '+' : '') + digits;
            } else if (/^00973/.test(v.replace(/\s+/g, ''))) {
                el.value = v.replace(/\D/g, '').slice(0, 13); // 00973 + 8 digits
            } else {
                el.value = v.replace(/\D/g, '').slice(0, 8);
            }
        } else if (/(cpr|national_id)/.test(name)) {
            el.value = el.value.replace(/\D/g, '').slice(0, 9);
        } else if (/mileage/.test(name)) {
            el.value = el.value.replace(/\D/g, '').slice(0, 7);
        } else if (/engine_size/.test(name)) {
            el.value = el.value.replace(/\D/g, '').slice(0, 5);
        } else if (/(^|_)year($|_)/.test(name)) {
            el.value = el.value.replace(/\D/g, '').slice(0, 4);
        } else if (/(vin|chassis)/.test(name)) {
            el.value = el.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17);
        } else if (/(vat_no|vat_number|trn)/.test(name)) {
            el.value = el.value.replace(/\D/g, '').slice(0, 15);
        } else if (/iban/.test(name)) {
            el.value = el.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 22);
        } else if (/(plate_no|plate_number|reg_no|reg_number)/.test(name)) {
            el.value = el.value.replace(/\D/g, '').slice(0, 6);
        } else if (/(building|road_no|block_no|flat_no|^road$|^block$)/.test(name)) {
            el.value = el.value.replace(/\D/g, '').slice(0, 10);
        } else if (type === 'email' || /email/.test(name)) {
            el.value = el.value.replace(/\s+/g, '');
        } else if (type === 'number') {
            const minAttr = el.getAttribute('min');
            if (minAttr === null || minAttr === '' || Number(minAttr) >= 0) {
                if (el.value.includes('-')) el.value = el.value.replace(/-/g, '');
            }
        }

        validateField(el);
    });
    document.addEventListener('blur', function (e) {
        const el = e.target;
        if (el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')) {
            validateField(el);
        }
    }, true);
    document.addEventListener('change', function (e) {
        const el = e.target;
        if (el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')) {
            validateField(el);
        }
    });

    window.SaharaValidator = {
        isValidBahrainPhone,
        isValidEmail,
        isValidCPR,
        validateField,
        validateForm
    };
})();
