import { store } from '../state/store.js';
import {
  formatRp,
  formatDateTime,
  toLocalDateKey,
  escapeHtml,
  downloadFile,
  showToast,
} from '../utils/helpers.js';
import { icon } from '../utils/icons.js';

export const historyFilterState = {
  dateMode: 'today',
  customDate: toLocalDateKey(),
  paymentMethod: 'ALL',
  status: 'ALL',
  invoiceQuery: '',
};

export function getFilteredTransactions() {
  const todayKey = toLocalDateKey();
  const q = historyFilterState.invoiceQuery.trim().toLowerCase();

  return store.transactions.filter((tx) => {
    if (historyFilterState.dateMode === 'today') {
      if (toLocalDateKey(tx.createdAt) !== todayKey) return false;
    } else if (historyFilterState.dateMode === 'custom' && historyFilterState.customDate) {
      if (toLocalDateKey(tx.createdAt) !== historyFilterState.customDate) return false;
    }

    if (historyFilterState.paymentMethod !== 'ALL' && tx.paymentMethod !== historyFilterState.paymentMethod) {
      return false;
    }

    if (historyFilterState.status !== 'ALL' && tx.status !== historyFilterState.status) {
      return false;
    }

    if (q) {
      const inv = (tx.invoiceNumber || '').toLowerCase();
      const cust = (tx.customerName || '').toLowerCase();
      const tbl = (tx.tableNumber || '').toLowerCase();
      const deliv = (tx.deliveryOrderCode || '').toLowerCase();
      if (!inv.includes(q) && !cust.includes(q) && !tbl.includes(q) && !deliv.includes(q)) {
        return false;
      }
    }

    return true;
  });
}

export function computeAnalytics(txList) {
  const completed = txList.filter((t) => t.status === 'completed');
  const voided = txList.filter((t) => t.status === 'voided');

  let grossRevenue = 0;
  let grossMenuSales = 0;
  let netSales = 0;
  let totalTax = 0;
  let totalDiscount = 0;

  const menuMap = new Map();
  const methodBreakdown = {
    Cash: 0,
    QRIS: 0,
    Card: 0,
    'E-Wallet': 0,
  };

  for (const tx of completed) {
    grossRevenue += Number(tx.grandTotal) || 0;
    grossMenuSales += Number(tx.grossSubtotal) || 0;
    netSales += Number(tx.netSales) || 0;
    totalTax += Number(tx.taxAmount) || 0;
    totalDiscount += Number(tx.totalDiscount) || 0;

    if (tx.paymentMethod === 'Split Bill' && Array.isArray(tx.splitPayments)) {
      for (const sp of tx.splitPayments) {
        methodBreakdown[sp.method] = (methodBreakdown[sp.method] || 0) + (Number(sp.amount) || 0);
      }
    } else {
      methodBreakdown[tx.paymentMethod] =
        (methodBreakdown[tx.paymentMethod] || 0) + (Number(tx.grandTotal) || 0);
    }

    for (const item of tx.items || []) {
      const prev = menuMap.get(item.name) || { name: item.name, category: item.category || '', qty: 0, revenue: 0 };
      prev.qty += Number(item.qty) || 0;
      prev.revenue += Number(item.lineNet) || 0;
      menuMap.set(item.name, prev);
    }
  }

  const topMenus = Array.from(menuMap.values())
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, 5);

  const aov = completed.length > 0 ? Math.round(grossRevenue / completed.length) : 0;

  return {
    completedCount: completed.length,
    voidedCount: voided.length,
    grossRevenue,
    grossMenuSales,
    netSales,
    totalTax,
    totalDiscount,
    aov,
    topMenus,
    methodBreakdown,
  };
}

export function exportTransactionsToCsv() {
  const list = getFilteredTransactions();
  if (list.length === 0) {
    showToast(
      'Tidak ada transaksi pada filter tanggal atau status saat ini untuk diekspor.',
      'warning',
      'Data Kosong'
    );
    return;
  }

  const headers = [
    'No Invoice',
    'Waktu Transaksi',
    'Status',
    'Kasir',
    'Tipe Pesanan',
    'Meja / Pelanggan',
    'Rincian Item & Modifier',
    'Total Qty',
    'Subtotal Kotor (Rp)',
    'Total Diskon (Rp)',
    'Omzet Bersih / Net Sales (Rp)',
    'Service Charge (Rp)',
    'Pajak PB1 (Rp)',
    'Grand Total (Rp)',
    'Metode Pembayaran',
    'Kode Referensi',
    'Alasan Void',
  ];

  const escapeCsvCell = (val) => {
    const s = String(val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = list.map((tx) => {
    const target = tx.orderType === 'Dine-In'
      ? `Meja ${tx.tableNumber}${tx.customerName ? ` - ${tx.customerName}` : ''}`
      : tx.orderType === 'Takeaway'
        ? tx.customerName || 'Takeaway'
        : `${tx.deliveryPlatform} (${tx.deliveryOrderCode || '-'})`;

    const itemsSummary = (tx.items || [])
      .map((it) => {
        const m = it.modifiers || {};
        const mods = [m.temp, m.size, m.milk, m.sugar, m.ice].filter(Boolean).join('/');
        return `${it.qty}x ${it.name}${mods ? ` [${mods}]` : ''}`;
      })
      .join('; ');

    return [
      tx.invoiceNumber,
      formatDateTime(tx.createdAt),
      tx.status.toUpperCase(),
      tx.cashierName,
      tx.orderType,
      target,
      itemsSummary,
      tx.totalQty,
      tx.grossSubtotal,
      tx.totalDiscount,
      tx.netSales,
      tx.serviceCharge || 0,
      tx.taxAmount,
      tx.grandTotal,
      tx.paymentChannel || tx.paymentMethod,
      tx.referenceCode || '',
      tx.voidInfo ? `${tx.voidInfo.reason} (oleh ${tx.voidInfo.voidedBy})` : '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const dateLabel = historyFilterState.dateMode === 'custom'
    ? historyFilterState.customDate
    : toLocalDateKey();
  downloadFile(`Laporan-Penjualan-CoffeeSpace-${dateLabel}.csv`, csvContent);
  showToast(`File CSV berisi ${list.length} transaksi berhasil diunduh.`, 'success', 'Ekspor CSV Selesai');
}

export function renderVoidModal(tx) {
  const quickReasons = [
    'Salah input kasir',
    'Pelanggan batal pesanan',
    'Salah metode bayar',
    'Stok bahan habis',
  ];

  return `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 sm:p-5">
      <form id="void-tx-form" data-tx-id="${tx.id}" class="w-full max-w-md rounded-xl bg-paper border border-latte shadow-xl overflow-hidden animate-fade-up">
        <div class="px-6 py-5 border-b border-latte flex items-center justify-between">
          <h3 class="text-[17px] font-semibold text-espresso">Batalkan Transaksi (Void)</h3>
          <button type="button" data-action="close-modal" class="w-9 h-9 rounded-lg hover:bg-foam text-mocha flex items-center justify-center">
            ${icon('x', 17)}
          </button>
        </div>

        <div class="px-6 py-6 space-y-5">
          <div class="p-3.5 rounded-lg bg-foam border border-latte text-[13px] space-y-1">
            <div class="flex justify-between">
              <span class="text-mocha">Invoice</span>
              <span class="font-receipt font-medium text-espresso">${escapeHtml(tx.invoiceNumber)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-mocha">Total</span>
              <span class="num-tabular font-semibold text-espresso">${formatRp(tx.grandTotal)}</span>
            </div>
          </div>

          <div>
            <label class="block text-[13px] font-medium text-mocha mb-1.5">Alasan Pembatalan *</label>
            <textarea
              id="void-reason-input"
              name="reason"
              rows="2"
              required
              placeholder="Wajib diisi untuk log audit..."
              class="w-full p-3 rounded-lg bg-paper border border-latte text-[13.5px] text-espresso focus:outline-none focus:border-danger transition"
            ></textarea>

            <div class="flex flex-wrap gap-1.5 mt-2">
              ${quickReasons
                .map(
                  (qr) => `
                  <button
                    type="button"
                    data-void-reason="${escapeHtml(qr)}"
                    class="px-2.5 py-1 rounded-md bg-foam hover:bg-oat border border-latte text-xs text-espresso transition"
                  >
                    ${escapeHtml(qr)}
                  </button>
                `
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="px-6 py-4 bg-foam/60 border-t border-latte flex justify-end gap-2.5">
          <button type="button" data-action="close-modal" class="h-10 px-4 rounded-lg border border-latte bg-paper text-[13px] font-medium text-espresso">
            Batal
          </button>
          <button type="submit" class="h-10 px-5 rounded-lg bg-danger hover:opacity-92 text-white text-[13px] font-semibold transition">
            Konfirmasi Void
          </button>
        </div>
      </form>
    </div>
  `;
}

export function renderHistoryView() {
  const filtered = getFilteredTransactions();
  const stats = computeAnalytics(filtered);
  const maxTopQty = stats.topMenus[0]?.qty || 1;

  return `
    <div class="flex-1 min-h-0 overflow-y-auto px-5 sm:px-7 lg:px-9 py-7">
      <div class="max-w-7xl mx-auto space-y-6">
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 class="text-xl font-semibold text-espresso">Laporan & Riwayat Transaksi</h1>
          <button
            type="button"
            data-action="export-csv"
            class="h-10 px-4 rounded-xl btn-roast text-[13px] font-medium flex items-center gap-2 self-start sm:self-auto"
          >
            ${icon('download', 15)}
            <span>Ekspor CSV</span>
          </button>
        </div>

        <!-- Filters -->
        <div class="p-5 rounded-xl surface-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
          <div class="lg:col-span-3">
            <label class="block text-xs text-mocha mb-1.5">Periode</label>
            <div class="flex gap-2">
              <select
                data-hist-filter="date-mode"
                class="flex-1 h-10 px-3 rounded-lg bg-paper border border-latte/80 text-[13.5px] font-medium text-espresso"
              >
                <option value="today" ${historyFilterState.dateMode === 'today' ? 'selected' : ''}>Hari Ini</option>
                <option value="all" ${historyFilterState.dateMode === 'all' ? 'selected' : ''}>Semua Waktu</option>
                <option value="custom" ${historyFilterState.dateMode === 'custom' ? 'selected' : ''}>Pilih Tanggal</option>
              </select>
              ${historyFilterState.dateMode === 'custom' ? `
                <input
                  type="date"
                  data-hist-filter="custom-date"
                  value="${escapeHtml(historyFilterState.customDate)}"
                  class="h-10 px-2.5 rounded-lg bg-paper border border-latte/80 text-[13px] text-espresso"
                />
              ` : ''}
            </div>
          </div>

          <div class="lg:col-span-3">
            <label class="block text-xs text-mocha mb-1.5">Metode Bayar</label>
            <select
              data-hist-filter="payment-method"
              class="w-full h-10 px-3 rounded-lg bg-paper border border-latte/80 text-[13.5px] font-medium text-espresso"
            >
              ${[
                { v: 'ALL', l: 'Semua Metode' },
                { v: 'Cash', l: 'Tunai' },
                { v: 'QRIS', l: 'QRIS' },
                { v: 'Card', l: 'Kartu EDC' },
                { v: 'E-Wallet', l: 'E-Wallet' },
                { v: 'Split Bill', l: 'Split Bill' },
              ]
                .map((o) => `<option value="${o.v}" ${historyFilterState.paymentMethod === o.v ? 'selected' : ''}>${o.l}</option>`)
                .join('')}
            </select>
          </div>

          <div class="lg:col-span-2">
            <label class="block text-xs text-mocha mb-1.5">Status</label>
            <select
              data-hist-filter="status"
              class="w-full h-10 px-3 rounded-lg bg-paper border border-latte/80 text-[13.5px] font-medium text-espresso"
            >
              <option value="ALL" ${historyFilterState.status === 'ALL' ? 'selected' : ''}>Semua</option>
              <option value="completed" ${historyFilterState.status === 'completed' ? 'selected' : ''}>Selesai</option>
              <option value="voided" ${historyFilterState.status === 'voided' ? 'selected' : ''}>Void</option>
            </select>
          </div>

          <div class="lg:col-span-4">
            <label class="block text-xs text-mocha mb-1.5">Pencarian</label>
            <div class="relative">
              <span class="absolute left-3 top-1/2 -translate-y-1/2 text-mocha">${icon('search', 15)}</span>
              <input
                type="search"
                data-hist-filter="query"
                value="${escapeHtml(historyFilterState.invoiceQuery)}"
                placeholder="Nomor struk, meja, atau nama..."
                class="w-full h-10 pl-9 pr-3 rounded-lg bg-paper border border-latte/80 text-[13.5px] text-espresso focus:outline-none focus:border-mocha transition"
              />
            </div>
          </div>
        </div>

        <!-- KPI Summary -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="p-5 rounded-xl bg-roast-banner">
            <p class="text-xs text-oat/90">Omzet Kotor</p>
            <p class="num-tabular text-xl sm:text-2xl font-bold text-foam mt-1.5">${formatRp(stats.grossRevenue)}</p>
            <p class="text-xs text-oat/85 mt-1.5">PB1: ${formatRp(stats.totalTax)}</p>
          </div>

          <div class="p-5 rounded-xl surface-card">
            <p class="text-xs text-mocha">Omzet Bersih</p>
            <p class="num-tabular text-xl sm:text-2xl font-bold text-espresso mt-1.5">${formatRp(stats.netSales)}</p>
            <p class="text-xs text-mocha mt-1.5">Diskon: ${formatRp(stats.totalDiscount)}</p>
          </div>

          <div class="p-5 rounded-xl surface-card">
            <p class="text-xs text-mocha">Transaksi Selesai</p>
            <p class="num-tabular text-xl sm:text-2xl font-bold text-espresso mt-1.5">${stats.completedCount}</p>
            <p class="text-xs ${stats.voidedCount > 0 ? 'text-danger' : 'text-mocha'} mt-1.5">
              Void: ${stats.voidedCount}
            </p>
          </div>

          <div class="p-5 rounded-xl surface-card">
            <p class="text-xs text-mocha">Rata-rata Nota</p>
            <p class="num-tabular text-xl sm:text-2xl font-bold text-espresso mt-1.5">${formatRp(stats.aov)}</p>
            <p class="text-xs text-mocha mt-1.5">Per transaksi</p>
          </div>
        </div>

        <!-- Top 5 & Payment Breakdown -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-7 p-6 rounded-xl surface-card">
            <h2 class="text-[15px] font-semibold text-espresso mb-5">5 Menu Terlaris</h2>

            ${stats.topMenus.length === 0 ? `
              <p class="py-10 text-center text-[13.5px] text-mocha">Belum ada penjualan pada filter ini.</p>
            ` : `
              <div class="space-y-4">
                ${stats.topMenus
                  .map((m, idx) => {
                    const pct = Math.max(6, Math.round((m.qty / maxTopQty) * 100));
                    return `
                      <div>
                        <div class="flex items-center justify-between text-[13.5px] mb-1.5">
                          <div class="flex items-center gap-2.5 min-w-0">
                            <span class="num-tabular text-xs text-mocha w-4">${idx + 1}.</span>
                            <span class="font-medium text-espresso truncate">${escapeHtml(m.name)}</span>
                          </div>
                          <div class="num-tabular shrink-0 text-espresso">
                            <span class="font-semibold">${m.qty}</span> <span class="text-mocha text-xs">· ${formatRp(m.revenue)}</span>
                          </div>
                        </div>
                        <div class="h-2 rounded-full bg-oat/75 overflow-hidden">
                          <div class="h-full rounded-full" style="width: ${pct}%; background: linear-gradient(90deg, #4A3A34 0%, #77574A 55%, #A8836C 100%)"></div>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            `}
          </div>

          <div class="lg:col-span-5 p-6 rounded-[10px] surface-card flex flex-col justify-between gap-5">
            <div>
              <h2 class="text-[15px] font-semibold text-espresso mb-4">Metode Pembayaran</h2>
              <div class="divide-y divide-latte text-[13.5px]">
                ${Object.entries(stats.methodBreakdown)
                  .map(
                    ([method, amt]) => `
                    <div class="py-2.5 flex items-center justify-between">
                      <span class="text-mocha">${escapeHtml(method)}</span>
                      <span class="num-tabular font-semibold text-espresso">${formatRp(amt)}</span>
                    </div>
                  `
                  )
                  .join('')}
              </div>
            </div>

            ${store.shiftHistory.length > 0 ? `
              <div class="pt-4 border-t border-latte">
                <p class="text-xs font-medium text-mocha mb-2">Arsip Z-Report</p>
                <div class="space-y-1.5 max-h-32 overflow-y-auto">
                  ${store.shiftHistory
                    .slice(0, 3)
                    .map(
                      (sh, idx) => `
                      <button
                        type="button"
                        data-action="view-archived-zreport"
                        data-index="${idx}"
                        class="w-full px-3 py-2 rounded-lg bg-foam hover:bg-oat text-left flex items-center justify-between text-xs transition"
                      >
                        <span class="font-medium text-espresso">${escapeHtml(sh.cashierName)} (${formatDateTime(sh.closedAt)})</span>
                        <span class="num-tabular font-semibold text-espresso">${formatRp(sh.totalSales)}</span>
                      </button>
                    `
                    )
                    .join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- Transactions List -->
        <div class="rounded-[10px] surface-card overflow-hidden">
          <div class="px-6 py-4 border-b border-latte flex items-center justify-between">
            <h2 class="text-[15px] font-semibold text-espresso">Daftar Transaksi (${filtered.length})</h2>
          </div>

          ${filtered.length === 0 ? `
            <div class="py-16 text-center px-6">
              <p class="text-[14px] text-mocha">Tidak ada transaksi pada periode ini.</p>
            </div>
          ` : `
            <div class="divide-y divide-latte">
              ${filtered
                .map((tx) => {
                  const isVoid = tx.status === 'voided';
                  const target = tx.orderType === 'Dine-In'
                    ? `Meja ${tx.tableNumber}${tx.customerName ? ` (${tx.customerName})` : ''}`
                    : tx.orderType === 'Takeaway'
                      ? tx.customerName || 'Takeaway'
                      : `${tx.deliveryPlatform} · ${tx.deliveryOrderCode || '-'}`;

                  return `
                    <div class="px-6 py-4.5 hover:bg-foam/45 transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${isVoid ? 'opacity-65' : ''}">
                      <div class="space-y-1">
                        <div class="flex flex-wrap items-center gap-2 text-[13px]">
                          <span class="font-receipt font-medium text-espresso">${escapeHtml(tx.invoiceNumber)}</span>
                          <span class="text-mocha">·</span>
                          <span class="text-espresso font-medium">${escapeHtml(tx.orderType)} (${escapeHtml(target)})</span>
                          <span class="text-mocha">·</span>
                          <span class="text-mocha">${escapeHtml(tx.paymentChannel || tx.paymentMethod)}</span>
                          ${isVoid ? `<span class="px-2 py-0.5 rounded bg-danger-bg text-danger text-[11px] font-semibold">VOID</span>` : ''}
                        </div>

                        <p class="text-[14px] text-espresso leading-relaxed">
                          ${(tx.items || []).map((i) => `${i.qty}x ${escapeHtml(i.name)}`).join(', ')}
                        </p>

                        <p class="text-xs text-mocha">
                          ${escapeHtml(formatDateTime(tx.createdAt))} · ${escapeHtml(tx.cashierName)}
                        </p>

                        ${isVoid && tx.voidInfo ? `
                          <p class="text-xs text-danger pt-0.5">
                            Alasan Void: "${escapeHtml(tx.voidInfo.reason)}" — ${escapeHtml(tx.voidInfo.voidedBy)}
                          </p>
                        ` : ''}
                      </div>

                      <div class="flex items-center justify-between md:justify-end gap-4 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-latte">
                        <div class="text-left md:text-right">
                          <div class="num-tabular font-semibold text-[15px] ${isVoid ? 'line-through text-mocha' : 'text-espresso'}">
                            ${formatRp(tx.grandTotal)}
                          </div>
                          <div class="text-xs text-mocha">${tx.totalQty} item</div>
                        </div>

                        <div class="flex items-center gap-2">
                          <button
                            type="button"
                            data-action="reprint-tx"
                            data-tx-id="${tx.id}"
                            data-mode="customer"
                            class="h-9 px-3 rounded-lg border border-latte bg-paper hover:bg-foam text-xs font-medium text-espresso transition"
                          >
                            Struk
                          </button>

                          <button
                            type="button"
                            data-action="reprint-tx"
                            data-tx-id="${tx.id}"
                            data-mode="kitchen"
                            class="h-9 px-3 rounded-lg border border-latte bg-paper hover:bg-foam text-xs font-medium text-mocha hover:text-espresso transition"
                          >
                            Tiket Bar
                          </button>

                          ${!isVoid ? `
                            <button
                              type="button"
                              data-action="open-void-modal"
                              data-tx-id="${tx.id}"
                              class="h-9 px-3 rounded-lg border border-latte bg-paper hover:border-danger/40 hover:bg-danger-bg text-xs font-medium text-danger transition"
                            >
                              Void
                            </button>
                          ` : ''}
                        </div>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}
