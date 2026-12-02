import { store } from '../state/store.js';
import { MENU_CATEGORIES } from '../data/seed.js';
import { formatRp, escapeHtml } from '../utils/helpers.js';
import { icon } from '../utils/icons.js';

export const catalogAdminFilter = {
  category: 'All Menu',
  query: '',
};

export function renderMenuFormModal(existingMenu = null) {
  const isEdit = Boolean(existingMenu);
  const m = existingMenu || {
    sku: `MN-${String(store.menus.length + 1).padStart(2, '0')}`,
    name: '',
    category: 'Signature Coffee',
    basePrice: 25000,
    isDrink: true,
    isAvailable: true,
    defaultTemp: 'Iced',
    allowHot: true,
    allowIced: true,
    hasMilk: true,
    aliases: [],
    description: '',
  };

  const categories = MENU_CATEGORIES.filter((c) => c !== 'All Menu');

  return `
    <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-espresso/45 backdrop-blur-[2px] p-0 sm:p-5">
      <form id="menu-crud-form" data-menu-id="${m.id || ''}" class="w-full sm:max-w-lg max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl modal-surface overflow-hidden animate-fade-up">
        <div class="px-6 py-5 border-b border-latte flex items-center justify-between">
          <h3 class="text-[17px] font-semibold text-espresso">${isEdit ? 'Edit Menu' : 'Tambah Menu'}</h3>
          <button type="button" data-action="close-modal" class="w-9 h-9 rounded-lg hover:bg-foam text-mocha flex items-center justify-center transition">
            ${icon('x', 18)}
          </button>
        </div>

        <div class="flex-1 overflow-y-auto px-6 py-6 space-y-5">
          <div class="grid grid-cols-12 gap-3.5">
            <div class="col-span-8">
              <label class="block text-xs text-mocha mb-1.5">Nama Menu</label>
              <input type="text" name="name" value="${escapeHtml(m.name)}" required placeholder="Contoh: Kopi Susu Gula Aren" class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] font-medium text-espresso" />
            </div>
            <div class="col-span-4">
              <label class="block text-xs text-mocha mb-1.5">SKU</label>
              <input type="text" name="sku" value="${escapeHtml(m.sku || '')}" placeholder="SIG-05" class="font-receipt w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13px] text-espresso" />
            </div>
          </div>

          <div class="grid grid-cols-12 gap-3.5">
            <div class="col-span-7">
              <label class="block text-xs text-mocha mb-1.5">Kategori</label>
              <select name="category" class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] font-medium text-espresso">
                ${categories
                  .map((cat) => `<option value="${escapeHtml(cat)}" ${m.category === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="col-span-5">
              <label class="block text-xs text-mocha mb-1.5">Harga (Rp)</label>
              <input type="number" name="basePrice" min="0" step="500" value="${m.basePrice}" required class="num-tabular w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[14px] font-semibold text-espresso" />
            </div>
          </div>

          <div class="p-4 rounded-lg bg-foam border border-latte space-y-3">
            <div class="flex items-center justify-between">
              <label class="text-[13.5px] font-medium text-espresso">Stok Tersedia untuk Dipesan</label>
              <input type="checkbox" name="isAvailable" ${m.isAvailable !== false ? 'checked' : ''} class="w-4 h-4 accent-[#4A3A34]" />
            </div>
            <div class="flex items-center justify-between pt-2.5 border-t border-latte/70">
              <label class="text-[13.5px] font-medium text-espresso">Produk Minuman (Aktifkan Modifier)</label>
              <input type="checkbox" name="isDrink" ${m.isDrink ? 'checked' : ''} class="w-4 h-4 accent-[#4A3A34]" />
            </div>
            <div class="grid grid-cols-3 gap-3 pt-1 text-xs">
              <label class="flex items-center gap-2 text-mocha">
                <input type="checkbox" name="allowHot" ${m.allowHot !== false ? 'checked' : ''} class="accent-[#362924]" />
                <span>Hot</span>
              </label>
              <label class="flex items-center gap-2 text-mocha">
                <input type="checkbox" name="allowIced" ${m.allowIced !== false ? 'checked' : ''} class="accent-[#362924]" />
                <span>Iced</span>
              </label>
              <label class="flex items-center gap-2 text-mocha">
                <input type="checkbox" name="hasMilk" ${m.hasMilk !== false ? 'checked' : ''} class="accent-[#362924]" />
                <span>Opsi Susu</span>
              </label>
            </div>
          </div>

          <div>
            <label class="block text-xs text-mocha mb-1.5">Singkatan Pencarian (pisahkan koma)</label>
            <input
              type="text"
              name="aliases"
              value="${escapeHtml(Array.isArray(m.aliases) ? m.aliases.join(', ') : '')}"
              placeholder="kopsus, aren, ksga"
              class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] text-espresso"
            />
          </div>

          <div>
            <label class="block text-xs text-mocha mb-1.5">Deskripsi</label>
            <textarea
              name="description"
              rows="2"
              placeholder="Deskripsi singkat menu..."
              class="w-full p-3 rounded-lg bg-paper border border-latte text-[13.5px] text-espresso leading-relaxed"
            >${escapeHtml(m.description || '')}</textarea>
          </div>
        </div>

        <div class="px-6 py-4 bg-foam/60 border-t border-latte flex justify-end gap-2.5">
          <button type="button" data-action="close-modal" class="h-10 px-4 rounded-lg border border-latte bg-paper text-[13px] font-medium text-espresso">
            Batal
          </button>
          <button type="submit" class="h-10 px-5 rounded-lg bg-espresso hover:opacity-92 text-paper text-[13px] font-semibold transition">
            Simpan
          </button>
        </div>
      </form>
    </div>
  `;
}

export function renderCatalogAdminView() {
  const q = catalogAdminFilter.query.trim().toLowerCase();
  const menus = store.menus.filter((m) => {
    if (catalogAdminFilter.category !== 'All Menu' && m.category !== catalogAdminFilter.category) {
      return false;
    }
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      (m.sku || '').toLowerCase().includes(q) ||
      (m.aliases || []).some((a) => a.toLowerCase().includes(q))
    );
  });

  const { sizes = [], milkOptions = [], extras = [] } = store.addons;

  return `
    <div class="flex-1 min-h-0 overflow-y-auto px-5 sm:px-7 lg:px-9 py-7">
      <div class="max-w-7xl mx-auto space-y-6">
        <!-- Header -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h1 class="text-xl font-semibold text-espresso">Katalog Menu & Varian</h1>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-action="export-backup-json"
              class="h-10 px-3.5 rounded-lg border border-latte bg-paper hover:bg-foam text-[13px] font-medium text-espresso transition"
            >
              Backup JSON
            </button>

            <label class="h-10 px-3.5 rounded-lg border border-latte bg-paper hover:bg-foam text-[13px] font-medium text-espresso flex items-center cursor-pointer transition">
              <span>Restore JSON</span>
              <input id="import-backup-input" type="file" accept="application/json,.json" class="hidden" />
            </label>

            <button
              type="button"
              data-action="open-add-menu"
              class="h-10 px-4 rounded-xl btn-roast text-[13px] font-medium flex items-center gap-1.5"
            >
              ${icon('plus', 15)}
              <span>Tambah Menu</span>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <!-- Menu List -->
          <div class="lg:col-span-8 rounded-[10px] surface-card overflow-hidden">
            <div class="p-4 border-b border-latte flex flex-col sm:flex-row gap-3">
              <select
                data-admin-filter="category"
                class="h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] font-medium text-espresso"
              >
                ${MENU_CATEGORIES.map(
                  (c) => `<option value="${escapeHtml(c)}" ${catalogAdminFilter.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`
                ).join('')}
              </select>
              <div class="relative flex-1">
                <span class="absolute left-3 top-1/2 -translate-y-1/2 text-mocha">${icon('search', 15)}</span>
                <input
                  type="search"
                  data-admin-filter="query"
                  value="${escapeHtml(catalogAdminFilter.query)}"
                  placeholder="Cari menu, SKU, atau singkatan..."
                  class="w-full h-10 pl-9 pr-3 rounded-lg bg-paper border border-latte text-[13.5px] text-espresso focus:outline-none focus:border-espresso"
                />
              </div>
            </div>

            <div class="divide-y divide-latte">
              ${menus.map((m) => `
                <div class="px-5 py-4 hover:bg-foam/45 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                      <h3 class="font-medium text-[14.5px] text-espresso">${escapeHtml(m.name)}</h3>
                      <span class="text-xs text-mocha">· ${escapeHtml(m.category)}</span>
                      ${!m.isAvailable ? `<span class="px-2 py-0.5 rounded bg-danger-bg text-danger text-[11px] font-semibold">Habis</span>` : ''}
                    </div>
                    ${Array.isArray(m.aliases) && m.aliases.length > 0 ? `
                      <p class="text-xs text-mocha mt-0.5">
                        Alias: ${escapeHtml(m.aliases.join(', '))}
                      </p>
                    ` : ''}
                  </div>

                  <div class="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                    <span class="num-tabular font-semibold text-[14.5px] text-espresso mr-2">${formatRp(m.basePrice)}</span>

                    <button
                      type="button"
                      data-action="toggle-stock-card"
                      data-menu-id="${m.id}"
                      class="h-8 px-3 rounded-lg border border-latte bg-paper hover:bg-foam text-xs font-medium text-espresso transition"
                    >
                      ${m.isAvailable ? 'Set Habis' : 'Aktifkan'}
                    </button>

                    <button
                      type="button"
                      data-action="open-edit-menu"
                      data-menu-id="${m.id}"
                      class="h-8 px-2.5 rounded-lg border border-latte bg-paper hover:bg-foam text-xs font-medium text-espresso transition"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      data-action="delete-menu"
                      data-menu-id="${m.id}"
                      class="h-8 px-2.5 rounded-lg border border-latte bg-paper hover:bg-danger-bg text-xs font-medium text-mocha hover:text-danger transition"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Add-ons Pricing -->
          <div class="lg:col-span-4 space-y-5">
            <form id="addons-pricing-form" class="p-5 rounded-[10px] surface-card space-y-5">
              <h2 class="text-[15px] font-semibold text-espresso border-b border-latte pb-3">Harga Varian & Tambahan</h2>

              <div class="space-y-2.5">
                <p class="text-xs font-medium text-mocha">Ukuran</p>
                ${sizes.map((sz, i) => `
                  <div class="flex items-center justify-between gap-3">
                    <span class="text-[13.5px] text-espresso">${escapeHtml(sz.name)}</span>
                    <input
                      type="number"
                      data-addon-group="sizes"
                      data-addon-index="${i}"
                      min="0"
                      step="500"
                      value="${sz.price}"
                      class="num-tabular w-28 h-9 px-3 rounded-lg bg-paper border border-latte text-[13.5px] font-medium text-right text-espresso"
                    />
                  </div>
                `).join('')}
              </div>

              <div class="space-y-2.5 pt-3.5 border-t border-latte">
                <p class="text-xs font-medium text-mocha">Susu</p>
                ${milkOptions.map((mk, i) => `
                  <div class="flex items-center justify-between gap-3">
                    <span class="text-[13.5px] text-espresso">${escapeHtml(mk.name)}</span>
                    <input
                      type="number"
                      data-addon-group="milkOptions"
                      data-addon-index="${i}"
                      min="0"
                      step="500"
                      value="${mk.price}"
                      class="num-tabular w-28 h-9 px-3 rounded-lg bg-paper border border-latte text-[13.5px] font-medium text-right text-espresso"
                    />
                  </div>
                `).join('')}
              </div>

              <div class="space-y-2.5 pt-3.5 border-t border-latte">
                <p class="text-xs font-medium text-mocha">Tambahan</p>
                ${extras.map((ex, i) => `
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[13.5px] text-espresso truncate flex-1">${escapeHtml(ex.name)}</span>
                    <input
                      type="number"
                      data-addon-group="extras"
                      data-addon-index="${i}"
                      min="0"
                      step="500"
                      value="${ex.price}"
                      class="num-tabular w-24 h-9 px-2.5 rounded-lg bg-paper border border-latte text-[13.5px] font-medium text-right text-espresso shrink-0"
                    />
                    <button
                      type="button"
                      data-action="delete-extra-addon"
                      data-extra-id="${ex.id}"
                      class="w-8 h-9 rounded-lg text-mocha hover:text-danger hover:bg-danger-bg flex items-center justify-center shrink-0 transition"
                      title="Hapus opsi tambahan"
                    >
                      ${icon('trash', 14)}
                    </button>
                  </div>
                `).join('')}
              </div>

              <button
                type="submit"
                class="w-full h-10 rounded-xl btn-roast text-[13px] font-semibold"
              >
                Simpan Harga Varian
              </button>
            </form>

            <form id="add-extra-item-form" class="p-5 rounded-[10px] surface-card space-y-3">
              <p class="text-[14px] font-semibold text-espresso">Tambah Opsi Extra</p>
              <div class="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  name="extraName"
                  required
                  placeholder="Nama extra"
                  class="col-span-7 h-9 px-3 rounded-lg bg-paper border border-latte text-[13px] text-espresso"
                />
                <input
                  type="number"
                  name="extraPrice"
                  min="0"
                  step="500"
                  required
                  placeholder="Rp"
                  class="num-tabular col-span-5 h-9 px-2.5 rounded-lg bg-paper border border-latte text-[13px] text-espresso"
                />
              </div>
              <button type="submit" class="w-full h-9 rounded-lg border border-latte bg-foam hover:bg-oat text-espresso text-[13px] font-medium transition">
                Tambahkan
              </button>
            </form>

            <div class="p-5 rounded-[10px] surface-card flex items-center justify-between gap-4">
              <span class="text-[13.5px] text-mocha">Reset ke data standar awal</span>
              <button
                type="button"
                data-action="reset-factory-data"
                class="h-9 px-3 rounded-lg border border-latte hover:border-danger/40 hover:bg-danger-bg text-danger text-xs font-medium transition shrink-0"
              >
                Reset Data
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
