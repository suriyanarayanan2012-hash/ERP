/* Sahara Motors ERP Core (frontend-only) */
(function () {
    const STORAGE_KEYS = {
        vehicles: "vehicle_data",
        customers: "customer_data",
        leads: "lead_data",
        sales: "sale_data",
        transactions: "transaction_data",
        notifications: "notification_data",
        insurance: "insurance_data",
        ourAccount: "our_account_data",
        govVat: "gov_vat_data",
        ownerSettlements: "owner_settlement_data",
        pettyCash: "petty_cash_data",
        businessExpenses: "business_expense_data",
        purchases: "purchase_data",
        staff: "staff_data",
        salaries: "salary_data",
        salesRecords: "sales_records"
    };

    function read(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch (e) {
            return [];
        }
    }

    function write(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }

    function daysBetween(today, targetDate) {
        const a = new Date(today);
        const b = new Date(targetDate);
        if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return NaN;
        a.setHours(0, 0, 0, 0);
        b.setHours(0, 0, 0, 0);
        return Math.ceil((b - a) / (1000 * 60 * 60 * 24));
    }

    function buildAutoNotifications() {
        const notifications = [];
        const now = new Date();
        const vehicles = read(STORAGE_KEYS.vehicles);
        const leads = read(STORAGE_KEYS.leads);
        const sales = read(STORAGE_KEYS.sales);
        const ads = read("ad_data");
        const documents = read("document_data");
        const inventory = read("inventory_data");
        const vatReturns = read("vat_return_data");
        const salaries = read("salary_data");
        const insurances = read(STORAGE_KEYS.insurance);
        const vats = read("vat_data");

        vehicles.forEach((v) => {
            const expiry =
                v?.insurance?.expiry_date ||
                v?.insurance?.end_date ||
                v?.insurance_expiry_date ||
                v?.policy_expiry_date ||
                v?.available_details?.insurance_expiry ||
                "";
            const vehicleKey = v.vehicle_id || v.stock_no || "VEH";
            if (expiry) {
                const diff = daysBetween(now, expiry);
                if (!Number.isNaN(diff) && diff <= 90) {
                    let priority = "info";
                    if (diff <= 30) priority = "warning";
                    if (diff <= 0) priority = "danger";
                    notifications.push({
                        id: "INS-" + vehicleKey + "-" + expiry,
                        title: "Insurance Reminder",
                        message: `${vehicleKey} insurance ${diff <= 0 ? "expired" : "expires in " + diff + " day(s)"} (${formatDateBahrain(expiry)})`,
                        link: `vehicle.html?edit_id=${encodeURIComponent(vehicleKey)}`,
                        timestamp: new Date().toISOString(),
                        read: false,
                        priority
                    });
                }
            }
            const passExpiry = v?.passing_expiry_date || v?.passing_date || "";
            if (passExpiry && String(v.status || "").toLowerCase() !== "sold") {
                const pDiff = daysBetween(now, passExpiry);
                if (!Number.isNaN(pDiff) && pDiff <= 30) {
                    const pPriority = pDiff <= 0 ? "danger" : "warning";
                    notifications.push({
                        id: "PASSING-VEH-" + vehicleKey + "-" + passExpiry,
                        title: "GDT Passing Expiry",
                        message: `${v.make || ""} ${v.model || ""} (${vehicleKey}) passing ${pDiff <= 0 ? "has expired" : "due in " + pDiff + " day(s)"} (${formatDateBahrain(passExpiry)})`,
                        link: `vehicle.html?edit_id=${encodeURIComponent(vehicleKey)}`,
                        timestamp: new Date().toISOString(),
                        read: false,
                        priority: pPriority
                    });
                }
            }
        });

        // Insurance module notifications (90, 30, 10 days earlier alerts)
        insurances.forEach((ins) => {
            const expiry = ins.end_date || "";
            if (!expiry) return;
            const diff = daysBetween(now, expiry);
            if (Number.isNaN(diff)) return;
            if (diff <= 90) {
                let priority = "info";
                let show = false;
                let title = "Insurance Expiry Reminder";

                if (diff <= 0) {
                    show = true;
                    priority = "danger";
                    title = "Insurance Expired Alert";
                } else if (diff <= 10) {
                    if (ins.notification_10 !== false && ins.notify_10 !== false && ins.notification_10_days !== false) {
                        show = true;
                        priority = "danger";
                        title = "Urgent: Insurance Expiry Alert";
                    }
                } else if (diff <= 30) {
                    if (ins.notification_30 !== false && ins.notify_30 !== false && ins.notification_30_days !== false) {
                        show = true;
                        priority = "warning";
                        title = "Insurance Renewal Alert";
                    }
                } else if (diff <= 90) {
                    if (ins.notification_90 !== false && ins.notify_90 !== false && ins.notification_90_days !== false) {
                        show = true;
                        priority = "info";
                        title = "Insurance Renewal Reminder";
                    }
                }

                if (show) {
                    notifications.push({
                        id: "INSPOL-" + (ins.insurance_id || ins.policy_number || ins.cpr_number || Math.random().toString(36).slice(2)) + "-" + expiry,
                        title: title,
                        message: `Policy for ${ins.customer_name || "Customer"} (Reg: ${ins.reg_number || "N/A"}) ${diff <= 0 ? "expired" : "expires in " + diff + " day(s)"}`,
                        link: "tables/insurance-tables.html",
                        timestamp: new Date().toISOString(),
                        read: false,
                        priority
                    });
                }
            }
        });

        // GDT Annual Traffic Inspection & Passing Tie-in
        insurances.forEach((ins) => {
            const expiry = ins.end_date || "";
            if (!expiry) return;
            const diff = daysBetween(now, expiry);
            if (Number.isNaN(diff)) return;
            if (diff <= 30) {
                const vehLabel = `${ins.make || ''} ${ins.model || ''} (${ins.reg_number || 'Plate N/A'})`.trim();
                notifications.push({
                    id: "GDT-PASS-" + (ins.insurance_id || Math.random().toString(36).slice(2)) + "-" + expiry,
                    title: "GDT Inspection & Passing Due",
                    message: `Annual Traffic Technical Passing (GDT) and registration renewal due for ${vehLabel} (Policy ${ins.insurance_id || ''}). Valid insurance is required for passing certificate.`,
                    link: "tables/insurance-tables.html",
                    timestamp: new Date().toISOString(),
                    read: false,
                    priority: diff <= 0 ? "danger" : "warning"
                });
            }
        });

        vehicles.forEach((v) => {
            const vehicleKey = v.vehicle_id || v.stock_no || "VEH";
            const docExpiryFields = [
                { type: "Registration", date: v?.registration_expiry_date || "" },
                { type: "Fitness", date: v?.fitness_expiry_date || "" }
            ];

            docExpiryFields.forEach((doc) => {
                if (!doc.date) return;
                const diff = daysBetween(now, doc.date);
                if (Number.isNaN(diff) || diff > 90) return;
                let priority = "info";
                if (diff <= 30) priority = "warning";
                if (diff <= 0) priority = "danger";
                notifications.push({
                    id: `DOC-${doc.type}-${vehicleKey}-${doc.date}`,
                    title: "Vehicle Document Expiry",
                    message: `${vehicleKey} ${doc.type.toLowerCase()} document ${diff <= 0 ? "expired" : "expires in " + diff + " day(s)"}`,
                    link: "tables/vehicle-tables.html",
                    timestamp: new Date().toISOString(),
                    read: false,
                    priority
                });
            });
        });

        vehicles.forEach((v) => {
            const consignmentExpiry =
                v?.consignment_details?.consignment_end_date ||
                v?.consignment_end_date ||
                "";
            if (!consignmentExpiry) return;
            const diff = daysBetween(now, consignmentExpiry);
            if (Number.isNaN(diff) || diff > 90) return;
            let priority = "info";
            if (diff <= 30) priority = "warning";
            if (diff <= 0) priority = "danger";
            notifications.push({
                id: "PARKSALE-" + (v.vehicle_id || v.stock_no || "VEH") + "-" + consignmentExpiry,
                title: "Park & Sale Agreement Expiry",
                message: `${v.vehicle_id || v.stock_no || "Vehicle"} consignment agreement ${diff <= 0 ? "expired" : "expires in " + diff + " day(s)"}`,
                link: "tables/vehicle-tables.html",
                timestamp: new Date().toISOString(),
                read: false,
                priority
            });
        });

        // Stock Aging + Price-Drop Suggestions & Reservation Reminders directly from vehicle_data
        vehicles.forEach((v) => {
            const st = String(v.status || "available").toLowerCase();
            const vehicleKey = v.vehicle_id || v.stock_no || "";
            const label = `${v.make || ""} ${v.model || ""} (${v.stock_no || vehicleKey})`.trim();

            if (st === "available") {
                const inDate = String(v.entry_date || v.purchase_date || (v.created_at ? String(v.created_at).slice(0, 10) : "")).slice(0, 10);
                if (inDate) {
                    const ageDays = Math.floor((now.getTime() - new Date(inDate + "T00:00:00").getTime()) / 86400000);
                    if (ageDays >= 45) {
                        const askPrice = parseFloat(v.selling_price || v.target_selling_price) || 0;
                        const minPrice = parseFloat(v.min_selling_price) || 0;
                        const suggestedDrop = askPrice > 0 ? Math.max(minPrice, +(askPrice * 0.95).toFixed(3)) : 0;
                        const priceHint = suggestedDrop > 0 && suggestedDrop < askPrice
                            ? ` Consider price drop from BHD ${askPrice.toFixed(3)} to BHD ${suggestedDrop.toFixed(3)}.`
                            : "";
                        notifications.push({
                            id: "AGING-VEH-" + (vehicleKey || Math.random().toString(36).slice(2)),
                            title: ageDays >= 75 ? "Critical Stock Aging Alert" : "Stock Aging & Price-Drop Suggestion",
                            message: `${label} has been in showroom ${ageDays} days.${priceHint}`,
                            link: "tables/vehicle-tables.html",
                            timestamp: new Date().toISOString(),
                            read: false,
                            priority: ageDays >= 75 ? "danger" : "warning"
                        });
                    }
                }
            } else if (st === "reserved" && v.reservation_details?.expiry_date) {
                const rDiff = daysBetween(now, v.reservation_details.expiry_date);
                if (!Number.isNaN(rDiff) && rDiff <= 3) {
                    notifications.push({
                        id: "RESERVE-" + vehicleKey + "-" + v.reservation_details.expiry_date,
                        title: "Vehicle Reservation Expiring",
                        message: `${label} reserved for ${v.reservation_details.customer_name || "Buyer"} ${rDiff <= 0 ? "expired" : "expires in " + rDiff + " day(s)"}.`,
                        link: "tables/vehicle-tables.html",
                        timestamp: new Date().toISOString(),
                        read: false,
                        priority: rDiff <= 0 ? "danger" : "warning"
                    });
                }
            }
        });

        leads.forEach((l) => {
            const followupDate = l.next_followup_date || l.followup_date || "";
            if (!followupDate) return;
            const diff = daysBetween(now, followupDate);
            if (Number.isNaN(diff)) return;
            if (diff <= 0) {
                notifications.push({
                    id: "LEAD-" + (l.lead_id || Math.random().toString(36).slice(2)),
                    title: "Lead Follow-up Due",
                    message: `${l.customer_name || l.customer_id || "Lead"} follow-up is due`,
                    link: "tables/lead-tables.html",
                    timestamp: new Date().toISOString(),
                    read: false,
                    priority: "warning"
                });
            }
        });

        sales.forEach((s) => {
            const dStatus = (s.delivery_status || "").toLowerCase();
            if (!s.delivery_date || dStatus === "delivered" || dStatus === "cancelled") return;
            const diff = daysBetween(now, s.delivery_date);
            if (diff <= 2) {
                notifications.push({
                    id: "DELIVERY-" + (s.sale_id || Math.random().toString(36).slice(2)) + "-" + s.delivery_date,
                    title: "Delivery Reminder",
                    message: `${s.invoice_number || s.sale_id || "Sale"} delivery ${diff < 0 ? "is overdue" : "is due in " + diff + " day(s)"}`,
                    link: "tables/sale-tables.html",
                    timestamp: new Date().toISOString(),
                    read: false,
                    priority: diff < 0 ? "danger" : "warning"
                });
            }
        });

        ads.forEach((ad) => {
            if (!ad.re_ad_date) return;
            const diff = daysBetween(now, ad.re_ad_date);
            if (diff <= 7) {
                notifications.push({
                    id: "AD-" + (ad.ad_id || Math.random().toString(36).slice(2)) + "-" + ad.re_ad_date,
                    title: "Ad Re-post Reminder",
                    message: `${ad.ad_id || "Campaign"} on ${ad.platform || "platform"} ${diff <= 0 ? "is overdue for repost" : "is due for repost in " + diff + " day(s)"}`,
                    link: "tables/advertisement-tables.html",
                    timestamp: new Date().toISOString(),
                    read: false,
                    priority: diff <= 0 ? "danger" : "warning"
                });
            }
        });

        documents.forEach((doc) => {
            const expiry = doc.expiry_date || "";
            if (!expiry) return;
            const diff = daysBetween(now, expiry);
            if (Number.isNaN(diff) || diff > 30) return;
            const name = doc.document_number || doc.document_id || doc.file_name || "Document";
            const title = `${doc.document_type || "Document"} Expiry Reminder`;
            const priority = diff <= 0 ? "danger" : diff <= 7 ? "warning" : "info";
            notifications.push({
                id: `DOC-UPLOAD-${doc.document_id || name}-${expiry}`,
                title,
                message: `${name} ${diff <= 0 ? "has expired" : "expires in " + diff + " day(s)"}`,
                timestamp: new Date().toISOString(),
                read: false,
                priority
            });
        });

        inventory.forEach((item) => {
            const status = (item.stock_status || "").toLowerCase();
            const stockDays = parseInt(item.stock_days || item.stock_age || "0", 10);
            if (status.includes("in stock") && stockDays >= 60) {
                notifications.push({
                    id: "AGING-" + (item.stock_no || item.inventory_id || Math.random().toString(36).slice(2)),
                    title: "Unsold Vehicle Alert",
                    message: `${item.stock_no || "Vehicle"} is unsold for ${stockDays} days. Consider re-ad campaign.`,
                    link: "tables/vehicle-tables.html",
                    timestamp: new Date().toISOString(),
                    read: false,
                    priority: stockDays >= 90 ? "danger" : "warning"
                });
            }
        });

        vatReturns.forEach((ret) => {
            if (!ret.filing_date) return;
            const status = (ret.status || "").toLowerCase();
            if (status === "filed") return;
            const diff = daysBetween(now, ret.filing_date);
            if (diff <= 15) {
                notifications.push({
                    id: "VATRET-" + (ret.return_id || Math.random().toString(36).slice(2)) + "-" + ret.filing_date,
                    title: "VAT Filing Reminder",
                    message: `${ret.return_id || "VAT Return"} ${diff <= 0 ? "is overdue for filing" : "is due in " + diff + " day(s)"}`,
                    link: "tables/vat-tables.html",
                    timestamp: new Date().toISOString(),
                    read: false,
                    priority: diff <= 0 ? "danger" : "warning"
                });
            }
        });

        salaries.forEach((sal) => {
            if (!sal.salary_due_date || sal.is_paid) return;
            const diff = daysBetween(now, sal.salary_due_date);
            if (diff <= 5) {
                notifications.push({
                    id: "SALARY-" + (sal.salary_id || Math.random().toString(36).slice(2)),
                    title: "Salary Payment Reminder",
                    message: `${sal.staff_name || sal.staff_id || "Staff"} salary ${diff < 0 ? "is overdue" : "due in " + diff + " day(s)"}`,
                    link: "payroll.html",
                    timestamp: new Date().toISOString(),
                    read: false,
                    priority: diff < 0 ? "danger" : "warning"
                });
            }
        });

        // Staff Residency & RP (Residence Permit) Expiry Monitor
        const staffMembers = read(STORAGE_KEYS.staff);
        staffMembers.forEach((staff) => {
            if (staff.status === "Terminated" || staff.status === "Runaway") return;
            if (staff.rp_expiry_date) {
                const diff = daysBetween(now, staff.rp_expiry_date);
                if (!Number.isNaN(diff) && diff <= 60) {
                    notifications.push({
                        id: "STAFF-RP-" + (staff.staff_id || staff.name) + "-" + staff.rp_expiry_date,
                        title: diff <= 0 ? "Staff RP Expired!" : "Staff RP Expiry Notice",
                        message: `${staff.name} (${staff.staff_id}) Residence Permit ${diff <= 0 ? "has expired" : "expires in " + diff + " day(s)"}. LMRA/NPRA renewal required.`,
                        link: staff.staff_id ? ("tables/staff-details.html?staff_id=" + encodeURIComponent(staff.staff_id)) : "tables/salesperson-tables.html",
                        timestamp: new Date().toISOString(),
                        read: false,
                        priority: diff <= 15 ? "danger" : "warning"
                    });
                }
            }
        });

        vats.forEach((vat) => {
            const status = (vat.status || "").toLowerCase();
            if (status === "approved" || status === "submitted") return; // Already filed or approved
            
            // Calculate filing deadline based on Period End Date and Quarter
            let deadlineDate = null;
            if (vat.period_end_date) {
                const end = new Date(vat.period_end_date);
                if (!isNaN(end.getTime())) {
                    const year = end.getFullYear();
                    const month = end.getMonth(); // 0-indexed
                    
                    if (month >= 0 && month <= 2) { // Q1 -> April 30th
                        deadlineDate = new Date(year, 3, 30);
                    } else if (month >= 3 && month <= 5) { // Q2 -> July 31st
                        deadlineDate = new Date(year, 6, 31);
                    } else if (month >= 6 && month <= 8) { // Q3 -> October 31st
                        deadlineDate = new Date(year, 9, 31);
                    } else { // Q4 -> January 31st of following year
                        deadlineDate = new Date(year + 1, 0, 31);
                    }
                }
            }
            
            if (deadlineDate) {
                const diff = daysBetween(now, deadlineDate);
                // Alert if submission deadline is within 30 days or overdue (diff < 0)
                if (diff <= 30) {
                    notifications.push({
                        id: "VAT-" + (vat.vat_id || Math.random().toString(36).slice(2)),
                        title: diff < 0 ? "⚠️ VAT Filing OVERDUE" : "Quarterly VAT Submission",
                        message: `${vat.customer_name || "Company"} VAT return for ${vat.quarter || "selected period"} ${diff < 0 ? "is overdue by " + Math.abs(diff) + " day(s)" : "is due in " + diff + " day(s)"} (Deadline: ${deadlineDate.toLocaleDateString()})`,
                        link: "tables/vat-tables.html",
                        timestamp: new Date().toISOString(),
                        read: false,
                        priority: diff < 0 ? "danger" : (diff <= 7 ? "warning" : "info")
                    });
                }
            }
        });

        return notifications;
    }

    function getDefaultNotifications() {
        return [];
    }

    function upsertAutoNotifications() {
        const existing = read(STORAGE_KEYS.notifications);
        const auto = buildAutoNotifications();
        const defaultNotifications = getDefaultNotifications();
        const map = new Map();
        existing.forEach((n) => map.set(n.id || ("N-" + Math.random()), n));
        defaultNotifications.forEach((n) => {
            const prev = map.get(n.id);
            map.set(n.id, prev ? { ...n, read: prev.read } : n);
        });
        auto.forEach((n) => {
            const prev = map.get(n.id);
            map.set(n.id, prev ? { ...n, read: prev.read } : n);
        });
        write(STORAGE_KEYS.notifications, Array.from(map.values()));
    }

    function renderNotificationBell(options) {
        const bell = document.getElementById(options?.bellId || "erpBellBtn");
        const badge = document.getElementById(options?.badgeId || "erpBellBadge");
        const panel = document.getElementById(options?.panelId || "erpNotificationPanel");
        const list = document.getElementById(options?.listId || "erpNotificationList");
        if (!bell || !badge || !panel || !list) return;

        upsertAutoNotifications();
        const notifications = read(STORAGE_KEYS.notifications).sort((a, b) => {
            return new Date(b.timestamp) - new Date(a.timestamp);
        });
        const unreadCount = notifications.filter((n) => !n.read).length;
        badge.textContent = unreadCount;
        badge.style.setProperty('display', unreadCount ? 'inline-flex' : 'none', 'important');
        if (window.ErpShell && typeof window.ErpShell.refreshApprovalBadge === 'function') {
            window.ErpShell.refreshApprovalBadge();
        }

        if (!notifications.length) {
            list.innerHTML = '<div class="px-3 py-2 text-muted small">No notifications</div>';
        } else {
            list.innerHTML = notifications.slice(0, 8).map((n, idx) => {
                const rowClass = n.read ? "opacity-50" : "fw-bold bg-light";
                return `
                    <button type="button" class="dropdown-item py-2 ${rowClass}" data-index="${idx}">
                        <div class="small text-${n.priority === "danger" ? "danger" : n.priority === "warning" ? "warning" : "primary"}">${n.title}</div>
                        <div class="small text-muted">${n.message}</div>
                    </button>
                `;
            }).join("");
        }

        if (!bell.dataset.erpBellInitialized) {
            bell.dataset.erpBellInitialized = "true";

            bell.addEventListener("click", () => {
                panel.classList.toggle("show");
            });

            document.addEventListener("click", (e) => {
                if (!panel.contains(e.target) && e.target !== bell) {
                    panel.classList.remove("show");
                }
            });

            list.addEventListener("click", (e) => {
                const btn = e.target.closest("[data-index]");
                if (!btn) return;
                const idx = Number(btn.getAttribute("data-index"));
                const data = read(STORAGE_KEYS.notifications).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                if (data[idx]) {
                    data[idx].read = true;
                    write(STORAGE_KEYS.notifications, data);
                    renderNotificationBell(options);
                }
            });
        }
    }

    function markAllNotificationsRead() {
        const notifications = read(STORAGE_KEYS.notifications).map((n) => ({ ...n, read: true }));
        write(STORAGE_KEYS.notifications, notifications);
    }

    function enforceSidebarModules() {
        // Gov. & Statutory Reports (20) is an official canonical module — never remove it
        const removeLabels = new Set(["Document", "More"]);
        document.querySelectorAll("#sidebarMenu .nav-item").forEach((item) => {
            const txt = (item.textContent || "").replace(/\s+/g, " ").trim();
            for (const label of removeLabels) {
                if (txt.startsWith(label + " ") || txt === label || txt.includes(" " + label + " ")) {
                    if (item.querySelector('[data-bs-target*="submenu-document"]') || txt.includes(label)) {
                        item.remove();
                    }
                }
            }
        });
    }

    function getDashboardMetrics() {
        const sales = read(STORAGE_KEYS.sales);
        const leads = read(STORAGE_KEYS.leads);
        const vehicles = read(STORAGE_KEYS.vehicles);
        const transactions = read(STORAGE_KEYS.transactions);
        const totalSales = sales.reduce((sum, s) => sum + (parseFloat(s.sale_price) || 0), 0);
        const available = vehicles.filter((v) => v.status === "available").length;
        return { totalSales, leads: leads.length, available, transactions };
    }

    function autoWrapTables() {
        document.querySelectorAll("table").forEach(function(table) {
            if (!table.closest(".table-responsive")) {
                var wrapper = document.createElement("div");
                wrapper.className = "table-responsive";
                table.parentNode.insertBefore(wrapper, table);
                wrapper.appendChild(table);
            }
        });
    }

    function enhanceMobileSidebar() {
        var sidebar = document.getElementById("sidebarMenu");
        if (!sidebar) return;
        
        sidebar.querySelectorAll(".nav-link").forEach(function(link) {
            if (!link.hasAttribute("data-bs-toggle")) {
                link.addEventListener("click", function() {
                    if (window.innerWidth < 992 && sidebar.classList.contains("show")) {
                        if (window.bootstrap && bootstrap.Collapse) {
                            var bsCollapse = bootstrap.Collapse.getInstance(sidebar) || new bootstrap.Collapse(sidebar, { toggle: false });
                            bsCollapse.hide();
                        } else {
                            sidebar.classList.remove("show");
                        }
                    }
                });
            }
        });
    }

    function enhanceSidebar() {
        var sidebar = document.getElementById("sidebarMenu");
        if (!sidebar) return;

        // 1. Tag active parent navigation item for guaranteed styling support across all browsers
        sidebar.querySelectorAll(".multi-level .nav-item.active, .multi-level .nav-link.active").forEach(function(activeEl) {
            var parentNavItem = activeEl.closest(".sidebar > .sidebar-inner > .nav > .nav-item, #sidebarMenu > .sidebar-inner > .nav > .nav-item");
            if (parentNavItem) {
                parentNavItem.classList.add("active-parent");
            }
        });

        // 2. Coordinated Accordion Behavior (Opening one menu smoothly collapses other open menus)
        sidebar.querySelectorAll('[data-bs-toggle="collapse"]').forEach(function(trigger) {
            trigger.addEventListener("click", function() {
                var targetSelector = trigger.getAttribute("data-bs-target") || trigger.getAttribute("href");
                if (!targetSelector) return;
                var targetEl = sidebar.querySelector(targetSelector);
                if (!targetEl) return;

                // When user clicks to open a collapsed menu, close all other open submenus
                var willOpen = !targetEl.classList.contains("show");
                if (willOpen) {
                    sidebar.querySelectorAll(".multi-level.collapse.show").forEach(function(openMenu) {
                        if (openMenu !== targetEl) {
                            if (window.bootstrap && bootstrap.Collapse) {
                                var inst = bootstrap.Collapse.getInstance(openMenu) || new bootstrap.Collapse(openMenu, { toggle: false });
                                inst.hide();
                            } else {
                                openMenu.classList.remove("show");
                            }
                            var otherTrigger = sidebar.querySelector('[data-bs-target="#' + openMenu.id + '"]') || sidebar.querySelector('[href="#' + openMenu.id + '"]');
                            if (otherTrigger) {
                                otherTrigger.classList.add("collapsed");
                                otherTrigger.setAttribute("aria-expanded", "false");
                            }
                        }
                    });
                }
            });
        });

        // 3. User-Friendly & Minimized "Staff & Payroll" Unified Menu Arrangement
        var staffSubmenu = sidebar.querySelector("#submenu-salesperson");
        var currentPath = (window.location.pathname || "").toLowerCase();
        var isStaffTables = currentPath.includes("salesperson-tables");
        var isSalesperson = currentPath.endsWith("salesperson.html");
        var isPayroll = currentPath.endsWith("payroll.html");

        // Remove duplicate / stray payroll links under transaction menu to keep navigation minimal & clean
        sidebar.querySelectorAll('#submenu-transaction a[href*="payroll.html"]').forEach(function(link) {
            var li = link.closest("li.nav-item");
            if (li) li.remove();
        });

        if (staffSubmenu) {
            var isSubdir = window.location.pathname.includes("/tables/") || window.location.pathname.includes("\\tables\\");
            var prefix = isSubdir ? "../" : "";
            var tablesPrefix = isSubdir ? "" : "tables/";
            
            // Rename parent trigger text to "Staff & Payroll"
            var parentTrigger = sidebar.querySelector('[data-bs-target="#submenu-salesperson"]');
            var parentTriggerText = parentTrigger ? parentTrigger.querySelector(".sidebar-text") : null;
            if (parentTriggerText) parentTriggerText.textContent = "Staff & Payroll";
            
            // Expand Staff & Payroll when on payroll.html or staff pages
            if (isPayroll || isStaffTables || isSalesperson) {
                staffSubmenu.classList.add("show");
                if (parentTrigger) {
                    parentTrigger.setAttribute("aria-expanded", "true");
                    parentTrigger.classList.remove("collapsed");
                }
                var staffParentNavItem = staffSubmenu.closest(".nav-item");
                if (staffParentNavItem) staffParentNavItem.classList.add("active-parent");

                // Ensure other menus don't conflict
                if (isPayroll) {
                    var txnSubmenu = sidebar.querySelector("#submenu-transaction");
                    if (txnSubmenu) txnSubmenu.classList.remove("show");
                }
            }

            var ul = staffSubmenu.querySelector("ul.nav");
            if (ul) {
                ul.innerHTML = `
                    <li class="nav-item ${isStaffTables ? 'active' : ''}">
                        <a class="nav-link" href="${tablesPrefix}salesperson-tables.html"><span class="sidebar-text">Staff Directory</span></a>
                    </li>
                    <li class="nav-item ${isSalesperson ? 'active' : ''}">
                        <a class="nav-link" href="${prefix}salesperson.html"><span class="sidebar-text">Register Staff</span></a>
                    </li>
                    <li class="nav-item ${isPayroll ? 'active' : ''}">
                        <a class="nav-link" href="${prefix}payroll.html"><span class="sidebar-text">Monthly Payroll</span></a>
                    </li>
                `;
            }
        }
    }

    function printLandscapeRecord(config) {
        config = config || {};
        const isAr = (window.SaharaI18n && typeof window.SaharaI18n.isArabic === 'function')
            ? window.SaharaI18n.isArabic()
            : (localStorage.getItem('erp_lang') === 'ar');
        const tr = (txt) => (isAr && window.SaharaI18n && typeof window.SaharaI18n.t === 'function') ? window.SaharaI18n.t(txt) : txt;

        const title = tr(config.title || "Record Details");
        const subtitle = tr(config.subtitle || "Official Sahara Motors ERP Record - Kingdom of Bahrain");
        const badge = tr(config.badge || "");
        const notes = config.notes || "";
        const extraHtml = config.extraHtml || "";

        let leftFields = [];
        let rightFields = [];

        if (Array.isArray(config.sections) && config.sections.length >= 2) {
            leftFields = config.sections[0].fields || [];
            rightFields = config.sections[1].fields || [];
        } else if (Array.isArray(config.sections) && config.sections.length === 1) {
            const all = config.sections[0].fields || [];
            const half = Math.ceil(all.length / 2);
            leftFields = all.slice(0, half);
            rightFields = all.slice(half);
        } else if (Array.isArray(config.items)) {
            const half = Math.ceil(config.items.length / 2);
            leftFields = config.items.slice(0, half);
            rightFields = config.items.slice(half);
        }

        const leftTitle = tr((config.sections && config.sections[0] && config.sections[0].title) || (isAr ? "البيانات الأساسية والمواصفات" : "Primary Profile / Specifications"));
        const rightTitle = tr((config.sections && config.sections[1] && config.sections[1].title) || (isAr ? "البيانات التجارية والتشغيلية" : "Commercial & Operations Data"));

        const iframe = document.createElement("iframe");
        iframe.style.position = "fixed";
        iframe.style.right = "0";
        iframe.style.bottom = "0";
        iframe.style.width = "0";
        iframe.style.height = "0";
        iframe.style.border = "0";
        document.body.appendChild(iframe);

        const doc = iframe.contentWindow.document;
        const now = new Date();
        const dateStr = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) + " " + now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const refNo = "REF-" + Date.now().toString(36).toUpperCase();

        const renderTable = function(fields) {
            if (!fields || !fields.length) return `<p style="padding:10px;color:#94a3b8;font-size:12px;">${isAr ? 'لا توجد سجلات مسجلة' : 'No records recorded'}</p>`;
            return `
                <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                    <tbody>
                        ${fields.map(function(item) {
                            const k = tr(item[0] || "");
                            const v = item[1] || "-";
                            return `
                                <tr style="border-bottom: 1px solid #e2e8f0;">
                                    <th style="padding: 7px 10px; text-align: ${isAr ? 'right' : 'left'}; background: #f8fafc; color: #475569; width: 44%; font-weight: 600; ${isAr ? 'border-left' : 'border-right'}: 1px solid #edf2f7;">${k}</th>
                                    <td style="padding: 7px 10px; text-align: ${isAr ? 'right' : 'left'}; color: #0f172a; font-weight: 500;">${v}</td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            `;
        };

        doc.open();
        doc.write(`
            <!DOCTYPE html>
            <html lang="${isAr ? 'ar' : 'en'}" dir="${isAr ? 'rtl' : 'ltr'}">
            <head>
                <meta charset="utf-8">
                <title>${title} - ${isAr ? 'سيارات الصحراء ERP' : 'Sahara Motors ERP'}</title>
                <style>
                    @page {
                        size: landscape;
                        margin: 10mm 14mm;
                    }
                    * { box-sizing: border-box; font-family: ${isAr ? '"Cairo", Tahoma, "Segoe UI", Arial, sans-serif' : '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'}; }
                    body { margin: 0; padding: 15px; color: #0f172a; background: #ffffff; direction: ${isAr ? 'rtl' : 'ltr'}; text-align: ${isAr ? 'right' : 'left'}; }
                    .print-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #2563eb; padding-bottom: 10px; margin-bottom: 14px; }
                    .company-name { font-size: 20px; font-weight: 800; color: #0f172a; letter-spacing: 0.5px; }
                    .company-name span { color: #f59e0b; }
                    .company-sub { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: ${isAr ? '0' : '1px'}; margin-top: 2px; }
                    .doc-meta { text-align: ${isAr ? 'left' : 'right'}; font-size: 12px; color: #475569; }
                    .doc-title { font-size: 16px; font-weight: 700; color: #1d4ed8; margin-bottom: 3px; }
                    .badge { display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
                    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
                    .card { border: 1px solid #cbd5e1; border-radius: 6px; overflow: hidden; background: #ffffff; }
                    .card-header { background: #f1f5f9; padding: 7px 12px; font-size: 12px; font-weight: 700; text-transform: uppercase; color: #1e293b; border-bottom: 1px solid #cbd5e1; letter-spacing: ${isAr ? '0' : '0.5px'}; }
                    .notes-card { border: 1px solid #cbd5e1; border-radius: 6px; overflow: hidden; margin-bottom: 14px; }
                    .notes-body { padding: 8px 12px; font-size: 12px; color: #334155; line-height: 1.4; }
                    .sign-row { margin-top: 18px; display: flex; justify-content: space-between; padding: 0 20px; }
                    .sign-box { width: 220px; border-top: 1px solid #94a3b8; text-align: center; padding-top: 4px; font-size: 11px; color: #475569; font-weight: 500; }
                    .print-footer { margin-top: 16px; padding-top: 10px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 10px; color: #64748b; }
                </style>
            </head>
            <body>
                <div class="print-header">
                    <div>
                        <div class="company-name d-flex align-items-center">
                            <img src="assets/img/brand/sahara-motors-logo.png" alt="Sahara Motors" style="max-height: 38px; ${isAr ? 'margin-left: 10px;' : 'margin-right: 10px;'}">
                        </div>
                        <div class="company-sub">${subtitle}</div>
                    </div>
                    <div class="doc-meta">
                        <div class="doc-title">${isAr ? title : title.toUpperCase()}</div>
                        <div>${isAr ? 'التاريخ:' : 'Date:'} <strong dir="ltr">${dateStr}</strong></div>
                        ${badge ? `<div>${isAr ? 'التصنيف:' : 'Classification:'} <span class="badge">${badge}</span></div>` : ""}
                    </div>
                </div>

                ${(leftFields.length || rightFields.length) ? `
                <div class="grid-2">
                    <div class="card">
                        <div class="card-header">${leftTitle}</div>
                        ${renderTable(leftFields)}
                    </div>
                    <div class="card">
                        <div class="card-header">${rightTitle}</div>
                        ${renderTable(rightFields)}
                    </div>
                </div>` : ''}

                ${notes ? `
                    <div class="notes-card">
                        <div class="card-header">${isAr ? 'ملاحظات وتفاصيل' : 'Notes & Remarks'}</div>
                        <div class="notes-body">${notes}</div>
                    </div>
                ` : ""}

                ${extraHtml || ""}

                <div class="sign-row">
                    <div class="sign-box">${isAr ? 'أُعد بواسطة (الموظف)' : 'Prepared By (Staff)'}</div>
                    <div class="sign-box">${isAr ? 'روجع بواسطة (الإدارة)' : 'Verified By (Management)'}</div>
                    <div class="sign-box">${isAr ? 'الختم والتوقيع المعتمد' : 'Authorized Seal & Signature'}</div>
                </div>

                <div class="print-footer">
                    <div>${isAr ? 'رقم المستند:' : 'Doc ID:'} <span dir="ltr">${refNo}</span></div>
                    <div>${isAr ? 'سري • السجل الرسمي المعتمد لنظام سيارات الصحراء ERP' : 'Confidential &bull; Sahara Motors ERP Official Master Record'}</div>
                    <div>${isAr ? 'طباعة أفقية • صفحة 1 من 1' : 'Landscape Mode &bull; Page 1 of 1'}</div>
                </div>
            </body>
            </html>
        `);
        doc.close();

        setTimeout(function() {
            try {
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
            } catch (err) {
                console.error("Print error:", err);
            }
            setTimeout(function() { iframe.remove(); }, 2500);
        }, 300);
    }

    function getOrCreateLandscapeModal() {
        let modalEl = document.getElementById("saharaLandscapeModal");
        if (!modalEl) {
            modalEl = document.createElement("div");
            modalEl.className = "modal fade";
            modalEl.id = "saharaLandscapeModal";
            modalEl.tabIndex = -1;
            modalEl.setAttribute("aria-hidden", "true");
            modalEl.innerHTML = `
                <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
                    <div class="modal-content border-0 shadow-lg" style="border-radius: 12px; overflow: hidden;">
                        <!-- Header -->
                        <div class="modal-header px-4 py-3 border-bottom d-flex justify-content-between align-items-center">
                            <div class="d-flex align-items-center gap-3">
                                <div class="erp-modal-icon-badge d-flex align-items-center justify-content-center shadow-xs">
                                    <i class="fas fa-id-card text-primary" style="font-size: 1.25rem;"></i>
                                </div>
                                <div>
                                    <div class="d-flex align-items-center gap-2">
                                        <h5 class="modal-title fw-bold text-dark mb-0" id="saharaLandscapeModalTitle">Record Details</h5>
                                        <span class="badge bg-primary text-white px-2.5 py-1" id="saharaLandscapeModalBadge">ACTIVE</span>
                                    </div>
                                    <div class="small mt-0.5" id="saharaLandscapeModalSubtitle" style="color: #64748b;">Sahara Motors ERP &bull; Official System Record</div>
                                </div>
                            </div>
                            <div class="d-flex align-items-center gap-2">
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                        </div>

                        <!-- Body -->
                        <div class="modal-body p-4" style="background: #f8fafc; overflow-x: hidden !important;">
                            <!-- 2-Column Main Data Grid -->
                            <div class="row g-3">
                                <!-- Left Card -->
                                <div class="col-md-6">
                                    <div class="card border h-100 shadow-xs" style="border-radius: 8px; background: #ffffff;">
                                        <div class="card-header bg-white border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between">
                                            <span class="fw-bold text-dark small text-uppercase" id="saharaLandscapeLeftTitle">
                                                <i class="fas fa-id-card text-primary me-1.5"></i> Primary Information
                                            </span>
                                            <span class="badge bg-light text-secondary border small" id="saharaLandscapeLeftCount"></span>
                                        </div>
                                        <div class="card-body p-0">
                                            <table class="table table-sm table-hover mb-0 erp-modal-table">
                                                <tbody id="saharaLandscapeLeftTbody"></tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>

                                <!-- Right Card -->
                                <div class="col-md-6">
                                    <div class="card border h-100 shadow-xs" style="border-radius: 8px; background: #ffffff;">
                                        <div class="card-header bg-white border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between">
                                            <span class="fw-bold text-dark small text-uppercase" id="saharaLandscapeRightTitle">
                                                <i class="fas fa-file-invoice-dollar text-info me-1.5"></i> Operations & Compliance
                                            </span>
                                            <span class="badge bg-light text-secondary border small" id="saharaLandscapeRightCount"></span>
                                        </div>
                                        <div class="card-body p-0">
                                            <table class="table table-sm table-hover mb-0 erp-modal-table">
                                                <tbody id="saharaLandscapeRightTbody"></tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Notes Container -->
                            <div id="saharaLandscapeNotesContainer" class="mt-3" style="display: none;">
                                <div class="card border shadow-xs" style="border-radius: 8px; background: #ffffff;">
                                    <div class="card-header bg-white border-bottom py-2 px-3 fw-bold small text-dark text-uppercase">
                                        <i class="fas fa-sticky-note text-warning me-1.5"></i> Additional Notes / Documents
                                    </div>
                                    <div class="card-body p-3 text-secondary small" id="saharaLandscapeNotesBody"></div>
                                </div>
                            </div>

                            <!-- Extra Custom HTML -->
                            <div id="saharaLandscapeExtraHtml" class="mt-3" style="display: none;"></div>
                        </div>

                        <!-- Footer -->
                        <div class="modal-footer px-4 py-2.5 bg-white border-top d-flex justify-content-between align-items-center">
                            <div class="text-muted small d-flex align-items-center gap-2">
                                <i class="fas fa-shield-alt text-success"></i>
                                <span>Official Master File &bull; Sahara Motors ERP</span>
                            </div>
                            <div class="d-flex align-items-center gap-2">
                                <button type="button" class="btn btn-sm btn-outline-secondary px-4 py-1.5" data-bs-dismiss="modal">Close</button>
                                <button type="button" class="btn btn-sm btn-primary d-inline-flex align-items-center gap-1.5 px-4 py-1.5 fw-semibold shadow-xs" id="saharaLandscapePrintBtnFooter">
                                    <i class="fas fa-print"></i> Print Details
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modalEl);
        }
        return modalEl;
    }

    function showLandscapeModal(config) {
        config = config || {};

        // Seamless Page Navigation: Open dedicated record-detail.html page instead of a pop-up modal
        try {
            var currentPath = (window.location && window.location.pathname) ? window.location.pathname.replace(/\\/g, '/') : '';
            if (!currentPath.includes('record-detail.html')) {
                sessionStorage.setItem('sahara_current_record_detail', JSON.stringify(config));
                sessionStorage.setItem('sahara_record_return_url', window.location.href);
                var isTablesFolder = currentPath.indexOf('/tables/') !== -1 || currentPath.indexOf('tables/') !== -1;
                var targetUrl = (isTablesFolder ? '../' : '') + 'record-detail.html';
                window.location.href = targetUrl;
                return;
            }
        } catch (navErr) {
            console.warn('Navigation to record-detail.html failed, falling back to in-page modal:', navErr);
        }

        const title = config.title || "Record Details";
        const subtitle = config.subtitle || "Sahara Motors ERP Official Master File";
        const badge = config.badge || "";
        const badgeClass = config.badgeClass || "bg-primary text-white";
        const notes = config.notes || "";
        const extraHtml = config.extraHtml || "";

        let leftFields = [];
        let rightFields = [];

        if (Array.isArray(config.sections) && config.sections.length >= 2) {
            leftFields = config.sections[0].fields || [];
            rightFields = config.sections[1].fields || [];
        } else if (Array.isArray(config.sections) && config.sections.length === 1) {
            const all = config.sections[0].fields || [];
            const half = Math.ceil(all.length / 2);
            leftFields = all.slice(0, half);
            rightFields = all.slice(half);
        } else if (Array.isArray(config.items)) {
            const half = Math.ceil(config.items.length / 2);
            leftFields = config.items.slice(0, half);
            rightFields = config.items.slice(half);
        }

        const leftTitle = (config.sections && config.sections[0] && config.sections[0].title) || "Primary Profile / Specifications";
        const rightTitle = (config.sections && config.sections[1] && config.sections[1].title) || "Commercial & Operations Data";

        const modalEl = getOrCreateLandscapeModal();

        // Populate Header
        document.getElementById("saharaLandscapeModalTitle").textContent = title;
        document.getElementById("saharaLandscapeModalSubtitle").innerHTML = subtitle;
        const badgeEl = document.getElementById("saharaLandscapeModalBadge");
        if (badge) {
            badgeEl.textContent = badge;
            badgeEl.className = "badge " + badgeClass + " px-2.5 py-1 fw-semibold";
            badgeEl.style.display = "inline-block";
        } else {
            badgeEl.style.display = "none";
        }

        // Section Titles
        document.getElementById("saharaLandscapeLeftTitle").innerHTML = `<i class="fas fa-id-card text-primary me-1.5"></i> ${leftTitle}`;
        document.getElementById("saharaLandscapeRightTitle").innerHTML = `<i class="fas fa-file-invoice-dollar text-info me-1.5"></i> ${rightTitle}`;
        document.getElementById("saharaLandscapeLeftCount").textContent = leftFields.length + " Fields";
        document.getElementById("saharaLandscapeRightCount").textContent = rightFields.length + " Fields";

        const renderRows = function (fields) {
            if (!fields || !fields.length) {
                return '<tr><td colspan="2" class="p-3 text-muted text-center small">No information recorded</td></tr>';
            }
            return fields.map(function (f) {
                const label = f[0] || "";
                let val = f[1];
                if (val === undefined || val === null || val === "") val = "-";
                return `
                    <tr>
                        <th class="erp-modal-th">${label}</th>
                        <td class="erp-modal-td">${val}</td>
                    </tr>
                `;
            }).join("");
        };

        document.getElementById("saharaLandscapeLeftTbody").innerHTML = renderRows(leftFields);
        document.getElementById("saharaLandscapeRightTbody").innerHTML = renderRows(rightFields);

        // Notes
        const notesContainer = document.getElementById("saharaLandscapeNotesContainer");
        const notesBody = document.getElementById("saharaLandscapeNotesBody");
        if (notes) {
            notesBody.innerHTML = notes;
            notesContainer.style.display = "block";
        } else {
            notesContainer.style.display = "none";
        }

        // Extra HTML
        const extraContainer = document.getElementById("saharaLandscapeExtraHtml");
        if (extraHtml) {
            extraContainer.innerHTML = extraHtml;
            extraContainer.style.display = "block";
        } else {
            extraContainer.style.display = "none";
        }

        // Bind Print Actions
        const doPrint = function (e) {
            if (e) e.preventDefault();
            printLandscapeRecord(config);
        };
        const pBtnHeader = document.getElementById("saharaLandscapePrintBtnHeader");
        if (pBtnHeader) pBtnHeader.onclick = doPrint;
        const pBtnFooter = document.getElementById("saharaLandscapePrintBtnFooter");
        if (pBtnFooter) pBtnFooter.onclick = doPrint;

        // Show Bootstrap Modal
        if (window.bootstrap && bootstrap.Modal) {
            const bsModal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
            bsModal.show();
        } else {
            modalEl.classList.add("show");
            modalEl.style.display = "block";
        }
    }

    /* ==========================================================================
       13. Sahara Motors Dual-Accounting Engine & Bahrain Receipt System
       ========================================================================== */

    function seedDualAccountingDemoData() {
        // Hydrated dynamically on-demand per page by ErpApi.syncCurrentPage()
    }

    function seedTieredStaffSalesDemoData() {
        // Hydrated dynamically on-demand per page by ErpApi.syncCurrentPage()
    }

    function createVehicleSale(payload) {
        payload = payload || {};
        const isParkAndSale = (payload.sale_type || "").toLowerCase() === "park_and_sale";
        
        const soldPrice = parseFloat(payload.sale_price || payload.sold_price) || 0;
        const expenses = parseFloat(payload.vehicle_expenses || payload.expenses) || 0;
        const agreedOwnerAmount = isParkAndSale ? (parseFloat(payload.agreed_owner_amount || payload.for_owner) || 0) : 0;
        const purchasePrice = !isParkAndSale ? (parseFloat(payload.purchase_price) || 0) : 0;
        const costBaseForTax = isParkAndSale ? agreedOwnerAmount : purchasePrice;
        const grossMargin = soldPrice - costBaseForTax;

        const taxableAmount = parseFloat(payload.taxable_amount) || 0;
        const vatRate = parseFloat(payload.vat_rate) || 10;
        const vatAmount = (payload.vat_amount !== undefined && payload.vat_amount !== null && payload.vat_amount !== '')
            ? (parseFloat(payload.vat_amount) || 0)
            : +(taxableAmount * (vatRate / 100)).toFixed(3);
        const transferFee = parseFloat(payload.ownership_transfer_fee || payload.transfer_fee) || 0;

        // Matches 56247-13 (1).docx: Total Amount Include VAT = Sold Amount + VAT + Transfer Fee
        const totalAmount = +(soldPrice + vatAmount + transferFee).toFixed(3);
        const hasTradeIn = Boolean(payload.has_trade_in) && (parseFloat(payload.trade_in_allowance) || 0) > 0;
        const tradeInAllowance = hasTradeIn ? (parseFloat(payload.trade_in_allowance) || 0) : 0;
        const netCashPayable = Math.max(0, +(totalAmount - tradeInAllowance).toFixed(3));
        
        const hasAdvInput = payload.advance_received !== undefined && payload.advance_received !== null && payload.advance_received !== '';
        const advanceReceived = hasAdvInput ? (parseFloat(payload.advance_received) || 0) : (payload.receipt_type === "Full Payment" ? netCashPayable : 0);
        const balanceDue = Math.max(0, +(netCashPayable - advanceReceived).toFixed(3));
        const paymentStatus = balanceDue <= 0.001 ? "Full Payment" : ((advanceReceived > 0 || tradeInAllowance > 0) ? "Partially Paid" : "Pending");

        const existingSalesList = read(STORAGE_KEYS.sales);
        const curYear = new Date().getFullYear();
        let nextSaleSeq = existingSalesList.length + 1;
        existingSalesList.forEach(s => {
            const m = String(s.sale_id || '').match(/(\d+)$/);
            if (m) nextSaleSeq = Math.max(nextSaleSeq, parseInt(m[1], 10) + 1);
            const mInv = String(s.invoice_number || '').match(/(\d+)$/);
            if (mInv) nextSaleSeq = Math.max(nextSaleSeq, parseInt(mInv[1], 10) + 1);
        });
        let candidateSaleId = payload.sale_id;
        let candidateInvNo = payload.invoice_number;
        while (!candidateSaleId || (!payload.sale_id && existingSalesList.some(s => s.sale_id === candidateSaleId))) {
            candidateSaleId = `SALE-${curYear}-${String(nextSaleSeq).padStart(5, '0')}`;
            if (existingSalesList.some(s => s.sale_id === candidateSaleId)) nextSaleSeq++;
        }
        while (!candidateInvNo || (!payload.invoice_number && existingSalesList.some(s => s.invoice_number === candidateInvNo))) {
            candidateInvNo = `INV-${curYear}-${String(nextSaleSeq).padStart(5, '0')}`;
            if (existingSalesList.some(s => s.invoice_number === candidateInvNo)) nextSaleSeq++;
        }
        const saleId = candidateSaleId;
        const invoiceNumber = candidateInvNo;
        const saleDate = payload.sale_date || new Date().toISOString().slice(0, 10);

        const usedReceiptNos = new Set();
        existingSalesList.forEach(s => {
            if (Array.isArray(s.payment_history)) {
                s.payment_history.forEach(p => { if (p && p.receipt_no) usedReceiptNos.add(p.receipt_no); });
            }
        });
        let recIdx = 1;
        let initialReceiptNo = `REC-${invoiceNumber.replace(/^INV-/, '')}-01`;
        while (usedReceiptNos.has(initialReceiptNo)) {
            recIdx++;
            initialReceiptNo = `REC-${invoiceNumber.replace(/^INV-/, '')}-${String(recIdx).padStart(2, '0')}`;
        }

        const masterSale = {
            ...payload,
            sale_id: saleId,
            invoice_number: invoiceNumber,
            sale_date: saleDate,
            sale_type: isParkAndSale ? "park_and_sale" : "own_vehicle_sale",
            sold_price: soldPrice,
            sale_price: soldPrice,
            taxable_amount: taxableAmount,
            vat_rate: vatRate,
            vat_amount: vatAmount,
            ownership_transfer_fee: transferFee,
            vehicle_expenses: expenses,
            agreed_owner_amount: agreedOwnerAmount,
            for_owner: agreedOwnerAmount,
            purchase_price: purchasePrice,
            total_amount: totalAmount,
            advance_received: advanceReceived,
            balance_due: balanceDue,
            payment_status: paymentStatus,
            payment_mode: payload.payment_mode || payload.payment_type || "Benefit",
            payment_history: (payload.payment_history && payload.payment_history.length) ? payload.payment_history : [
                {
                    receipt_no: initialReceiptNo,
                    date: saleDate,
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    type: balanceDue <= 0.001 ? "Full Settlement" : "Initial Advance / Booking Deposit",
                    amount: advanceReceived,
                    payment_mode: payload.payment_mode || payload.payment_type || "Benefit",
                    reference: "Sale Registration Initial Payment",
                    recorded_by: payload.salesperson_name || "Sales Executive",
                    balance_after: balanceDue,
                    notes: "Recorded at sale registration"
                }
            ],
            updated_at: new Date().toISOString()
        };

        // 1. Save Master Sale
        const sales = read(STORAGE_KEYS.sales);
        const sIdx = sales.findIndex(s => s.sale_id === masterSale.sale_id);
        if (sIdx >= 0) sales[sIdx] = masterSale; else sales.unshift(masterSale);
        write(STORAGE_KEYS.sales, sales);

        // 2. Generate Our Account Record (Internal Financials)
        // Formula: Net Profit = (Sold Price - For Owner) + (Transfer Fee - Expenses)
        const transferMargin = transferFee - expenses;
        const ourNetProfit = isParkAndSale
            ? ((soldPrice - agreedOwnerAmount) + transferMargin)
            : ((soldPrice - purchasePrice) + transferMargin);
        const ourNetProfitInclVat = ourNetProfit + vatAmount;

        const ourAccountEntry = {
            entry_id: "OUR-" + masterSale.sale_id,
            sale_id: masterSale.sale_id,
            invoice_number: masterSale.invoice_number,
            date: masterSale.sale_date,
            sale_type: masterSale.sale_type,
            vehicle_details: masterSale.vehicle_details || "-",
            vehicle_stock_no: masterSale.vehicle_stock_no || "-",
            vehicle_reg_no: masterSale.vehicle_reg_no || "-",
            buyer_name: masterSale.customer_name || "-",
            buyer_cpr: masterSale.customer_cpr || masterSale.buyer_cpr || "-",
            buyer_phone: masterSale.customer_phone || "-",
            sold_price: soldPrice,
            taxable_amount: taxableAmount,
            vat_amount: vatAmount,
            transfer_fee: transferFee,
            total_amount: totalAmount,
            for_owner: agreedOwnerAmount,
            owner_name: masterSale.owner_name || "-",
            purchase_price: purchasePrice,
            expenses: expenses,
            net_profit: ourNetProfit,
            net_profit_incl_vat: ourNetProfitInclVat,
            payment_mode: masterSale.payment_mode,
            advance_received: advanceReceived,
            balance_due: balanceDue,
            payment_status: paymentStatus,
            created_at: new Date().toISOString()
        };
        const ourAccounts = read(STORAGE_KEYS.ourAccount);
        const oIdx = ourAccounts.findIndex(o => o.sale_id === masterSale.sale_id);
        if (oIdx >= 0) ourAccounts[oIdx] = ourAccountEntry; else ourAccounts.unshift(ourAccountEntry);
        write(STORAGE_KEYS.ourAccount, ourAccounts);

        // 3. Generate Government VAT Account Record (Statutory NBR Margin Scheme)
        // Formula: Addition Ex = Sold Price - For Owner - Taxable
        // Net Profit = Taxable Amount
        const additionEx = isParkAndSale
            ? Math.max(0, soldPrice - agreedOwnerAmount - taxableAmount)
            : 0;
        const govNetProfit = taxableAmount;
        const govNetProfitInclVat = taxableAmount + vatAmount;

        const govVatEntry = {
            entry_id: "VAT-" + masterSale.sale_id,
            sale_id: masterSale.sale_id,
            invoice_number: masterSale.invoice_number,
            date: masterSale.sale_date,
            sale_type: masterSale.sale_type,
            vehicle_details: masterSale.vehicle_details || "-",
            vehicle_stock_no: masterSale.vehicle_stock_no || "-",
            vehicle_reg_no: masterSale.vehicle_reg_no || "-",
            buyer_name: masterSale.customer_name || "-",
            sold_price: soldPrice,
            taxable_amount: taxableAmount,
            vat_rate: vatRate,
            vat_amount: vatAmount,
            transfer_fee: transferFee,
            total_amount: totalAmount,
            expenses: expenses,
            addition_ex: additionEx,
            for_owner: agreedOwnerAmount,
            net_profit: govNetProfit,
            net_profit_incl_vat: govNetProfitInclVat,
            created_at: new Date().toISOString()
        };
        const govVats = read(STORAGE_KEYS.govVat);
        const gIdx = govVats.findIndex(g => g.sale_id === masterSale.sale_id);
        if (gIdx >= 0) govVats[gIdx] = govVatEntry; else govVats.unshift(govVatEntry);
        write(STORAGE_KEYS.govVat, govVats);

        // 4. Update Consignor Owner Settlement if Park and Sale
        if (isParkAndSale && agreedOwnerAmount > 0) {
            const settlements = read(STORAGE_KEYS.ownerSettlements);
            const settlementEntry = {
                settlement_id: "SETTLE-" + masterSale.sale_id,
                sale_id: masterSale.sale_id,
                invoice_number: masterSale.invoice_number,
                sale_date: masterSale.sale_date,
                vehicle_details: masterSale.vehicle_details || "-",
                vehicle_stock_no: masterSale.vehicle_stock_no || "-",
                vehicle_reg_no: masterSale.vehicle_reg_no || "-",
                owner_name: masterSale.owner_name || "Vehicle Consignor",
                owner_cpr: masterSale.owner_cpr || "-",
                owner_phone: masterSale.owner_phone || "-",
                agreed_amount: agreedOwnerAmount,
                expenses_deducted: 0.000,
                net_payable: agreedOwnerAmount,
                amount_paid: 0.000,
                balance_due: agreedOwnerAmount,
                settlement_status: "Pending",
                settlement_date: "-",
                created_at: new Date().toISOString()
            };
            const setIdx = settlements.findIndex(s => s.sale_id === masterSale.sale_id);
            if (setIdx >= 0) settlements[setIdx] = settlementEntry; else settlements.unshift(settlementEntry);
            write(STORAGE_KEYS.ownerSettlements, settlements);
        }

        // 5. Update vehicle status to Sold in vehicle_data (or restore to Available if cancelled)
        const isCancelledSale = (masterSale.status || "").toLowerCase() === "cancelled" || (masterSale.payment_status || "").toLowerCase() === "cancelled";
        const vehicles = read(STORAGE_KEYS.vehicles);
        const vIdx = vehicles.findIndex(v => (v.stock_no || "").toLowerCase() === (masterSale.vehicle_stock_no || "").toLowerCase());
        if (vIdx >= 0) {
            vehicles[vIdx].status = isCancelledSale ? "available" : "sold";
            vehicles[vIdx].sold_details = isCancelledSale ? null : {
                customer_name: masterSale.customer_name,
                invoice_number: masterSale.invoice_number,
                payment_status: paymentStatus
            };
            write(STORAGE_KEYS.vehicles, vehicles);
        }

        // 6. Record Transaction Ledger Entry
        const transactions = read(STORAGE_KEYS.transactions);
        transactions.unshift({
            transaction_id: "TXN-" + Date.now(),
            transaction_date: masterSale.sale_date,
            description: `Vehicle Sale: ${masterSale.vehicle_details || masterSale.vehicle_stock_no} (${masterSale.invoice_number})`,
            transaction_type: "Credit",
            amount: totalAmount,
            reference_id: masterSale.sale_id
        });
        write(STORAGE_KEYS.transactions, transactions);

        // 7. Auto-Credit Salesperson Commission & Update Monthly Salary
        if (masterSale.salesperson_id) {
            recordSalespersonCommission(masterSale.salesperson_id, masterSale);
        }

        // 8. Auto-Close Active Advertisement Campaigns for this Sold Vehicle
        try {
            const rawAds = localStorage.getItem('advertisement_data') || localStorage.getItem('ad_data') || '[]';
            const adList = JSON.parse(rawAds);
            let adUpdated = false;
            if (Array.isArray(adList) && masterSale.vehicle_stock_no) {
                const targetStock = String(masterSale.vehicle_stock_no).trim().toUpperCase();
                adList.forEach(ad => {
                    const adStock = String(ad.vehicle_stock_no || '').trim().toUpperCase();
                    if (adStock && adStock === targetStock) {
                        if (ad.status === 'Active' || ad.status === 'Repost Required') {
                            ad.status = 'Sold (Close Ad)';
                            ad.sold_conversion = 'Sold (Closed)';
                            ad.sold_invoice = masterSale.invoice_number;
                            ad.sold_date = masterSale.sale_date || new Date().toISOString().slice(0, 10);
                            adUpdated = true;
                        }
                    }
                });
                if (adUpdated) {
                    localStorage.setItem('advertisement_data', JSON.stringify(adList));
                    localStorage.setItem('ad_data', JSON.stringify(adList));
                }
            }
        } catch (adErr) {
            console.warn('[erp-core] Auto-close ad campaign error:', adErr);
        }

        upsertAutoNotifications();
        return masterSale;
    }

    /* Record Additional Payment / Installment on an Existing Vehicle Sale */
    function recordSalePayment(saleId, paymentEntry) {
        if (!saleId || !paymentEntry) return null;
        const sales = read(STORAGE_KEYS.sales);
        const idx = sales.findIndex(s => s.sale_id === saleId);
        if (idx === -1) return null;

        const sale = sales[idx];
        if (!Array.isArray(sale.payment_history)) {
            sale.payment_history = [];
        }

        const amt = parseFloat(paymentEntry.amount) || 0;
        const existingReceiptIdx = sale.payment_history.findIndex(p => p.receipt_no === paymentEntry.receipt_no);
        if (existingReceiptIdx >= 0) {
            sale.payment_history[existingReceiptIdx] = paymentEntry;
        } else {
            sale.payment_history.push(paymentEntry);
        }

        const totalPaid = sale.payment_history.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
        const salePrice = parseFloat(sale.sale_price || sale.sold_price || 0);
        const vatAmount = parseFloat(sale.vat_amount || 0);
        const transferFee = parseFloat(sale.ownership_transfer_fee || sale.transfer_fee || 0);
        const totalAmount = parseFloat(sale.total_amount) || (salePrice + vatAmount + transferFee);
        const balanceDue = Math.max(0, totalAmount - totalPaid);

        sale.advance_received = totalPaid;
        sale.balance_due = balanceDue;
        if (balanceDue <= 0.001) {
            sale.status = 'completed';
            sale.sale_status = 'completed';
            sale.payment_status = 'Full Payment';
            sale.receipt_type = 'Full Payment';
        } else {
            sale.status = 'pending';
            sale.sale_status = 'pending';
            sale.payment_status = 'Partially Paid';
            sale.receipt_type = 'Advance';
        }
        sale.updated_at = new Date().toISOString();

        sales[idx] = sale;
        write(STORAGE_KEYS.sales, sales);

        // Record Transaction Ledger Entry for this payment
        const transactions = read(STORAGE_KEYS.transactions);
        transactions.unshift({
            transaction_id: "TXN-" + Date.now(),
            transaction_date: paymentEntry.date || new Date().toISOString().slice(0, 10),
            description: `Payment Received (${paymentEntry.type || 'Installment'}): ${sale.invoice_number} - Receipt ${paymentEntry.receipt_no}`,
            transaction_type: "Credit",
            amount: amt,
            reference_id: sale.sale_id
        });
        write(STORAGE_KEYS.transactions, transactions);

        // Update Vehicle sold_details
        const vehicles = read(STORAGE_KEYS.vehicles);
        const vIdx = vehicles.findIndex(v => (v.stock_no || "").toLowerCase() === (sale.vehicle_stock_no || "").toLowerCase());
        if (vIdx >= 0) {
            if (vehicles[vIdx].sold_details) {
                vehicles[vIdx].sold_details.payment_status = sale.payment_status;
            }
            write(STORAGE_KEYS.vehicles, vehicles);
        }

        upsertAutoNotifications();
        return sale;
    }

    /* Official Bahrain Sale Receipt Voucher (Matching 56247-13.docx) */
    function getOrCreateSaleReceiptModal() {
        let modalEl = document.getElementById("saharaSaleReceiptModal");
        if (!modalEl) {
            modalEl = document.createElement("div");
            modalEl.className = "modal fade";
            modalEl.id = "saharaSaleReceiptModal";
            modalEl.tabIndex = -1;
            modalEl.setAttribute("aria-hidden", "true");
            modalEl.innerHTML = `
                <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
                    <div class="modal-content border-0 shadow-lg" style="border-radius: 12px; background: #ffffff;">
                        <div class="modal-header py-3 px-4 bg-dark text-white d-flex align-items-center justify-content-between">
                            <div class="d-flex align-items-center gap-2">
                                <span class="badge bg-warning text-dark px-2.5 py-1 fw-bold">BAHRAIN OFFICIAL</span>
                                <h5 class="modal-title mb-0 fw-bold text-white" id="saharaReceiptModalTitle">Sales Receipt Voucher & Contract</h5>
                            </div>
                            <div class="d-flex align-items-center gap-2">
                                <button type="button" class="btn btn-sm btn-success fw-bold d-inline-flex align-items-center gap-1.5 px-3" id="saharaReceiptModalPrintBtn">
                                    <i class="fas fa-print"></i> Print Receipt
                                </button>
                                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                        </div>
                        <div class="modal-body p-4 bg-light" id="saharaReceiptModalBody">
                            <!-- Receipt Content Injected Dynamically -->
                        </div>
                        <div class="modal-footer py-2.5 px-4 bg-white border-top d-flex justify-content-between align-items-center">
                            <span class="text-muted small">Sahara Motors W.L.L. &bull; Kingdom of Bahrain NBR Compliant System</span>
                            <button type="button" class="btn btn-sm btn-outline-secondary px-4" data-bs-dismiss="modal">Close</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modalEl);
        }
        return modalEl;
    }

    function showSaleReceiptModal(saleOrId) {
        let sale = saleOrId;
        if (typeof saleOrId === "string") {
            const sales = read(STORAGE_KEYS.sales);
            sale = sales.find(s => s.sale_id === saleOrId || s.invoice_number === saleOrId) || {};
        }
        sale = sale || {};

        const isParkAndSale = (sale.sale_type || "").toLowerCase() === "park_and_sale";
        const soldPrice = parseFloat(sale.sold_price || sale.sale_price) || 0;
        const taxable = parseFloat(sale.taxable_amount) || 0;
        const vat = parseFloat(sale.vat_amount) || (taxable * 0.10);
        const transfer = parseFloat(sale.ownership_transfer_fee || sale.transfer_fee) || 0;
        const total = parseFloat(sale.total_amount) || (soldPrice + vat + transfer);
        const advance = parseFloat(sale.advance_received) || (sale.receipt_type === "Full Payment" ? total : 0);
        const balance = parseFloat(sale.balance_due) || Math.max(0, total - advance);
        const paymentMode = sale.payment_mode || sale.payment_type || "Benefit";
        const invoiceNo = sale.invoice_number || ("INV-" + (sale.sale_id || "2026"));
        const saleDate = sale.sale_date || new Date().toISOString().slice(0, 10);

        const isAr = (window.SaharaI18n && typeof window.SaharaI18n.isArabic === 'function')
            ? window.SaharaI18n.isArabic()
            : (localStorage.getItem('erp_lang') === 'ar');
        const fmtAmt = (val) => Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + (isAr ? ' د.ب' : ' BHD');

        const receiptHtml = isAr ? `
            <div class="card border-0 shadow-sm mx-auto" dir="rtl" style="max-width: 900px; background: #ffffff; border-radius: 8px; overflow: hidden; text-align: right;" id="saharaPrintableReceiptArea">
                <div class="p-4 p-md-5 border-bottom" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #ffffff;">
                    <div class="d-flex justify-content-between align-items-start flex-wrap gap-3">
                        <div>
                            <div class="d-flex align-items-center gap-2 mb-2">
                                <img src="assets/img/brand/sahara-motors-logo.png" alt="Sahara Motors" style="max-height: 48px; max-width: 195px; object-fit: contain;">
                            </div>
                            <p class="mb-0 small text-white-50">السجل التجاري: <strong dir="ltr">139456-3</strong> &bull; الحساب الضريبي: <strong dir="ltr">220016566000002</strong></p>
                            <p class="mb-0 small text-white-50">هاتف: <strong dir="ltr">17553868</strong> &bull; البريد: <strong dir="ltr">SAHARAMOTORS.BH@GMAIL.COM</strong></p>
                            <p class="mb-0 small text-white-50">الموقع: <strong>السلمانية - المنامة، مملكة البحرين</strong></p>
                        </div>
                        <div class="text-md-start">
                            <span class="badge ${isParkAndSale ? 'bg-warning text-dark' : 'bg-info text-white'} px-3 py-1.5 fw-bold mb-2">
                                ${isParkAndSale ? 'عرض وبيع (سيارة عميل)' : 'بيع مركبة المعرض (المخزون)'}
                            </span>
                            <h5 class="fw-bold mb-0 text-white">فاتورة ضريبية وسند قبض رسمي</h5>
                            <p class="mb-0 small text-white-50">رقم السند: <strong dir="ltr">${invoiceNo.replace('INV', 'REC')}</strong></p>
                            <p class="mb-0 small text-white-50">التاريخ: <strong dir="ltr">${saleDate}</strong> &bull; طريقة الدفع: <strong>${paymentMode}</strong></p>
                        </div>
                    </div>
                </div>

                <div class="p-4 p-md-5">
                    <div class="row g-4 mb-4">
                        <div class="col-md-6">
                            <div class="p-3 rounded border h-100" style="background: #f8fafc;">
                                <h6 class="fw-bold text-primary small mb-3 border-bottom pb-2">
                                    <i class="fas fa-user-check me-1.5"></i> استُلم من (المشتري)
                                </h6>
                                <table class="table table-sm table-borderless mb-0 small">
                                    <tr><th class="text-muted pe-0" style="width: 38%;">الاسم:</th><td class="fw-bold text-dark">${sale.customer_name || 'عميل محترم'}</td></tr>
                                    <tr><th class="text-muted pe-0">البطاقة / السجل:</th><td class="fw-semibold text-dark" dir="ltr">${sale.customer_cpr || sale.buyer_cpr || '-'}</td></tr>
                                    <tr><th class="text-muted pe-0">رقم الهاتف:</th><td class="fw-semibold text-dark" dir="ltr">${sale.customer_phone || '-'}</td></tr>
                                    <tr><th class="text-muted pe-0">العنوان:</th><td class="text-dark">${sale.customer_address || 'مملكة البحرين'}</td></tr>
                                </table>
                            </div>
                        </div>

                        <div class="col-md-6">
                            <div class="p-3 rounded border h-100" style="background: #f8fafc;">
                                <h6 class="fw-bold text-primary small mb-3 border-bottom pb-2">
                                    <i class="fas fa-car me-1.5"></i> تفاصيل المركبة
                                </h6>
                                <table class="table table-sm table-borderless mb-0 small">
                                    <tr><th class="text-muted pe-0" style="width: 38%;">النوع والموديل:</th><td class="fw-bold text-dark">${sale.vehicle_details || '-'}</td></tr>
                                    <tr><th class="text-muted pe-0">رقم اللوحة:</th><td class="fw-bold text-primary" dir="ltr">${sale.vehicle_reg_no || '-'}</td></tr>
                                    <tr><th class="text-muted pe-0">رقم المخزون:</th><td class="fw-semibold text-dark" dir="ltr">${sale.vehicle_stock_no || '-'}</td></tr>
                                    <tr><th class="text-muted pe-0">رقم الشاصي (VIN):</th><td class="fw-semibold text-dark" dir="ltr">${sale.chassis_no || '-'}</td></tr>
                                </table>
                            </div>
                        </div>
                    </div>

                    <div class="table-responsive mb-4">
                        <table class="table table-bordered mb-0 align-middle">
                            <thead class="table-light">
                                <tr class="small fw-bold text-dark">
                                    <th style="width: 8%;">#</th>
                                    <th>البيان المالي / الوصف</th>
                                    <th class="text-center" style="width: 25%;">المعاملة المحاسبية</th>
                                    <th class="text-start" style="width: 25%;">المبلغ (د.ب)</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td class="text-center fw-bold">1</td>
                                    <td>
                                        <div class="fw-bold text-dark">سعر بيع المركبة المتفق عليه</div>
                                        <small class="text-muted">سعر الشراء الأساسي المتفق عليه لصفقة المركبة</small>
                                    </td>
                                    <td class="text-center"><span class="badge bg-light text-dark border">إجمالي بيع المركبة</span></td>
                                    <td class="text-start fw-bold">${fmtAmt(soldPrice)}</td>
                                </tr>
                                <tr>
                                    <td class="text-center fw-bold">2</td>
                                    <td>
                                        <div class="fw-bold text-dark">هامش الربح الخاضع للضريبة</div>
                                        <small class="text-muted">نظام هامش الربح القانوني وفق المادة 46 من قانون الضريبة البحريني</small>
                                    </td>
                                    <td class="text-center"><span class="badge bg-warning text-dark">نظام الهامش NBR</span></td>
                                    <td class="text-start text-muted">(${fmtAmt(taxable)})</td>
                                </tr>
                                <tr>
                                    <td class="text-center fw-bold">3</td>
                                    <td>
                                        <div class="fw-bold text-dark">ضريبة القيمة المضافة (10%)</div>
                                        <small class="text-muted">نسبة الضريبة القانونية 10% المحتسبة على هامش الربح</small>
                                    </td>
                                    <td class="text-center"><span class="badge bg-info text-white">ضريبة مخرجات 10%</span></td>
                                    <td class="text-start fw-bold text-primary">${fmtAmt(vat)}</td>
                                </tr>
                                <tr>
                                    <td class="text-center fw-bold">4</td>
                                    <td>
                                        <div class="fw-bold text-dark">رسوم نقل الملكية والمرور</div>
                                        <small class="text-muted">رسوم إدارة المرور الرسمية لنقل ملكية المركبة</small>
                                    </td>
                                    <td class="text-center"><span class="badge bg-light text-secondary border">رسوم المرور</span></td>
                                    <td class="text-start fw-bold">${fmtAmt(transfer)}</td>
                                </tr>
                                <tr class="table-primary fw-bold" style="font-size: 1.05rem;">
                                    <td colspan="3" class="text-start text-dark">إجمالي قيمة العقد شاملاً الضريبة:</td>
                                    <td class="text-start text-primary">${fmtAmt(total)}</td>
                                </tr>
                                <tr>
                                    <td colspan="3" class="text-start fw-semibold text-success">الدفعة المقدمة المستلمة (${paymentMode}):</td>
                                    <td class="text-start fw-bold text-success">${fmtAmt(advance)}</td>
                                </tr>
                                <tr class="table-warning fw-bold" style="font-size: 1.05rem;">
                                    <td colspan="3" class="text-start text-dark">الرصيد المتبقي المستحق للدفع:</td>
                                    <td class="text-start ${balance > 0 ? 'text-danger' : 'text-success'}">
                                        ${fmtAmt(balance)}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div class="p-3.5 rounded border bg-light mb-4 small text-muted" style="border-radius: 8px;">
                        <h6 class="fw-bold text-dark mb-2 small"><i class="fas fa-file-contract me-1.5 text-primary"></i> الشروط والأحكام</h6>
                        <ol class="mb-0 pe-3 text-secondary" style="font-size: 11.5px; line-height: 1.7;">
                            <li>يسري السعر المتفق عليه للمركبة عند التسليم ويخضع لكافة مواصفات العقد.</li>
                            <li>في حال استبدال مركبة، يجب تسليم مركبة الاستبدال خلال 10 أيام من توقيع هذه الاتفاقية.</li>
                            <li>يجب سداد الرصيد المتبقي خلال 3 أيام عمل من تاريخ إشعار جاهزية المركبة للتسليم.</li>
                            <li>تُسدد رسوم نقل الملكية والتسجيل المروري والتأمين وفق المتفق عليه في عقد البيع.</li>
                            <li>تم فحص المركبة وتجربة قيادتها وقبولها بحالتها الراهنة ميكانيكياً وفنياً من قِبل المشتري.</li>
                            <li>تُطبق رسوم شهادة التخليص المروري (10 د.ب) في حال الإلغاء بعد بدء إجراءات التسجيل.</li>
                            <li>في حال الإلغاء أو الإخلال من المشتري، فإن العربون غير قابل للاسترداد، وتخضع جميع النزاعات لاختصاص محاكم مملكة البحرين.</li>
                        </ol>
                    </div>

                    <div class="row pt-4 text-center mt-3 border-top">
                        <div class="col-6">
                            <p class="mb-5 text-muted small">توقيع المشتري / الدافع</p>
                            <div class="border-top mx-auto" style="width: 60%; border-color: #94a3b8 !important;"></div>
                            <p class="mt-1 small fw-bold text-dark">${sale.customer_name || 'توقيع المشتري'}</p>
                        </div>
                        <div class="col-6">
                            <p class="mb-5 text-muted small">التوقيع المعتمد والختم - سيارات الصحراء</p>
                            <div class="border-top mx-auto" style="width: 60%; border-color: #94a3b8 !important;"></div>
                            <p class="mt-1 small fw-bold text-dark">الختم والتوقيع الرسمي</p>
                        </div>
                    </div>
                </div>
            </div>
        ` : `
            <div class="card border-0 shadow-sm mx-auto" style="max-width: 900px; background: #ffffff; border-radius: 8px; overflow: hidden;" id="saharaPrintableReceiptArea">
                <div class="p-4 p-md-5 border-bottom" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #ffffff;">
                    <div class="d-flex justify-content-between align-items-start flex-wrap gap-3">
                        <div>
                            <div class="d-flex align-items-center gap-2 mb-2">
                                <img src="assets/img/brand/sahara-motors-logo.png" alt="Sahara Motors" style="max-height: 48px; max-width: 195px; object-fit: contain;">
                            </div>
                            <p class="mb-0 small text-white-50">CR No: <strong>139456-3</strong> &bull; VAT Account: <strong>220016566000002</strong></p>
                            <p class="mb-0 small text-white-50">TEL: <strong>17553868</strong> &bull; E-MAIL: <strong>SAHARAMOTORS.BH@GMAIL.COM</strong></p>
                            <p class="mb-0 small text-white-50">LOCATION: <strong>SALMANIYA - MANAMA, KINGDOM OF BAHRAIN</strong></p>
                        </div>
                        <div class="text-md-end">
                            <span class="badge ${isParkAndSale ? 'bg-warning text-dark' : 'bg-info text-white'} px-3 py-1.5 fw-bold mb-2">
                                ${isParkAndSale ? 'PARK AND SALE (CUSTOMER CAR)' : 'OWN VEHICLE SALE (COMPANY INVENTORY)'}
                            </span>
                            <h5 class="fw-bold mb-0 text-white">TAX INVOICE &amp; RECEIPT VOUCHER / فاتورة ضريبية وسند قبض</h5>
                            <p class="mb-0 small text-white-50">Voucher No: <strong>${invoiceNo.replace('INV', 'REC')}</strong></p>
                            <p class="mb-0 small text-white-50">Date: <strong>${saleDate}</strong> &bull; Payment Mode: <strong>${paymentMode}</strong></p>
                        </div>
                    </div>
                </div>

                <div class="p-4 p-md-5">
                    <div class="row g-4 mb-4">
                        <!-- Buyer Information -->
                        <div class="col-md-6">
                            <div class="p-3 rounded border h-100" style="background: #f8fafc;">
                                <h6 class="fw-bold text-uppercase text-primary small mb-3 border-bottom pb-2">
                                    <i class="fas fa-user-check me-1.5"></i> Received From (Buyer / المشتري)
                                </h6>
                                <table class="table table-sm table-borderless mb-0 small">
                                    <tr><th class="text-muted ps-0" style="width: 38%;">Name:</th><td class="fw-bold text-dark">${sale.customer_name || 'Valued Customer'}</td></tr>
                                    <tr><th class="text-muted ps-0">CPR / CR No:</th><td class="fw-semibold text-dark">${sale.customer_cpr || sale.buyer_cpr || '-'}</td></tr>
                                    <tr><th class="text-muted ps-0">Phone No:</th><td class="fw-semibold text-dark">${sale.customer_phone || '-'}</td></tr>
                                    <tr><th class="text-muted ps-0">Address:</th><td class="text-dark">${sale.customer_address || 'Kingdom of Bahrain'}</td></tr>
                                </table>
                            </div>
                        </div>

                        <!-- Vehicle Information -->
                        <div class="col-md-6">
                            <div class="p-3 rounded border h-100" style="background: #f8fafc;">
                                <h6 class="fw-bold text-uppercase text-primary small mb-3 border-bottom pb-2">
                                    <i class="fas fa-car me-1.5"></i> Vehicle Details / تفاصيل المركبة
                                </h6>
                                <table class="table table-sm table-borderless mb-0 small">
                                    <tr><th class="text-muted ps-0" style="width: 38%;">Make & Model:</th><td class="fw-bold text-dark">${sale.vehicle_details || '-'}</td></tr>
                                    <tr><th class="text-muted ps-0">Plate / Reg No:</th><td class="fw-bold text-primary">${sale.vehicle_reg_no || '-'}</td></tr>
                                    <tr><th class="text-muted ps-0">Stock No:</th><td class="fw-semibold text-dark">${sale.vehicle_stock_no || '-'}</td></tr>
                                    <tr><th class="text-muted ps-0">Chassis / VIN:</th><td class="fw-semibold text-dark">${sale.chassis_no || '-'}</td></tr>
                                </table>
                            </div>
                        </div>
                    </div>

                    <!-- Financial Breakdown Table (Exact match to 56247-13.docx) -->
                    <div class="table-responsive mb-4">
                        <table class="table table-bordered mb-0 align-middle">
                            <thead class="table-light">
                                <tr class="small text-uppercase fw-bold text-dark">
                                    <th style="width: 8%;">#</th>
                                    <th>Financial Particulars / Description</th>
                                    <th class="text-center" style="width: 25%;">Accounting Mechanism</th>
                                    <th class="text-end" style="width: 25%;">Amount (BHD)</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td class="text-center fw-bold">1</td>
                                    <td>
                                        <div class="fw-bold text-dark">Vehicle Agreed Sold Amount</div>
                                        <small class="text-muted">Agreed base purchase price for vehicle transaction</small>
                                    </td>
                                    <td class="text-center"><span class="badge bg-light text-dark border">Gross Vehicle Sale</span></td>
                                    <td class="text-end fw-bold">${soldPrice.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} BHD</td>
                                </tr>
                                <tr>
                                    <td class="text-center fw-bold">2</td>
                                    <td>
                                        <div class="fw-bold text-dark">Taxable Service Margin</div>
                                        <small class="text-muted">Statutory profit margin scheme under Bahrain VAT Article 46 (Included in transaction)</small>
                                    </td>
                                    <td class="text-center"><span class="badge bg-warning text-dark">NBR Margin Scheme</span></td>
                                    <td class="text-end text-muted">(${taxable.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} BHD)</td>
                                </tr>
                                <tr>
                                    <td class="text-center fw-bold">3</td>
                                    <td>
                                        <div class="fw-bold text-dark">Value Added Tax (VAT 10%)</div>
                                        <small class="text-muted">Standard 10% statutory rate calculated on taxable margin amount</small>
                                    </td>
                                    <td class="text-center"><span class="badge bg-info text-white">10% Output Tax</span></td>
                                    <td class="text-end fw-bold text-primary">${vat.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} BHD</td>
                                </tr>
                                <tr>
                                    <td class="text-center fw-bold">4</td>
                                    <td>
                                        <div class="fw-bold text-dark">Ownership Transfer & Traffic Fees</div>
                                        <small class="text-muted">Official General Directorate of Traffic title deed transfer fee</small>
                                    </td>
                                    <td class="text-center"><span class="badge bg-light text-secondary border">Traffic Disbursement</span></td>
                                    <td class="text-end fw-bold">${transfer.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} BHD</td>
                                </tr>
                                <tr class="table-primary fw-bold" style="font-size: 1.05rem;">
                                    <td colspan="3" class="text-end text-dark">TOTAL CONTRACT VALUE INCLUDING VAT / الإجمالي شامل الضريبة:</td>
                                    <td class="text-end text-primary">${total.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} BHD</td>
                                </tr>
                                <tr>
                                    <td colspan="3" class="text-end fw-semibold text-success">Advance Payment Received / الدفعة المستلمة (${paymentMode}):</td>
                                    <td class="text-end fw-bold text-success">${advance.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} BHD</td>
                                </tr>
                                <tr class="table-warning fw-bold" style="font-size: 1.05rem;">
                                    <td colspan="3" class="text-end text-dark">REMAINING BALANCE PAYMENT DUE / المبلغ المتبقي المستحق:</td>
                                    <td class="text-end ${balance > 0 ? 'text-danger' : 'text-success'}">
                                        ${balance.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} BHD
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <!-- Terms & Conditions (Exact 7 legal clauses matching Sahara Motors Official Voucher) -->
                    <div class="p-3.5 rounded border bg-light mb-4 small text-muted" style="border-radius: 8px;">
                        <h6 class="fw-bold text-dark mb-2 small text-uppercase"><i class="fas fa-file-contract me-1.5 text-primary"></i> Terms & Conditions / الشروط والأحكام</h6>
                        <ol class="mb-0 ps-3 text-secondary" style="font-size: 11.5px; line-height: 1.6;">
                            <li>The vehicle agreed price is valid upon delivery and subject to all contract specifications.</li>
                            <li>In case of vehicle trade-in, the trade-in vehicle must be delivered within 10 days of signing this agreement.</li>
                            <li>The balance payment must be settled within 3 working days from the date of vehicle readiness notification.</li>
                            <li>Ownership transfer charges, traffic registration fees, and insurance are payable as agreed in the sales contract.</li>
                            <li>The vehicle is inspected, test-driven, and accepted in "As-Is Where-Is" mechanical, aesthetic, and operational condition by the payee/buyer.</li>
                            <li>Official Traffic Directorate clearance certificate charges (BD 10/-) apply if the transaction is cancelled after registration processing has commenced.</li>
                            <li>In case of cancellation or default by the purchaser, the advance booking deposit is non-refundable; all disputes are subject to the exclusive jurisdiction of the Courts of the Kingdom of Bahrain.</li>
                        </ol>
                    </div>

                    <!-- Signatures -->
                    <div class="row pt-4 text-center mt-3 border-top">
                        <div class="col-6">
                            <p class="mb-5 text-muted small">Payee / Customer Signature</p>
                            <div class="border-top mx-auto" style="width: 60%; border-color: #94a3b8 !important;"></div>
                            <p class="mt-1 small fw-bold text-dark">${sale.customer_name || 'Buyer Signature'}</p>
                        </div>
                        <div class="col-6">
                            <p class="mb-5 text-muted small">Authorized Dealer Signature / For SAHARA MOTORS</p>
                            <div class="border-top mx-auto" style="width: 60%; border-color: #94a3b8 !important;"></div>
                            <p class="mt-1 small fw-bold text-dark">Official Seal & Signature</p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const modalEl = getOrCreateSaleReceiptModal();
        document.getElementById("saharaReceiptModalTitle").textContent = isAr
            ? `سند قبض المبيعات: ${invoiceNo} (${sale.vehicle_details || 'مركبة'})`
            : `Sales Receipt Voucher: ${invoiceNo} (${sale.vehicle_details || 'Vehicle'})`;
        document.getElementById("saharaReceiptModalBody").innerHTML = receiptHtml;

        document.getElementById("saharaReceiptModalPrintBtn").onclick = function () {
            printLandscapeRecord({
                title: isAr ? `سند قبض رسمي: ${invoiceNo}` : `Official Receipt Voucher: ${invoiceNo}`,
                subtitle: isAr ? `سيارات الصحراء ذ.م.م • مملكة البحرين` : `Sahara Motors W.L.L. &bull; Kingdom of Bahrain`,
                badge: isAr ? (isParkAndSale ? 'عرض وبيع' : 'بيع مخزون المعرض') : (isParkAndSale ? 'PARK AND SALE' : 'OWN VEHICLE SALE'),
                extraHtml: receiptHtml
            });
        };

        if (window.bootstrap && bootstrap.Modal) {
            const bsModal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
            bsModal.show();
        } else {
            modalEl.classList.add("show");
            modalEl.style.display = "block";
        }
    }

    function rowMatchesDate(rowOrText, dateFromStr, dateToStr) {
        if (!dateFromStr && !dateToStr) return true;

        const fromTime = dateFromStr ? new Date(dateFromStr + 'T00:00:00').getTime() : null;
        const toTime = dateToStr ? new Date(dateToStr + 'T23:59:59').getTime() : null;

        const text = typeof rowOrText === 'string' ? rowOrText : (rowOrText ? rowOrText.textContent || '' : '');
        
        const isoMatches = text.match(/\b(20\d{2}[-/]\d{1,2}[-/]\d{1,2})\b/g) || [];
        const dmyMatches = text.match(/\b(\d{1,2}[-/]\d{1,2}[-/]20\d{2})\b/g) || [];

        const foundDates = [];

        isoMatches.forEach(m => {
            const d = new Date(m.replace(/\//g, '-'));
            if (!isNaN(d.getTime())) foundDates.push(d.getTime());
        });

        dmyMatches.forEach(m => {
            const parts = m.split(/[-/]/);
            if (parts.length === 3) {
                const d = new Date(`${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`);
                if (!isNaN(d.getTime())) foundDates.push(d.getTime());
            }
        });

        if (foundDates.length === 0 && typeof rowOrText === 'object' && rowOrText) {
            const dateAttr = rowOrText.getAttribute && (rowOrText.getAttribute('data-date') || rowOrText.querySelector('[data-date]')?.getAttribute('data-date'));
            if (dateAttr) {
                const d = new Date(dateAttr);
                if (!isNaN(d.getTime())) foundDates.push(d.getTime());
            }
        }

        if (foundDates.length === 0) return false;

        return foundDates.some(t => {
            if (fromTime !== null && t < fromTime) return false;
            if (toTime !== null && t > toTime) return false;
            return true;
        });
    }

    function exportTableToExcel(tableOrId, filename) {
        let table = typeof tableOrId === 'string' ? document.getElementById(tableOrId) : tableOrId;
        if (!table) {
            table = document.querySelector('table:not(.d-none)');
        }
        if (!table) {
            if (window.Swal) Swal.fire('Notice', 'No table found to export.', 'info');
            return;
        }

        if (!filename) {
            const pageName = (window.location.pathname.split('/').pop() || 'table').replace('.html', '');
            const dateStr = new Date().toISOString().slice(0, 10);
            filename = `Sahara_Motors_${pageName}_${dateStr}.csv`;
        }
        filename = String(filename).replace(/\.(xls|xlsx)$/i, '.csv');
        if (!filename.toLowerCase().endsWith('.csv')) {
            filename += '.csv';
        }

        const clone = table.cloneNode(true);

        const headerRow = clone.querySelector('thead tr');
        const colsToRemove = [];
        if (headerRow) {
            const ths = Array.from(headerRow.children);
            ths.forEach((th, idx) => {
                const txt = (th.textContent || '').trim().toLowerCase();
                const isAction = txt === 'action' || txt === 'actions' || (txt === '' && th.querySelector('input[type="checkbox"]'));
                const isSelect = th.classList.contains('select-all-cb') || !!th.querySelector('.select-all-cb');
                const isHidden = th.style.display === 'none' || th.classList.contains('d-none');
                if (isAction || isSelect || isHidden) {
                    colsToRemove.push(idx);
                }
            });
            for (let i = colsToRemove.length - 1; i >= 0; i--) {
                if (ths[colsToRemove[i]]) ths[colsToRemove[i]].remove();
            }
        }

        const bodyRows = Array.from(clone.querySelectorAll('tbody tr'));
        const origRows = Array.from(table.querySelectorAll('tbody tr'));
        bodyRows.forEach((r, idx) => {
            const origRow = origRows[idx];
            if (origRow && origRow.dataset && origRow.dataset.matched !== undefined) {
                if (origRow.dataset.matched === "0") {
                    r.remove();
                    return;
                }
            } else {
                if (origRow && (origRow.style.display === 'none' || origRow.classList.contains('d-none'))) {
                    r.remove();
                    return;
                }
                if (r.style.display === 'none' || r.classList.contains('d-none')) {
                    r.remove();
                    return;
                }
            }
            const tds = Array.from(r.children);
            for (let i = colsToRemove.length - 1; i >= 0; i--) {
                if (tds[colsToRemove[i]]) tds[colsToRemove[i]].remove();
            }
        });

        clone.querySelectorAll('button, .btn, input, select, .dropdown-menu, .sort-icon, i.fas, i.bi, i.fa').forEach(el => el.remove());

        const csvEscape = (text) => {
            const cleaned = String(text || '').replace(/\s+/g, ' ').trim().replace(/"/g, '""');
            return `"${cleaned}"`;
        };
        const rows = Array.from(clone.querySelectorAll('tr'));
        const csvLines = rows
            .map(row => Array.from(row.children).map(cell => csvEscape(cell.textContent)).join(','))
            .filter(line => line.length > 0);
        const csvContent = csvLines.join('\r\n');

        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 200);

        if (window.notyf) {
            window.notyf.success('Table exported successfully to Excel');
        }
    }

    /* =========================================================
     *  STAFF SALARY & PAYROLL MANAGEMENT ENGINE (BAHRAIN COMPLIANT)
     * ========================================================= */

    function isCancelledSaleRecord(s) {
        if (!s) return true;
        return String(s.status || '').toLowerCase() === 'cancelled'
            || String(s.sale_status || '').toLowerCase() === 'cancelled'
            || String(s.payment_status || '').toLowerCase() === 'cancelled';
    }

    function recordSalespersonCommission(staffId, sale) {
        if (!staffId || !sale) return;
        const staffList = read(STORAGE_KEYS.staff);
        const staff = staffList.find(s => s.staff_id === staffId);
        if (!staff) return;

        const saleDate = new Date(sale.sale_date || new Date());
        const month = saleDate.getMonth() + 1;
        const year = saleDate.getFullYear();
        const monthStr = `${year}-${String(month).padStart(2, '0')}`;

        // Save or remove sales record depending on cancellation state
        let salesRecords = read(STORAGE_KEYS.salesRecords);
        if (isCancelledSaleRecord(sale)) {
            salesRecords = salesRecords.filter(r => r.sale_id !== sale.sale_id);
            write(STORAGE_KEYS.salesRecords, salesRecords);
            recalculateStaffMonthlySalary(staffId, monthStr);
            return;
        }
        const existingRecIdx = salesRecords.findIndex(r => r.sale_id === sale.sale_id);
        const record = {
            record_id: 'SAL-REC-' + (sale.sale_id || Date.now()),
            sale_id: sale.sale_id,
            invoice_number: sale.invoice_number || 'INV',
            vehicle_details: sale.vehicle_details || `${sale.make || ''} ${sale.model || ''}`.trim() || 'Vehicle',
            vehicle_stock_no: sale.vehicle_stock_no || '-',
            staff_id: staffId,
            staff_name: staff.name,
            sale_amount: parseFloat(sale.sold_price || sale.sale_price) || 0,
            profit_amount: parseFloat(sale.net_profit || sale.profit) || 0,
            sale_date: sale.sale_date || new Date().toISOString().slice(0, 10),
            month: month,
            year: year,
            created_at: new Date().toISOString()
        };

        if (existingRecIdx >= 0) {
            salesRecords[existingRecIdx] = record;
        } else {
            salesRecords.push(record);
        }
        write(STORAGE_KEYS.salesRecords, salesRecords);

        // Recalculate monthly commission and update salary_data
        recalculateStaffMonthlySalary(staffId, monthStr);
    }

    function recalculateStaffMonthlySalary(staffId, monthStr) {
        const staffList = read(STORAGE_KEYS.staff);
        const staff = staffList.find(s => s.staff_id === staffId);
        if (!staff) return null;

        const [yearStr, monthNumStr] = (monthStr || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`).split('-');
        const year = parseInt(yearStr, 10);
        const month = parseInt(monthNumStr, 10);

        // Count completed (non-cancelled) cars sold by this staff in this month
        const sales = read(STORAGE_KEYS.sales);
        const cancelledSaleIds = new Set(
            sales.filter(s => isCancelledSaleRecord(s)).map(s => s.sale_id).filter(Boolean)
        );
        const staffSales = sales.filter(s => {
            if (isCancelledSaleRecord(s)) return false;
            if (s.salesperson_id !== staffId) return false;
            const d = new Date(s.sale_date || s.date);
            return !isNaN(d.getTime()) && d.getFullYear() === year && (d.getMonth() + 1) === month;
        });

        const salesRecords = read(STORAGE_KEYS.salesRecords).filter(r => {
            if (isCancelledSaleRecord(r) || (r.sale_id && cancelledSaleIds.has(r.sale_id))) return false;
            return r.staff_id === staffId && r.month === month && r.year === year && !staffSales.some(s => s.sale_id === r.sale_id);
        });

        const allSalesThisMonth = [...staffSales, ...salesRecords];
        const carsSold = allSalesThisMonth.length;

        // Calculate Commission based on Tiered Volume Slabs
        // Tier 1 (1-5 cars): e.g. 20 BD
        // Tier 2 (6-10 cars): e.g. 25 BD
        // Tier 3 (11+ cars): e.g. 30 BD
        let totalCommission = 0;
        const commType = (staff.commission_type === 'fixed' || staff.commission_type === 'profit_based')
            ? staff.commission_type
            : 'tiered';
        const t1 = parseFloat(staff.tier1_rate) || 20;
        const t2 = parseFloat(staff.tier2_rate) || 25;
        const t3 = parseFloat(staff.tier3_rate) || 30;

        if (commType === 'fixed') {
            totalCommission = carsSold * (parseFloat(staff.commission_value) || 25);
        } else if (commType === 'profit_based') {
            const totalProfit = allSalesThisMonth.reduce((acc, s) => acc + (parseFloat(s.net_profit || s.profit || s.profit_amount) || 0), 0);
            totalCommission = totalProfit * ((parseFloat(staff.commission_value) || 0) / 100);
        } else {
            // Progressive tiered volume slab (Tier 1: 1-5, Tier 2: 6-10, Tier 3: 11+)
            if (carsSold <= 5) {
                totalCommission = carsSold * t1;
            } else if (carsSold <= 10) {
                totalCommission = (5 * t1) + ((carsSold - 5) * t2);
            } else {
                totalCommission = (5 * t1) + (5 * t2) + ((carsSold - 10) * t3);
            }
        }

        // Fail-safe: if staff sold cars and totalCommission is 0, auto-apply tiered slabs
        if (carsSold > 0 && totalCommission <= 0) {
            if (carsSold <= 5) totalCommission = carsSold * 20;
            else if (carsSold <= 10) totalCommission = carsSold * 25;
            else totalCommission = carsSold * 30;
        }

        let basicSalary = parseFloat(staff.basic_salary) || 0;
        let sioDeduction = parseFloat(staff.sio_deduction) || 0;
        // Normalize legacy INR numbers if present in localStorage to realistic BHD
        if (basicSalary > 2000) {
            basicSalary = Math.round(basicSalary / 100);
            if (sioDeduction > 200) sioDeduction = Math.round(sioDeduction / 100);
        }
        const allowances = parseFloat(staff.allowances) || 0;
        const otherDeductions = parseFloat(staff.other_deductions) || 0;
        // SIO is paid directly by Sahara Motors (company-paid) and NOT deducted from staff salary
        const netSalary = Math.max(0, basicSalary + totalCommission + allowances - otherDeductions);

        const salaryId = `SAL-${year}${String(month).padStart(2, '0')}-${staff.staff_id}`;
        const salaries = read(STORAGE_KEYS.salaries);
        const existingIdx = salaries.findIndex(s => s.salary_id === salaryId || (s.staff_id === staffId && s.month === month && s.year === year));

        const salaryRecord = {
            salary_id: salaryId,
            staff_id: staff.staff_id,
            staff_name: staff.name,
            cpr: staff.cpr || '',
            role: staff.role || 'Staff',
            month: month,
            year: year,
            month_str: `${year}-${String(month).padStart(2, '0')}`,
            basic_salary: basicSalary,
            cars_sold_count: carsSold,
            cars_sold_list: allSalesThisMonth.map(s => ({
                vehicle: s.vehicle_details || s.vehicle_stock_no || 'Car',
                invoice: s.invoice_number || '-',
                date: s.sale_date || s.date || '-'
            })),
            sales_commission: totalCommission,
            total_commission: totalCommission,
            bonus: existingIdx >= 0 ? (salaries[existingIdx].bonus || 0) : 0,
            allowances: allowances,
            sio_deduction: sioDeduction,
            sio_company_paid: true,
            tax_deduction: 0,
            other_deductions: otherDeductions,
            total_deductions: otherDeductions,
            net_salary: netSalary,
            salary_due_date: staff.salary_due_date || `${year}-${String(month).padStart(2, '0')}-28`,
            is_paid: existingIdx >= 0 ? Boolean(salaries[existingIdx].is_paid) : false,
            payment_date: existingIdx >= 0 ? salaries[existingIdx].payment_date : null,
            payment_method: existingIdx >= 0 ? salaries[existingIdx].payment_method : null,
            reference_no: existingIdx >= 0 ? salaries[existingIdx].reference_no : null,
            bank_name: staff.bank_name || '',
            iban_number: staff.iban_number || '',
            status: staff.status || 'Active',
            generated_at: existingIdx >= 0 ? salaries[existingIdx].generated_at : new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        if (existingIdx >= 0) {
            salaries[existingIdx] = Object.assign({}, salaries[existingIdx], salaryRecord);
        } else {
            salaries.push(salaryRecord);
        }
        write(STORAGE_KEYS.salaries, salaries);
        return salaryRecord;
    }

    function getMonthlyPayroll(monthStr) {
        const [yearStr, monthNumStr] = (monthStr || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`).split('-');
        const year = parseInt(yearStr, 10);
        const month = parseInt(monthNumStr, 10);

        let staffList = read(STORAGE_KEYS.staff);
        if (!staffList || staffList.length === 0) {
            staffList = typeof defaultData !== "undefined" ? defaultData : [];
        }

        const payrolls = staffList.map(staff => {
            return recalculateStaffMonthlySalary(staff.staff_id, `${year}-${String(month).padStart(2, '0')}`);
        }).filter(Boolean);

        const summary = {
            totalPayroll: payrolls.reduce((acc, p) => acc + (p.net_salary || 0), 0),
            totalBasic: payrolls.reduce((acc, p) => acc + (p.basic_salary || 0), 0),
            totalCommission: payrolls.reduce((acc, p) => acc + (p.total_commission || 0), 0),
            totalAllowances: payrolls.reduce((acc, p) => acc + (p.allowances || 0), 0),
            totalDeductions: payrolls.reduce((acc, p) => acc + (p.total_deductions || 0), 0),
            totalCarsSold: payrolls.reduce((acc, p) => acc + (p.cars_sold_count || 0), 0),
            totalStaff: payrolls.length,
            paidCount: payrolls.filter(p => p.is_paid).length,
            pendingCount: payrolls.filter(p => !p.is_paid).length
        };

        return { payrolls, summary };
    }

    function disburseSalary(salaryId, paymentDetails) {
        paymentDetails = paymentDetails || {};
        const salaries = read(STORAGE_KEYS.salaries);
        const sIdx = salaries.findIndex(s => s.salary_id === salaryId);
        if (sIdx < 0) return { success: false, message: "Salary record not found" };

        const salary = salaries[sIdx];
        const paymentDate = paymentDetails.payment_date || new Date().toISOString().slice(0, 10);
        const paymentMethod = paymentDetails.payment_method || "Bank Transfer (IBAN)";
        const refNo = paymentDetails.reference_no || ("PAY-" + String(Date.now()).slice(-6));
        const postToAccounting = paymentDetails.post_to_accounting !== false;

        salary.is_paid = true;
        salary.payment_date = paymentDate;
        salary.payment_method = paymentMethod;
        salary.reference_no = refNo;
        salary.updated_at = new Date().toISOString();
        salaries[sIdx] = salary;
        write(STORAGE_KEYS.salaries, salaries);

        if (postToAccounting) {
            // 1. Post to transaction_data (Debit expense)
            const transactions = read(STORAGE_KEYS.transactions);
            const txnId = "TXN-SAL-" + salary.salary_id;
            const existingTxnIdx = transactions.findIndex(t => t.transaction_id === txnId);
            const txn = {
                transaction_id: txnId,
                transaction_date: paymentDate,
                transaction_type: "Debit",
                account_type: paymentMethod.includes("Cash") ? "Cash Account" : "Bank Account",
                payment_method: paymentMethod,
                category: "Salaries & Wages",
                amount: salary.net_salary,
                ref_id: refNo,
                notes: `Staff Salary Payout: ${salary.staff_name} (${salary.month}/${salary.year})`,
                status: "Completed",
                created_at: new Date().toISOString()
            };
            if (existingTxnIdx >= 0) transactions[existingTxnIdx] = txn; else transactions.unshift(txn);
            write(STORAGE_KEYS.transactions, transactions);

            // 2. Post to expense_data
            const expenses = read("expense_data");
            const expId = "EXP-SAL-" + salary.salary_id;
            const existingExpIdx = expenses.findIndex(e => e.expense_id === expId);
            const exp = {
                expense_id: expId,
                expense_date: paymentDate,
                category: "Payroll & Salaries",
                description: `Staff Monthly Salary: ${salary.staff_name} - ${salary.role} (Month: ${salary.month}/${salary.year})`,
                amount: salary.net_salary,
                vendor: salary.staff_name,
                payment_method: paymentMethod,
                reference_no: refNo,
                status: "Paid",
                created_at: new Date().toISOString()
            };
            if (existingExpIdx >= 0) expenses[existingExpIdx] = exp; else expenses.unshift(exp);
            write("expense_data", expenses);

            // 3. If paid via Cash, post cash_out to petty_cash_data so Cash Till stays synced
            if (paymentMethod.toLowerCase().includes("cash")) {
                const pettyList = read(STORAGE_KEYS.pettyCash);
                const salPcId = "PC-SAL-" + salary.salary_id;
                if (!pettyList.some(p => p.entry_id === salPcId)) {
                    const curBal = pettyList.length > 0 ? (parseFloat(pettyList[0].running_balance) || 0) : 0;
                    const amt = parseFloat(salary.net_salary) || 0;
                    pettyList.unshift({
                        entry_id: salPcId,
                        date: paymentDate,
                        type: "out",
                        amount: amt,
                        cash_in: 0,
                        cash_out: amt,
                        purpose: `Staff Salary Cash Payout: ${salary.staff_name} (${salary.month}/${salary.year})`,
                        spent_to: salary.staff_name,
                        received_from: "-",
                        running_balance: curBal - amt
                    });
                    write(STORAGE_KEYS.pettyCash, pettyList);
                }
            }
        }

        return { success: true, salary };
    }

    function disburseAllPendingSalaries(monthStr, paymentDetails) {
        const { payrolls } = getMonthlyPayroll(monthStr);
        let disbursedCount = 0;
        payrolls.forEach(p => {
            if (!p.is_paid && p.status !== "Terminated" && p.status !== "Runaway") {
                disburseSalary(p.salary_id, paymentDetails);
                disbursedCount++;
            }
        });
        return disbursedCount;
    }

    function generateWPSFile(monthStr) {
        const { payrolls } = getMonthlyPayroll(monthStr);

        // Standard SIF (Salary Information File) / WPS CSV format for Bahrain CBB & LMRA
        let csv = "Employer CR,Employee CPR,Employee Name,IBAN,Bank Name,Basic Salary (BHD),Allowances (BHD),Commission (BHD),Deductions (BHD),Net Salary (BHD),Payment Month,Status\n";

        payrolls.forEach(p => {
            if (p.status === "Terminated" || p.status === "Runaway") return;
            const basic = Number(p.basic_salary || 0).toFixed(3);
            const allowance = Number(p.allowances || 0).toFixed(3);
            const comm = Number(p.total_commission || 0).toFixed(3);
            const ded = Number(p.total_deductions || 0).toFixed(3);
            const net = Number(p.net_salary || 0).toFixed(3);

            csv += `"CR-78219-BH","${p.cpr || p.staff_id}","${p.staff_name}","${p.iban_number || ''}","${p.bank_name || 'National Bank of Bahrain'}",${basic},${allowance},${comm},${ded},${net},"${monthStr}","${p.is_paid ? 'PAID' : 'PENDING'}"\n`;
        });

        if (typeof document !== "undefined" && document.createElement && typeof Blob !== "undefined" && typeof URL !== "undefined" && URL.createObjectURL) {
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `WPS_Bahrain_Payroll_${monthStr}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            if (window.notyf) window.notyf.success("Bahrain WPS (SIF) file downloaded successfully");
        }
        return { success: true, csv: csv, count: payrolls.length };
    }

    function resolveNotificationLink(n) {
        if (!n) return 'notification.html';
        if (n.link) return n.link;
        const id = String(n.id || '').toUpperCase();
        const type = String(n.type || '').toLowerCase();
        const title = String(n.title || '').toLowerCase();

        if (id.startsWith('INSPOL-') || id.startsWith('GDT-PASS-') || type === 'insurance' || title.includes('insurance') || title.includes('gdt')) {
            return 'tables/insurance-tables.html';
        }
        if (id.startsWith('STAFF-RP-') || type === 'staff' || title.includes('rp ') || title.includes('staff')) {
            const m = String(n.message || '').match(/\((STF-[^)]+)\)/i);
            return m ? ('tables/staff-details.html?staff_id=' + encodeURIComponent(m[1])) : 'tables/salesperson-tables.html';
        }
        if (id.startsWith('SALARY-') || type === 'payroll' || title.includes('salary') || title.includes('payroll')) {
            return 'payroll.html';
        }
        if (id.startsWith('LEAD-') || type === 'lead' || title.includes('lead')) {
            return 'tables/lead-tables.html';
        }
        if (id.startsWith('DELIVERY-') || id.startsWith('SALE-') || type === 'delivery' || type === 'sale' || title.includes('delivery') || title.includes('sale')) {
            return 'tables/sale-tables.html';
        }
        if (id.startsWith('AD-') || type === 'ad' || title.includes('ad ') || title.includes('campaign')) {
            return 'tables/advertisement-tables.html';
        }
        if (id.startsWith('VAT') || type === 'vat' || title.includes('vat')) {
            return 'tables/vat-tables.html';
        }
        if (id.startsWith('DOC-') || id.startsWith('PARKSALE-') || id.startsWith('AGING-') || type === 'vehicle' || type === 'park' || title.includes('vehicle') || title.includes('park & sale')) {
            return 'tables/vehicle-tables.html';
        }
        if (id.startsWith('APR-') || type === 'approval' || title.includes('approval')) {
            return 'admin-approvals.html';
        }
        return 'notification.html';
    }

    function readFileAsStoredObject(file, maxBytes) {
        const limit = maxBytes || (3.5 * 1024 * 1024);
        if (!file) return Promise.resolve(null);
        if (file.size > limit) {
            return Promise.resolve({ name: file.name, type: file.type || '', size: file.size || 0, data: null });
        }
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve({
                name: file.name,
                type: file.type || '',
                size: file.size || 0,
                data: reader.result || null
            });
            reader.onerror = () => resolve({ name: file.name, type: file.type || '', size: file.size || 0, data: null });
            reader.readAsDataURL(file);
        });
    }

    function readFilesAsStoredList(fileList, maxBytes) {
        const arr = Array.from(fileList || []);
        return Promise.all(arr.map(f => readFileAsStoredObject(f, maxBytes || (2 * 1024 * 1024))));
    }

    async function downloadStoredDocument(filename, dataUrl, fallbackText) {
        const safeName = filename || 'document';
        if (dataUrl && /^https?:\/\//i.test(String(dataUrl))) {
            try {
                const resp = await fetch(dataUrl);
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                const blob = await resp.blob();
                const objUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = objUrl;
                a.download = safeName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
                return;
            } catch (err) {
                window.open(dataUrl, '_blank', 'noopener,noreferrer');
                return;
            }
        }
        const a = document.createElement('a');
        if (dataUrl) {
            a.href = dataUrl;
            a.download = safeName;
        } else {
            const blob = new Blob([fallbackText || ('Sahara Motors ERP Document Reference: ' + safeName)], { type: 'text/plain;charset=utf-8' });
            a.href = URL.createObjectURL(blob);
            a.download = safeName.replace(/\.[^.]+$/, '') + '_Summary.txt';
        }
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    function viewStoredDocument(filename, dataUrl, title, fallbackText) {
        const safeName = filename || 'Document';
        const isImg = !!(dataUrl && (String(dataUrl).startsWith('data:image/') || /\.(png|jpe?g|gif|webp)$/i.test(safeName)));
        const isPdf = !!(dataUrl && (String(dataUrl).startsWith('data:application/pdf') || /\.pdf$/i.test(safeName)));
        let previewHtml = `
            <div class="p-3 text-start bg-light rounded border mb-2">
                <p class="mb-1"><strong>File Name:</strong> ${safeName}</p>
                <p class="mb-0 ${dataUrl ? 'text-success' : 'text-warning'}">
                    <i class="fas ${dataUrl ? 'fa-check-circle' : 'fa-info-circle'} me-1"></i>
                    ${dataUrl ? 'Original uploaded file is ready to preview and download.' : 'Original file binary was not cached; clicking Download will generate a summary record.'}
                </p>
            </div>
        `;
        if (isImg) {
            previewHtml += `<div class="text-center mt-2"><img src="${dataUrl}" alt="${safeName}" class="img-fluid rounded border shadow-sm" style="max-height: 55vh;"></div>`;
        } else if (isPdf) {
            previewHtml += `<div class="mt-2"><iframe src="${dataUrl}" style="width: 100%; height: 55vh; border: 1px solid #cbd5e1; border-radius: 8px;"></iframe></div>`;
        }
        if (window.Swal) {
            Swal.fire({
                title: title || 'Document Preview',
                html: previewHtml,
                width: (isImg || isPdf) ? 760 : 520,
                showCancelButton: true,
                confirmButtonColor: '#2563eb',
                cancelButtonColor: '#64748b',
                confirmButtonText: '<i class="fas fa-download me-1"></i> Download File',
                cancelButtonText: 'Close'
            }).then((res) => {
                if (res.isConfirmed) {
                    downloadStoredDocument(safeName, dataUrl, fallbackText);
                }
            });
        } else {
            downloadStoredDocument(safeName, dataUrl, fallbackText);
        }
    }

    window.SaharaERP = {
        autoWrapTables,
        enhanceMobileSidebar,
        enhanceSidebar,
        STORAGE_KEYS,
        read,
        write,
        upsertAutoNotifications,
        renderNotificationBell,
        markAllNotificationsRead,
        resolveNotificationLink,
        getDashboardMetrics,
        enforceSidebarModules,
        printLandscapeRecord,
        showLandscapeModal,
        showSaleReceiptModal,
        createVehicleSale,
        recordSalePayment,
        seedDualAccountingDemoData,
        rowMatchesDate,
        exportTableToExcel,
        recordSalespersonCommission,
        recalculateStaffMonthlySalary,
        getMonthlyPayroll,
        disburseSalary,
        disburseAllPendingSalaries,
        generateWPSFile,
        canViewUnmaskedPii,
        maskCpr,
        maskIban,
        formatDateBahrain,
        openWhatsAppTemplateModal,
        clearAllStorage,
        readFileAsStoredObject,
        readFilesAsStoredList,
        downloadStoredDocument,
        viewStoredDocument
    };

    function formatDateBahrain(val) {
        if (!val || val === '-') return '-';
        const s = String(val).trim();
        const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (isoMatch) return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
        const d = new Date(s);
        if (isNaN(d.getTime())) return s;
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        return `${dd}/${mm}/${yyyy}`;
    }

    function openWhatsAppTemplateModal(phone, ctx) {
        const raw = String(phone || '').replace(/\D+/g, '');
        const waPhone = raw.length === 8 ? ('973' + raw) : raw;
        const isAr = (window.SaharaI18n && typeof window.SaharaI18n.isArabic === 'function')
            ? window.SaharaI18n.isArabic()
            : (localStorage.getItem('erp_lang') === 'ar');
        const c = ctx || {};
        const name = c.customerName || (isAr ? 'عميلنا العزيز' : 'Customer');
        const veh = c.vehicle || (isAr ? 'المركبة المعروضة لدينا' : 'our showroom vehicle');
        const priceStr = c.price ? (isAr ? `${Number(c.price).toFixed(3)} د.ب` : `BHD ${Number(c.price).toFixed(3)}`) : (isAr ? 'عرض المعرض الخاص' : 'special showroom offer');

        const templates = {
            followup_en: `Hello ${c.customerName || 'Customer'}, thank you for contacting Sahara Motors W.L.L. Bahrain regarding ${c.vehicle || 'our showroom vehicle'}. Let us know when you would like to visit Salmaniya Showroom for a viewing!`,
            followup_ar: `مرحباً ${name}، شكراً لتواصلكم مع معرض صحارى موتورز البحرين بخصوص ${veh}. يسعدنا تحديد موعد لزيارتكم في معرض السلمانية.`,
            testdrive_en: `Hi ${c.customerName || 'Customer'}, your Test Drive & Inspection for ${c.vehicle || 'our showroom vehicle'} at Sahara Motors (Salmaniya) is confirmed! Location: Manama, Kingdom of Bahrain. Call 17553868 for assistance.`,
            testdrive_ar: `مرحباً ${name}، تم تأكيد موعد تجربة القيادة والفحص لمركبة ${veh} لدى سيارات الصحراء (السلمانية - المنامة). للاستفسار يرجى الاتصال على 17553868.`,
            pricedrop_en: `Special Price Update from Sahara Motors Bahrain! ${c.vehicle || 'our showroom vehicle'} is now offered at BHD ${c.price ? Number(c.price).toFixed(3) : 'special offer'}. Reply to reserve with a refundable deposit today.`,
            pricedrop_ar: `تحديث خاص على السعر من سيارات الصحراء البحرين! تتوفر الآن ${veh} بسعر ${priceStr}. تواصل معنا اليوم للحجز بعربون.`,
            docs_en: `Hello ${c.customerName || 'Customer'}, your vehicle transfer / receipt documents from Sahara Motors W.L.L. are ready. Please let us know how you'd like to collect them.`,
            docs_ar: `مرحباً ${name}، مستندات نقل الملكية / الإيصال الخاصة بمركبتك من شركة سيارات الصحراء ذ.م.م أصبحت جاهزة. يرجى إعلامنا بالوقت المناسب للاستلام.`
        };

        const openWa = (msgText) => {
            if (!waPhone) {
                if (window.Swal) Swal.fire(isAr ? 'رقم الهاتف مفقود' : 'Missing Phone', isAr ? 'لم يتم توفير رقم هاتف صالح للواتساب.' : 'No valid phone number provided for WhatsApp.', 'warning');
                return;
            }
            window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msgText)}`, '_blank', 'noopener,noreferrer');
        };

        if (!window.Swal) {
            openWa(isAr ? templates.followup_ar : templates.followup_en);
            return;
        }

        const defaultKey = isAr ? 'followup_ar' : 'followup_en';
        Swal.fire({
            title: `<i class="fab fa-whatsapp text-success me-2"></i>${isAr ? 'قوالب رسائل واتساب السريعة' : 'WhatsApp Quick Template'}`,
            width: 580,
            html: `
                <div class="${isAr ? 'text-end' : 'text-start'}" dir="${isAr ? 'rtl' : 'ltr'}">
                    <label class="form-label small fw-bold">${isAr ? 'اختر القالب' : 'Choose Template'}</label>
                    <select id="waTplSelect" class="form-select form-select-sm mb-2">
                        <option value="followup_ar" ${isAr ? 'selected' : ''}>متابعة عميل (عربي)</option>
                        <option value="followup_en" ${!isAr ? 'selected' : ''}>Lead Follow-Up (English)</option>
                        <option value="testdrive_ar">تأكيد تجربة قيادة (عربي)</option>
                        <option value="testdrive_en">Test-Drive Confirmation (English)</option>
                        <option value="pricedrop_ar">تنبيه تخفيض السعر (عربي)</option>
                        <option value="pricedrop_en">Price Drop / Offer Alert (English)</option>
                        <option value="docs_ar">جاهزية المستندات ونقل الملكية (عربي)</option>
                        <option value="docs_en">Receipt / Transfer Docs Ready (English)</option>
                    </select>
                    <label class="form-label small fw-bold">${isAr ? 'معاينة الرسالة (قابلة للتعديل)' : 'Message Preview (Editable)'}</label>
                    <textarea id="waTplBody" class="form-control form-control-sm" rows="4">${templates[defaultKey]}</textarea>
                </div>
            `,
            showCancelButton: true,
            confirmButtonColor: '#16a34a',
            cancelButtonText: isAr ? 'إلغاء' : 'Cancel',
            confirmButtonText: `<i class="fab fa-whatsapp me-1"></i> ${isAr ? 'إرسال عبر واتساب' : 'Send via WhatsApp'}`,
            didOpen: () => {
                const sel = document.getElementById('waTplSelect');
                const body = document.getElementById('waTplBody');
                if (sel && body) {
                    sel.addEventListener('change', () => { body.value = templates[sel.value] || ''; });
                }
            },
            preConfirm: () => document.getElementById('waTplBody')?.value || ''
        }).then((res) => {
            if (res.isConfirmed) openWa(res.value);
        });
    }

    function canViewUnmaskedPii() {
        try {
            const u = window.ErpAuth && typeof window.ErpAuth.getCurrentUser === 'function'
                ? window.ErpAuth.getCurrentUser()
                : null;
            if (!u) return false;
            return u.role === 'super_admin' || u.role === 'accountant';
        } catch (e) {
            return false;
        }
    }

    function maskCpr(val, forceMask) {
        const s = String(val == null ? '' : val).trim();
        if (!s || s === '-') return '-';
        if (!forceMask && canViewUnmaskedPii()) return s;
        if (s.length <= 4) return '****';
        return s.slice(0, 2) + '*'.repeat(Math.max(3, s.length - 4)) + s.slice(-2);
    }

    function maskIban(val, forceMask) {
        const s = String(val == null ? '' : val).trim();
        if (!s || s === '-' || s.toUpperCase() === 'N/A') return s || '-';
        if (!forceMask && canViewUnmaskedPii()) return s;
        if (s.length <= 8) return '****' + s.slice(-4);
        return s.slice(0, 4) + '********' + s.slice(-4);
    }

    function clearAllStorage(preserveAuth) {
        const keepAuth = preserveAuth !== false;
        const keysToClear = Object.values(STORAGE_KEYS).concat([
            'expense_data',
            'salesperson_data',
            'advertisement_data',
            'ad_data',
            'bank_treasury_data',
            'fixed_assets_data',
            'year_end_adjustments_data',
            'bank_recon_statements',
            'erp_approval_requests',
            'erp_audit_logs',
            'erp_login_history',
            'notification_data'
        ]);
        keysToClear.forEach(function (k) {
            try {
                localStorage.setItem(k, JSON.stringify([]));
            } catch (e) {}
        });
        if (!keepAuth) {
            try {
                localStorage.removeItem('erp_users_data');
                localStorage.removeItem('erp_active_session');
            } catch (e) {}
        }
        return true;
    }
    window.clearAllStorage = clearAllStorage;
    window.showLandscapeDetails = showLandscapeModal;
    window.printLandscapeRecord = printLandscapeRecord;
    window.showSaleReceipt = showSaleReceiptModal;
    window.exportTableToExcel = exportTableToExcel;
    window.rowMatchesDate = rowMatchesDate;

    document.addEventListener('show.bs.modal', function (e) {
        if (e.target && e.target.parentElement !== document.body) {
            document.body.appendChild(e.target);
        }
    });

    document.addEventListener("DOMContentLoaded", function () {
        enforceSidebarModules();
        autoWrapTables();
        enhanceMobileSidebar();
        enhanceSidebar();
        upsertAutoNotifications();
    });
})();

