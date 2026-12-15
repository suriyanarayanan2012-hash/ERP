/* ERP table enhancer for prototype list pages */
(function () {
    if (window.__erpTableEnhancerLoaded) return;
    window.__erpTableEnhancerLoaded = true;
    window.__erpCustomTableEnhancer = true;

    function esc(v) {
        return String(v == null ? "" : v)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function getTableKey() {
        const m = (window.location.pathname || "").match(/([a-z-]+)-tables\.html$/i);
        return m ? m[1].toLowerCase() : "table";
    }

    // Check if current table is transaction table
    function isTransactionTable() {
        return getTableKey() === "transaction";
    }

    // Check if current table is report table
    function isReportTable() {
        return getTableKey() === "report";
    }

    function isSalespersonTable() {
        return getTableKey() === "salesperson";
    }

    function isVehicleTable() {
        return getTableKey() === "vehicle";
    }

    function isSaleTable() {
        return getTableKey() === "sale" || !!document.getElementById("salesSearchInput") || !!document.getElementById("salesMainTable");
    }

    function mockValue(header, i, tableKey) {
        const h = (header || "").toLowerCase();
        if (/id/.test(h)) {
            const prefixMap = {
                report: "REP-2026-",
                transaction: "TXN-",
                sale: "SALE-",
                vehicle: "VEH-",
                customer: "CUST-",
                insurance: "POL-",
                loan: "LOAN-",
                payment: "PAY-",
                lead: "LEAD-",
                inventory: "INV-",
                advertisement: "AD-",
                service: "SRV-",
                salesperson: "STF-",
                document: "DOC-"
            };
            const prefix = prefixMap[tableKey] || "ID-";
            return `${prefix}${String(i).padStart(4, "0")}`;
        }
        if (/name|customer/.test(h)) return `Customer ${i}`;
        if (/staff|salesperson/.test(h)) return `Staff ${i}`;
        if (/email/.test(h)) return `demo${i}@mail.com`;
        if (/phone|mobile|contact/.test(h)) return `+91 90000${String(i).padStart(5, "0")}`;
        if (/date|expiry|start/.test(h)) return `2026-04-${String(((i - 1) % 28) + 1).padStart(2, "0")}`;
        if (/amount|price|total|salary|vat|premium|commission/.test(h)) {
            const base = tableKey === "report" ? 2500 : 1250;
            return `${(i * base).toLocaleString("en-IN")}`;
        }
        if (/status/.test(h)) return i % 3 === 0 ? "Pending" : (i % 2 === 0 ? "Active" : "Completed");
        if (/type|category/.test(h)) return i % 2 === 0 ? "Primary" : "Secondary";
        if (/model|vehicle/.test(h)) return `Vehicle Model ${i}`;
        if (/report/.test(h)) return `Monthly Performance ${i}`;
        if (/description|summary|message/.test(h)) return `${tableKey.toUpperCase()} module update record ${i}`;
        if (/policy/.test(h)) return `Policy ${i}`;
        if (/invoice/.test(h)) return `INV-2026-${String(i).padStart(3, "0")}`;
        if (/branch|location|city/.test(h)) return `Branch ${((i - 1) % 3) + 1}`;
        return `${header || "Value"} ${i}`;
    }

    function normalizeRows(tbody) {
        return Array.from(tbody.querySelectorAll("tr")).filter((r) => {
            const tds = r.querySelectorAll("td");
            if (tds.length === 0) return false;
            if (tds.length === 1) {
                const text = (tds[0].textContent || "").trim().toLowerCase();
                if (text.startsWith("no ") || text.includes("no customers found") || text.includes("no records")) return false;
            }
            return true;
        });
    }

    function removePlaceholderRows(tbody) {
        // Disabled: preserve empty state messages from dynamic table loaders
        return;
    }

    function ensureStaticRows(table, tbody) {
        // Disabled: strictly reflect real database records from Laravel API
        return;
    }

    function isSplitViewActive() {
        const tableCol = document.getElementById("salesTableCol");
        return tableCol ? tableCol.classList.contains("is-split") : false;
    }

    function ensureActionColumn(table, tbody) {
        // Don't add ACTION column for transaction table, report table, or split view
        if (isTransactionTable() || isReportTable() || isSplitViewActive()) return;
        
        const thRow = table.querySelector("thead tr");
        if (!thRow) return;
        const headers = Array.from(thRow.querySelectorAll("th"));
        const hasAction = headers.some((th) => /action/i.test((th.textContent || "").trim()));
        if (!hasAction) {
            const th = document.createElement("th");
            th.textContent = "ACTION";
            th.className = "text-end pe-4";
            thRow.appendChild(th);
        }
        normalizeRows(tbody).forEach((row) => {
            const currentCells = row.querySelectorAll("td");
            if (currentCells.length < thRow.querySelectorAll("th").length) {
                const td = document.createElement("td");
                td.className = "text-end pe-4";
                row.appendChild(td);
            }
        });
    }

    function hasAnyViewButton(actionCell) {
        if (!actionCell) return false;
        const selector = [
            ".btn-view",
            "[onclick*='view' i]",
            "[onclick*='detail' i]",
            "[data-action*='view' i]",
            "[data-action*='detail' i]",
            "[title*='view' i]",
            "[title*='detail' i]",
            ".fa-eye",
            ".bi-eye"
        ].join(", ");
        if (actionCell.querySelector(selector)) return true;
        return Array.from(actionCell.querySelectorAll("button, a")).some((el) => {
            if (el.classList.contains("erp-view-btn")) return false;
            const txt = (el.textContent || "").trim();
            return /^(view|details?)$/i.test(txt) || /\b(view|details?)\b/i.test(txt);
        });
    }

    function hasAnyDeleteButton(actionCell) {
        if (!actionCell) return false;
        const selector = [
            ".btn-outline-danger:not(.erp-delete-btn)",
            ".btn-danger:not(.erp-delete-btn)",
            "[onclick*='delete' i]",
            "[onclick*='remove' i]",
            "[data-action*='delete' i]",
            "[data-action*='remove' i]",
            "[title*='delete' i]",
            "[title*='remove' i]",
            ".fa-trash",
            ".bi-trash"
        ].join(", ");
        if (actionCell.querySelector(selector)) return true;
        return Array.from(actionCell.querySelectorAll("button, a")).some((el) => {
            if (el.classList.contains("erp-delete-btn")) return false;
            const txt = (el.textContent || "").trim();
            return /^(delete|remove)$/i.test(txt) || /\b(delete|remove)\b/i.test(txt);
        });
    }

    function ensureViewButtons(table, tbody) {
        // Don't add View button for transaction table, report table, or split view
        if (isTransactionTable() || isReportTable() || isSplitViewActive()) return;
        
        const headers = Array.from(table.querySelectorAll("thead th")).map((th) => (th.textContent || "").trim());
        const actionIdx = headers.findIndex((h) => /action/i.test(h));
        const tableKey = getTableKey();
        normalizeRows(tbody).forEach((row) => {
            const cells = row.querySelectorAll("td");
            const actionCell = cells[actionIdx >= 0 ? actionIdx : cells.length - 1];
            if (!actionCell) return;

            // If an explicit view/details button already exists, remove any stray erp-view-btn and exit
            if (hasAnyViewButton(actionCell)) {
                actionCell.querySelectorAll(".erp-view-btn").forEach((el) => el.remove());
                return;
            }
            if (actionCell.querySelector(".erp-view-btn")) return;

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-xs btn-outline-secondary erp-view-btn me-1";
            btn.style.cssText = "padding: 4px 8px; font-size: 11px; border-radius: 4px;";
            btn.innerHTML = '<i class="fas fa-eye me-1"></i>View';
            btn.addEventListener("click", function (e) {
                e.preventDefault();
                const detailItems = [];
                const dataCount = actionIdx >= 0 ? actionIdx : cells.length;
                for (let i = 0; i < dataCount; i += 1) {
                    const key = headers[i] || `Field ${i + 1}`;
                    const value = (cells[i]?.textContent || "-").trim();
                    detailItems.push([key, value]);
                }
                const titleMap = {
                    vehicle: "Vehicle Details",
                    customer: "Customer Details",
                    sale: "Sale Details",
                    transaction: "Transaction Details",
                    insurance: "Insurance Details",
                    lead: "Lead Details",
                    salesperson: "Staff Details"
                };
                const recordTitle = titleMap[tableKey] || "Record Details";
                const config = {
                    title: recordTitle,
                    subtitle: `Sahara Motors ERP &bull; Official Master File &bull; Kingdom of Bahrain`,
                    badge: (tableKey || 'RECORD').toUpperCase(),
                    items: detailItems
                };

                try {
                    sessionStorage.setItem('sahara_current_record_detail', JSON.stringify(config));
                    sessionStorage.setItem('sahara_record_return_url', window.location.href);
                    const path = (window.location && window.location.pathname) ? window.location.pathname.replace(/\\/g, '/') : '';
                    const isTables = path.indexOf('/tables/') !== -1 || path.indexOf('tables/') !== -1;
                    window.location.href = (isTables ? '../' : '') + 'record-detail.html';
                    return;
                } catch(err) {
                    console.warn('Navigation to record-detail.html failed:', err);
                }

                if (window.SaharaERP && window.SaharaERP.showLandscapeModal) {
                    window.SaharaERP.showLandscapeModal(config);
                } else if (window.Swal) {
                    Swal.fire({
                        title: recordTitle,
                        width: 980,
                        html: `
                            <div class="table-responsive">
                                <table class="table table-sm table-bordered mb-0">
                                    <tbody>
                                        ${detailItems.map(([k, v]) => `<tr><th class="text-start bg-light" style="width:40%;">${esc(k)}</th><td class="text-start">${esc(v)}</td></tr>`).join("")}
                                    </tbody>
                                </table>
                            </div>
                        `,
                        confirmButtonText: "Close"
                    });
                } else {
                    alert(detailItems.map(([k, v]) => `${k}: ${v}`).join("\n"));
                }
            });
            const deleteBtn = actionCell.querySelector(".erp-delete-btn, .btn-outline-danger, .btn-danger, [onclick*='delete' i], [onclick*='remove' i]");
            if (deleteBtn) {
                const targetEl = deleteBtn.closest("button, a") || deleteBtn;
                targetEl.insertAdjacentElement("beforebegin", btn);
            } else {
                actionCell.appendChild(btn);
            }
            actionCell.classList.add("text-end", "pe-3");
        });
    }

    function ensureDeleteButtons(tbody) {
        // Don't add Delete button for transaction table, report table, or split view
        if (isTransactionTable() || isReportTable() || isSplitViewActive()) return;
        
        normalizeRows(tbody).forEach((row) => {
            const actionCell = row.querySelector("td:last-child");
            if (!actionCell) return;

            // If an explicit delete/remove button already exists, remove any stray erp-delete-btn and exit
            if (hasAnyDeleteButton(actionCell)) {
                actionCell.querySelectorAll(".erp-delete-btn").forEach((el) => el.remove());
                return;
            }
            if (actionCell.querySelector(".erp-delete-btn")) return;

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-xs btn-outline-danger erp-delete-btn ms-1";
            btn.style.cssText = "padding: 4px 8px; font-size: 11px; border-radius: 4px;";
            btn.innerHTML = '<i class="fas fa-trash me-1"></i>Delete';
            btn.addEventListener("click", function (e) {
                e.preventDefault();
                const doDelete = function () { row.remove(); };
                if (window.Swal) {
                    Swal.fire({
                        title: "Are you sure?",
                        text: "This record will be deleted permanently!",
                        icon: "warning",
                        showCancelButton: true,
                        confirmButtonColor: "#d33",
                        cancelButtonColor: "#6c757d",
                        confirmButtonText: "Yes, Delete",
                        cancelButtonText: "Cancel"
                    }).then(function (result) {
                        if (result.isConfirmed) doDelete();
                    });
                } else {
                    if (window.confirm("Delete this record?")) doDelete();
                }
            });
            actionCell.appendChild(btn);
            actionCell.classList.add("text-end", "pe-3");
        });
    }

    function applyControls(table, tbody) {
        if (isSaleTable() || isVehicleTable()) return;
        const wrap = table.closest(".table-responsive");
        if (!wrap || document.getElementById("erpTableSearch")) return;

        // Ensure table has an ID for exporter
        if (!table.id) {
            table.id = `erp_${getTableKey()}_table`;
        }

        const controls = document.createElement("div");
        controls.className = "card border-0 shadow-sm p-3 mb-3 bg-white erp-common-toolbar";
        controls.style.borderRadius = "10px";
        controls.innerHTML = `
            <div class="row g-2 align-items-center">
                <!-- 1. Mandatory Real-Time Search Option -->
                <div class="col-12 col-md-4">
                    <div class="input-group input-group-sm">
                        <span class="input-group-text bg-white border-end-0 text-muted"><i class="fas fa-search"></i></span>
                        <input id="erpTableSearch" type="text" class="form-control border-start-0 ps-0" placeholder="Search records across all fields...">
                    </div>
                </div>

                <!-- 2. Mandatory Custom Date Record Filter -->
                <div class="col-12 col-md-5">
                    <div class="d-flex align-items-center gap-1">
                        <span class="text-muted small text-nowrap"><i class="fas fa-calendar-alt text-primary me-1"></i>Date:</span>
                        <input type="date" id="erpTableDateFrom" class="form-control form-control-sm" placeholder="From" title="From Date">
                        <span class="text-muted small">to</span>
                        <input type="date" id="erpTableDateTo" class="form-control form-control-sm" placeholder="To" title="To Date">
                        <button type="button" id="erpTableDateReset" class="btn btn-sm btn-outline-secondary" title="Clear Date Filter" style="font-size: 11px; padding: 4px 8px;">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>

                <!-- 3. Mandatory Export in XL Option & Entries Per Page -->
                <div class="col-12 col-md-3 d-flex justify-content-md-end align-items-center gap-2">
                    <button type="button" id="erpTableExportXl" class="btn btn-sm btn-success text-white d-inline-flex align-items-center gap-1 shadow-sm font-monospace" style="font-weight: 600; font-size: 11.5px;">
                        <i class="fas fa-file-excel"></i> Export Excel
                    </button>
                    <div class="d-flex align-items-center gap-1">
                        <select id="erpTablePageSize" class="form-select form-select-sm" style="width:72px; font-size: 11.5px;" title="Entries per page">
                            <option value="5">5</option>
                            <option value="10" selected>10</option>
                            <option value="25">25</option>
                            <option value="50">50</option>
                            <option value="999999">All</option>
                        </select>
                    </div>
                </div>
            </div>
        `;
        wrap.parentElement.insertBefore(controls, wrap);

        const footer = document.createElement("div");
        footer.className = "d-flex justify-content-between align-items-center flex-wrap mt-3";
        footer.style.gap = "10px";
        footer.innerHTML = `
            <small id="erpTableInfo" class="text-muted">Showing 0 to 0 of 0 entries</small>
            <ul id="erpTablePagination" class="pagination pagination-sm mb-0"></ul>
        `;
        wrap.parentElement.appendChild(footer);

        let page = 1;
        let pageSize = 10;

        function drawPagination(totalPages) {
            const ul = document.getElementById("erpTablePagination");
            if (!ul) return;
            if (totalPages <= 1) {
                ul.innerHTML = "";
                return;
            }
            const start = Math.max(1, page - 2);
            const end = Math.min(totalPages, page + 2);
            const parts = [];
            parts.push(`<li class="page-item ${page === 1 ? "disabled" : ""}"><a class="page-link" href="#" data-page="${page - 1}">&lsaquo;</a></li>`);
            if (start > 1) {
                parts.push('<li class="page-item"><a class="page-link" href="#" data-page="1">1</a></li>');
                if (start > 2) parts.push('<li class="page-item disabled"><span class="page-link">...</span></li>');
            }
            for (let p = start; p <= end; p += 1) {
                parts.push(`<li class="page-item ${p === page ? "active" : ""}"><a class="page-link" href="#" data-page="${p}">${p}</a></li>`);
            }
            if (end < totalPages) {
                if (end < totalPages - 1) parts.push('<li class="page-item disabled"><span class="page-link">...</span></li>');
                parts.push(`<li class="page-item"><a class="page-link" href="#" data-page="${totalPages}">${totalPages}</a></li>`);
            }
            parts.push(`<li class="page-item ${page === totalPages ? "disabled" : ""}"><a class="page-link" href="#" data-page="${page + 1}">&rsaquo;</a></li>`);
            ul.innerHTML = parts.join("");
        }

        function render() {
            const allRows = normalizeRows(tbody);
            const q = (document.getElementById("erpTableSearch")?.value || "").toLowerCase().trim();
            const dateFrom = document.getElementById("erpTableDateFrom")?.value || "";
            const dateTo = document.getElementById("erpTableDateTo")?.value || "";
            const dateChecker = window.rowMatchesDate || (window.SaharaERP && window.SaharaERP.rowMatchesDate);

            const filtered = allRows.filter((r) => {
                const textMatches = !q || (r.textContent || "").toLowerCase().includes(q);
                let dateMatches = true;
                if (dateChecker && (dateFrom || dateTo)) {
                    dateMatches = dateChecker(r, dateFrom, dateTo);
                }
                const isMatch = textMatches && dateMatches;
                r.dataset.matched = isMatch ? "1" : "0";
                return isMatch;
            });

            const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
            if (page > totalPages) page = totalPages;
            const start = (page - 1) * pageSize;
            const end = start + pageSize;
            allRows.forEach((r) => { r.style.display = "none"; });
            filtered.slice(start, end).forEach((r) => { r.style.display = ""; });
            const from = filtered.length ? start + 1 : 0;
            const to = Math.min(end, filtered.length);
            const info = document.getElementById("erpTableInfo");
            if (info) info.textContent = `Showing ${from} to ${to} of ${filtered.length} entries (Total: ${allRows.length})`;
            drawPagination(totalPages);
        }

        // Search listener
        document.getElementById("erpTableSearch")?.addEventListener("input", function () {
            page = 1;
            render();
        });

        // Date Filter listeners
        document.getElementById("erpTableDateFrom")?.addEventListener("change", function () {
            page = 1;
            render();
        });
        document.getElementById("erpTableDateTo")?.addEventListener("change", function () {
            page = 1;
            render();
        });
        document.getElementById("erpTableDateReset")?.addEventListener("click", function () {
            const df = document.getElementById("erpTableDateFrom");
            const dt = document.getElementById("erpTableDateTo");
            if (df) df.value = "";
            if (dt) dt.value = "";
            page = 1;
            render();
        });

        // Export Excel listener
        document.getElementById("erpTableExportXl")?.addEventListener("click", function () {
            const exporter = window.exportTableToExcel || (window.SaharaERP && window.SaharaERP.exportTableToExcel);
            if (exporter) {
                const key = getTableKey();
                const dStr = new Date().toISOString().slice(0, 10);
                exporter(table, `Sahara_${key}_records_${dStr}.xls`);
            } else {
                alert("Export function unavailable");
            }
        });

        // Page size listener
        document.getElementById("erpTablePageSize")?.addEventListener("change", function (e) {
            pageSize = parseInt(e.target.value, 10) || 10;
            page = 1;
            render();
        });

        // Pagination clicks
        document.getElementById("erpTablePagination")?.addEventListener("click", function (e) {
            const a = e.target.closest("[data-page]");
            if (!a) return;
            e.preventDefault();
            const p = parseInt(a.getAttribute("data-page"), 10);
            if (Number.isNaN(p) || p < 1) return;
            page = p;
            render();
        });

        let isMutating = false;
        const observer = new MutationObserver(function () {
            if (isMutating) return;
            isMutating = true;
            try {
                ensureActionColumn(table, tbody);
                ensureDeleteButtons(tbody);
                ensureViewButtons(table, tbody);
                render();
            } finally {
                setTimeout(function () { isMutating = false; }, 50);
            }
        });
        observer.observe(tbody, { childList: true, subtree: true });
        ensureDeleteButtons(tbody);
        render();
    }

    document.addEventListener("DOMContentLoaded", function () {
        if (isSaleTable() || isVehicleTable()) return;
        const table = document.querySelector("main.content table");
        if (!table) return;
        const tbody = table.querySelector("tbody");
        if (!tbody) return;
        ensureActionColumn(table, tbody);
        ensureDeleteButtons(tbody);
        ensureViewButtons(table, tbody);
        applyControls(table, tbody);
    });
})();