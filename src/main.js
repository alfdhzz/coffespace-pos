import './styles/main.css';
import { store } from './state/store.js';
import { renderPosView } from './views/posView.js';
import {
  createModifierDraft,
  computeDraftPreview,
  renderModifierModal,
} from './views/modifierModal.js';
import {
  createCheckoutDraft,
  validateAndBuildPayment,
  renderCheckoutModal,
} from './views/checkoutModal.js';
import {
  renderReceiptModal,
  buildThermalTicketMarkup,
  triggerThermalPrint,
} from './views/receiptModal.js';
import {
  renderOpenShiftModal,
  renderManageShiftModal,
  renderZReportModal,
  buildZReportMarkup,
  renderHeldOrdersModal,
  renderDiscountModal,
  renderSettingsModal,
} from './views/shiftModals.js';
import {
  renderHistoryView,
  renderVoidModal,
  historyFilterState,
  exportTransactionsToCsv,
} from './views/historyView.js';
import {
  renderCatalogAdminView,
  renderMenuFormModal,
  catalogAdminFilter,
} from './views/catalogAdminView.js';
import {
  formatRp,
  escapeHtml,
  downloadFile,
  toLocalDateKey,
  showToast,
  confirmDialog,
} from './utils/helpers.js';
import { icon } from './utils/icons.js';
import { renderBrandLogo } from './utils/logo.js';

let activeModifierDraft = null;
let activeCheckoutDraft = null;
let pendingCheckoutAfterShift = false;

const appRoot = document.getElementById('app');

/**
 * Render Top Navigation Header (Warm Silk Gradient Topbar)
 */
function renderTopNavbar() {
  const shiftActive = Boolean(store.shift);
  const navItems = [
    { id: 'pos', label: 'Kasir' },
    { id: 'history', label: 'Laporan & Riwayat' },
    { id: 'catalog', label: 'Katalog Menu' },
  ];

  return `
    <header class="h-16 shrink-0 bg-topbar-gradient text-espresso px-5 sm:px-7 lg:px-8 flex items-center justify-between gap-6 sticky top-0 z-40">
      <!-- Left: Bespoke Logo + Wordmark + Tabs -->
      <div class="flex items-center gap-6 min-w-0 h-full">
        <div class="flex items-center gap-3 shrink-0">
          ${renderBrandLogo(36, 'shadow-xs')}
          <div class="leading-none">
            <span class="block font-bold text-[14.5px] tracking-[0.06em] uppercase text-espresso">
              ${escapeHtml(store.settings.storeName || 'COFFEE SPACE')}
            </span>
            <span class="hidden sm:block text-[10.5px] tracking-[0.12em] uppercase text-mocha mt-1">
              Roastery & POS
            </span>
          </div>
        </div>

        <span class="hidden sm:block h-4 w-px bg-latte/80"></span>

        <nav class="flex items-center gap-1 sm:gap-2 h-full">
          ${navItems
            .map((item) => {
              const active = store.activeTab === item.id;
              return `
                <button
                  type="button"
                  data-action="switch-tab"
                  data-tab="${item.id}"
                  class="relative h-full px-3 text-[14px] transition flex items-center ${
                    active
                      ? 'font-semibold text-espresso'
                      : 'font-medium text-mocha hover:text-espresso'
                  }"
                >
                  <span>${item.label}</span>
                  ${active ? '<span class="absolute bottom-0 inset-x-3 h-[2.5px] rounded-t-full" style="background: linear-gradient(90deg, #4A3A34 0%, #A8836C 100%)"></span>' : ''}
                </button>
              `;
            })
            .join('')}
        </nav>
      </div>

      <!-- Right: Shift Drawer Status + Store Settings -->
      <div class="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          data-action="${shiftActive ? 'open-manage-shift' : 'open-shift-modal'}"
          class="h-9 px-3.5 rounded-lg bg-sand-gradient hover:bg-foam text-[13px] font-medium text-espresso flex items-center gap-2 transition"
          title="${shiftActive ? 'Kelola Laci Kasir / Tutup Shift' : 'Buka Shift Kasir'}"
        >
          <span class="w-2 h-2 rounded-full ${shiftActive ? 'bg-success' : 'bg-mocha'}"></span>
          <span class="max-w-[130px] truncate">
            ${shiftActive ? `Shift: ${escapeHtml(store.shift.cashierName)}` : 'Buka Shift'}
          </span>
        </button>

        <button
          type="button"
          data-action="open-settings-modal"
          class="w-9 h-9 rounded-lg bg-sand-gradient hover:bg-foam text-mocha hover:text-espresso flex items-center justify-center transition"
          title="Pengaturan Pajak PB1 & Struk"
          aria-label="Pengaturan Kedai"
        >
          ${icon('settings', 16)}
        </button>
      </div>
    </header>
  `;
}

function renderActiveModal() {
  if (!store.modal) return '';
  switch (store.modal.type) {
    case 'modifier':
      return renderModifierModal(activeModifierDraft, store.modal.editIndex !== null);
    case 'checkout':
      return renderCheckoutModal(activeCheckoutDraft);
    case 'receipt':
      return renderReceiptModal(store.modal);
    case 'shift-open':
      return renderOpenShiftModal();
    case 'shift-manage':
      return renderManageShiftModal();
    case 'z-report':
      return renderZReportModal(store.modal.report);
    case 'held-orders':
      return renderHeldOrdersModal();
    case 'discount':
      return renderDiscountModal();
    case 'settings':
      return renderSettingsModal();
    case 'void-tx':
      return renderVoidModal(store.modal.transaction);
    case 'menu-form':
      return renderMenuFormModal(store.modal.menu);
    default:
      return '';
  }
}

/**
 * Full UI Render Pass while preserving active text input focus if needed
 */
export function renderApp() {
  const activeEl = document.activeElement;
  const activeId = activeEl?.id || null;
  const activeHistFilter = activeEl?.getAttribute?.('data-hist-filter') || null;
  const activeAdminFilter = activeEl?.getAttribute?.('data-admin-filter') || null;
  const selStart = activeEl?.selectionStart ?? null;

  let mainViewHtml = '';
  if (store.activeTab === 'pos') {
    mainViewHtml = renderPosView();
  } else if (store.activeTab === 'history') {
    mainViewHtml = renderHistoryView();
  } else {
    mainViewHtml = renderCatalogAdminView();
  }

  appRoot.innerHTML = `
    ${renderTopNavbar()}
    ${mainViewHtml}
    ${renderActiveModal()}
  `;

  let restoreTarget = null;
  if (activeId) {
    restoreTarget = document.getElementById(activeId);
  } else if (activeHistFilter) {
    restoreTarget = document.querySelector(`[data-hist-filter="${activeHistFilter}"]`);
  } else if (activeAdminFilter) {
    restoreTarget = document.querySelector(`[data-admin-filter="${activeAdminFilter}"]`);
  }

  if (restoreTarget && (restoreTarget.tagName === 'INPUT' || restoreTarget.tagName === 'TEXTAREA')) {
    restoreTarget.focus();
    if (selStart !== null && restoreTarget.type !== 'number' && restoreTarget.type !== 'date') {
      try {
        restoreTarget.setSelectionRange(selStart, selStart);
      } catch {
        // ignore selection range on unsupported input types
      }
    }
  }
}

store.subscribe(() => renderApp());

/**
 * Validate Cart Order Metadata before Hold or Checkout
 */
function validateCartMeta() {
  if (store.cart.items.length === 0) {
    showToast('Pilih minimal satu item menu terlebih dahulu.', 'warning', 'Keranjang Kosong');
    return false;
  }

  if (store.cart.orderType === 'Dine-In') {
    const tb = (store.cart.tableNumber || '').trim();
    if (!tb || tb === 'CUSTOM') {
      showToast('Isi nomor meja terlebih dahulu untuk pesanan Dine-In.', 'warning', 'Nomor Meja Wajib');
      document.querySelector('[data-input="cart-table-custom"]')?.focus();
      return false;
    }
  }

  if (store.cart.orderType === 'Online Delivery') {
    const code = (store.cart.deliveryOrderCode || '').trim();
    if (!code) {
      showToast(
        `Masukkan kode order ${store.cart.deliveryPlatform} agar pesanan mudah dicocokkan driver.`,
        'warning',
        'Kode Order Belum Diisi'
      );
      document.querySelector('[data-input="cart-delivery-code"]')?.focus();
      return false;
    }
  }

  if (store.cart.orderType === 'Takeaway' && !store.cart.customerName.trim()) {
    store.cart.customerName = 'Pelanggan Takeaway';
  }

  return true;
}

/**
 * Open Checkout Modal (with Shift Guard check per PRD 4.1)
 */
async function initiateCheckoutFlow() {
  if (!validateCartMeta()) return;

  if (!store.shift) {
    const openNow = await confirmDialog({
      title: 'Shift Kasir Belum Dibuka',
      message:
        'Buka shift kasir terlebih dahulu agar transaksi dan uang tunai laci tercatat akurat di laporan tutup kasir (Z-Report).',
      detail: 'Pesanan yang sudah ada di nota tidak akan hilang.',
      confirmText: 'Buka Shift Sekarang',
      cancelText: 'Nanti',
      variant: 'warning',
    });

    if (openNow) {
      pendingCheckoutAfterShift = true;
      store.modal = { type: 'shift-open' };
      renderApp();
    }
    return;
  }

  activeCheckoutDraft = createCheckoutDraft();
  store.modal = { type: 'checkout' };
  renderApp();
  setTimeout(() => document.getElementById('checkout-cash-input')?.select(), 40);
}

/**
 * Execute Final Payment Confirmation
 */
function confirmCheckoutPayment() {
  if (!activeCheckoutDraft) return;
  const check = validateAndBuildPayment(activeCheckoutDraft);
  if (!check.valid) {
    showToast(check.reason, 'danger', 'Pembayaran Belum Sesuai');
    return;
  }
  const tx = store.completeTransaction(check.payload);
  activeCheckoutDraft = null;
  store.modal = {
    type: 'receipt',
    transaction: tx,
    ticketMode: 'customer',
    paperSize: store.settings.defaultPaperSize || '80mm',
  };
  renderApp();
  showToast(
    `${tx.invoiceNumber} (${formatRp(tx.grandTotal)}) berhasil diselesaikan.`,
    'success',
    'Transaksi Berhasil'
  );
}

/**
 * Global Click Delegation
 */
document.addEventListener('click', async (e) => {
  // 1. General [data-action]
  const actionBtn = e.target.closest('[data-action]');
  if (actionBtn) {
    const action = actionBtn.dataset.action;

    if (action === 'switch-tab') {
      store.activeTab = actionBtn.dataset.tab;
      store.mobileCartOpen = false;
      renderApp();
      return;
    }

    if (action === 'close-modal') {
      store.modal = null;
      activeModifierDraft = null;
      activeCheckoutDraft = null;
      pendingCheckoutAfterShift = false;
      renderApp();
      return;
    }

    if (action === 'select-category') {
      store.selectedCategory = actionBtn.dataset.category;
      renderApp();
      return;
    }

    if (action === 'clear-search') {
      store.searchQuery = '';
      renderApp();
      document.getElementById('pos-search-input')?.focus();
      return;
    }

    if (action === 'reset-catalog-filter') {
      store.searchQuery = '';
      store.selectedCategory = 'All Menu';
      renderApp();
      return;
    }

    if (action === 'toggle-stock-card') {
      e.stopPropagation();
      const updated = store.toggleMenuAvailability(actionBtn.dataset.menuId);
      if (updated) {
        showToast(
          updated.isAvailable
            ? `"${updated.name}" kini aktif dan siap dipesan kembali.`
            : `"${updated.name}" ditandai Habis (Sold Out) dan dikunci dari pemesanan.`,
          updated.isAvailable ? 'success' : 'warning',
          updated.isAvailable ? 'Stok Aktif' : 'Stok Habis'
        );
      }
      return;
    }

    if (action === 'select-menu-card') {
      const menu = store.menus.find((m) => m.id === actionBtn.dataset.menuId);
      if (!menu) return;
      if (!menu.isAvailable) {
        showToast(
          `Menu "${menu.name}" sedang berstatus Habis. Klik "Aktifkan" pada kartu jika stok sudah tersedia.`,
          'danger',
          'Menu Habis (Sold Out)'
        );
        return;
      }
      activeModifierDraft = createModifierDraft(menu, null);
      store.modal = { type: 'modifier', menu, editIndex: null };
      renderApp();
      return;
    }

    if (action === 'edit-cart-item') {
      const idx = Number(actionBtn.dataset.index);
      const cartItem = store.cart.items[idx];
      if (!cartItem) return;
      const menu = store.menus.find((m) => m.id === cartItem.menuId) || {
        id: cartItem.menuId,
        name: cartItem.name,
        category: cartItem.category,
        basePrice: cartItem.basePrice,
        isDrink: cartItem.isDrink,
        allowHot: true,
        allowIced: true,
        hasMilk: true,
      };
      activeModifierDraft = createModifierDraft(menu, cartItem);
      store.modal = { type: 'modifier', menu, editIndex: idx };
      renderApp();
      return;
    }

    if (action === 'qty-plus') {
      store.updateCartQty(Number(actionBtn.dataset.index), 1);
      return;
    }

    if (action === 'qty-minus') {
      const idx = Number(actionBtn.dataset.index);
      const item = store.cart.items[idx];
      if (item && item.qty === 1) {
        showToast(`"${item.name}" dihapus dari nota.`, 'default', 'Item Dihapus');
      }
      store.updateCartQty(idx, -1);
      return;
    }

    if (action === 'remove-cart-item') {
      const idx = Number(actionBtn.dataset.index);
      const item = store.cart.items[idx];
      store.removeCartItem(idx);
      if (item) {
        showToast(`"${item.name}" dihapus dari nota.`, 'default', 'Item Dihapus');
      }
      return;
    }

    if (action === 'clear-cart') {
      const totals = store.getCartTotals();
      const confirmed = await confirmDialog({
        title: 'Kosongkan Nota Pesanan?',
        message: 'Seluruh item yang sedang dipilih pada nota aktif akan dihapus.',
        detail: `${totals.totalQty} item · Total ${formatRp(totals.grandTotal)}`,
        confirmText: 'Kosongkan Nota',
        cancelText: 'Batal',
        variant: 'danger',
      });
      if (confirmed) {
        store.clearCart();
        showToast('Seluruh item pada nota aktif telah dikosongkan.', 'default', 'Nota Direset');
      }
      return;
    }

    if (action === 'set-order-type') {
      store.cart.orderType = actionBtn.dataset.orderType;
      if (store.cart.orderType === 'Dine-In' && !store.cart.tableNumber) {
        store.cart.tableNumber = 'M-01';
      }
      renderApp();
      return;
    }

    if (action === 'open-mobile-cart') {
      store.mobileCartOpen = true;
      renderApp();
      return;
    }

    if (action === 'close-mobile-cart') {
      store.mobileCartOpen = false;
      renderApp();
      return;
    }

    if (action === 'hold-current-order') {
      if (!validateCartMeta()) return;
      const held = store.holdCurrentOrder();
      if (held) {
        store.mobileCartOpen = false;
        const target = held.cart.orderType === 'Dine-In'
          ? `Meja ${held.cart.tableNumber}`
          : held.cart.customerName || held.cart.orderType;
        showToast(
          `Pesanan ${target} (${formatRp(held.previewTotal)}) disimpan ke daftar Open Bill.`,
          'success',
          'Open Bill Tersimpan'
        );
      }
      return;
    }

    if (action === 'open-held-orders') {
      store.modal = { type: 'held-orders' };
      renderApp();
      return;
    }

    if (action === 'recall-held-order') {
      const hadExistingCart = store.cart.items.length > 0;
      if (hadExistingCart) {
        store.holdCurrentOrder('Disimpan otomatis saat membuka Open Bill lain');
      }
      const ok = store.recallHeldOrder(actionBtn.dataset.id);
      store.modal = null;
      renderApp();
      if (ok) {
        showToast(
          hadExistingCart
            ? 'Open Bill dibuka. Pesanan sebelumnya otomatis diamankan ke daftar Open Bill.'
            : 'Open Bill berhasil dimuat kembali ke nota aktif.',
          'success',
          'Open Bill Dimuat'
        );
      }
      return;
    }

    if (action === 'delete-held-order') {
      const targetHeld = store.heldOrders.find((h) => h.id === actionBtn.dataset.id);
      if (!targetHeld) return;
      const label = targetHeld.cart.orderType === 'Dine-In'
        ? `Meja ${targetHeld.cart.tableNumber}`
        : targetHeld.cart.customerName || targetHeld.cart.orderType;

      const confirmed = await confirmDialog({
        title: 'Hapus Open Bill?',
        message: 'Pesanan sementara yang belum dibayar ini akan dihapus permanen dari daftar tunggu.',
        detail: `${label} · ${targetHeld.previewQty} item (${formatRp(targetHeld.previewTotal)})`,
        confirmText: 'Hapus Open Bill',
        cancelText: 'Batal',
        variant: 'danger',
      });

      if (confirmed) {
        store.deleteHeldOrder(targetHeld.id);
        showToast(`Open Bill ${label} telah dihapus.`, 'warning', 'Open Bill Dihapus');
      }
      return;
    }

    if (action === 'open-discount-modal') {
      store.modal = { type: 'discount' };
      renderApp();
      return;
    }

    if (action === 'clear-order-discount') {
      store.cart.discountValue = 0;
      store.cart.discountLabel = '';
      store.modal = null;
      renderApp();
      showToast('Potongan diskon transaksi telah dihapus.', 'default', 'Diskon Dihapus');
      return;
    }

    if (action === 'open-checkout') {
      await initiateCheckoutFlow();
      return;
    }

    if (action === 'open-shift-modal') {
      pendingCheckoutAfterShift = false;
      store.modal = { type: 'shift-open' };
      renderApp();
      return;
    }

    if (action === 'open-manage-shift') {
      store.modal = { type: 'shift-manage' };
      renderApp();
      return;
    }

    if (action === 'print-z-report') {
      if (store.modal?.type === 'z-report' && store.modal.report) {
        const html = buildZReportMarkup(store.modal.report);
        triggerThermalPrint(html, store.settings.defaultPaperSize || '80mm');
        showToast('Membuka jendela cetak Z-Report.', 'default', 'Cetak Z-Report');
      }
      return;
    }

    if (action === 'view-archived-zreport') {
      const report = store.shiftHistory[Number(actionBtn.dataset.index)];
      if (report) {
        store.modal = { type: 'z-report', report };
        renderApp();
      }
      return;
    }

    if (action === 'open-settings-modal') {
      store.modal = { type: 'settings' };
      renderApp();
      return;
    }

    if (action === 'export-csv') {
      exportTransactionsToCsv();
      return;
    }

    if (action === 'reprint-tx') {
      const tx = store.transactions.find((t) => t.id === actionBtn.dataset.txId);
      if (tx) {
        store.modal = {
          type: 'receipt',
          transaction: tx,
          ticketMode: actionBtn.dataset.mode || 'customer',
          paperSize: store.settings.defaultPaperSize || '80mm',
        };
        renderApp();
      }
      return;
    }

    if (action === 'open-void-modal') {
      const tx = store.transactions.find((t) => t.id === actionBtn.dataset.txId);
      if (tx) {
        store.modal = { type: 'void-tx', transaction: tx };
        renderApp();
      }
      return;
    }

    if (action === 'open-add-menu') {
      store.modal = { type: 'menu-form', menu: null };
      renderApp();
      return;
    }

    if (action === 'open-edit-menu') {
      const menu = store.menus.find((m) => m.id === actionBtn.dataset.menuId);
      if (menu) {
        store.modal = { type: 'menu-form', menu };
        renderApp();
      }
      return;
    }

    if (action === 'delete-menu') {
      const menu = store.menus.find((m) => m.id === actionBtn.dataset.menuId);
      if (!menu) return;
      const confirmed = await confirmDialog({
        title: 'Hapus Menu dari Katalog?',
        message: 'Menu yang dihapus tidak akan tampil lagi di layar kasir POS.',
        detail: `${menu.name} (${menu.category}) · ${formatRp(menu.basePrice)}`,
        confirmText: 'Hapus Menu',
        cancelText: 'Batal',
        variant: 'danger',
      });
      if (confirmed) {
        store.deleteMenu(menu.id);
        showToast(`Menu "${menu.name}" berhasil dihapus dari katalog.`, 'warning', 'Menu Dihapus');
      }
      return;
    }

    if (action === 'delete-extra-addon') {
      const extraId = actionBtn.dataset.extraId;
      const ex = (store.addons.extras || []).find((item) => item.id === extraId);
      if (!ex) return;
      const confirmed = await confirmDialog({
        title: 'Hapus Opsi Tambahan?',
        message: 'Opsi extra ini akan dihapus dari pilihan kustomisasi minuman dan makanan.',
        detail: `${ex.name} (+${formatRp(ex.price)})`,
        confirmText: 'Hapus Extra',
        cancelText: 'Batal',
        variant: 'danger',
      });
      if (confirmed) {
        store.deleteExtraAddon(extraId);
        showToast(`Opsi extra "${ex.name}" telah dihapus.`, 'default', 'Extra Dihapus');
      }
      return;
    }

    if (action === 'export-backup-json') {
      const json = store.exportBackupJson();
      downloadFile(`CoffeeSpace-POS-Backup-${toLocalDateKey()}.json`, json, 'application/json');
      showToast('Cadangan seluruh menu, transaksi, dan pengaturan berhasil diunduh.', 'success', 'Backup JSON Selesai');
      return;
    }

    if (action === 'reset-factory-data') {
      const confirmed = await confirmDialog({
        title: 'Reset Seluruh Data ke Standar Awal?',
        message:
          'Seluruh riwayat transaksi, sesi shift, Open Bill, dan perubahan menu akan dihapus dan dikembalikan ke data bawaan.',
        detail: `${store.transactions.length} riwayat transaksi & ${store.heldOrders.length} Open Bill akan terhapus permanen.`,
        confirmText: 'Ya, Reset Data',
        cancelText: 'Batal',
        variant: 'danger',
      });
      if (confirmed) {
        store.resetToFactoryDefaults();
        showToast('Seluruh katalog dan pengaturan dikembalikan ke standar awal.', 'success', 'Reset Berhasil');
      }
      return;
    }
  }

  // 2. Modifier Modal Actions [data-mod-action]
  const modBtn = e.target.closest('[data-mod-action]');
  if (modBtn && activeModifierDraft) {
    const act = modBtn.dataset.modAction;
    const val = modBtn.dataset.value;

    if (act === 'set-temp') activeModifierDraft.temp = val;
    else if (act === 'set-size') activeModifierDraft.sizeId = val;
    else if (act === 'set-milk') activeModifierDraft.milkId = val;
    else if (act === 'set-sugar') activeModifierDraft.sugar = val;
    else if (act === 'set-ice') activeModifierDraft.ice = val;
    else if (act === 'set-warm') activeModifierDraft.warmOption = val;
    else if (act === 'set-disc-type') activeModifierDraft.discountType = val;
    else if (act === 'toggle-extra') {
      if (activeModifierDraft.selectedExtraIds.has(val)) {
        activeModifierDraft.selectedExtraIds.delete(val);
      } else {
        activeModifierDraft.selectedExtraIds.add(val);
      }
    } else if (act === 'append-note') {
      activeModifierDraft.note = activeModifierDraft.note
        ? `${activeModifierDraft.note}, ${val}`
        : val;
    } else if (act === 'qty-plus') {
      activeModifierDraft.qty += 1;
    } else if (act === 'qty-minus') {
      activeModifierDraft.qty = Math.max(1, activeModifierDraft.qty - 1);
    } else if (act === 'submit-modifier') {
      if (activeModifierDraft.discountType === 'percent' && activeModifierDraft.discountValue > 100) {
        showToast('Potongan diskon persen pada item maksimal 100%.', 'warning', 'Diskon Tidak Valid');
        return;
      }
      const { cartItemCandidate } = computeDraftPreview(activeModifierDraft);
      const editIdx = store.modal?.editIndex ?? null;
      const isEditing = editIdx !== null;
      store.addOrUpdateCartItem(cartItemCandidate, editIdx);
      store.modal = null;
      activeModifierDraft = null;
      renderApp();
      showToast(
        isEditing
          ? `Detail "${cartItemCandidate.name}" diperbarui.`
          : `${cartItemCandidate.qty}x ${cartItemCandidate.name} ditambahkan ke nota.`,
        'success',
        isEditing ? 'Item Diperbarui' : 'Masuk Nota'
      );
      return;
    }
    renderApp();
    return;
  }

  // 3. Checkout Payment Actions [data-pay-action]
  const payBtn = e.target.closest('[data-pay-action]');
  if (payBtn && activeCheckoutDraft) {
    const act = payBtn.dataset.payAction;
    const val = payBtn.dataset.value;

    if (act === 'set-method') {
      activeCheckoutDraft.method = val;
      renderApp();
    } else if (act === 'quick-cash') {
      activeCheckoutDraft.cashReceived = Number(val) || 0;
      renderApp();
    } else if (act === 'set-card-type') {
      activeCheckoutDraft.cardType = val;
      renderApp();
    } else if (act === 'set-ewallet-type') {
      activeCheckoutDraft.ewalletType = val;
      renderApp();
    } else if (act === 'confirm-payment') {
      confirmCheckoutPayment();
    }
    return;
  }

  // 4. Receipt Modal Actions [data-receipt-action]
  const recBtn = e.target.closest('[data-receipt-action]');
  if (recBtn && store.modal?.type === 'receipt') {
    const act = recBtn.dataset.receiptAction;
    const val = recBtn.dataset.value;

    if (act === 'set-ticket-mode') {
      store.modal.ticketMode = val;
      renderApp();
    } else if (act === 'set-paper-size') {
      store.modal.paperSize = val;
      renderApp();
    } else if (act === 'print-current') {
      const html = buildThermalTicketMarkup(store.modal.transaction, store.modal.ticketMode);
      triggerThermalPrint(html, store.modal.paperSize);
      showToast(
        `Menyiapkan cetak ${store.modal.ticketMode === 'kitchen' ? 'Tiket Barista' : 'Struk Pelanggan'} (${store.modal.paperSize}).`,
        'default',
        'Cetak Thermal'
      );
    } else if (act === 'print-kitchen') {
      const html = buildThermalTicketMarkup(store.modal.transaction, 'kitchen');
      triggerThermalPrint(html, store.modal.paperSize);
      showToast(`Menyiapkan cetak Tiket Barista (${store.modal.paperSize}).`, 'default', 'Cetak Tiket Bar');
    }
    return;
  }

  // 5. Preset Quick Helpers (Starting Cash, Discount Preset, Void Quick Reason)
  const shiftPreset = e.target.closest('[data-shift-preset]');
  if (shiftPreset) {
    const input = document.getElementById('starting-cash-input');
    if (input) input.value = shiftPreset.dataset.shiftPreset;
    return;
  }

  const discPreset = e.target.closest('[data-disc-preset-val]');
  if (discPreset) {
    const typeEl = document.getElementById('disc-modal-type');
    const valEl = document.getElementById('disc-modal-val');
    const lblEl = document.getElementById('disc-modal-label');
    if (typeEl) typeEl.value = discPreset.dataset.discPresetType;
    if (valEl) valEl.value = discPreset.dataset.discPresetVal;
    if (lblEl) lblEl.value = discPreset.dataset.discPresetLabel;
    return;
  }

  const voidReasonChip = e.target.closest('[data-void-reason]');
  if (voidReasonChip) {
    const ta = document.getElementById('void-reason-input');
    if (ta) ta.value = voidReasonChip.dataset.voidReason;
  }
});

/**
 * Global Input & Change Delegation
 */
document.addEventListener('input', (e) => {
  const target = e.target;

  if (target.id === 'pos-search-input') {
    store.searchQuery = target.value;
    renderApp();
    return;
  }

  const cartInput = target.dataset.input;
  if (cartInput === 'cart-customer') {
    store.cart.customerName = target.value;
    return;
  }
  if (cartInput === 'cart-table-custom') {
    store.cart.tableNumber = target.value;
    return;
  }
  if (cartInput === 'cart-delivery-code') {
    store.cart.deliveryOrderCode = target.value;
    return;
  }

  const modInput = target.dataset.modInput;
  if (modInput && activeModifierDraft) {
    if (modInput === 'note') {
      activeModifierDraft.note = target.value;
    } else if (modInput === 'discount-value') {
      activeModifierDraft.discountValue = Number(target.value) || 0;
      const { lineTotals } = computeDraftPreview(activeModifierDraft);
      const priceEl = document.getElementById('modifier-submit-price');
      if (priceEl) priceEl.textContent = formatRp(lineTotals.lineNet);
    }
    return;
  }

  const payInput = target.dataset.payInput;
  if (payInput && activeCheckoutDraft) {
    if (payInput === 'cash-received') {
      activeCheckoutDraft.cashReceived = Number(target.value) || 0;
      const grandTotal = store.getCartTotals().grandTotal;
      const diff = Math.round(activeCheckoutDraft.cashReceived) - grandTotal;
      const box = document.getElementById('checkout-change-box');
      if (box) {
        box.className = `px-4 py-3.5 rounded-lg border flex items-center justify-between gap-4 ${
          diff >= 0
            ? 'bg-success-bg border-success/25 text-success'
            : 'bg-danger-bg border-danger/25 text-danger'
        }`;
        box.innerHTML = `
          <span class="text-[13.5px] font-medium">${diff >= 0 ? 'Kembalian' : 'Nominal Kurang'}</span>
          <span class="num-tabular text-lg font-bold shrink-0">${formatRp(Math.abs(diff))}</span>
        `;
      }
    } else if (payInput === 'ref-code') {
      activeCheckoutDraft.referenceCode = target.value;
    } else if (payInput === 'split1-amount') {
      activeCheckoutDraft.split1Amount = Number(target.value) || 0;
      if (activeCheckoutDraft.split1Method === 'Cash') {
        activeCheckoutDraft.split1CashTendered = activeCheckoutDraft.split1Amount;
      }
      const rem = Math.max(0, store.getCartTotals().grandTotal - Math.round(activeCheckoutDraft.split1Amount));
      const remEl = document.getElementById('split2-remaining-label');
      if (remEl) remEl.textContent = formatRp(rem);
    } else if (payInput === 'split1-tendered') {
      activeCheckoutDraft.split1CashTendered = Number(target.value) || 0;
    } else if (payInput === 'split-ref') {
      activeCheckoutDraft.splitRefCode = target.value;
    }

    const v = validateAndBuildPayment(activeCheckoutDraft);
    const btn = document.getElementById('checkout-confirm-btn');
    const hint = document.getElementById('checkout-validation-hint');
    if (btn) btn.disabled = !v.valid;
    if (hint) {
      hint.textContent = v.valid
        ? 'Tekan Enter untuk konfirmasi pembayaran.'
        : v.reason;
      hint.className = `text-xs ${v.valid ? 'text-mocha' : 'text-danger font-medium'}`;
    }
    return;
  }

  if (target.id === 'actual-cash-input' && store.shift) {
    const summary = store.getShiftSummary();
    const actual = Math.round(Number(target.value) || 0);
    const diff = actual - summary.expectedCash;
    const prevEl = document.getElementById('shift-discrepancy-preview');
    if (prevEl) {
      if (diff === 0) {
        prevEl.textContent = 'Selisih Kas: Rp 0 (Sesuai Sistem)';
        prevEl.className = 'num-tabular text-[13px] font-medium text-success';
      } else if (diff > 0) {
        prevEl.textContent = `Selisih Lebih: +${formatRp(diff)}`;
        prevEl.className = 'num-tabular text-[13px] font-semibold text-warning';
      } else {
        prevEl.textContent = `Selisih Kurang: ${formatRp(diff)}`;
        prevEl.className = 'num-tabular text-[13px] font-semibold text-danger';
      }
    }
    return;
  }

  if (target.dataset.histFilter === 'query') {
    historyFilterState.invoiceQuery = target.value;
    renderApp();
    return;
  }

  if (target.dataset.adminFilter === 'query') {
    catalogAdminFilter.query = target.value;
    renderApp();
  }
});

document.addEventListener('change', (e) => {
  const target = e.target;

  if (target.dataset.input === 'cart-table') {
    store.cart.tableNumber = target.value;
    renderApp();
    return;
  }

  if (target.dataset.input === 'cart-platform') {
    store.cart.deliveryPlatform = target.value;
    renderApp();
    return;
  }

  if (target.dataset.payInput === 'split1-method' && activeCheckoutDraft) {
    activeCheckoutDraft.split1Method = target.value;
    renderApp();
    return;
  }

  if (target.dataset.payInput === 'split2-method' && activeCheckoutDraft) {
    activeCheckoutDraft.split2Method = target.value;
    renderApp();
    return;
  }

  const hf = target.dataset.histFilter;
  if (hf && hf !== 'query') {
    if (hf === 'date-mode') historyFilterState.dateMode = target.value;
    else if (hf === 'custom-date') historyFilterState.customDate = target.value;
    else if (hf === 'payment-method') historyFilterState.paymentMethod = target.value;
    else if (hf === 'status') historyFilterState.status = target.value;
    renderApp();
    return;
  }

  if (target.dataset.adminFilter === 'category') {
    catalogAdminFilter.category = target.value;
    renderApp();
    return;
  }

  // Restore Backup JSON File Input with Custom Confirmation & Safe Reset
  if (target.id === 'import-backup-input' && target.files?.[0]) {
    const file = target.files[0];
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const rawText = String(reader.result);
        const previewParsed = JSON.parse(rawText);
        const payload = previewParsed.data || previewParsed;
        const menuCount = Array.isArray(payload.coffeespace_menus)
          ? payload.coffeespace_menus.length
          : null;

        if (menuCount === null) {
          throw new Error('Struktur file JSON tidak sesuai dengan format backup Coffee Space POS.');
        }

        const confirmed = await confirmDialog({
          title: 'Pulihkan Data dari File Backup?',
          message:
            'Data menu, riwayat transaksi, dan pengaturan saat ini akan digantikan oleh isi file backup.',
          detail: `File: ${file.name} · Berisi ${menuCount} item menu`,
          confirmText: 'Pulihkan Sekarang',
          cancelText: 'Batal',
          variant: 'warning',
        });

        if (confirmed) {
          store.importBackupJson(rawText);
          showToast('Data katalog, riwayat, dan pengaturan berhasil dipulihkan.', 'success', 'Restore Berhasil');
        }
      } catch (err) {
        showToast(err.message || 'File JSON rusak atau tidak dapat dibaca.', 'danger', 'Gagal Restore JSON');
      } finally {
        target.value = '';
      }
    };
    reader.readAsText(file);
  }
});

/**
 * Form Submissions Delegation
 */
document.addEventListener('submit', async (e) => {
  const form = e.target;

  if (form.id === 'open-shift-form') {
    e.preventDefault();
    const fd = new FormData(form);
    const name = String(fd.get('cashierName') || '').trim();
    if (!name) {
      showToast('Masukkan nama kasir atau barista yang bertugas.', 'warning', 'Nama Kasir Wajib');
      return;
    }
    store.openShift({
      cashierName: name,
      startingCash: Number(fd.get('startingCash') || 0),
      shiftNote: String(fd.get('shiftNote') || ''),
    });

    if (pendingCheckoutAfterShift && store.cart.items.length > 0) {
      pendingCheckoutAfterShift = false;
      activeCheckoutDraft = createCheckoutDraft();
      store.modal = { type: 'checkout' };
      renderApp();
      showToast(
        `Shift dibuka oleh ${store.shift.cashierName}. Silakan lanjutkan pembayaran.`,
        'success',
        'Shift Kasir Aktif'
      );
      setTimeout(() => document.getElementById('checkout-cash-input')?.select(), 40);
      return;
    }

    pendingCheckoutAfterShift = false;
    store.modal = null;
    renderApp();
    showToast(
      `Shift dibuka oleh ${store.shift.cashierName} dengan modal awal ${formatRp(store.shift.startingCash)}.`,
      'success',
      'Shift Kasir Aktif'
    );
    return;
  }

  if (form.id === 'petty-cash-form') {
    e.preventDefault();
    const fd = new FormData(form);
    const type = String(fd.get('type'));
    const amount = Math.round(Number(fd.get('amount') || 0));
    const reason = String(fd.get('reason') || '').trim();

    if (amount <= 0) {
      showToast('Masukkan nominal kas lebih besar dari Rp 0.', 'warning', 'Nominal Tidak Valid');
      return;
    }

    const summary = store.getShiftSummary();
    if (type === 'out' && summary && amount > summary.expectedCash) {
      const proceed = await confirmDialog({
        title: 'Kas Keluar Melebihi Saldo Tunai Laci',
        message:
          'Nominal pengeluaran ini lebih besar dari uang tunai sistem yang tercatat di laci saat ini.',
        detail: `Saldo laci saat ini: ${formatRp(summary.expectedCash)} · Kas keluar: ${formatRp(amount)}`,
        confirmText: 'Tetap Catat',
        cancelText: 'Periksa Lagi',
        variant: 'warning',
      });
      if (!proceed) return;
    }

    store.addPettyCash({ type, amount, reason });
    showToast(
      `${type === 'in' ? 'Kas masuk' : 'Kas keluar'} sebesar ${formatRp(amount)} berhasil dicatat.`,
      'success',
      'Mutasi Laci Tercatat'
    );
    return;
  }

  if (form.id === 'close-shift-form') {
    e.preventDefault();
    const fd = new FormData(form);
    const actualCash = Math.round(Number(fd.get('actualCash') || 0));
    const closingNote = String(fd.get('closingNote') || '');
    const summary = store.getShiftSummary();
    if (!summary) return;

    const diff = actualCash - summary.expectedCash;
    const heldCount = store.heldOrders.length;

    const warnings = [];
    if (heldCount > 0) {
      warnings.push(`${heldCount} Open Bill masih belum dibayar`);
    }
    if (diff !== 0) {
      warnings.push(
        diff > 0
          ? `Selisih kas LEBIH +${formatRp(diff)}`
          : `Selisih kas KURANG ${formatRp(diff)}`
      );
    }

    const confirmed = await confirmDialog({
      title: warnings.length > 0 ? 'Periksa Peringatan Sebelum Tutup Shift' : 'Tutup Shift Kasir Sekarang?',
      message:
        warnings.length > 0
          ? 'Sistem menemukan catatan yang perlu Anda pastikan sebelum mengakhiri sesi kasir ini:'
          : `Sesi kasir atas nama ${summary.cashierName} akan ditutup dan laporan Z-Report akan diterbitkan.`,
      detail:
        warnings.length > 0
          ? warnings.join(' · ')
          : `Uang fisik ${formatRp(actualCash)} sesuai dengan perhitungan sistem.`,
      confirmText: 'Tutup Shift & Buat Z-Report',
      cancelText: 'Kembali',
      variant: warnings.length > 0 ? 'warning' : 'roast',
    });

    if (!confirmed) return;

    const report = store.closeShift({ actualCash, closingNote });
    if (report) {
      store.modal = { type: 'z-report', report };
      renderApp();
      showToast('Sesi shift ditutup. Laporan Z-Report siap dicetak.', 'success', 'Shift Ditutup');
    }
    return;
  }

  if (form.id === 'order-discount-form') {
    e.preventDefault();
    const fd = new FormData(form);
    const discType = String(fd.get('discountType') || 'percent');
    const rawVal = Math.max(0, Number(fd.get('discountValue') || 0));
    const subtotal = store.getCartTotals().subtotalAfterItemDisc;

    if (discType === 'percent' && rawVal > 100) {
      showToast('Persentase diskon maksimal adalah 100%.', 'warning', 'Melebihi Batas Diskon');
      return;
    }
    if (discType === 'nominal' && rawVal > subtotal) {
      showToast(
        `Nominal diskon disesuaikan ke batas subtotal pesanan (${formatRp(subtotal)}).`,
        'warning',
        'Diskon Disesuaikan'
      );
    }

    store.cart.discountType = discType;
    store.cart.discountValue = discType === 'nominal' ? Math.min(subtotal, rawVal) : rawVal;
    store.cart.discountLabel = String(fd.get('discountLabel') || '').trim();
    store.modal = null;
    renderApp();
    showToast('Potongan diskon transaksi berhasil diterapkan.', 'success', 'Diskon Aktif');
    return;
  }

  if (form.id === 'store-settings-form') {
    e.preventDefault();
    const fd = new FormData(form);
    store.settings = {
      ...store.settings,
      storeName: String(fd.get('storeName') || 'COFFEE SPACE').trim(),
      storePhone: String(fd.get('storePhone') || '').trim(),
      storeAddress: String(fd.get('storeAddress') || '').trim(),
      taxEnabled: fd.get('taxEnabled') === 'on',
      taxRate: Math.min(100, Math.max(0, Number(fd.get('taxRate') || 0))),
      serviceEnabled: fd.get('serviceEnabled') === 'on',
      serviceRate: Math.min(100, Math.max(0, Number(fd.get('serviceRate') || 0))),
      wifiSsid: String(fd.get('wifiSsid') || '').trim(),
      wifiPass: String(fd.get('wifiPass') || '').trim(),
      defaultPaperSize: String(fd.get('defaultPaperSize') || '80mm'),
    };
    store.saveSettings();
    store.modal = null;
    renderApp();
    showToast('Identitas kedai, pajak PB1, dan info WiFi struk diperbarui.', 'success', 'Pengaturan Disimpan');
    return;
  }

  if (form.id === 'void-tx-form') {
    e.preventDefault();
    const fd = new FormData(form);
    const reason = String(fd.get('reason') || '').trim();
    if (!reason) {
      showToast('Tuliskan alasan pembatalan transaksi untuk keperluan audit.', 'danger', 'Alasan Void Wajib');
      return;
    }
    const tx = store.transactions.find((t) => t.id === form.dataset.txId);
    const ok = store.voidTransaction(form.dataset.txId, reason);
    store.modal = null;
    renderApp();
    if (ok) {
      showToast(
        `Struk ${tx?.invoiceNumber || ''} dibatalkan & saldo rekapitulasi telah disesuaikan.`,
        'warning',
        'Transaksi Dibatalkan (Void)'
      );
    }
    return;
  }

  if (form.id === 'menu-crud-form') {
    e.preventDefault();
    const fd = new FormData(form);
    const name = String(fd.get('name') || '').trim();
    const isDrink = fd.get('isDrink') === 'on';
    const allowHot = fd.get('allowHot') === 'on';
    const allowIced = fd.get('allowIced') === 'on';
    const isAvailable = fd.get('isAvailable') === 'on';

    if (!name) {
      showToast('Nama menu tidak boleh kosong.', 'warning', 'Data Belum Lengkap');
      return;
    }

    if (isDrink && !allowHot && !allowIced) {
      showToast(
        'Produk minuman wajib mengaktifkan minimal satu opsi suhu (Hot atau Iced).',
        'warning',
        'Opsi Suhu Belum Dipilih'
      );
      return;
    }

    const aliasesRaw = String(fd.get('aliases') || '');
    const aliases = aliasesRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const existingMenu = form.dataset.menuId
      ? store.menus.find((m) => m.id === form.dataset.menuId)
      : null;

    let defaultTemp = existingMenu?.defaultTemp || 'Iced';
    if (isDrink) {
      if (allowIced && !allowHot) defaultTemp = 'Iced';
      else if (allowHot && !allowIced) defaultTemp = 'Hot';
    }

    const saved = store.upsertMenu({
      id: form.dataset.menuId || undefined,
      name,
      sku: String(fd.get('sku') || '').trim(),
      category: String(fd.get('category') || 'Signature Coffee'),
      basePrice: Math.max(0, Number(fd.get('basePrice') || 0)),
      isDrink,
      defaultTemp,
      allowHot,
      allowIced,
      hasMilk: fd.get('hasMilk') === 'on',
      isAvailable,
      aliases,
      description: String(fd.get('description') || '').trim(),
    });
    store.modal = null;
    renderApp();
    showToast(
      `Menu "${saved.name}" berhasil ${existingMenu ? 'diperbarui' : 'ditambahkan ke katalog'}.`,
      'success',
      existingMenu ? 'Menu Diperbarui' : 'Menu Ditambahkan'
    );
    return;
  }

  if (form.id === 'addons-pricing-form') {
    e.preventDefault();
    const inputs = form.querySelectorAll('[data-addon-group]');
    inputs.forEach((inp) => {
      const grp = inp.dataset.addonGroup;
      const idx = Number(inp.dataset.addonIndex);
      if (store.addons[grp]?.[idx]) {
        store.addons[grp][idx].price = Math.max(0, Number(inp.value) || 0);
      }
    });
    store.saveAddons();
    showToast('Daftar harga ukuran gelas, susu, dan tambahan telah disimpan.', 'success', 'Harga Varian Tersimpan');
    return;
  }

  if (form.id === 'add-extra-item-form') {
    e.preventDefault();
    const fd = new FormData(form);
    const name = String(fd.get('extraName') || '').trim();
    const price = Math.max(0, Number(fd.get('extraPrice') || 0));
    if (name) {
      const exists = (store.addons.extras || []).some(
        (ex) => ex.name.toLowerCase() === name.toLowerCase()
      );
      if (exists) {
        showToast(`Opsi extra "${name}" sudah ada di dalam daftar.`, 'warning', 'Nama Duplikat');
        return;
      }
      store.addons.extras.push({
        id: `ex-${Date.now()}`,
        name,
        price,
        isAvailable: true,
      });
      store.saveAddons();
      showToast(`Opsi extra "${name}" (+${formatRp(price)}) berhasil ditambahkan.`, 'success', 'Extra Baru');
    }
  }
});

/**
 * Desktop Keyboard Shortcuts per PRD Section 5:
 * - F2: Focus search bar
 * - Esc: Close active modal / mobile cart drawer
 * - Enter: Confirm payment when Checkout modal is open
 */
document.addEventListener('keydown', (e) => {
  // Let custom confirmDialog handle its own keyboard events when open
  if (document.getElementById('dialog-root')?.children.length > 0) return;

  if (e.key === 'F2') {
    e.preventDefault();
    if (store.activeTab !== 'pos') {
      store.activeTab = 'pos';
      renderApp();
    }
    const searchEl = document.getElementById('pos-search-input');
    if (searchEl) {
      searchEl.focus();
      searchEl.select();
    }
    return;
  }

  if (e.key === 'Escape') {
    if (store.modal) {
      e.preventDefault();
      store.modal = null;
      activeModifierDraft = null;
      activeCheckoutDraft = null;
      pendingCheckoutAfterShift = false;
      renderApp();
    } else if (store.mobileCartOpen) {
      e.preventDefault();
      store.mobileCartOpen = false;
      renderApp();
    }
    return;
  }

  if (e.key === 'Enter' && store.modal?.type === 'checkout') {
    if (e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      confirmCheckoutPayment();
    }
  }
});

// Initial Mount & Smooth Splash Screen Dismissal
renderApp();

const splashEl = document.getElementById('splash-screen');
if (splashEl) {
  const splashTitleEl = splashEl.querySelector('.splash-title');
  if (splashTitleEl && store.settings?.storeName) {
    splashTitleEl.textContent = store.settings.storeName;
  }

  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const splashDuration = prefersReduced ? 250 : 1750;

  setTimeout(() => {
    splashEl.classList.add('splash-exit');
    setTimeout(() => {
      splashEl.remove();
    }, 500);
  }, splashDuration);
}
