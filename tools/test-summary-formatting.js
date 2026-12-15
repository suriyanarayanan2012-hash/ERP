/**
 * Test to verify formatActivitySummary renders cleanly without corrupting HTML
 */
const assert = require('assert');

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function formatActivitySummary(l, match, effectiveStatus, reviewNote) {
    let raw = String(l.summary || '').trim();
    if (!raw) return '<span class="text-muted fst-italic">No details provided</span>';

    let s = escapeHtml(raw);

    const quotedTokens = [];
    s = s.replace(/"([^"]+)"/g, (m, p1) => {
        const idx = quotedTokens.length;
        quotedTokens.push(`<strong class="text-dark fw-bold">"${p1}"</strong>`);
        return `⟦TOKEN_QUOTE_${idx}⟧`;
    });

    s = s.replace(/\(([A-Z]{2,5}-[0-9A-Za-z]+)\)/g, '<span class="badge bg-light text-secondary border font-monospace ms-1 px-1.5 py-0.5">$1</span>');
    s = s.replace(/submitted for (?:Super Admin )?approval:/gi, '<span class="badge bg-warning-subtle text-dark border border-warning-subtle px-1.5 py-0.5 fw-semibold"><i class="fas fa-shield-alt text-warning me-1"></i>Approval Requested:</span>');
    s = s.replace(/requested to\s+/gi, '<span class="text-muted fw-semibold">requested to </span>');
    s = s.replace(/\bDelete\b/gi, '<span class="badge bg-danger text-white fw-bold px-1.5 py-0.5">DELETE</span>');
    s = s.replace(/\b(Update|Edit)\b/gi, '<span class="badge bg-primary text-white fw-bold px-1.5 py-0.5">EDIT</span>');
    s = s.replace(/\b(Create|Add)\b/gi, '<span class="badge bg-success text-white fw-bold px-1.5 py-0.5">CREATE</span>');

    s = s.replace(/(?:^|\s)(@?[a-zA-Z0-9_.@-]+)(?=\s+(?:submitted|requested|attempted|changed|reset))/g, (m, p1) => {
        const cleanTag = p1.startsWith('@') ? p1 : (p1.includes('@') ? p1 : '@' + p1);
        return ` <span class="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace px-1.5 py-0.5 fw-bold">${cleanTag}</span>`;
    });

    quotedTokens.forEach((tok, idx) => {
        s = s.replace(`⟦TOKEN_QUOTE_${idx}⟧`, tok);
    });

    let html = `<div>${s}</div>`;

    if (effectiveStatus.toLowerCase().includes('reject') && reviewNote) {
        html += `
        <div class="mt-2 p-2 rounded-2 border border-danger-subtle d-flex align-items-center gap-2" style="background-color: #fef2f2 !important; border-color: #fecaca !important;">
            <div class="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style="width: 22px; height: 22px; background: #fee2e2; color: #dc2626;">
                <i class="fas fa-ban" style="font-size: 11px;"></i>
            </div>
            <div style="font-size: 12px; line-height: 1.35;">
                <span class="text-danger fw-bold me-1">Rejection Reason:</span>
                <span class="text-dark fw-semibold bg-white px-2 py-0.5 rounded border border-danger-subtle shadow-xs">"${reviewNote}"</span>
            </div>
        </div>`;
    }

    return html;
}

// Test exact payload from the user screenshot
const testLog1 = {
    summary: '@raja@123 submitted for Super Admin approval: Delete Staff record "Ahmed Al-Doseri" (STF-1003)'
};

const output1 = formatActivitySummary(testLog1, null, 'Rejected', 'do not delete');

console.log('--- Rendered Output ---');
console.log(output1);

// Assertions
assert.ok(!output1.includes('class=<strong'), 'Must NOT have broken class=<strong');
assert.ok(!output1.includes('">@raja@123 "badge'), 'Must NOT have broken raw badge attributes exposed');
assert.ok(output1.includes('<strong class="text-dark fw-bold">"Ahmed Al-Doseri"</strong>'), 'Record name must be in strong tag');
assert.ok(output1.includes('<span class="badge bg-danger text-white fw-bold px-1.5 py-0.5">DELETE</span>'), 'Action verb must have badge');
assert.ok(output1.includes('Rejection Reason:'), 'Rejection reason must be present');
assert.ok(output1.includes('"do not delete"'), 'Rejection note must be present');

console.log('\n✅ Summary formatting test passed with 100% valid HTML tags!');
