(function(){
  'use strict';

  class FilterDropdown {
    constructor(root, options = {}){
      this.root = root;
      this.trigger = root.querySelector('.filter-trigger');
      this.menu = root.querySelector('.filter-menu');
      this.items = Array.from(root.querySelectorAll('.filter-item'));
      this.onFilterChange = options.onFilterChange || function(){};

      // initial state
      const active = this.items.find(i=> i.classList.contains('active'));
      this.selected = active ? active.dataset.value : (this.items[0] && this.items[0].dataset.value) || 'All Categories';
      this.open = false;

      this._bind();
      this._reflectSelection();
    }

    _bind(){
      this.trigger.addEventListener('click', (e)=>{ e.stopPropagation(); this.toggle(); });
      this.items.forEach(item => {
        item.addEventListener('click', (e)=>{ e.stopPropagation(); this._select(item); });
        item.addEventListener('keydown', (e)=>{
          if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._select(item); }
        });
      });

      // Close on outside click
      document.addEventListener('click', (e)=>{ if(this.open && !this.root.contains(e.target)) this.close(); });

      // Keyboard support
      document.addEventListener('keydown', (e)=>{
        if(!this.open) return;
        if(e.key === 'Escape') { this.close(); this.trigger.focus(); }
      });
    }

    toggle(){ this.open ? this.close() : this.openMenu(); }

    openMenu(){
      this.root.classList.add('open');
      this.trigger.setAttribute('aria-expanded', 'true');
      this.open = true;
      // add overlay class on data-panel to blur/dim background
      try{ const panel = this.root.closest('.data-panel'); if(panel) panel.classList.add('filter-open'); }catch(e){}
      // focus selected item
      const sel = this.items.find(i=> i.classList.contains('active'));
      if(sel) sel.focus();
    }

    close(){
      this.root.classList.remove('open');
      this.trigger.setAttribute('aria-expanded', 'false');
      this.open = false;
      // remove overlay class
      try{ const panel = this.root.closest('.data-panel'); if(panel) panel.classList.remove('filter-open'); }catch(e){}
    }

    _select(item){
      const value = item.dataset.value;
      this.items.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      this.selected = value;
      this._reflectSelection();
      this.onFilterChange(value);
      this.close();
      this.trigger.focus();
    }

    _reflectSelection(){
      // Update trigger text
      this.trigger.childNodes[0].textContent = this.selected + ' ';
      // Ensure aria-selected
      this.items.forEach(i => i.setAttribute('aria-selected', i.classList.contains('active')));
    }
  }

  class Pagination {
    constructor(container, opts = {}){
      this.container = container;
      this.countEl = container.querySelector('.count');
      this.nav = container.querySelector('.page-nav');

      this.totalItems = typeof opts.totalItems === 'number' ? opts.totalItems : 13;
      this.itemsPerPage = typeof opts.itemsPerPage === 'number' ? opts.itemsPerPage : 5;
      this.currentPage = typeof opts.currentPage === 'number' ? opts.currentPage : 1;

      this._render();
      this._bind();
      this._update();
    }

    _render(){
      // Clear nav and rebuild: prev, pages, next
      this.nav.innerHTML = '';

      // Prev
      this.prevBtn = document.createElement('button');
      this.prevBtn.className = 'page-btn prev';
      this.prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left"></i>';
      this.nav.appendChild(this.prevBtn);

      // page buttons container (we will append numbers directly)
      this.pagesWrap = document.createElement('div');
      this.pagesWrap.className = 'pages-wrap';
      this.pagesWrap.style.display = 'flex';
      this.pagesWrap.style.gap = '8px';
      this.nav.appendChild(this.pagesWrap);

      // Next
      this.nextBtn = document.createElement('button');
      this.nextBtn.className = 'page-btn next';
      this.nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right"></i>';
      this.nav.appendChild(this.nextBtn);

      this._renderPages();
    }

    _renderPages(){
      this.pagesWrap.innerHTML = '';
      const totalPages = this.totalPages;

      // Render up to a sensible number with truncation if needed, but for this simple example render all pages
      for(let p = 1; p <= totalPages; p++){
        const btn = document.createElement('button');
        btn.className = 'page-btn num';
        btn.textContent = String(p);
        btn.dataset.page = String(p);
        this.pagesWrap.appendChild(btn);
      }
    }

    _bind(){
      this.prevBtn.addEventListener('click', ()=> this.goTo(this.currentPage - 1));
      this.nextBtn.addEventListener('click', ()=> this.goTo(this.currentPage + 1));

      this.pagesWrap.addEventListener('click', (e)=>{
        const btn = e.target.closest('button.page-btn');
        if(!btn) return;
        const page = Number(btn.dataset.page);
        if(page) this.goTo(page);
      });
    }

    get totalPages(){ return Math.max(1, Math.ceil(this.totalItems / this.itemsPerPage)); }

    goTo(page){
      if(page < 1) page = 1;
      if(page > this.totalPages) page = this.totalPages;
      if(page === this.currentPage) return;
      this.currentPage = page;
      this._update();
    }

    _update(){
      // update count
      const start = (this.currentPage - 1) * this.itemsPerPage + 1;
      const end = Math.min(this.currentPage * this.itemsPerPage, this.totalItems);
      this.countEl.textContent = `Showing ${start}–${end} of ${this.totalItems} products`;

      // update disabled state
      if(this.currentPage <= 1){ this.prevBtn.classList.add('disabled'); } else { this.prevBtn.classList.remove('disabled'); }
      if(this.currentPage >= this.totalPages){ this.nextBtn.classList.add('disabled'); } else { this.nextBtn.classList.remove('disabled'); }

      // update active page class
      const buttons = Array.from(this.pagesWrap.querySelectorAll('button.page-btn'));
      buttons.forEach(b => b.classList.toggle('active', Number(b.dataset.page) === this.currentPage));

      // animate gradient on active
      const activeBtn = buttons.find(b => Number(b.dataset.page) === this.currentPage);
      if(activeBtn){
        activeBtn.classList.add('animate');
        setTimeout(()=> activeBtn.classList.remove('animate'), 800);
      }

      // (Optional) emit event
      this.container.dispatchEvent(new CustomEvent('pageChange', { detail: { currentPage: this.currentPage } }));
    }
  }

  // Data mockup: inventory (>=15 items)
  const inventoryData = [
    { sku: 'WH-1001', name: 'Bluetooth Speaker', category: 'Electronics', status: 'In Stock', price: 49.99, thumb: 'BS' },
    { sku: 'WH-1002', name: 'Wireless Mouse', category: 'Electronics', status: 'In Stock', price: 25.50, thumb: 'WM' },
    { sku: 'WH-1003', name: 'Cargo Jacket', category: 'Apparel', status: 'Out of Stock', price: 79.95, thumb: 'CJ' },
    { sku: 'WH-1004', name: 'Ceramic Vase', category: 'Home', status: 'In Stock', price: 34.00, thumb: 'CV' },
    { sku: 'WH-1005', name: 'Leather Wallet', category: 'Accessories', status: 'In Stock', price: 45.00, thumb: 'LW' },
    { sku: 'WH-1006', name: 'Noise Cancelling Headphones', category: 'Electronics', status: 'In Stock', price: 199.99, thumb: 'NH' },
    { sku: 'WH-1007', name: 'Running Shoes', category: 'Apparel', status: 'In Stock', price: 120.00, thumb: 'RS' },
    { sku: 'WH-1008', name: 'Table Lamp', category: 'Home', status: 'In Stock', price: 59.99, thumb: 'TL' },
    { sku: 'WH-1009', name: 'USB-C Cable', category: 'Electronics', status: 'In Stock', price: 9.99, thumb: 'UC' },
    { sku: 'WH-1010', name: 'Denim Jeans', category: 'Apparel', status: 'Out of Stock', price: 64.99, thumb: 'DJ' },
    { sku: 'WH-1011', name: 'Scented Candle', category: 'Home', status: 'In Stock', price: 14.50, thumb: 'SC' },
    { sku: 'WH-1012', name: 'Beanie Hat', category: 'Apparel', status: 'In Stock', price: 22.00, thumb: 'BH' },
    { sku: 'WH-1013', name: 'Charging Dock', category: 'Electronics', status: 'In Stock', price: 39.99, thumb: 'CD' },
    { sku: 'WH-1014', name: 'Sunglasses', category: 'Accessories', status: 'In Stock', price: 79.99, thumb: 'SG' },
    { sku: 'WH-1015', name: 'Throw Pillow', category: 'Home', status: 'In Stock', price: 29.99, thumb: 'TP' }
  ];

  let currentFilter = 'All Categories';
  let currentSearchTerm = '';
  let filteredData = inventoryData.slice();

  function renderTable(data){
    const tbody = document.getElementById('products-tbody');
    if(!tbody) return;
    // clear any transient paging classes (they're managed separately)
    tbody.classList.remove('paging-out');
    tbody.classList.remove('paging-in');

    tbody.innerHTML = '';
    if(!data || data.length === 0){
      const tr = document.createElement('tr');
      tr.innerHTML = '<td colspan="6" style="padding:18px; color:var(--text-secondary); text-align:center">No products found for the current filter and search criteria.</td>';
      tbody.appendChild(tr);
      return;
    }

    data.forEach(prod => {
      const tr = document.createElement('tr');
      const statusClass = prod.status === 'In Stock' ? 'in-stock' : 'out-of-stock';
      tr.innerHTML = `
        <td class="sku">${prod.sku}</td>
        <td><div class="product-thumb">${prod.thumb}</div></td>
        <td class="product-name">${prod.name}</td>
        <td>${prod.category}</td>
        <td><span class="status-pill ${statusClass}">${prod.status}</span></td>
        <td class="price">$${prod.price.toFixed(2)}</td>`;
      tbody.appendChild(tr);
    });
  }

  function applyAllFilters() {
    let data = inventoryData;

    // Apply category filter
    if (currentFilter !== 'All Categories') {
        data = data.filter(p => p.category === currentFilter);
    }

    // Apply search filter
    if (currentSearchTerm) {
        const searchTerm = currentSearchTerm.toLowerCase();
        data = data.filter(product => {
            return product.name.toLowerCase().includes(searchTerm) ||
                   product.sku.toLowerCase().includes(searchTerm);
        });
    }

    filteredData = data;

    if (window.mainPagination) {
        window.mainPagination.updateTotalItems(filteredData.length);
        window.mainPagination.setCurrentPage(1);
    }

    const start = 0;
    const end = Math.min(window.mainPagination ? window.mainPagination.itemsPerPage : 5, filteredData.length);
    renderTable(filteredData.slice(start, end));
  }

  function applyFilters(category){
    currentFilter = category || currentFilter;
    applyAllFilters();
  }

  // extend Pagination with setters
  Pagination.prototype.updateTotalItems = function(n){ this.totalItems = n; this._renderPages(); this._update(); };
  Pagination.prototype.setCurrentPage = function(n){ this.currentPage = Math.max(1, Math.min(this.totalPages, n)); this._update(); };

  // Init when DOM ready
  document.addEventListener('DOMContentLoaded', ()=>{
    // Filter
    const filterRoot = document.querySelector('.filter-dropdown');
    if(filterRoot) new FilterDropdown(filterRoot, { onFilterChange: (val)=> applyFilters(val) });

    const searchInput = document.querySelector('.search-container input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentSearchTerm = e.target.value;
            applyAllFilters();
        });
    }

    // Pagination
    const paginationRoot = document.querySelector('.pagination');
    if(paginationRoot){
      const total = filteredData.length;
      const per = parseInt(paginationRoot.dataset.itemsPerPage) || 5;
      window.mainPagination = new Pagination(paginationRoot, { totalItems: total, itemsPerPage: per, currentPage: 1 });

      // simple page-change animation: preserve tbody height to avoid layout shift
      paginationRoot.addEventListener('pageChange', (e)=>{
        const page = e.detail.currentPage;
        const start = (page - 1) * window.mainPagination.itemsPerPage;
        const end = Math.min(start + window.mainPagination.itemsPerPage, filteredData.length);
        const tbody = document.getElementById('products-tbody');

        if(!tbody){ renderTable(filteredData.slice(start, end)); return; }

        // preserve current height to avoid scrollbar/layout jump
        const prevH = tbody.offsetHeight;
        tbody.style.minHeight = prevH + 'px';

        // start paging-out
        tbody.classList.remove('paging-in');
        tbody.classList.add('paging-out');

        clearTimeout(window._pageAnimTimer);
        // allow the paging-out to be visible for a bit longer before swapping content
        window._pageAnimTimer = setTimeout(()=>{
          renderTable(filteredData.slice(start, end));
          // force reflow so the class toggle below restarts animation
          void tbody.offsetWidth;
          tbody.classList.remove('paging-out');
          tbody.classList.add('paging-in');
          // cleanup after animation: remove minHeight and paging-in class
          setTimeout(()=> { tbody.classList.remove('paging-in'); tbody.style.minHeight = ''; }, 880);
        }, 360);
      });
    }

    // initial render
    applyFilters('All Categories');

    // Update KPIs on load
    updateKpis();

    // Navigation / View Switching Animation
    (function(){
        const links = document.querySelectorAll('.sidebar-menu .menu-link');
        const mainHeader = document.querySelector('.main-header');
        const root = document.documentElement;
        const views = {
            '#dashboard': document.getElementById('dashboard-view'),
            '#settings': document.getElementById('settings-view')
        };

        // Store original header height on load and set it explicitly
        // so CSS can transition the height property from a fixed value.
        const originalHeaderHeight = mainHeader ? mainHeader.offsetHeight : 76;
        if (mainHeader) {
            mainHeader.style.height = originalHeaderHeight + 'px';
        }

        links.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = link.getAttribute('href');
                const nextView = views[targetId];
                const currentView = document.querySelector('.view-container.active');

                if(!nextView || nextView === currentView) return;

                // Update menu state
                links.forEach(l => l.classList.remove('active'));
                link.classList.add('active');

                // Toggle search bar visibility
                if(mainHeader) {
                    const isDashboard = targetId === '#dashboard';
                    mainHeader.classList.toggle('hidden', !isDashboard);
                    root.style.setProperty('--header-height', isDashboard ? (originalHeaderHeight + 'px') : '0px');
                }

                // Animate out current view
                if(currentView) {
                    currentView.classList.remove('active');
                    setTimeout(() => {
                        currentView.style.display = 'none';
                        // Animate in new view
                        nextView.style.display = 'block';
                        void nextView.offsetWidth; // Force reflow
                        nextView.classList.add('active');
                    }, 300); // Wait for transition to finish
                }
            });
        });
    })();

    // Theme Toggle Logic
    (function(){
        const toggle = document.getElementById('theme-toggle');
        if(toggle){
            toggle.addEventListener('change', (e)=>{
                document.body.classList.toggle('light-mode', e.target.checked);
            });
        }
    })();

    // Header Shrink Effect on KPI Hover
    (function(){
        const kpiCard = document.querySelector('.kpi-card'); // Selects the first card (All items registered)
        const header = document.querySelector('.main-header');
        
        if(kpiCard && header){
            kpiCard.addEventListener('mouseenter', () => header.classList.add('shrink'));
            kpiCard.addEventListener('mouseleave', () => header.classList.remove('shrink'));
        }
    })();

    // Hook up Add/Edit/Delete modal interactions
    (function(){
      const modal = document.getElementById('add-product-modal');
      const form = document.getElementById('add-product-form');
      const cancel = document.getElementById('modal-cancel');
      let keyHandler = null;
      let editingSku = null;

      function openModal(prod = null){
        // prod === null -> Add mode, otherwise Edit mode pre-filled with prod
        modal.setAttribute('aria-hidden','false');

        if(prod){
          editingSku = prod.sku;
          form.querySelector('[name="sku"]').value = prod.sku;
          form.querySelector('[name="name"]').value = prod.name;
          form.querySelector('[name="category"]').value = prod.category;
          form.querySelector('[name="status"]').value = prod.status;
          form.querySelector('[name="price"]').value = prod.price;
          form.querySelector('[name="thumb"]').value = prod.thumb || '';
          const title = modal.querySelector('#add-product-title'); if(title) title.textContent = 'Edit Product';
          const submitBtn = form.querySelector('button[type="submit"]'); if(submitBtn) submitBtn.textContent = 'Save Changes';
        } else {
          editingSku = null;
          form.reset();
          form.querySelector('[name="sku"]').value = '';
          form.querySelector('[name="thumb"]').value = '';
          const title = modal.querySelector('#add-product-title'); if(title) title.textContent = 'Add Product';
          const submitBtn = form.querySelector('button[type="submit"]'); if(submitBtn) submitBtn.textContent = 'Add Product';
        }

        // focus first meaningful input
        setTimeout(()=> {
          const nameInput = form.querySelector('[name="name"]');
          if(nameInput) nameInput.focus();
        }, 50);

        // add Escape handler while modal is open
        keyHandler = function(e){ if(e.key === 'Escape'){ e.preventDefault(); closeModal(); } };
        document.addEventListener('keydown', keyHandler);
      }

      function closeModal(){
        modal.setAttribute('aria-hidden','true');
        try{ form.reset(); }catch(e){}
        editingSku = null;
        if(keyHandler){ document.removeEventListener('keydown', keyHandler); keyHandler = null; }
      }

      if(modal && form){
        if(cancel) cancel.addEventListener('click', (e)=>{ e.preventDefault(); closeModal(); });
        const backdrop = modal.querySelector('.modal-backdrop');
        if(backdrop) backdrop.addEventListener('click', (e)=>{ e.preventDefault(); closeModal(); });

        form.addEventListener('submit', (e)=>{
          e.preventDefault();
          const fd = new FormData(form);
          const skuVal = (fd.get('sku') || '').trim() || generateSku();
          const name = (fd.get('name') || '').trim();
          const category = fd.get('category') || 'Accessories';
          const status = fd.get('status') || 'In Stock';
          const price = parseFloat(fd.get('price')) || 0;
          const thumb = (fd.get('thumb') || '').trim() || makeThumb(name);

          if(!name){ alert('Please provide a product name'); return; }

          if(editingSku){
            // update existing product
            const idx = inventoryData.findIndex(p => p.sku === editingSku);
            if(idx > -1){
              inventoryData[idx] = { sku: skuVal, name, category, status, price, thumb };
            }
            // refresh filters and current page
            applyFilters(currentFilter);
            if(window.mainPagination){
              window.mainPagination.container.dispatchEvent(new CustomEvent('pageChange', { detail: { currentPage: window.mainPagination.currentPage } }));
            }
          } else {
            const newProd = { sku: skuVal, name, category, status, price, thumb };
            inventoryData.push(newProd);
            // re-apply filter and navigate to page containing new product
            applyFilters(currentFilter);
            if(window.mainPagination){
              const lastPage = window.mainPagination.totalPages;
              window.mainPagination.setCurrentPage(lastPage);
              window.mainPagination.container.dispatchEvent(new CustomEvent('pageChange', { detail: { currentPage: lastPage } }));
            }
          }

          updateKpis();
          closeModal();
        });

        // keyboard: also close via Esc when focus inside modal elements (safety)
        modal.addEventListener('keydown', (e)=>{
          if(e.key === 'Escape') { e.preventDefault(); closeModal(); }
        });
      }

      function generateSku(){
        const next = inventoryData.length + 1001;
        return 'WH-' + String(next);
      }
      function makeThumb(name){
        if(!name) return 'PR';
        return name.split(' ').slice(0,2).map(s=>s[0]).join('').toUpperCase();
      }
    })();

    // Update KPIs function
    function updateKpis(){
      const total = inventoryData.length;
      const lowStock = inventoryData.filter(p=> p.status !== 'In Stock').length;
      const totalValue = inventoryData.reduce((s,p)=> s + (Number(p.price) || 0), 0);
      const pending = Math.max(0, Math.round(total * 0.09)); // small heuristic

      // Category breakdown
      const counts = {};
      inventoryData.forEach(p => { counts[p.category] = (counts[p.category] || 0) + 1; });
      const breakdownHtml = Object.entries(counts)
        .map(([cat, c]) => `<span style="white-space:nowrap">${cat}: <b>${c}</b></span>`)
        .join('<span style="margin:0 6px; opacity:0.3">|</span>');

      const elTotal = document.getElementById('kpi-total-products');
      const elLow = document.getElementById('kpi-low-stock');
      const elVal = document.getElementById('kpi-total-value');
      const elPend = document.getElementById('kpi-pending');
      const elBreakdown = document.getElementById('kpi-category-breakdown');

      if(elTotal) elTotal.textContent = String(total);
      if(elLow) elLow.textContent = String(lowStock);
      if(elVal) elVal.textContent = `$${totalValue.toLocaleString(undefined,{maximumFractionDigits:0})}`;
      if(elPend) elPend.textContent = String(pending);
      if(elBreakdown) elBreakdown.innerHTML = breakdownHtml || 'No items';
    }

    // Performance-optimized scroll handling tied to header-only blur
    (function(){
      const root = document.documentElement;
      root.style.setProperty('--scroll-blur', '0px');
      let ticking = false;
      const header = document.querySelector('.main-header');

      function updateHeaderHeight(){
        if(header){
          const h = header.offsetHeight || 76;
          root.style.setProperty('--header-height', h + 'px');
        }
      }

      function update(){
        const y = window.scrollY || window.pageYOffset || 0;
        // map 0..50px scroll -> 0..12px blur
        const t = Math.min(50, Math.max(0, y)) / 50;
        const blurVal = (t * 12).toFixed(2);
        root.style.setProperty('--scroll-blur', blurVal + 'px');

        if(header){
          if(y > 0) header.classList.add('scrolled'); else header.classList.remove('scrolled');
          // keep header height variable in sync (in case of responsive changes)
          updateHeaderHeight();
        }

        ticking = false;
      }

      window.addEventListener('scroll', ()=>{
        if(!ticking){
          ticking = true;
          window.requestAnimationFrame(update);
        }
      }, { passive: true });

      window.addEventListener('resize', ()=>{ updateHeaderHeight(); }, { passive: true });

      // initial measurements
      updateHeaderHeight();
      update();

      // disable blur on very small devices for performance
      const small = window.matchMedia('(max-width: 600px)');
      function checkSmall(){ if(small.matches) root.style.setProperty('--scroll-blur','0px'); }
      // Prefer addEventListener; omit deprecated addListener fallback
      if (typeof small.addEventListener === 'function') {
        small.addEventListener('change', checkSmall);
      }
      checkSmall();
    })();

  });

})();
