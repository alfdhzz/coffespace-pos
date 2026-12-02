import { store } from '../state/store.js';
import { formatRp, escapeHtml } from '../utils/helpers.js';
import { icon } from '../utils/icons.js';

export function createModifierDraft(menu, existingCartItem = null) {
  const sizes = store.addons.sizes || [];
  const milkOptions = store.addons.milkOptions || [];
  const sugarLevels = store.addons.sugarLevels || [];
  const iceLevels = store.addons.iceLevels || [];

  if (existingCartItem) {
    const m = existingCartItem.modifiers || {};
    return {
      menu,
      qty: existingCartItem.qty || 1,
      temp: m.temp || (menu.isDrink ? menu.defaultTemp || 'Iced' : ''),
      sizeId: m.sizeId || sizes[0]?.id || 'sz-reg',
      milkId: m.milkId || (menu.hasMilk === false ? 'mk-none' : milkOptions[0]?.id || 'mk-fresh'),
      sugar: m.sugar || sugarLevels[0]?.name || 'Normal (100%)',
      ice: m.ice || iceLevels[0]?.name || 'Normal Ice',
      warmOption: m.warmOption || 'Hangatkan',
      selectedExtraIds: new Set((m.extras || []).map((e) => e.id)),
      note: existingCartItem.note || '',
      discountType: existingCartItem.discountType || 'percent',
      discountValue: existingCartItem.discountValue || 0,
    };
  }

  const defaultTemp = menu.isDrink
    ? menu.defaultTemp || (menu.allowIced !== false ? 'Iced' : 'Hot')
    : '';
  const defaultSize = sizes.find((s) => s.isDefault) || sizes[0] || { id: 'sz-reg', name: 'Regular', price: 0 };
  const defaultMilk = menu.hasMilk === false
    ? { id: 'mk-none' }
    : milkOptions.find((mk) => mk.isDefault) || milkOptions[0] || { id: 'mk-fresh' };
  const defaultSugar = sugarLevels.find((sg) => sg.isDefault) || sugarLevels[0] || { name: 'Normal (100%)' };
  const defaultIce = iceLevels.find((ic) => ic.isDefault) || iceLevels[0] || { name: 'Normal Ice' };

  return {
    menu,
    qty: 1,
    temp: defaultTemp,
    sizeId: defaultSize.id,
    milkId: defaultMilk.id,
    sugar: defaultSugar.name,
    ice: defaultIce.name,
    warmOption: 'Hangatkan',
    selectedExtraIds: new Set(),
    note: '',
    discountType: 'percent',
    discountValue: 0,
  };
}

export function computeDraftPreview(draft) {
  const { menu } = draft;
  const sizes = store.addons.sizes || [];
  const milkOptions = store.addons.milkOptions || [];
  const extrasCatalog = store.addons.extras || [];

  const chosenSize = sizes.find((s) => s.id === draft.sizeId) || { id: 'sz-reg', name: 'Regular', price: 0 };
  const chosenMilk = draft.milkId === 'mk-none'
    ? { id: 'mk-none', name: 'Tanpa Susu', price: 0 }
    : milkOptions.find((m) => m.id === draft.milkId) || { id: 'mk-fresh', name: 'Fresh Milk', price: 0 };

  const chosenExtras = extrasCatalog.filter((ex) => draft.selectedExtraIds.has(ex.id));

  const cartItemCandidate = {
    menuId: menu.id,
    sku: menu.sku || '',
    name: menu.name,
    category: menu.category,
    basePrice: Number(menu.basePrice) || 0,
    isDrink: Boolean(menu.isDrink),
    qty: Math.max(1, Number(draft.qty) || 1),
    modifiers: menu.isDrink
      ? {
          temp: draft.temp,
          sizeId: chosenSize.id,
          size: chosenSize.name,
          sizePrice: Number(chosenSize.price) || 0,
          milkId: chosenMilk.id,
          milk: chosenMilk.name,
          milkPrice: Number(chosenMilk.price) || 0,
          sugar: draft.sugar,
          ice: draft.temp === 'Iced' ? draft.ice : '',
          extras: chosenExtras.map((e) => ({ id: e.id, name: e.name, price: Number(e.price) || 0 })),
        }
      : {
          warmOption: draft.warmOption,
          sizePrice: 0,
          milkPrice: 0,
          extras: chosenExtras.map((e) => ({ id: e.id, name: e.name, price: Number(e.price) || 0 })),
        },
    note: draft.note.trim(),
    discountType: draft.discountType,
    discountValue: Number(draft.discountValue) || 0,
  };

  const lineTotals = store.calculateItemLineTotals(cartItemCandidate);
  return { cartItemCandidate, lineTotals };
}

export function renderModifierModal(draft, isEdit = false) {
  const { menu } = draft;
  const { lineTotals } = computeDraftPreview(draft);

  const sizes = store.addons.sizes || [];
  const milkOptions = store.addons.milkOptions || [];
  const sugarLevels = store.addons.sugarLevels || [];
  const iceLevels = store.addons.iceLevels || [];
  const extras = (store.addons.extras || []).filter((e) => e.isAvailable !== false);

  const milkChoices = menu.hasMilk === false
    ? [{ id: 'mk-none', name: 'Tanpa Susu', price: 0 }, ...milkOptions]
    : milkOptions;

  const quickNotes = menu.isDrink
    ? ['Pisah gula aren', 'Extra panas', 'Less foam', 'Double cup']
    : ['Hangatkan', 'Potong 2', 'Pisah saus', 'Takeaway box'];

  return `
    <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-espresso/45 backdrop-blur-[2px] p-0 sm:p-5">
      <div class="w-full sm:max-w-lg max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl modal-surface overflow-hidden animate-fade-up">
        <!-- Header -->
        <div class="px-6 py-5 border-b border-latte/60 flex items-start justify-between gap-4">
          <div>
            <h3 class="text-[18px] font-semibold text-espresso">
              ${escapeHtml(menu.name)}
            </h3>
            <p class="num-tabular text-[13.5px] text-mocha mt-1">
              ${formatRp(menu.basePrice)} · ${escapeHtml(menu.category)}
            </p>
          </div>
          <button
            type="button"
            data-action="close-modal"
            class="w-9 h-9 rounded-lg hover:bg-oat/60 text-mocha hover:text-espresso flex items-center justify-center transition"
            aria-label="Tutup"
          >
            ${icon('x', 18)}
          </button>
        </div>

        <!-- Body -->
        <div class="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          ${menu.isDrink ? `
            <!-- Penyajian -->
            <div>
              <label class="block text-[13px] font-medium text-mocha mb-2">Suhu</label>
              <div class="grid grid-cols-2 gap-2.5">
                ${[
                  { id: 'Hot', label: 'Hot', allowed: menu.allowHot !== false },
                  { id: 'Iced', label: 'Iced', allowed: menu.allowIced !== false },
                ]
                  .map((tp) => {
                    const active = draft.temp === tp.id;
                    return `
                      <button
                        type="button"
                        data-mod-action="set-temp"
                        data-value="${tp.id}"
                        ${!tp.allowed ? 'disabled' : ''}
                        class="h-11 px-4 rounded-lg text-[14px] font-medium transition ${
                          !tp.allowed
                            ? 'opacity-35 bg-foam border border-latte text-mocha'
                            : active
                              ? 'btn-roast font-semibold'
                              : 'bg-paper/90 border border-latte/80 text-espresso hover:bg-foam'
                        }"
                      >
                        ${tp.label}
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <!-- Ukuran -->
            <div>
              <label class="block text-[13px] font-medium text-mocha mb-2">Ukuran</label>
              <div class="grid grid-cols-2 gap-2.5">
                ${sizes
                  .map((sz) => {
                    const active = draft.sizeId === sz.id;
                    return `
                      <button
                        type="button"
                        data-mod-action="set-size"
                        data-value="${sz.id}"
                        class="h-11 px-4 rounded-lg text-left flex items-center justify-between transition ${
                          active
                            ? 'btn-roast font-semibold'
                            : 'bg-paper/90 border border-latte/80 text-espresso hover:bg-foam font-medium'
                        }"
                      >
                        <span class="text-[14px]">${escapeHtml(sz.name)}</span>
                        <span class="num-tabular text-xs ${active ? 'text-foam/85' : 'text-mocha'}">
                          ${sz.price > 0 ? `+${formatRp(sz.price)}` : 'Standar'}
                        </span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <!-- Susu -->
            <div>
              <label class="block text-[13px] font-medium text-mocha mb-2">Susu</label>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                ${milkChoices
                  .map((mk) => {
                    const active = draft.milkId === mk.id;
                    return `
                      <button
                        type="button"
                        data-mod-action="set-milk"
                        data-value="${mk.id}"
                        class="p-3 rounded-lg text-left flex flex-col justify-between transition ${
                          active
                            ? 'btn-roast'
                            : 'bg-paper/90 border border-latte/80 text-espresso hover:bg-foam'
                        }"
                      >
                        <span class="text-[13.5px] font-medium">${escapeHtml(mk.name)}</span>
                        <span class="num-tabular text-xs mt-1 ${active ? 'text-foam/85' : 'text-mocha'}">
                          ${mk.price > 0 ? `+${formatRp(mk.price)}` : 'Default'}
                        </span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <!-- Gula -->
            <div>
              <label class="block text-[13px] font-medium text-mocha mb-2">Gula</label>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                ${sugarLevels
                  .map((sg) => {
                    const active = draft.sugar === sg.name;
                    return `
                      <button
                        type="button"
                        data-mod-action="set-sugar"
                        data-value="${escapeHtml(sg.name)}"
                        class="h-10 px-2.5 rounded-lg text-[12.5px] font-medium text-center transition ${
                          active
                            ? 'btn-roast font-semibold'
                            : 'bg-paper/90 border border-latte/80 text-espresso hover:bg-foam'
                        }"
                      >
                        ${escapeHtml(sg.name)}
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <!-- Es -->
            ${draft.temp === 'Iced' ? `
              <div>
                <label class="block text-[13px] font-medium text-mocha mb-2">Es Batu</label>
                <div class="grid grid-cols-3 gap-2.5">
                  ${iceLevels
                    .map((ic) => {
                      const active = draft.ice === ic.name;
                      return `
                        <button
                          type="button"
                          data-mod-action="set-ice"
                          data-value="${escapeHtml(ic.name)}"
                          class="h-10 px-3 rounded-lg text-[13px] font-medium text-center transition ${
                            active
                              ? 'btn-roast font-semibold'
                              : 'bg-paper/90 border border-latte/80 text-espresso hover:bg-foam'
                          }"
                        >
                          ${escapeHtml(ic.name)}
                        </button>
                      `;
                    })
                    .join('')}
                </div>
              </div>
            ` : ''}
          ` : `
            <!-- Penyajian Makanan -->
            <div>
              <label class="block text-[13px] font-medium text-mocha mb-2">Penyajian</label>
              <div class="grid grid-cols-2 gap-2.5">
                ${['Hangatkan', 'Suhu Ruang']
                  .map((opt) => {
                    const active = draft.warmOption === opt;
                    return `
                      <button
                        type="button"
                        data-mod-action="set-warm"
                        data-value="${escapeHtml(opt)}"
                        class="h-11 px-4 rounded-lg text-[13.5px] font-medium transition ${
                          active
                            ? 'btn-roast font-semibold'
                            : 'bg-paper/90 border border-latte/80 text-espresso hover:bg-foam'
                        }"
                      >
                        ${escapeHtml(opt)}
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `}

          <!-- Extra Add-ons -->
          ${extras.length > 0 ? `
            <div>
              <label class="block text-[13px] font-medium text-mocha mb-2">Tambahan</label>
              <div class="divide-y divide-latte/65 border border-latte/80 rounded-lg overflow-hidden bg-paper/85">
                ${extras
                  .map((ex) => {
                    const checked = draft.selectedExtraIds.has(ex.id);
                    return `
                      <button
                        type="button"
                        data-mod-action="toggle-extra"
                        data-value="${ex.id}"
                        class="w-full px-4 py-3 text-left flex items-center justify-between transition ${
                          checked ? 'bg-oat/55 font-medium' : 'hover:bg-foam/70'
                        }"
                      >
                        <span class="text-[13.5px] text-espresso flex items-center gap-3">
                          <span class="w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            checked ? 'bg-espresso border-espresso text-foam' : 'border-mocha/50 bg-paper'
                          }">
                            ${checked ? icon('check', 11) : ''}
                          </span>
                          <span>${escapeHtml(ex.name)}</span>
                        </span>
                        <span class="num-tabular text-[13px] text-mocha">+${formatRp(ex.price)}</span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          ` : ''}

          <!-- Catatan Barista -->
          <div>
            <label class="block text-[13px] font-medium text-mocha mb-2">Catatan</label>
            <input
              type="text"
              data-mod-input="note"
              value="${escapeHtml(draft.note)}"
              placeholder="Catatan khusus untuk bar..."
              class="w-full h-10 px-3.5 rounded-lg bg-paper/90 border border-latte/80 text-[13.5px] text-espresso placeholder:text-mocha/55 focus:outline-none focus:border-mocha transition"
            />
            <div class="flex flex-wrap gap-1.5 mt-2">
              ${quickNotes
                .map(
                  (qn) => `
                  <button
                    type="button"
                    data-mod-action="append-note"
                    data-value="${escapeHtml(qn)}"
                    class="px-2.5 py-1 rounded-md bg-sand-gradient hover:bg-oat text-xs text-mocha hover:text-espresso transition"
                  >
                    + ${escapeHtml(qn)}
                  </button>
                `
                )
                .join('')}
            </div>
          </div>

          <!-- Diskon Per Item -->
          <div class="pt-4 border-t border-latte/60">
            <label class="block text-[13px] font-medium text-mocha mb-2">Potongan Item (Opsional)</label>
            <div class="flex items-center gap-2.5">
              <div class="inline-flex rounded-lg bg-segment-track p-0.5">
                <button
                  type="button"
                  data-mod-action="set-disc-type"
                  data-value="percent"
                  class="px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                    draft.discountType === 'percent' ? 'btn-roast' : 'text-mocha'
                  }"
                >%</button>
                <button
                  type="button"
                  data-mod-action="set-disc-type"
                  data-value="nominal"
                  class="px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                    draft.discountType === 'nominal' ? 'btn-roast' : 'text-mocha'
                  }"
                >Rp</button>
              </div>
              <input
                type="number"
                min="0"
                data-mod-input="discount-value"
                value="${draft.discountValue || ''}"
                placeholder="${draft.discountType === 'percent' ? '0 - 100' : 'Nominal Rp'}"
                class="num-tabular flex-1 h-9 px-3 rounded-lg bg-paper/90 border border-latte/80 text-[13.5px] text-espresso focus:outline-none focus:border-mocha"
              />
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="px-6 py-4 bg-sand-gradient border-t border-latte/65 flex items-center gap-3">
          <div class="inline-flex items-center bg-paper border border-latte/80 rounded-lg h-11">
            <button
              type="button"
              data-mod-action="qty-minus"
              class="w-10 h-full hover:bg-foam text-espresso flex items-center justify-center rounded-l-lg transition"
            >
              ${icon('minus', 15)}
            </button>
            <span class="num-tabular w-8 text-center font-semibold text-[14.5px] text-espresso">${draft.qty}</span>
            <button
              type="button"
              data-mod-action="qty-plus"
              class="w-10 h-full hover:bg-foam text-espresso flex items-center justify-center rounded-r-lg transition"
            >
              ${icon('plus', 15)}
            </button>
          </div>

          <button
            type="button"
            data-mod-action="submit-modifier"
            class="flex-1 h-11 px-5 rounded-xl btn-roast font-semibold text-[14px] flex items-center justify-between"
          >
            <span>${isEdit ? 'Simpan' : 'Tambah'}</span>
            <span id="modifier-submit-price" class="num-tabular">${formatRp(lineTotals.lineNet)}</span>
          </button>
        </div>
      </div>
    </div>
  `;
}
