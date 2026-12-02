import {
  DEFAULT_MENUS,
  DEFAULT_ADDONS,
  DEFAULT_SETTINGS,
} from '../data/seed.js';
import { generateInvoiceNumber } from '../utils/helpers.js';

/**
 * Official LocalStorage Keys per PRD Section 6
 */
export const STORAGE_KEYS = {
  MENUS: 'coffeespace_menus',
  ADDONS: 'coffeespace_addons',
  TRANSACTIONS: 'coffeespace_transactions',
  HELD_ORDERS: 'coffeespace_held_orders',
  SHIFT: 'coffeespace_shift',
  SHIFT_HISTORY: 'coffeespace_shift_history',
  SETTINGS: 'coffeespace_settings',
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return structuredClone(fallback);
    return JSON.parse(raw);
  } catch {
    return structuredClone(fallback);
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed saving to LocalStorage:', key, err);
  }
}

/**
 * Ensure LocalStorage is seeded with production-ready defaults on first visit
 */
function initializePersistentData() {
  if (!localStorage.getItem(STORAGE_KEYS.MENUS)) {
    writeStorage(STORAGE_KEYS.MENUS, DEFAULT_MENUS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.ADDONS)) {
    writeStorage(STORAGE_KEYS.ADDONS, DEFAULT_ADDONS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)) {
    writeStorage(STORAGE_KEYS.TRANSACTIONS, []);
  }
  if (!localStorage.getItem(STORAGE_KEYS.HELD_ORDERS)) {
    writeStorage(STORAGE_KEYS.HELD_ORDERS, []);
  }
  if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
    writeStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.SHIFT_HISTORY)) {
    writeStorage(STORAGE_KEYS.SHIFT_HISTORY, []);
  }
}

initializePersistentData();

/**
 * Create empty active order draft
 */
export function createEmptyCart() {
  return {
    orderType: 'Dine-In', // 'Dine-In' | 'Takeaway' | 'Online Delivery'
    tableNumber: 'M-01',
    customerName: '',
    deliveryPlatform: 'GoFood', // 'GoFood' | 'GrabFood' | 'ShopeeFood'
    deliveryOrderCode: '',
    items: [],
    discountType: 'percent', // 'percent' | 'nominal'
    discountValue: 0,
    discountLabel: '',
  };
}

export const store = {
  // Persistent Entities
  menus: readStorage(STORAGE_KEYS.MENUS, DEFAULT_MENUS),
  addons: readStorage(STORAGE_KEYS.ADDONS, DEFAULT_ADDONS),
  transactions: readStorage(STORAGE_KEYS.TRANSACTIONS, []),
  heldOrders: readStorage(STORAGE_KEYS.HELD_ORDERS, []),
  shift: readStorage(STORAGE_KEYS.SHIFT, null), // null when shift is closed
  shiftHistory: readStorage(STORAGE_KEYS.SHIFT_HISTORY, []),
  settings: readStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS),

  // Session UI State
  activeTab: 'pos', // 'pos' | 'history' | 'catalog'
  selectedCategory: 'All Menu',
  searchQuery: '',
  cart: createEmptyCart(),
  mobileCartOpen: false,

  // Active Modals
  modal: null,
  // Possible modals:
  // { type: 'modifier', menu, editCartIndex? }
  // { type: 'checkout' }
  // { type: 'receipt', transaction, ticketMode: 'customer' | 'kitchen', paperSize: '58mm' | '80mm' }
  // { type: 'held-orders' }
  // { type: 'shift-open' }
  // { type: 'shift-manage' } // petty cash + close shift preview
  // { type: 'z-report', report }
  // { type: 'discount' }
  // { type: 'void-tx', transaction }
  // { type: 'menu-form', menu? }
  // { type: 'settings' }

  listeners: new Set(),

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },

  notify() {
    this.listeners.forEach((fn) => fn(this));
  },

  // --- Persistence Savers ---
  saveMenus() {
    writeStorage(STORAGE_KEYS.MENUS, this.menus);
    this.notify();
  },

  saveAddons() {
    writeStorage(STORAGE_KEYS.ADDONS, this.addons);
    this.notify();
  },

  saveTransactions() {
    writeStorage(STORAGE_KEYS.TRANSACTIONS, this.transactions);
    this.notify();
  },

  saveHeldOrders() {
    writeStorage(STORAGE_KEYS.HELD_ORDERS, this.heldOrders);
    this.notify();
  },

  saveShift() {
    if (this.shift === null) {
      localStorage.removeItem(STORAGE_KEYS.SHIFT);
    } else {
      writeStorage(STORAGE_KEYS.SHIFT, this.shift);
    }
    writeStorage(STORAGE_KEYS.SHIFT_HISTORY, this.shiftHistory);
    this.notify();
  },

  saveSettings() {
    writeStorage(STORAGE_KEYS.SETTINGS, this.settings);
    this.notify();
  },

  // --- Shift Management (4.1) ---
  openShift({ cashierName, startingCash, shiftNote = '' }) {
    this.shift = {
      id: `SHF-${Date.now()}`,
      cashierName: cashierName.trim() || 'Kasir Utama',
      openedAt: new Date().toISOString(),
      startingCash: Math.max(0, Math.round(Number(startingCash) || 0)),
      shiftNote: shiftNote.trim(),
      pettyCashLogs: [],
    };
    this.saveShift();
  },

  addPettyCash({ type, amount, reason }) {
    if (!this.shift) return;
    const entry = {
      id: `PC-${Date.now()}`,
      type: type === 'in' ? 'in' : 'out',
      amount: Math.max(0, Math.round(Number(amount) || 0)),
      reason: reason.trim() || (type === 'in' ? 'Kas Masuk' : 'Pengeluaran Operasional'),
      createdAt: new Date().toISOString(),
    };
    this.shift.pettyCashLogs.unshift(entry);
    this.saveShift();
  },

  getShiftSummary(shiftObj = this.shift) {
    if (!shiftObj) return null;
    const openedTime = new Date(shiftObj.openedAt).getTime();
    const closedTime = shiftObj.closedAt ? new Date(shiftObj.closedAt).getTime() : Date.now();

    const shiftTxs = this.transactions.filter((tx) => {
      const t = new Date(tx.createdAt).getTime();
      const matchShiftId = tx.shiftId ? tx.shiftId === shiftObj.id : t >= openedTime && t <= closedTime;
      return matchShiftId;
    });

    const completedTxs = shiftTxs.filter((tx) => tx.status === 'completed');
    const voidedTxs = shiftTxs.filter((tx) => tx.status === 'voided');

    let cashSales = 0;
    let qrisSales = 0;
    let cardSales = 0;
    let ewalletSales = 0;

    for (const tx of completedTxs) {
      if (tx.paymentMethod === 'Split Bill' && Array.isArray(tx.splitPayments)) {
        for (const sp of tx.splitPayments) {
          const amt = Number(sp.amount) || 0;
          if (sp.method === 'Cash') cashSales += amt;
          else if (sp.method === 'QRIS') qrisSales += amt;
          else if (sp.method === 'Card') cardSales += amt;
          else ewalletSales += amt;
        }
      } else {
        const amt = Number(tx.grandTotal) || 0;
        if (tx.paymentMethod === 'Cash') cashSales += amt;
        else if (tx.paymentMethod === 'QRIS') qrisSales += amt;
        else if (tx.paymentMethod === 'Card') cardSales += amt;
        else ewalletSales += amt;
      }
    }

    const pettyIn = (shiftObj.pettyCashLogs || [])
      .filter((p) => p.type === 'in')
      .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
    const pettyOut = (shiftObj.pettyCashLogs || [])
      .filter((p) => p.type === 'out')
      .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);

    const nonCashSales = qrisSales + cardSales + ewalletSales;
    const totalSales = cashSales + nonCashSales;
    const expectedCash = (Number(shiftObj.startingCash) || 0) + cashSales + pettyIn - pettyOut;

    return {
      shiftId: shiftObj.id,
      cashierName: shiftObj.cashierName,
      openedAt: shiftObj.openedAt,
      closedAt: shiftObj.closedAt || null,
      startingCash: shiftObj.startingCash,
      pettyIn,
      pettyOut,
      pettyCashLogs: shiftObj.pettyCashLogs || [],
      cashSales,
      qrisSales,
      cardSales,
      ewalletSales,
      nonCashSales,
      totalSales,
      expectedCash,
      completedCount: completedTxs.length,
      voidedCount: voidedTxs.length,
    };
  },

  closeShift({ actualCash, closingNote = '' }) {
    if (!this.shift) return null;
    const summary = this.getShiftSummary(this.shift);
    const actual = Math.max(0, Math.round(Number(actualCash) || 0));
    const closedReport = {
      ...summary,
      closedAt: new Date().toISOString(),
      actualCash: actual,
      discrepancy: actual - summary.expectedCash,
      closingNote: closingNote.trim(),
    };
    this.shiftHistory.unshift(closedReport);
    this.shift = null;
    this.saveShift();
    return closedReport;
  },

  // --- Cart & Pricing Engine (4.3, 4.4) ---
  calculateItemUnitGross(item) {
    let unit = Number(item.basePrice) || 0;
    if (item.modifiers) {
      unit += Number(item.modifiers.sizePrice) || 0;
      unit += Number(item.modifiers.milkPrice) || 0;
      if (Array.isArray(item.modifiers.extras)) {
        for (const ex of item.modifiers.extras) {
          unit += Number(ex.price) || 0;
        }
      }
    }
    return unit;
  },

  calculateItemLineTotals(item) {
    const qty = Math.max(1, Number(item.qty) || 1);
    const unitGross = this.calculateItemUnitGross(item);
    const lineGross = unitGross * qty;

    let itemDiscount = 0;
    if (item.discountValue && Number(item.discountValue) > 0) {
      if (item.discountType === 'percent') {
        const pct = Math.min(100, Math.max(0, Number(item.discountValue)));
        itemDiscount = Math.round((lineGross * pct) / 100);
      } else {
        itemDiscount = Math.min(lineGross, Math.round(Number(item.discountValue)));
      }
    }

    return {
      qty,
      unitGross,
      lineGross,
      itemDiscount,
      lineNet: Math.max(0, lineGross - itemDiscount),
    };
  },

  getCartTotals(cartObj = this.cart) {
    let grossSubtotal = 0;
    let itemDiscountTotal = 0;
    let totalQty = 0;

    for (const item of cartObj.items) {
      const t = this.calculateItemLineTotals(item);
      grossSubtotal += t.lineGross;
      itemDiscountTotal += t.itemDiscount;
      totalQty += t.qty;
    }

    const subtotalAfterItemDisc = Math.max(0, grossSubtotal - itemDiscountTotal);

    let orderDiscount = 0;
    if (cartObj.discountValue && Number(cartObj.discountValue) > 0) {
      if (cartObj.discountType === 'percent') {
        const pct = Math.min(100, Math.max(0, Number(cartObj.discountValue)));
        orderDiscount = Math.round((subtotalAfterItemDisc * pct) / 100);
      } else {
        orderDiscount = Math.min(subtotalAfterItemDisc, Math.round(Number(cartObj.discountValue)));
      }
    }

    const netSales = Math.max(0, subtotalAfterItemDisc - orderDiscount);
    const serviceCharge = this.settings.serviceEnabled
      ? Math.round((netSales * (Number(this.settings.serviceRate) || 0)) / 100)
      : 0;
    const taxableBase = netSales + serviceCharge;
    const taxAmount = this.settings.taxEnabled
      ? Math.round((taxableBase * (Number(this.settings.taxRate) || 10)) / 100)
      : 0;

    const grandTotal = taxableBase + taxAmount;

    return {
      totalQty,
      grossSubtotal,
      itemDiscountTotal,
      subtotalAfterItemDisc,
      orderDiscount,
      totalDiscount: itemDiscountTotal + orderDiscount,
      netSales,
      serviceCharge,
      serviceRate: this.settings.serviceEnabled ? Number(this.settings.serviceRate) || 0 : 0,
      taxAmount,
      taxRate: this.settings.taxEnabled ? Number(this.settings.taxRate) || 10 : 0,
      grandTotal,
    };
  },

  buildItemFingerprint(item) {
    const m = item.modifiers || {};
    const extrasIds = (m.extras || []).map((e) => e.id).sort().join(',');
    return [
      item.menuId,
      m.temp || '',
      m.size || '',
      m.milk || '',
      m.sugar || '',
      m.ice || '',
      m.warmOption || '',
      extrasIds,
      (item.note || '').trim().toLowerCase(),
      item.discountType || '',
      Number(item.discountValue) || 0,
    ].join('|');
  },

  addOrUpdateCartItem(cartItem, editIndex = null) {
    if (editIndex !== null && editIndex >= 0 && editIndex < this.cart.items.length) {
      this.cart.items[editIndex] = cartItem;
      this.notify();
      return;
    }

    const fp = this.buildItemFingerprint(cartItem);
    const existingIdx = this.cart.items.findIndex(
      (existing) => this.buildItemFingerprint(existing) === fp
    );

    if (existingIdx >= 0) {
      this.cart.items[existingIdx].qty += cartItem.qty;
    } else {
      this.cart.items.push(cartItem);
    }
    this.notify();
  },

  updateCartQty(index, delta) {
    const item = this.cart.items[index];
    if (!item) return;
    const next = item.qty + delta;
    if (next <= 0) {
      this.cart.items.splice(index, 1);
    } else {
      item.qty = next;
    }
    this.notify();
  },

  removeCartItem(index) {
    this.cart.items.splice(index, 1);
    this.notify();
  },

  clearCart() {
    this.cart = createEmptyCart();
    this.notify();
  },

  // --- Hold Order / Open Bill (4.4) ---
  holdCurrentOrder(holdNote = '') {
    if (this.cart.items.length === 0) return null;
    const totals = this.getCartTotals();
    const held = {
      id: `HOLD-${Date.now()}`,
      savedAt: new Date().toISOString(),
      cashierName: this.shift?.cashierName || 'Kasir',
      holdNote: holdNote.trim(),
      cart: structuredClone(this.cart),
      previewTotal: totals.grandTotal,
      previewQty: totals.totalQty,
    };
    this.heldOrders.unshift(held);
    this.cart = createEmptyCart();
    this.saveHeldOrders();
    return held;
  },

  recallHeldOrder(holdId) {
    const idx = this.heldOrders.findIndex((h) => h.id === holdId);
    if (idx === -1) return false;
    const [target] = this.heldOrders.splice(idx, 1);
    this.cart = target.cart;
    this.saveHeldOrders();
    return true;
  },

  deleteHeldOrder(holdId) {
    this.heldOrders = this.heldOrders.filter((h) => h.id !== holdId);
    this.saveHeldOrders();
  },

  // --- Complete Checkout Transaction (4.5, 4.6) ---
  completeTransaction(paymentPayload) {
    const totals = this.getCartTotals();
    const invoiceNumber = generateInvoiceNumber(this.transactions);

    const itemsSnapshot = this.cart.items.map((item) => {
      const line = this.calculateItemLineTotals(item);
      return {
        ...structuredClone(item),
        ...line,
      };
    });

    const tx = {
      id: `TX-${Date.now()}`,
      invoiceNumber,
      createdAt: new Date().toISOString(),
      status: 'completed',
      shiftId: this.shift?.id || null,
      cashierName: this.shift?.cashierName || 'Kasir Utama',
      orderType: this.cart.orderType,
      tableNumber: this.cart.orderType === 'Dine-In' ? this.cart.tableNumber : '',
      customerName: this.cart.customerName.trim(),
      deliveryPlatform: this.cart.orderType === 'Online Delivery' ? this.cart.deliveryPlatform : '',
      deliveryOrderCode: this.cart.orderType === 'Online Delivery' ? this.cart.deliveryOrderCode.trim() : '',
      items: itemsSnapshot,
      orderDiscountType: this.cart.discountType,
      orderDiscountValue: this.cart.discountValue,
      orderDiscountLabel: this.cart.discountLabel,
      ...totals,
      // Payment details
      paymentMethod: paymentPayload.paymentMethod, // 'Cash' | 'QRIS' | 'Card' | 'E-Wallet' | 'Split Bill'
      paymentChannel: paymentPayload.paymentChannel || paymentPayload.paymentMethod,
      referenceCode: paymentPayload.referenceCode || '',
      paidAmount: paymentPayload.paidAmount ?? totals.grandTotal,
      changeAmount: paymentPayload.changeAmount ?? 0,
      splitPayments: paymentPayload.splitPayments || null,
      voidInfo: null,
    };

    this.transactions.unshift(tx);
    this.cart = createEmptyCart();
    this.mobileCartOpen = false;
    this.saveTransactions();
    return tx;
  },

  // --- Void / Refund Transaction (4.7) ---
  voidTransaction(txId, reason) {
    const tx = this.transactions.find((t) => t.id === txId);
    if (!tx || tx.status === 'voided') return false;
    tx.status = 'voided';
    tx.voidInfo = {
      reason: reason.trim(),
      voidedAt: new Date().toISOString(),
      voidedBy: this.shift?.cashierName || 'Manajer / Kasir',
    };
    this.saveTransactions();
    return true;
  },

  // --- Catalog CRUD & Stock Toggle (4.2, 4.8) ---
  toggleMenuAvailability(menuId) {
    const menu = this.menus.find((m) => m.id === menuId);
    if (!menu) return null;
    menu.isAvailable = !menu.isAvailable;
    this.saveMenus();
    return menu;
  },

  upsertMenu(menuData) {
    if (menuData.id) {
      const idx = this.menus.findIndex((m) => m.id === menuData.id);
      if (idx >= 0) {
        this.menus[idx] = { ...this.menus[idx], ...menuData };
        this.saveMenus();
        return this.menus[idx];
      }
    }
    const created = {
      ...menuData,
      id: `mn-${Date.now()}`,
    };
    this.menus.unshift(created);
    this.saveMenus();
    return created;
  },

  deleteMenu(menuId) {
    this.menus = this.menus.filter((m) => m.id !== menuId);
    this.saveMenus();
  },

  deleteExtraAddon(extraId) {
    if (!Array.isArray(this.addons.extras)) return;
    this.addons.extras = this.addons.extras.filter((ex) => ex.id !== extraId);
    this.saveAddons();
  },

  // --- Backup & Restore JSON (4.8) ---
  exportBackupJson() {
    return JSON.stringify(
      {
        app: 'Coffee Space POS',
        version: '1.0',
        exportedAt: new Date().toISOString(),
        data: {
          [STORAGE_KEYS.MENUS]: this.menus,
          [STORAGE_KEYS.ADDONS]: this.addons,
          [STORAGE_KEYS.TRANSACTIONS]: this.transactions,
          [STORAGE_KEYS.HELD_ORDERS]: this.heldOrders,
          [STORAGE_KEYS.SHIFT]: this.shift,
          [STORAGE_KEYS.SHIFT_HISTORY]: this.shiftHistory,
          [STORAGE_KEYS.SETTINGS]: this.settings,
        },
      },
      null,
      2
    );
  },

  importBackupJson(rawJson) {
    const parsed = JSON.parse(rawJson);
    const payload = parsed.data || parsed;
    if (!Array.isArray(payload[STORAGE_KEYS.MENUS])) {
      throw new Error('Format file backup JSON Coffee Space tidak valid.');
    }

    this.menus = payload[STORAGE_KEYS.MENUS];
    this.addons = payload[STORAGE_KEYS.ADDONS] || structuredClone(DEFAULT_ADDONS);
    this.transactions = Array.isArray(payload[STORAGE_KEYS.TRANSACTIONS])
      ? payload[STORAGE_KEYS.TRANSACTIONS]
      : [];
    this.heldOrders = Array.isArray(payload[STORAGE_KEYS.HELD_ORDERS])
      ? payload[STORAGE_KEYS.HELD_ORDERS]
      : [];
    this.shift = payload[STORAGE_KEYS.SHIFT] || null;
    this.shiftHistory = Array.isArray(payload[STORAGE_KEYS.SHIFT_HISTORY])
      ? payload[STORAGE_KEYS.SHIFT_HISTORY]
      : [];
    this.settings = { ...DEFAULT_SETTINGS, ...(payload[STORAGE_KEYS.SETTINGS] || {}) };

    writeStorage(STORAGE_KEYS.MENUS, this.menus);
    writeStorage(STORAGE_KEYS.ADDONS, this.addons);
    writeStorage(STORAGE_KEYS.TRANSACTIONS, this.transactions);
    writeStorage(STORAGE_KEYS.HELD_ORDERS, this.heldOrders);
    writeStorage(STORAGE_KEYS.SHIFT_HISTORY, this.shiftHistory);
    writeStorage(STORAGE_KEYS.SETTINGS, this.settings);
    if (this.shift) {
      writeStorage(STORAGE_KEYS.SHIFT, this.shift);
    } else {
      localStorage.removeItem(STORAGE_KEYS.SHIFT);
    }
    this.notify();
  },

  resetToFactoryDefaults() {
    this.menus = structuredClone(DEFAULT_MENUS);
    this.addons = structuredClone(DEFAULT_ADDONS);
    this.transactions = [];
    this.heldOrders = [];
    this.shift = null;
    this.shiftHistory = [];
    this.settings = structuredClone(DEFAULT_SETTINGS);
    this.cart = createEmptyCart();

    writeStorage(STORAGE_KEYS.MENUS, this.menus);
    writeStorage(STORAGE_KEYS.ADDONS, this.addons);
    writeStorage(STORAGE_KEYS.TRANSACTIONS, this.transactions);
    writeStorage(STORAGE_KEYS.HELD_ORDERS, this.heldOrders);
    writeStorage(STORAGE_KEYS.SHIFT_HISTORY, this.shiftHistory);
    writeStorage(STORAGE_KEYS.SETTINGS, this.settings);
    localStorage.removeItem(STORAGE_KEYS.SHIFT);
    this.notify();
  },
};
