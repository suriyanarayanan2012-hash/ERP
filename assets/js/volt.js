/*

=========================================================
* Volt Pro - Premium Bootstrap 5 Dashboard
=========================================================

* Product Page: https://themesberg.com/product/admin-dashboard/volt-bootstrap-5-dashboard
* Copyright 2021 Themesberg (https://www.themesberg.com)

* Designed and coded by https://themesberg.com

=========================================================

* The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. Please contact us to request a removal. Contact us if you want to remove it.

*/

(function () {
"use strict";

var d = document;
// Sidebar is always visible and stable across transitions (eliminates flicker)
if (!d.getElementById('erp-sidebar-preload-style')) {
    var preloadStyle = d.createElement('style');
    preloadStyle.id = 'erp-sidebar-preload-style';
    preloadStyle.textContent = '#sidebarMenu{visibility:visible !important;}';
    d.head.appendChild(preloadStyle);
}
d.addEventListener("DOMContentLoaded", function(event) {
    // Suppress horizontal sidebar scrollbars dynamically
    const style = d.createElement('style');
    style.id = 'erp-sidebar-scrollbar-fix';
    style.textContent = `
        #sidebarMenu, .sidebar, #sidebarMenu .sidebar-inner, .sidebar .sidebar-inner, #sidebarMenu .simplebar-content-wrapper, .sidebar .simplebar-content-wrapper { overflow-x: hidden !important; }
        #sidebarMenu .simplebar-track.simplebar-horizontal, .sidebar .simplebar-track.simplebar-horizontal { display: none !important; visibility: hidden !important; opacity: 0 !important; height: 0 !important; }
        .sidebar .multi-level .nav-link, #sidebarMenu .multi-level .nav-link { white-space: normal !important; }
    `;
    d.head.appendChild(style);

    const swalWithBootstrapButtons = Swal.mixin({
        customClass: {
            confirmButton: 'btn btn-primary me-3',
            cancelButton: 'btn btn-gray'
        },
        buttonsStyling: false
    });

    var themeSettingsEl = document.getElementById('theme-settings');
    var themeSettingsExpandEl = document.getElementById('theme-settings-expand');

    if(themeSettingsEl) {

        var themeSettingsCollapse = new bootstrap.Collapse(themeSettingsEl, {
            show: true,
            toggle: false
        });

        if (window.localStorage.getItem('settings_expanded') === 'true') {
            themeSettingsCollapse.show();
            themeSettingsExpandEl.classList.remove('show');
        } else {
            themeSettingsCollapse.hide();
            themeSettingsExpandEl.classList.add('show');
        }
        
        themeSettingsEl.addEventListener('hidden.bs.collapse', function () {
            themeSettingsExpandEl.classList.add('show');
            window.localStorage.setItem('settings_expanded', false);
        });

        themeSettingsExpandEl.addEventListener('click', function () {
            themeSettingsExpandEl.classList.remove('show');
            window.localStorage.setItem('settings_expanded', true);
            setTimeout(function() {
                themeSettingsCollapse.show();
            }, 300);
        });
    }

    // options
    const breakpoints = {
        sm: 540,
        md: 720,
        lg: 960,
        xl: 1140
    };

    var sidebar = document.getElementById('sidebarMenu')
    if(sidebar && d.body.clientWidth < breakpoints.lg) {
        sidebar.addEventListener('shown.bs.collapse', function () {
            document.querySelector('body').style.position = 'fixed';
        });
        sidebar.addEventListener('hidden.bs.collapse', function () {
            document.querySelector('body').style.position = 'relative';
        });
    }

    var iconNotifications = d.querySelector('.notification-bell');
    if (iconNotifications) {
        iconNotifications.addEventListener('shown.bs.dropdown', function () {
            iconNotifications.classList.remove('unread');
        });
    }

    [].slice.call(d.querySelectorAll('[data-background]')).map(function(el) {
        el.style.background = 'url(' + el.getAttribute('data-background') + ')';
    });

    [].slice.call(d.querySelectorAll('[data-background-lg]')).map(function(el) {
        if(document.body.clientWidth > breakpoints.lg) {
            el.style.background = 'url(' + el.getAttribute('data-background-lg') + ')';
        }
    });

    [].slice.call(d.querySelectorAll('[data-background-color]')).map(function(el) {
        el.style.background = 'url(' + el.getAttribute('data-background-color') + ')';
    });

    [].slice.call(d.querySelectorAll('[data-color]')).map(function(el) {
        el.style.color = 'url(' + el.getAttribute('data-color') + ')';
    });

    //Tooltips
    var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'))
    var tooltipList = tooltipTriggerList.map(function (tooltipTriggerEl) {
    return new bootstrap.Tooltip(tooltipTriggerEl)
    })


    // Popovers
    var popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'))
    var popoverList = popoverTriggerList.map(function (popoverTriggerEl) {
      return new bootstrap.Popover(popoverTriggerEl)
    })
    

    // Datepicker
    var datepickers = [].slice.call(d.querySelectorAll('[data-datepicker]'))
    var datepickersList = datepickers.map(function (el) {
        return new Datepicker(el, {
            buttonClass: 'btn'
          });
    })

    if(d.querySelector('.input-slider-container')) {
        [].slice.call(d.querySelectorAll('.input-slider-container')).map(function(el) {
            var slider = el.querySelector(':scope .input-slider');
            var sliderId = slider.getAttribute('id');
            var minValue = slider.getAttribute('data-range-value-min');
            var maxValue = slider.getAttribute('data-range-value-max');

            var sliderValue = el.querySelector(':scope .range-slider-value');
            var sliderValueId = sliderValue.getAttribute('id');
            var startValue = sliderValue.getAttribute('data-range-value-low');

            var c = d.getElementById(sliderId),
                id = d.getElementById(sliderValueId);

            noUiSlider.create(c, {
                start: [parseInt(startValue)],
                connect: [true, false],
                //step: 1000,
                range: {
                    'min': [parseInt(minValue)],
                    'max': [parseInt(maxValue)]
                }
            });
        });
    }

    if (d.getElementById('input-slider-range')) {
        var c = d.getElementById("input-slider-range"),
            low = d.getElementById("input-slider-range-value-low"),
            e = d.getElementById("input-slider-range-value-high"),
            f = [d, e];

        noUiSlider.create(c, {
            start: [parseInt(low.getAttribute('data-range-value-low')), parseInt(e.getAttribute('data-range-value-high'))],
            connect: !0,
            tooltips: true,
            range: {
                min: parseInt(c.getAttribute('data-range-value-min')),
                max: parseInt(c.getAttribute('data-range-value-max'))
            }
        }), c.noUiSlider.on("update", function (a, b) {
            f[b].textContent = a[b]
        });
    }

    //Chartist

    if(d.querySelector('.ct-chart-sales-value')) {
        //Chart 5
          new Chartist.Line('.ct-chart-sales-value', {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            series: [
                [0, 10, 30, 40, 80, 60, 100]
            ]
          }, {
            low: 0,
            showArea: true,
            fullWidth: true,
            plugins: [
              Chartist.plugins.tooltip()
            ],
            axisX: {
                // On the x-axis start means top and end means bottom
                position: 'end',
                showGrid: true
            },
            axisY: {
                // On the y-axis start means left and end means right
                showGrid: false,
                showLabel: false,
                labelInterpolationFnc: function(value) {
                    return '$' + (value / 1) + 'k';
                }
            }
        });
    }

    if(d.querySelector('.ct-chart-ranking')) {
        var chart = new Chartist.Bar('.ct-chart-ranking', {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
            series: [
              [1, 5, 2, 5, 4, 3],
              [2, 3, 4, 8, 1, 2],
            ]
          }, {
            low: 0,
            showArea: true,
            plugins: [
              Chartist.plugins.tooltip()
            ],
            axisX: {
                // On the x-axis start means top and end means bottom
                position: 'end'
            },
            axisY: {
                // On the y-axis start means left and end means right
                showGrid: false,
                showLabel: false,
                offset: 0
            }
            });
          
          chart.on('draw', function(data) {
            if(data.type === 'line' || data.type === 'area') {
              data.element.animate({
                d: {
                  begin: 2000 * data.index,
                  dur: 2000,
                  from: data.path.clone().scale(1, 0).translate(0, data.chartRect.height()).stringify(),
                  to: data.path.clone().stringify(),
                  easing: Chartist.Svg.Easing.easeOutQuint
                }
              });
            }
        });
    }

    if(d.querySelector('.ct-chart-traffic-share')) {
        var data = {
            series: [70, 20, 10]
          };
          
          var sum = function(a, b) { return a + b };
          
          new Chartist.Pie('.ct-chart-traffic-share', data, {
            labelInterpolationFnc: function(value) {
              return Math.round(value / data.series.reduce(sum) * 100) + '%';
            },            
            low: 0,
            high: 8,
            donut: true,
            donutWidth: 20,
            donutSolid: true,
            fullWidth: false,
            showLabel: false,
            plugins: [
              Chartist.plugins.tooltip()
            ],
        });         
    }

    if (d.getElementById('loadOnClick')) {
        d.getElementById('loadOnClick').addEventListener('click', function () {
            var button = this;
            var loadContent = d.getElementById('extraContent');
            var allLoaded = d.getElementById('allLoadedText');
    
            button.classList.add('btn-loading');
            button.setAttribute('disabled', 'true');
    
            setTimeout(function () {
                loadContent.style.display = 'block';
                button.style.display = 'none';
                allLoaded.style.display = 'block';
            }, 1500);
        });
    }

    var scroll = new SmoothScroll('a[href*="#"]', {
        speed: 500,
        speedAsDuration: true
    });

    if(d.querySelector('.current-year')){
        d.querySelector('.current-year').textContent = new Date().getFullYear();
    }

    // Glide JS

    if (d.querySelector('.glide')) {
        new Glide('.glide', {
            type: 'carousel',
            startAt: 0,
            perView: 3
          }).mount();
    }

    if (d.querySelector('.glide-testimonials')) {
        new Glide('.glide-testimonials', {
            type: 'carousel',
            startAt: 0,
            perView: 1,
            autoplay: 2000
          }).mount();
    }

    if (d.querySelector('.glide-clients')) {
        new Glide('.glide-clients', {
            type: 'carousel',
            startAt: 0,
            perView: 5,
            autoplay: 2000
          }).mount();
    }

    if (d.querySelector('.glide-news-widget')) {
        new Glide('.glide-news-widget', {
            type: 'carousel',
            startAt: 0,
            perView: 1,
            autoplay: 2000
          }).mount();
    }

    if (d.querySelector('.glide-autoplay')) {
        new Glide('.glide-autoplay', {
            type: 'carousel',
            startAt: 0,
            perView: 3,
            autoplay: 2000
          }).mount();
    }

    // Pricing countup
    var billingSwitchEl = d.getElementById('billingSwitch');
    if(billingSwitchEl) {
        const countUpStandard = new countUp.CountUp('priceStandard', 99, { startVal: 199 });
        const countUpPremium = new countUp.CountUp('pricePremium', 199, { startVal: 299 });
        
        billingSwitchEl.addEventListener('change', function() {
            if(billingSwitch.checked) {
                countUpStandard.start();
                countUpPremium.start();
            } else {
                countUpStandard.reset();
                countUpPremium.reset();
            }
        });
    }



    // Generic ERP table tools for all list pages.
    (function enableTableTools() {
        return; // Disabled by ERP custom table enhancer
        const isTableListPage = /\/tables\//.test(window.location.pathname) || /-tables\.html$/i.test(window.location.pathname);
        if (!isTableListPage) return;
        const table = d.querySelector('main.content table');
        if (!table) return;
        const tbody = table.querySelector('tbody');
        if (!tbody) return;

        if (d.getElementById('erpTableSearch')) return;

        const toolsWrap = d.createElement('div');
        toolsWrap.className = 'card border-0 shadow mb-3';
        toolsWrap.innerHTML = `
            <div class="card-body d-flex justify-content-between align-items-center flex-wrap" style="gap:10px;">
                <div class="d-flex align-items-center" style="gap:8px;">
                    <select id="erpTablePageSize" class="form-select form-select-sm" style="width:90px;">
                        <option value="5">5</option>
                        <option value="10" selected>10</option>
                        <option value="25">25</option>
                        <option value="50">50</option>
                    </select>
                    <span class="text-muted small">entries per page</span>
                </div>
                <input id="erpTableSearch" class="form-control form-control-sm" style="max-width:280px;" placeholder="Search...">
            </div>`;
        table.closest('.table-responsive')?.parentElement?.parentElement?.insertBefore(toolsWrap, table.closest('.table-responsive')?.parentElement);

        const pager = d.createElement('div');
        pager.className = 'd-flex justify-content-between align-items-center mt-2 flex-wrap';
        pager.innerHTML = `
            <small id="erpTablePageInfo" class="text-muted">Showing 0 to 0 of 0 entries</small>
            <ul id="erpTablePagination" class="pagination pagination-sm mb-0"></ul>`;
        table.closest('.table-responsive')?.after(pager);

        let pageSize = 10;
        let page = 1;

        function collectRows() {
            return Array.from(tbody.querySelectorAll('tr')).filter(r => r.querySelectorAll('td').length);
        }

        function buildPagination(totalPages) {
            const ul = d.getElementById('erpTablePagination');
            if (!ul) return;
            if (totalPages <= 1) {
                ul.innerHTML = '';
                return;
            }

            const startPage = Math.max(1, page - 2);
            const endPage = Math.min(totalPages, page + 2);
            const items = [];

            items.push(`<li class="page-item ${page === 1 ? 'disabled' : ''}"><a class="page-link" href="#" data-page="${page - 1}">&lsaquo;</a></li>`);
            if (startPage > 1) {
                items.push(`<li class="page-item"><a class="page-link" href="#" data-page="1">1</a></li>`);
                if (startPage > 2) items.push('<li class="page-item disabled"><span class="page-link">...</span></li>');
            }
            for (let p = startPage; p <= endPage; p += 1) {
                items.push(`<li class="page-item ${p === page ? 'active' : ''}"><a class="page-link" href="#" data-page="${p}">${p}</a></li>`);
            }
            if (endPage < totalPages) {
                if (endPage < totalPages - 1) items.push('<li class="page-item disabled"><span class="page-link">...</span></li>');
                items.push(`<li class="page-item"><a class="page-link" href="#" data-page="${totalPages}">${totalPages}</a></li>`);
            }
            items.push(`<li class="page-item ${page === totalPages ? 'disabled' : ''}"><a class="page-link" href="#" data-page="${page + 1}">&rsaquo;</a></li>`);

            ul.innerHTML = items.join('');
        }

        function render() {
            const rows = collectRows();
            const q = (d.getElementById('erpTableSearch').value || '').toLowerCase();
            const filtered = rows.filter(r => {
                const txt = r.textContent.toLowerCase();
                return !q || txt.includes(q);
            });
            const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
            if (page > pages) page = pages;
            const start = (page - 1) * pageSize;
            const end = start + pageSize;
            rows.forEach(r => r.style.display = 'none');
            filtered.slice(start, end).forEach(r => r.style.display = '');
            const info = d.getElementById('erpTablePageInfo');
            if (info) {
                const from = filtered.length ? start + 1 : 0;
                const to = Math.min(end, filtered.length);
                info.textContent = `Showing ${from} to ${to} of ${filtered.length} entries`;
            }
            buildPagination(pages);
        }

        d.getElementById('erpTableSearch').addEventListener('input', () => { page = 1; render(); });
        d.getElementById('erpTablePageSize').addEventListener('change', (e) => {
            pageSize = parseInt(e.target.value, 10) || 10;
            page = 1;
            render();
        });
        d.getElementById('erpTablePagination').addEventListener('click', (e) => {
            const link = e.target.closest('[data-page]');
            if (!link) return;
            e.preventDefault();
            const targetPage = parseInt(link.getAttribute('data-page'), 10);
            if (Number.isNaN(targetPage) || targetPage < 1) return;
            page = targetPage;
            render();
        });

        const observer = new MutationObserver(function () {
            render();
        });
        observer.observe(tbody, { childList: true, subtree: true });
        render();
    })();

    d.body.classList.add('erp-sidebar-ready');

});

})();