import { store } from '../state/store.js';
import { MENU_CATEGORIES, TABLE_LIST } from '../data/seed.js';
import { formatRp, escapeHtml } from '../utils/helpers.js';
import { icon } from '../utils/icons.js';
import { renderBrandLogo } from '../utils/logo.js';

export function getFilteredMenus() {
  const q = store.searchQuery.trim().toLowerCase();
  const cat = store.selectedCategory;

  return store.menus.filter((menu) => {
    if (cat !== 'All Menu' && menu.category !== cat) {
      return false;
    }
    if (!q) return true;

    const nameMatch = (menu.name || '').toLowerCase().includes(q);
    const skuMatch = (menu.sku || '').toLowerCase().includes(q);
    const catMatch = (menu.category || '').toLowerCase().includes(q);
    const descMatch = (menu.description || '').toLowerCase().includes(q);
    const aliasMatch = Array.isArray(menu.aliases)
      && menu.aliases.some((al) => al.toLowerCase().includes(q));

    const initials = (menu.name || '')
      .split(/\s+/)
      .map((w) => w[0] || '')
      .join('')
      .toLowerCase();
    const initialsMatch = initials.includes(q);

    return nameMatch || skuMatch || catMatch || descMatch || aliasMatch || initialsMatch;
  });
}

export function getAllCategories() {
  const customCats = store.menus
    .map((m) => m.category)
    .filter((c) => c && !MENU_CATEGORIES.includes(c));
  return [...MENU_CATEGORIES, ...new Set(customCats)];
}

/**
 * Order Slip / Register Cart Panel with Silky Cream-to-Oat Vertical Gradient
 */
export function renderCartPanelInner(isMobileDrawer = false) {
  const { cart } = store;
  const totals = store.getCartTotals(cart);
  const heldCount = store.heldOrders.length;

  return `
    <div class="flex flex-col h-full bg-panel-gradient ${isMobileDrawer ? 'rounded-t-2xl' : 'border-l border-caramel/25'}">
      <!-- Top Order Header & Controls -->
      <div class="px-6 pt-5 pb-4 border-b border-latte/55 space-y-4 shrink-0">
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-baseline gap-2">
            <h2 class="font-semibold text-[16px] text-espresso">Nota Pesanan</h2>
            ${totals.totalQty > 0 ? `<span class="num-tabular text-xs text-mocha">(${totals.totalQty})</span>` : ''}
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              data-action="open-held-orders"
              class="h-8 px-3 rounded-lg bg-sand-gradient hover:bg-foam text-espresso text-xs font-medium flex items-center gap-1.5 transition"
            >
              <span>Open Bill</span>
              ${heldCount > 0 ? `<span class="num-tabular font-semibold text-espresso">(${heldCount})</span>` : ''}
            </button>

            ${cart.items.length > 0 ? `
              <button
                type="button"
                data-action="clear-cart"
                class="h-8 px-2.5 rounded-lg text-xs font-medium text-mocha hover:text-danger hover:bg-danger-bg transition"
                title="Kosongkan Nota"
              >
                Reset
              </button>
            ` : ''}

            ${isMobileDrawer ? `
              <button
                type="button"
                data-action="close-mobile-cart"
                class="w-8 h-8 rounded-lg hover:bg-foam text-mocha hover:text-espresso flex items-center justify-center transition"
                aria-label="Tutup"
              >
                ${icon('x', 18)}
              </button>
            ` : ''}
          </div>
        </div>

        <!-- Segmented Order Type Control -->
        <div class="grid grid-cols-3 gap-1 p-1 rounded-lg bg-segment-track">
          ${[
            { id: 'Dine-In', label: 'Dine-In' },
            { id: 'Takeaway', label: 'Takeaway' },
            { id: 'Online Delivery', label: 'Delivery' },
          ]
            .map((ot) => {
              const active = cart.orderType === ot.id;
              return `
                <button
                  type="button"
                  data-action="set-order-type"
                  data-order-type="${ot.id}"
                  class="h-9 px-2 rounded-md text-[13px] font-medium transition ${
                    active
                      ? 'btn-roast font-semibold'
                      : 'text-mocha hover:text-espresso'
                  }"
                >
                  ${ot.label}
                </button>
              `;
            })
            .join('')}
        </div>

        <!-- Contextual Order Metadata -->
        ${cart.orderType === 'Dine-In' ? `
          <div class="grid grid-cols-12 gap-3">
            <div class="col-span-5">
              <label class="block text-xs text-mocha mb-1.5">Meja</label>
              <select
                data-input="cart-table"
                class="w-full h-10 px-3 rounded-lg bg-paper/90 border border-latte/75 text-[13.5px] font-medium text-espresso focus:outline-none focus:border-mocha transition"
              >
                ${TABLE_LIST.map((tb) => `<option value="${tb}" ${cart.tableNumber === tb ? 'selected' : ''}>${tb}</option>`).join('')}
                <option value="CUSTOM" ${!TABLE_LIST.includes(cart.tableNumber) ? 'selected' : ''}>Manual...</option>
              </select>
            </div>
            <div class="col-span-7">
              <label class="block text-xs text-mocha mb-1.5">
                ${!TABLE_LIST.includes(cart.tableNumber) ? 'Nomor Meja' : 'Atas Nama'}
              </label>
              ${!TABLE_LIST.includes(cart.tableNumber) ? `
                <input
                  type="text"
                  data-input="cart-table-custom"
                  value="${escapeHtml(cart.tableNumber === 'CUSTOM' ? '' : cart.tableNumber)}"
                  placeholder="Contoh: VIP-1"
                  class="w-full h-10 px-3 rounded-lg bg-paper/90 border border-latte/75 text-[13.5px] text-espresso placeholder:text-mocha/55 focus:outline-none focus:border-mocha transition"
                />
              ` : `
                <input
                  type="text"
                  data-input="cart-customer"
                  value="${escapeHtml(cart.customerName)}"
                  placeholder="Opsional"
                  class="w-full h-10 px-3 rounded-lg bg-paper/90 border border-latte/75 text-[13.5px] text-espresso placeholder:text-mocha/55 focus:outline-none focus:border-mocha transition"
                />
              `}
            </div>
          </div>
        ` : ''}

        ${cart.orderType === 'Takeaway' ? `
          <div>
            <label class="block text-xs text-mocha mb-1.5">Atas Nama</label>
            <input
              type="text"
              data-input="cart-customer"
              value="${escapeHtml(cart.customerName)}"
              placeholder="Nama pelanggan untuk dipanggil"
              class="w-full h-10 px-3 rounded-lg bg-paper/90 border border-latte/75 text-[13.5px] text-espresso placeholder:text-mocha/55 focus:outline-none focus:border-mocha transition"
            />
          </div>
        ` : ''}

        ${cart.orderType === 'Online Delivery' ? `
          <div class="grid grid-cols-12 gap-3">
            <div class="col-span-5">
              <label class="block text-xs text-mocha mb-1.5">Layanan</label>
              <select
                data-input="cart-platform"
                class="w-full h-10 px-3 rounded-lg bg-paper/90 border border-latte/75 text-[13.5px] font-medium text-espresso focus:outline-none focus:border-mocha transition"
              >
                ${['GoFood', 'GrabFood', 'ShopeeFood']
                  .map((pf) => `<option value="${pf}" ${cart.deliveryPlatform === pf ? 'selected' : ''}>${pf}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="col-span-7">
              <label class="block text-xs text-mocha mb-1.5">Kode Order</label>
              <input
                type="text"
                data-input="cart-delivery-code"
                value="${escapeHtml(cart.deliveryOrderCode)}"
                placeholder="Contoh: GF-482"
                class="w-full h-10 px-3 rounded-lg bg-paper/90 border border-latte/75 text-[13.5px] text-espresso placeholder:text-mocha/55 focus:outline-none focus:border-mocha transition"
              />
            </div>
          </div>
        ` : ''}
      </div>

      <!-- Flat Divided Line Items -->
      <div class="flex-1 min-h-0 overflow-y-auto px-6 divide-y divide-latte/55">
        ${cart.items.length === 0 ? `
          <div class="h-full min-h-[200px] flex flex-col items-center justify-center text-center">
            <div class="opacity-40 mb-3">${renderBrandLogo(42)}</div>
            <p class="text-[14px] font-medium text-mocha">Belum ada item dipilih</p>
            <p class="text-xs text-mocha/75 mt-1.5">
              Klik menu di samping atau tekan <kbd class="font-receipt text-[11px] px-1.5 py-0.5 rounded border border-latte bg-foam text-espresso">F2</kbd> untuk mencari
            </p>
          </div>
        ` : cart.items
          .map((item, idx) => {
            const line = store.calculateItemLineTotals(item);
            const m = item.modifiers || {};
            const specs = [];
            if (m.temp) specs.push(m.temp);
            if (m.size) specs.push(m.size);
            if (m.milk && m.milk !== 'Tanpa Susu') specs.push(m.milk);
            if (m.sugar) specs.push(m.sugar);
            if (m.temp === 'Iced' && m.ice) specs.push(m.ice);
            if (m.warmOption) specs.push(m.warmOption);

            const extrasText = Array.isArray(m.extras) && m.extras.length > 0
              ? m.extras.map((e) => `+ ${e.name}`).join(', ')
              : '';

            return `
              <div class="py-4">
                <div class="flex items-start justify-between gap-4">
                  <button
                    type="button"
                    data-action="edit-cart-item"
                    data-index="${idx}"
                    class="text-left flex-1 group"
                    title="Klik untuk ubah detail item"
                  >
                    <div class="font-semibold text-[14.5px] text-espresso group-hover:text-mocha transition">
                      ${escapeHtml(item.name)}
                    </div>

                    ${specs.length > 0 ? `
                      <p class="text-[12.5px] text-mocha mt-1 leading-relaxed">
                        ${escapeHtml(specs.join(' · '))}
                      </p>
                    ` : ''}

                    ${extrasText ? `
                      <p class="text-[12.5px] text-mocha mt-0.5 leading-relaxed">${escapeHtml(extrasText)}</p>
                    ` : ''}

                    ${item.note ? `
                      <p class="text-[12.5px] text-espresso/85 italic mt-1 leading-relaxed">
                        Catatan: ${escapeHtml(item.note)}
                      </p>
                    ` : ''}

                    ${line.itemDiscount > 0 ? `
                      <p class="text-xs font-medium text-success mt-1">
                        Potongan item -${formatRp(line.itemDiscount)}
                      </p>
                    ` : ''}
                  </button>

                  <div class="text-right shrink-0">
                    <div class="num-tabular font-semibold text-[14.5px] text-espresso">
                      ${formatRp(line.lineNet)}
                    </div>
                    ${line.itemDiscount > 0 ? `
                      <div class="num-tabular text-xs text-mocha line-through mt-0.5">
                        ${formatRp(line.lineGross)}
                      </div>
                    ` : ''}
                  </div>
                </div>

                <!-- Quantity Stepper -->
                <div class="flex items-center justify-between mt-3">
                  <button
                    type="button"
                    data-action="remove-cart-item"
                    data-index="${idx}"
                    class="text-xs text-mocha hover:text-danger transition"
                  >
                    Hapus
                  </button>

                  <div class="inline-flex items-center border border-latte/80 rounded-lg bg-paper/90">
                    <button
                      type="button"
                      data-action="qty-minus"
                      data-index="${idx}"
                      class="w-8 h-7 text-mocha hover:text-espresso hover:bg-foam rounded-l-lg flex items-center justify-center transition"
                      aria-label="Kurangi"
                    >
                      ${icon('minus', 13)}
                    </button>
                    <span class="num-tabular w-8 text-center text-[13px] font-semibold text-espresso select-none">${item.qty}</span>
                    <button
                      type="button"
                      data-action="qty-plus"
                      data-index="${idx}"
                      class="w-8 h-7 text-mocha hover:text-espresso hover:bg-foam rounded-r-lg flex items-center justify-center transition"
                      aria-label="Tambah"
                    >
                      ${icon('plus', 13)}
                    </button>
                  </div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>

      <!-- Register Totals & Gradient Checkout Footer -->
      <div class="px-6 py-5 border-t border-latte/60 bg-sand-gradient space-y-4 shrink-0">
        <!-- Secondary Actions -->
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            data-action="open-discount-modal"
            ${cart.items.length === 0 ? 'disabled' : ''}
            class="h-9 px-3 rounded-lg border border-latte/75 bg-paper/90 hover:bg-paper disabled:opacity-40 text-[12.5px] font-medium text-espresso transition truncate"
          >
            ${totals.orderDiscount > 0 ? `Diskon (-${formatRp(totals.orderDiscount)})` : 'Tambah Diskon'}
          </button>

          <button
            type="button"
            data-action="hold-current-order"
            ${cart.items.length === 0 ? 'disabled' : ''}
            class="h-9 px-3 rounded-lg border border-latte/75 bg-paper/90 hover:bg-paper disabled:opacity-40 text-[12.5px] font-medium text-espresso transition"
          >
            Simpan Open Bill
          </button>
        </div>

        <!-- Totals -->
        <div class="space-y-2 text-[13.5px]">
          <div class="flex justify-between text-mocha">
            <span>Subtotal</span>
            <span class="num-tabular text-espresso">${formatRp(totals.grossSubtotal)}</span>
          </div>

          ${totals.totalDiscount > 0 ? `
            <div class="flex justify-between text-success">
              <span>Diskon ${cart.discountLabel ? `(${escapeHtml(cart.discountLabel)})` : ''}</span>
              <span class="num-tabular">-${formatRp(totals.totalDiscount)}</span>
            </div>
          ` : ''}

          ${totals.serviceCharge > 0 ? `
            <div class="flex justify-between text-mocha">
              <span>Service (${totals.serviceRate}%)</span>
              <span class="num-tabular text-espresso">${formatRp(totals.serviceCharge)}</span>
            </div>
          ` : ''}

          <div class="flex justify-between text-mocha">
            <span>PB1 (${store.settings.taxEnabled ? `${totals.taxRate}%` : '0%'})</span>
            <span class="num-tabular text-espresso">${formatRp(totals.taxAmount)}</span>
          </div>

          <div class="flex justify-between items-baseline pt-3 border-t border-latte/75">
            <span class="text-[15px] font-semibold text-espresso">Total</span>
            <span class="num-tabular text-[20px] font-bold text-espresso">${formatRp(totals.grandTotal)}</span>
          </div>
        </div>

        <!-- Signature Roast Gradient Primary CTA -->
        <button
          type="button"
          data-action="open-checkout"
          ${cart.items.length === 0 ? 'disabled' : ''}
          class="touch-target w-full h-12 px-5 rounded-xl btn-roast font-semibold text-[14.5px] flex items-center justify-between"
        >
          <span>Bayar Pesanan</span>
          <span class="num-tabular font-semibold">${formatRp(totals.grandTotal)}</span>
        </button>
      </div>
    </div>
  `;
}

/**
 * Render Full POS Split-Screen Workspace
 */
export function renderPosView() {
  const categories = getAllCategories();
  const filteredMenus = getFilteredMenus();
  const totals = store.getCartTotals();

  return `
    <div class="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden relative">
      <!-- LEFT PANEL: Menu Catalog Over Atmospheric Warm Gradient Canvas -->
      <section class="flex-1 min-h-0 overflow-y-auto px-5 sm:px-7 lg:px-9 pt-6 pb-28 md:pb-10 space-y-6">
        <!-- Signature Roast-Mocha-Caramel Banner when Shift Closed -->
        ${!store.shift ? `
          <div class="px-5 py-3.5 rounded-xl bg-roast-banner flex flex-wrap items-center justify-between gap-4">
            <p class="text-[13.5px] text-foam/95">
              Shift kasir belum aktif. Buka shift terlebih dahulu untuk mencatat modal awal laci.
            </p>
            <button
              type="button"
              data-action="open-shift-modal"
              class="h-9 px-4 rounded-lg bg-foam hover:bg-paper text-espresso text-[13px] font-semibold transition shrink-0 shadow-xs"
            >
              Buka Shift
            </button>
          </div>
        ` : ''}

        <!-- Search + Category Bar -->
        <div class="space-y-4">
          <div class="relative">
            <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-mocha pointer-events-none">
              ${icon('search', 17)}
            </span>
            <input
              id="pos-search-input"
              type="search"
              value="${escapeHtml(store.searchQuery)}"
              placeholder="Cari menu atau ketik singkatan (kopsus, v60, amer, crois)..."
              autocomplete="off"
              class="w-full h-11 pl-10 pr-16 rounded-xl surface-card text-[14px] text-espresso placeholder:text-mocha/65 focus:outline-none focus:border-mocha transition"
            />
            <div class="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
              ${store.searchQuery ? `
                <button
                  type="button"
                  data-action="clear-search"
                  class="p-1 rounded hover:bg-oat/60 text-mocha hover:text-espresso transition"
                  title="Bersihkan pencarian"
                >
                  ${icon('x', 15)}
                </button>
              ` : `
                <kbd class="hidden sm:inline-block px-2 py-0.5 rounded bg-oat/75 border border-latte text-[11px] font-receipt text-mocha">
                  F2
                </kbd>
              `}
            </div>
          </div>

          <!-- Category Pills with Roast Gradient Active Pill -->
          <div class="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-0.5">
            ${categories
              .map((cat) => {
                const isActive = store.selectedCategory === cat;
                return `
                  <button
                    type="button"
                    data-action="select-category"
                    data-category="${escapeHtml(cat)}"
                    class="shrink-0 h-9 px-4 rounded-full text-[13.5px] transition ${
                      isActive
                        ? 'btn-roast font-medium'
                        : 'surface-card text-mocha hover:text-espresso hover:border-caramel font-normal'
                    }"
                  >
                    ${escapeHtml(cat)}
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        <!-- Menu Grid -->
        ${filteredMenus.length === 0 ? `
          <div class="py-20 text-center">
            <p class="text-[15px] font-medium text-espresso">Tidak ada menu yang cocok</p>
            <p class="text-[13.5px] text-mocha mt-1.5 mb-5">
              Kata kunci "${escapeHtml(store.searchQuery)}" tidak ditemukan di kategori ${escapeHtml(store.selectedCategory)}.
            </p>
            <button
              type="button"
              data-action="reset-catalog-filter"
              class="h-9 px-4 rounded-lg surface-card hover:bg-paper text-[13px] font-medium text-espresso transition"
            >
              Reset Filter
            </button>
          </div>
        ` : `
          <div class="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-5">
            ${filteredMenus
              .map((menu) => {
                const soldOut = !menu.isAvailable;
                return `
                  <article
                    class="group relative flex flex-col justify-between rounded-xl surface-card ${
                      soldOut ? 'opacity-55' : 'surface-card-hover'
                    }"
                  >
                    <!-- Main Card Clickable Area -->
                    <button
                      type="button"
                      data-action="select-menu-card"
                      data-menu-id="${menu.id}"
                      class="text-left p-5 flex-1 flex flex-col justify-between w-full focus:outline-none"
                    >
                      <div>
                        <div class="flex items-center justify-between gap-2 text-xs text-caramel font-medium mb-2">
                          <span class="truncate">${escapeHtml(menu.category)}</span>
                          ${soldOut ? `<span class="text-danger font-semibold shrink-0">Habis</span>` : ''}
                        </div>

                        <h3 class="font-semibold text-[15.5px] text-espresso leading-snug">
                          ${escapeHtml(menu.name)}
                        </h3>

                        <p class="text-[13px] text-mocha line-clamp-2 mt-2 leading-relaxed">
                          ${escapeHtml(menu.description || (menu.isDrink ? 'Tersedia kustomisasi ukuran, susu, dan gula.' : 'Disajikan hangat atau suhu ruang.'))}
                        </p>
                      </div>

                      <div class="mt-6 pt-3.5 border-t border-latte/55 flex items-baseline justify-between gap-2 w-full">
                        <span class="num-tabular font-semibold text-[15px] text-espresso">
                          ${formatRp(menu.basePrice)}
                        </span>
                        <span class="text-xs text-mocha/85">
                          ${menu.isDrink
                            ? `${menu.allowHot !== false ? 'Hot' : ''}${menu.allowHot !== false && menu.allowIced !== false ? ' / ' : ''}${menu.allowIced !== false ? 'Iced' : ''}`
                            : 'Pastry'}
                        </span>
                      </div>
                    </button>

                    <!-- Discreet Stock Toggle -->
                    <button
                      type="button"
                      data-action="toggle-stock-card"
                      data-menu-id="${menu.id}"
                      class="absolute top-3.5 right-3.5 px-2 py-0.5 rounded text-[11px] font-medium transition ${
                        soldOut
                          ? 'bg-paper border border-latte text-espresso hover:bg-foam'
                          : 'opacity-0 group-hover:opacity-100 bg-foam/95 border border-latte text-mocha hover:text-espresso'
                      }"
                      title="Ubah status stok"
                    >
                      ${soldOut ? 'Aktifkan' : 'Set habis'}
                    </button>
                  </article>
                `;
              })
              .join('')}
          </div>
        `}
      </section>

      <!-- RIGHT PANEL: Full-Height Register Order Slip -->
      <aside class="hidden md:flex md:w-[360px] lg:w-[400px] xl:w-[420px] shrink-0 h-full overflow-hidden">
        <div class="w-full h-full">
          ${renderCartPanelInner(false)}
        </div>
      </aside>

      <!-- MOBILE FLOATING BOTTOM BAR (< 768px) -->
      <div class="md:hidden fixed bottom-0 inset-x-0 z-30 p-3.5 bg-gradient-to-t from-oat via-oat/80 to-transparent pointer-events-none">
        <button
          type="button"
          data-action="open-mobile-cart"
          class="pointer-events-auto touch-target w-full h-13 px-5 rounded-xl btn-roast flex items-center justify-between"
        >
          <span class="text-[14px] font-semibold">
            Nota Pesanan ${totals.totalQty > 0 ? `(${totals.totalQty})` : ''}
          </span>
          <span class="num-tabular font-semibold text-[14.5px]">
            ${formatRp(totals.grandTotal)}
          </span>
        </button>
      </div>

      <!-- MOBILE SLIDE-UP CART DRAWER (< 768px) -->
      ${store.mobileCartOpen ? `
        <div class="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-espresso/45 backdrop-blur-[2px]">
          <div data-action="close-mobile-cart" class="flex-1"></div>
          <div class="h-[88dvh] w-full animate-drawer-up shadow-xl overflow-hidden rounded-t-2xl">
            ${renderCartPanelInner(true)}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}
