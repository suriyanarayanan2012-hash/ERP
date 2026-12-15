/**
 * ERP Table Features Utility
 * Implements standard toolbar functionality: Search, Sort, Filter, Export, Print, Column Toggle, Bulk Actions, Pagination
 */
window.__erpCustomTableEnhancer = true;

class ERPTableManager {
    constructor(tableId, options = {}) {
        this.table = document.getElementById(tableId);
        if (!this.table) return;
        
        this.tbody = this.table.querySelector('tbody');
        this.thead = this.table.querySelector('thead');
        this.rows = Array.from(this.tbody.querySelectorAll('tr'));
        this.originalRows = [...this.rows]; // Keep original for filtering
        
        this.currentPage = 1;
        this.recordsPerPage = options.recordsPerPage || 10;
        
        this.init();
    }

    init() {
        this.setupSorting();
        this.setupSearch();
        this.setupDateFilter();
        this.setupColumnToggle();
        this.setupBulkActions();
        this.setupPagination();
        this.render();
    }

    setupSorting() {
        const headers = this.thead.querySelectorAll('th');
        headers.forEach((th, index) => {
            if (th.classList.contains('no-sort')) return;
            th.style.cursor = 'pointer';
            th.innerHTML += ' <i class="bi bi-arrow-down-up small text-muted ms-1 sort-icon"></i>';
            th.addEventListener('click', () => this.sortTable(index, th));
        });
    }

    sortTable(columnIndex, thElement) {
        const isAsc = thElement.classList.contains('sort-asc');
        
        // Reset all icons
        this.thead.querySelectorAll('.sort-icon').forEach(i => i.className = 'bi bi-arrow-down-up small text-muted ms-1 sort-icon');
        this.thead.querySelectorAll('th').forEach(th => { th.classList.remove('sort-asc', 'sort-desc'); });
        
        // Sort rows
        this.rows.sort((a, b) => {
            let valA = a.children[columnIndex] ? a.children[columnIndex].innerText.trim() : '';
            let valB = b.children[columnIndex] ? b.children[columnIndex].innerText.trim() : '';
            
            // Check if number or date
            const numA = parseFloat(valA.replace(/[^0-9.-]+/g,""));
            const numB = parseFloat(valB.replace(/[^0-9.-]+/g,""));
            
            if (!isNaN(numA) && !isNaN(numB) && valA.match(/[0-9]/) && valB.match(/[0-9]/)) {
                valA = numA; valB = numB;
            }
            
            if (valA < valB) return isAsc ? 1 : -1;
            if (valA > valB) return isAsc ? -1 : 1;
            return 0;
        });
        
        // Update styling
        if (isAsc) {
            thElement.classList.add('sort-desc');
            thElement.querySelector('.sort-icon').className = 'bi bi-arrow-down small ms-1 sort-icon';
        } else {
            thElement.classList.add('sort-asc');
            thElement.querySelector('.sort-icon').className = 'bi bi-arrow-up small ms-1 sort-icon';
        }
        
        this.currentPage = 1;
        this.render();
    }

    setupSearch() {
        const searchInput = document.getElementById('tableSearch');
        if (searchInput) {
            searchInput.addEventListener('input', () => {
                this.applyCombinedFilter();
            });
        }
    }

    setupDateFilter() {
        const dateFrom = document.getElementById('tableDateFrom');
        const dateTo = document.getElementById('tableDateTo');
        const dateReset = document.getElementById('tableDateReset');

        const triggerFilter = () => {
            this.applyCombinedFilter();
        };

        if (dateFrom) dateFrom.addEventListener('change', triggerFilter);
        if (dateTo) dateTo.addEventListener('change', triggerFilter);
        if (dateReset) {
            dateReset.addEventListener('click', () => {
                if (dateFrom) dateFrom.value = '';
                if (dateTo) dateTo.value = '';
                this.applyCombinedFilter();
            });
        }
    }

    applyCombinedFilter() {
        const searchInput = document.getElementById('tableSearch');
        const term = searchInput ? (searchInput.value || '').toLowerCase().trim() : '';
        const dateFrom = document.getElementById('tableDateFrom')?.value || '';
        const dateTo = document.getElementById('tableDateTo')?.value || '';
        const dateChecker = window.rowMatchesDate || (window.SaharaERP && window.SaharaERP.rowMatchesDate);

        this.rows = this.originalRows.filter(row => {
            const textMatches = !term || row.innerText.toLowerCase().includes(term);
            let dateMatches = true;
            if (dateChecker && (dateFrom || dateTo)) {
                dateMatches = dateChecker(row, dateFrom, dateTo);
            }
            const isMatch = textMatches && dateMatches;
            row.dataset.matched = isMatch ? '1' : '0';
            return isMatch;
        });
        this.currentPage = 1;
        this.render();
    }

    setupColumnToggle() {
        const menu = document.getElementById('columnToggleMenu');
        if (!menu) return;
        
        const headers = Array.from(this.thead.querySelectorAll('th'));
        menu.innerHTML = '';
        
        headers.forEach((th, index) => {
            const title = th.innerText.trim();
            if(!title) return; // Skip empty headers (like checkboxes)
            
            const li = document.createElement('li');
            li.innerHTML = `
                <div class="form-check px-3">
                    <input class="form-check-input col-toggle-cb" type="checkbox" value="${index}" id="colToggle${index}" checked>
                    <label class="form-check-label small" for="colToggle${index}">${title}</label>
                </div>
            `;
            menu.appendChild(li);
        });
        
        // Prevent menu from closing on click
        menu.addEventListener('click', function (e) { e.stopPropagation(); });
        
        // Handle toggles
        const checkboxes = menu.querySelectorAll('.col-toggle-cb');
        checkboxes.forEach(cb => {
            cb.addEventListener('change', (e) => {
                const colIndex = e.target.value;
                const isChecked = e.target.checked;
                
                // Toggle Header
                if (headers[colIndex]) {
                    headers[colIndex].style.display = isChecked ? '' : 'none';
                }
                
                // Toggle Cells
                this.originalRows.forEach(row => {
                    if (row.children[colIndex]) {
                        row.children[colIndex].style.display = isChecked ? '' : 'none';
                    }
                });
            });
        });
    }

    setupBulkActions() {
        // Find if we have a select-all checkbox
        const selectAll = this.thead.querySelector('.select-all-cb');
        if (selectAll) {
            selectAll.addEventListener('change', (e) => {
                const isChecked = e.target.checked;
                this.tbody.querySelectorAll('.row-cb').forEach(cb => {
                    cb.checked = isChecked;
                });
                this.updateBulkActionBar();
            });
        }
        
        this.tbody.addEventListener('change', (e) => {
            if (e.target.classList.contains('row-cb')) {
                this.updateBulkActionBar();
            }
        });
    }

    updateBulkActionBar() {
        const checkedCount = this.tbody.querySelectorAll('.row-cb:checked').length;
        const bulkBar = document.getElementById('bulkActionBar');
        if (bulkBar) {
            if (checkedCount > 0) {
                bulkBar.classList.remove('d-none');
                document.getElementById('bulkSelectedCount').innerText = checkedCount;
            } else {
                bulkBar.classList.add('d-none');
            }
        }
    }

    setupPagination() {
        // Will inject pagination UI after table
        const wrapper = document.createElement('div');
        wrapper.className = 'd-flex justify-content-between align-items-center p-3 border-top';
        wrapper.id = 'tablePaginationWrapper';
        
        wrapper.innerHTML = `
            <div class="small text-muted">
                Showing <span id="pageStart">1</span> to <span id="pageEnd">10</span> of <span id="pageTotal">0</span> entries
            </div>
            <div class="d-flex align-items-center gap-3">
                <select class="form-select form-select-sm w-auto" id="perPageSelect">
                    <option value="10">10 per page</option>
                    <option value="25">25 per page</option>
                    <option value="50">50 per page</option>
                    <option value="100">100 per page</option>
                    <option value="all">All</option>
                </select>
                <nav>
                    <ul class="pagination pagination-sm mb-0" id="paginationControls">
                    </ul>
                </nav>
            </div>
        `;
        
        this.table.parentNode.insertBefore(wrapper, this.table.nextSibling);
        
        document.getElementById('perPageSelect').addEventListener('change', (e) => {
            this.recordsPerPage = e.target.value === 'all' ? 999999 : parseInt(e.target.value);
            this.currentPage = 1;
            this.render();
        });
    }

    render() {
        const total = this.rows.length;
        const totalPages = Math.ceil(total / this.recordsPerPage) || 1;
        
        if (this.currentPage > totalPages) this.currentPage = totalPages;
        
        const start = (this.currentPage - 1) * this.recordsPerPage;
        const end = Math.min(start + this.recordsPerPage, total);
        
        // Hide all rows in tbody
        this.originalRows.forEach(row => row.style.display = 'none');
        
        // Show only rows for current page
        for (let i = start; i < end; i++) {
            if(this.rows[i]) this.rows[i].style.display = '';
        }
        
        // Update Pagination Info
        const pageStartEl = document.getElementById('pageStart');
        if (pageStartEl) {
            pageStartEl.innerText = total === 0 ? 0 : start + 1;
            document.getElementById('pageEnd').innerText = end;
            document.getElementById('pageTotal').innerText = total;
        }
        
        // Update Pagination Controls
        const paginationControls = document.getElementById('paginationControls');
        if (paginationControls) {
            let html = '';
            
            // Prev
            html += `<li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                <a class="page-link" href="#" data-page="${this.currentPage - 1}">Previous</a>
            </li>`;
            
            // Pages (simplified)
            for (let i = 1; i <= totalPages; i++) {
                if (i === 1 || i === totalPages || (i >= this.currentPage - 1 && i <= this.currentPage + 1)) {
                    html += `<li class="page-item ${i === this.currentPage ? 'active' : ''}">
                        <a class="page-link" href="#" data-page="${i}">${i}</a>
                    </li>`;
                } else if (i === this.currentPage - 2 || i === this.currentPage + 2) {
                    html += `<li class="page-item disabled"><a class="page-link" href="#">...</a></li>`;
                }
            }
            
            // Next
            html += `<li class="page-item ${this.currentPage === totalPages ? 'disabled' : ''}">
                <a class="page-link" href="#" data-page="${this.currentPage + 1}">Next</a>
            </li>`;
            
            paginationControls.innerHTML = html;
            
            // Add events
            paginationControls.querySelectorAll('.page-link').forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    const page = parseInt(e.target.getAttribute('data-page'));
                    if (page && !e.target.parentElement.classList.contains('disabled')) {
                        this.currentPage = page;
                        this.render();
                    }
                });
            });
        }
        
        // Always show the table container, but re-calculate bulk actions
        this.updateBulkActionBar();
    }
}

// Global Export Functions
window.exportTable = function(format, tableId) {
    const table = document.getElementById(tableId);
    if (!table) return;
    
    if (format === 'csv') {
        let csv = [];
        const rows = table.querySelectorAll('tr');
        
        for (let i = 0; i < rows.length; i++) {
            if (rows[i].style.display === 'none') continue;
            let row = [], cols = rows[i].querySelectorAll('td, th');
            for (let j = 0; j < cols.length; j++) {
                if (cols[j].style.display !== 'none') {
                    let data = cols[j].innerText.replace(/(\r\n|\n|\r)/gm, '').trim();
                    data = data.replace(/"/g, '""');
                    row.push('"' + data + '"');
                }
            }
            csv.push(row.join(','));
        }
        
        const csvFile = new Blob([csv.join('\n')], {type: 'text/csv'});
        const downloadLink = document.createElement('a');
        downloadLink.download = 'export.csv';
        downloadLink.href = window.URL.createObjectURL(csvFile);
        downloadLink.style.display = 'none';
        document.body.appendChild(downloadLink);
        downloadLink.click();
    } else if (format === 'excel') {
        if (window.exportTableToExcel) {
            window.exportTableToExcel(tableId || table, (tableId || 'records') + '.xls');
            return;
        }
        let uri = 'data:application/vnd.ms-excel;base64,';
        let template = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>{worksheet}</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--></head><body><table>{table}</table></body></html>';
        let base64 = function(s) { return window.btoa(unescape(encodeURIComponent(s))) };
        let format = function(s, c) { return s.replace(/{(\w+)}/g, function(m, p) { return c[p]; }) };
        
        // Clone table to remove hidden columns/rows
        let clone = table.cloneNode(true);
        Array.from(clone.querySelectorAll('tr, th, td')).forEach(el => {
            if (el.style.display === 'none') el.parentNode.removeChild(el);
        });
        
        let ctx = {worksheet: 'Export', table: clone.innerHTML};
        const downloadLink = document.createElement('a');
        downloadLink.download = 'export.xls';
        downloadLink.href = uri + base64(format(template, ctx));
        document.body.appendChild(downloadLink);
        downloadLink.click();
    } else if (format === 'pdf' || format === 'print') {
        window.print();
    }
}

window.printTable = function() {
    window.print();
}

// Ensure init
document.addEventListener('DOMContentLoaded', () => {
    // If a main table exists with 'data-erp-table' attr or by specific IDs, init it
    const mainTable = document.querySelector('table[data-erp-table]') || document.querySelector('.table-responsive table');
    if (mainTable && !mainTable.id) {
        mainTable.id = 'mainErpTable';
    }
    
    // We delay slightly to allow data to populate if it's dynamic
    setTimeout(() => {
        if (mainTable && mainTable.id) {
            window.erpTableMgr = new ERPTableManager(mainTable.id, { recordsPerPage: 10 });
        }
    }, 500);
});
