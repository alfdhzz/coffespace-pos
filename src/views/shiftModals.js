import { store } from '../state/store.js';
import { formatRp, formatDateTime, formatTimeOnly, escapeHtml } from '../utils/helpers.js';
import { icon } from '../utils/icons.js';
import { renderReceiptStampLogo } from '../utils/logo.js';

export function renderOpenShiftModal() {
  return `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-espresso/45 backdrop-blur-[2px] p-4 sm:p-5">
      <form id="open-shift-form" class="w-full max-w-md rounded-2xl modal-surface overflow-hidden animate-fade-up">
        <div class="px-6 py-5 border-b border-latte flex items-center justify-between">
          <h3 class="text-[17px] font-semibold text-espresso">Buka Shift Kasir</h3>
          <button type="button" data-action="close-modal" class="w-9 h-9 rounded-lg hover:bg-foam text-mocha hover:text-espresso flex items-center justify-center transition">
            ${icon('x', 18)}
          </button>
        </div>

        <div class="px-6 py-6 space-y-5">
          <div>
            <label class="block text-[13px] font-medium text-mocha mb-1.5">Nama Kasir</label>
            <input
              type="text"
              name="cashierName"
              required
              placeholder="Contoh: Nabila"
              class="w-full h-10 px-3.5 rounded-lg bg-paper border border-latte text-[14px] text-espresso focus:outline-none focus:border-espresso transition"
            />
          </div>

          <div>
            <label class="block text-[13px] font-medium text-mocha mb-1.5">Modal Tunai Awal (Rp)</label>
            <input
              id="starting-cash-input"
              type="number"
              name="startingCash"
              min="0"
              step="1000"
              value="300000"
              required
              class="num-tabular w-full h-11 px-3.5 rounded-lg bg-paper border border-latte text-base font-semibold text-espresso focus:outline-none focus:border-espresso transition"
            />
            <div class="grid grid-cols-4 gap-2 mt-2">
              ${[200000, 300000, 500000, 1000000]
                .map(
                  (v) => `
                  <button
                    type="button"
                    data-shift-preset="${v}"
                    class="py-1.5 rounded-md bg-foam hover:bg-oat border border-latte text-xs font-medium num-tabular text-espresso transition"
                  >
                    ${formatRp(v)}
                  </button>
                `
                )
                .join('')}
            </div>
          </div>

          <div>
            <label class="block text-[13px] font-medium text-mocha mb-1.5">Catatan (Opsional)</label>
            <input
              type="text"
              name="shiftNote"
              placeholder="Keterangan pembukaan laci..."
              class="w-full h-10 px-3.5 rounded-lg bg-paper border border-latte text-[13.5px] text-espresso focus:outline-none focus:border-espresso transition"
            />
          </div>
        </div>

        <div class="px-6 py-4 bg-foam/60 border-t border-latte flex justify-end gap-2.5">
          <button type="button" data-action="close-modal" class="h-10 px-4 rounded-lg border border-latte bg-paper text-[13px] font-medium text-espresso hover:bg-foam transition">
            Batal
          </button>
          <button type="submit" class="h-10 px-5 rounded-xl btn-roast text-[13px] font-semibold">
            Mulai Shift
          </button>
        </div>
      </form>
    </div>
  `;
}

export function renderManageShiftModal() {
  const summary = store.getShiftSummary();
  if (!summary) return renderOpenShiftModal();

  return `
    <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/35 p-0 sm:p-5">
      <div class="w-full sm:max-w-2xl max-h-[92dvh] flex flex-col rounded-t-xl sm:rounded-xl bg-paper border border-latte shadow-xl overflow-hidden animate-fade-up">
        <div class="px-6 py-5 border-b border-latte flex items-center justify-between gap-4">
          <div>
            <h3 class="text-[17px] font-semibold text-espresso">
              Shift: ${escapeHtml(summary.cashierName)}
            </h3>
            <p class="text-xs text-mocha mt-0.5">Dibuka ${escapeHtml(formatDateTime(summary.openedAt))}</p>
          </div>
          <button type="button" data-action="close-modal" class="w-9 h-9 rounded-lg hover:bg-foam text-mocha hover:text-espresso flex items-center justify-center transition">
            ${icon('x', 18)}
          </button>
        </div>

        <div class="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="p-4 rounded-lg bg-foam border border-latte">
              <p class="text-xs text-mocha">Modal Awal</p>
              <p class="num-tabular text-[15px] font-semibold text-espresso mt-1">${formatRp(summary.startingCash)}</p>
            </div>
            <div class="p-4 rounded-lg bg-foam border border-latte">
              <p class="text-xs text-mocha">Penjualan Tunai</p>
              <p class="num-tabular text-[15px] font-semibold text-success mt-1">+${formatRp(summary.cashSales)}</p>
            </div>
            <div class="p-4 rounded-lg bg-foam border border-latte">
              <p class="text-xs text-mocha">Non-Tunai</p>
              <p class="num-tabular text-[15px] font-semibold text-espresso mt-1">${formatRp(summary.nonCashSales)}</p>
            </div>
            <div class="p-4 rounded-lg bg-paper border border-espresso/30">
              <p class="text-xs text-mocha">Uang Sistem</p>
              <p class="num-tabular text-[15px] font-bold text-espresso mt-1">${formatRp(summary.expectedCash)}</p>
            </div>
          </div>

          <!-- Petty Cash -->
          <div class="p-5 rounded-lg bg-foam border border-latte space-y-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h4 class="text-[14px] font-semibold text-espresso">Kas Masuk / Keluar</h4>
              <span class="num-tabular text-xs text-mocha">
                Masuk +${formatRp(summary.pettyIn)} · Keluar -${formatRp(summary.pettyOut)}
              </span>
            </div>

            <form id="petty-cash-form" class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div class="sm:col-span-3">
                <select name="type" class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13px] font-medium text-espresso">
                  <option value="out">Kas Keluar (-)</option>
                  <option value="in">Kas Masuk (+)</option>
                </select>
              </div>
              <div class="sm:col-span-3">
                <input
                  type="number"
                  name="amount"
                  min="500"
                  step="500"
                  required
                  placeholder="Nominal Rp"
                  class="num-tabular w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13px] font-semibold text-espresso"
                />
              </div>
              <div class="sm:col-span-4">
                <input
                  type="text"
                  name="reason"
                  required
                  placeholder="Keterangan kas..."
                  class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13px] text-espresso"
                />
              </div>
              <div class="sm:col-span-2">
                <button type="submit" class="w-full h-10 rounded-lg bg-espresso hover:opacity-90 text-paper text-[13px] font-medium transition">
                  Catat
                </button>
              </div>
            </form>

            ${summary.pettyCashLogs.length > 0 ? `
              <div class="max-h-36 overflow-y-auto divide-y divide-latte border-t border-latte pt-2">
                ${summary.pettyCashLogs
                  .map(
                    (log) => `
                    <div class="py-2 flex items-center justify-between text-[13px]">
                      <div>
                        <span class="font-medium text-espresso">${escapeHtml(log.reason)}</span>
                        <span class="text-xs text-mocha ml-1.5">${formatTimeOnly(log.createdAt)}</span>
                      </div>
                      <span class="num-tabular font-semibold ${log.type === 'in' ? 'text-success' : 'text-danger'}">
                        ${log.type === 'in' ? '+' : '-'}${formatRp(log.amount)}
                      </span>
                    </div>
                  `
                  )
                  .join('')}
              </div>
            ` : ''}
          </div>

          <!-- Close Shift -->
          <form id="close-shift-form" class="p-5 rounded-lg bg-paper border border-latte space-y-4">
            <div class="flex items-center justify-between">
              <h4 class="text-[14px] font-semibold text-espresso">Tutup Shift & Cetak Z-Report</h4>
              <span class="text-xs text-mocha">${summary.completedCount} transaksi</span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label class="block text-xs text-mocha mb-1.5">Uang Tunai Fisik di Laci (Rp)</label>
                <input
                  id="actual-cash-input"
                  type="number"
                  name="actualCash"
                  min="0"
                  step="500"
                  value="${summary.expectedCash}"
                  required
                  class="num-tabular w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[14px] font-semibold text-espresso"
                />
              </div>
              <div>
                <label class="block text-xs text-mocha mb-1.5">Catatan Penutupan (Opsional)</label>
                <input
                  type="text"
                  name="closingNote"
                  placeholder="Keterangan akhir shift..."
                  class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] text-espresso"
                />
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p id="shift-discrepancy-preview" class="num-tabular text-[13px] font-medium text-success">
                Selisih Kas: Rp 0 (Sesuai Sistem)
              </p>
              <button
                type="submit"
                class="h-10 px-5 rounded-lg bg-espresso hover:opacity-92 text-paper text-[13px] font-semibold transition"
              >
                Tutup Shift & Buat Z-Report
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
}

export function buildZReportMarkup(report) {
  const diff = report.discrepancy || 0;
  return `
    <div class="text-black bg-white p-4">
      <div class="text-center border-b-2 border-black pb-2 mb-2.5">
        ${renderReceiptStampLogo(36)}
        <div class="font-extrabold text-sm">${escapeHtml(store.settings.storeName)}</div>
        <div class="font-extrabold text-xs uppercase mt-0.5">LAPORAN TUTUP KASIR (Z-REPORT)</div>
      </div>

      <div class="text-[10.5px] space-y-0.5 border-b border-dashed border-black pb-2 mb-2.5">
        <div class="flex justify-between"><span>Kasir:</span><span class="font-bold">${escapeHtml(report.cashierName)}</span></div>
        <div class="flex justify-between"><span>Buka:</span><span>${escapeHtml(formatDateTime(report.openedAt))}</span></div>
        <div class="flex justify-between"><span>Tutup:</span><span>${escapeHtml(formatDateTime(report.closedAt))}</span></div>
        <div class="flex justify-between"><span>Tx Berhasil / Void:</span><span>${report.completedCount} / ${report.voidedCount}</span></div>
      </div>

      <div class="text-[10.5px] space-y-0.5 border-b border-dashed border-black pb-2 mb-2.5">
        <div class="font-bold mb-1">RINCIAN PENJUALAN</div>
        <div class="flex justify-between"><span>Tunai (Cash)</span><span>${formatRp(report.cashSales)}</span></div>
        <div class="flex justify-between"><span>QRIS</span><span>${formatRp(report.qrisSales)}</span></div>
        <div class="flex justify-between"><span>Kartu EDC</span><span>${formatRp(report.cardSales)}</span></div>
        <div class="flex justify-between"><span>E-Wallet</span><span>${formatRp(report.ewalletSales)}</span></div>
        <div class="flex justify-between font-bold pt-1 border-t border-black">
          <span>TOTAL PENJUALAN</span><span>${formatRp(report.totalSales)}</span>
        </div>
      </div>

      <div class="text-[10.5px] space-y-0.5 border-b border-dashed border-black pb-2 mb-2">
        <div class="font-bold mb-1">REKONSILIASI LACI TUNAI</div>
        <div class="flex justify-between"><span>Modal Awal</span><span>${formatRp(report.startingCash)}</span></div>
        <div class="flex justify-between"><span>+ Penjualan Tunai</span><span>${formatRp(report.cashSales)}</span></div>
        <div class="flex justify-between"><span>+ Kas Masuk</span><span>${formatRp(report.pettyIn)}</span></div>
        <div class="flex justify-between"><span>- Kas Keluar</span><span>-${formatRp(report.pettyOut)}</span></div>
        <div class="flex justify-between font-bold pt-1"><span>Uang Sistem (Expected)</span><span>${formatRp(report.expectedCash)}</span></div>
        <div class="flex justify-between font-bold"><span>Uang Fisik (Actual)</span><span>${formatRp(report.actualCash)}</span></div>
        <div class="flex justify-between font-extrabold pt-1 border-t border-black">
          <span>SELISIH KAS</span>
          <span>${diff > 0 ? `+${formatRp(diff)}` : formatRp(diff)}</span>
        </div>
      </div>

      ${report.closingNote ? `<div class="text-[10px] italic">Catatan: ${escapeHtml(report.closingNote)}</div>` : ''}
    </div>
  `;
}

export function renderZReportModal(report) {
  const html = buildZReportMarkup(report);
  return `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 sm:p-5">
      <div class="w-full max-w-md max-h-[92dvh] flex flex-col rounded-xl bg-paper border border-latte shadow-xl overflow-hidden animate-fade-up">
        <div class="px-6 py-4.5 border-b border-latte flex items-center justify-between">
          <h3 class="text-[16px] font-semibold text-espresso">Z-Report Tutup Shift</h3>
          <button type="button" data-action="close-modal" class="w-9 h-9 rounded-lg hover:bg-foam text-mocha flex items-center justify-center">
            ${icon('x', 17)}
          </button>
        </div>
        <div class="flex-1 overflow-y-auto p-6 flex justify-center bg-foam/70">
          <div class="thermal-paper-80 shadow-sm border border-latte bg-white">
            ${html}
          </div>
        </div>
        <div class="px-6 py-4 bg-paper border-t border-latte flex justify-between gap-3">
          <button type="button" data-action="close-modal" class="h-10 px-4 rounded-lg border border-latte text-[13px] font-medium text-espresso hover:bg-foam transition">
            Tutup
          </button>
          <button type="button" data-action="print-z-report" class="h-10 px-5 rounded-lg bg-espresso hover:opacity-92 text-paper text-[13px] font-semibold transition">
            Cetak Z-Report
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderHeldOrdersModal() {
  const held = store.heldOrders;
  return `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 sm:p-5">
      <div class="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-xl bg-paper border border-latte shadow-xl overflow-hidden animate-fade-up">
        <div class="px-6 py-5 border-b border-latte flex items-center justify-between">
          <h3 class="text-[17px] font-semibold text-espresso">Open Bill (${held.length})</h3>
          <button type="button" data-action="close-modal" class="w-9 h-9 rounded-lg hover:bg-foam text-mocha flex items-center justify-center transition">
            ${icon('x', 18)}
          </button>
        </div>

        <div class="flex-1 overflow-y-auto divide-y divide-latte">
          ${held.length === 0 ? `
            <div class="py-14 text-center px-6">
              <p class="text-[14.5px] font-medium text-espresso">Tidak ada Open Bill tersimpan</p>
              <p class="text-[13px] text-mocha mt-1">Pesanan yang disimpan sementara akan muncul di sini.</p>
            </div>
          ` : held
            .map((h) => {
              const target = h.cart.orderType === 'Dine-In'
                ? `Meja ${h.cart.tableNumber}`
                : h.cart.customerName || h.cart.orderType;
              return `
                <div class="px-6 py-4 flex items-center justify-between gap-4 hover:bg-foam/50 transition">
                  <div class="min-w-0 space-y-1">
                    <div class="flex items-center gap-2">
                      <span class="font-semibold text-[14.5px] text-espresso truncate">${escapeHtml(target)}</span>
                      <span class="text-xs text-mocha">· ${escapeHtml(h.cart.orderType)}</span>
                    </div>
                    <p class="text-xs text-mocha">
                      ${h.previewQty} item · ${formatTimeOnly(h.savedAt)}
                    </p>
                    <p class="text-xs text-mocha/85 truncate">
                      ${h.cart.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                    </p>
                  </div>
                  <div class="text-right shrink-0 space-y-2">
                    <div class="num-tabular font-semibold text-[14.5px] text-espresso">${formatRp(h.previewTotal)}</div>
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        data-action="delete-held-order"
                        data-id="${h.id}"
                        class="h-8 px-2.5 rounded-md border border-latte text-xs text-mocha hover:text-danger hover:bg-danger-bg transition"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        data-action="recall-held-order"
                        data-id="${h.id}"
                        class="h-8 px-3 rounded-md bg-espresso hover:opacity-90 text-paper text-xs font-medium transition"
                      >
                        Buka
                      </button>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderDiscountModal() {
  const { cart } = store;
  const presets = [
    { label: 'Member 10%', type: 'percent', value: 10 },
    { label: 'Crew 20%', type: 'percent', value: 20 },
    { label: 'Potongan Rp 5.000', type: 'nominal', value: 5000 },
    { label: 'Potongan Rp 10.000', type: 'nominal', value: 10000 },
  ];

  return `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 sm:p-5">
      <form id="order-discount-form" class="w-full max-w-md rounded-xl bg-paper border border-latte shadow-xl overflow-hidden animate-fade-up">
        <div class="px-6 py-5 border-b border-latte flex items-center justify-between">
          <h3 class="text-[17px] font-semibold text-espresso">Diskon Transaksi</h3>
          <button type="button" data-action="close-modal" class="w-9 h-9 rounded-lg hover:bg-foam text-mocha flex items-center justify-center transition">
            ${icon('x', 18)}
          </button>
        </div>

        <div class="px-6 py-6 space-y-5">
          <div class="grid grid-cols-2 gap-2">
            ${presets
              .map(
                (pr) => `
                <button
                  type="button"
                  data-disc-preset-label="${escapeHtml(pr.label)}"
                  data-disc-preset-type="${pr.type}"
                  data-disc-preset-val="${pr.value}"
                  class="h-10 px-3 rounded-lg border border-latte bg-foam hover:bg-oat text-[13px] font-medium text-espresso text-left transition"
                >
                  ${escapeHtml(pr.label)}
                </button>
              `
              )
              .join('')}
          </div>

          <div class="grid grid-cols-12 gap-3">
            <div class="col-span-5">
              <label class="block text-xs text-mocha mb-1.5">Tipe</label>
              <select id="disc-modal-type" name="discountType" class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] font-medium text-espresso">
                <option value="percent" ${cart.discountType === 'percent' ? 'selected' : ''}>Persen (%)</option>
                <option value="nominal" ${cart.discountType === 'nominal' ? 'selected' : ''}>Nominal (Rp)</option>
              </select>
            </div>
            <div class="col-span-7">
              <label class="block text-xs text-mocha mb-1.5">Nilai</label>
              <input
                id="disc-modal-val"
                type="number"
                name="discountValue"
                min="0"
                value="${cart.discountValue || 0}"
                class="num-tabular w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[14px] font-semibold text-espresso"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs text-mocha mb-1.5">Keterangan pada Struk</label>
            <input
              id="disc-modal-label"
              type="text"
              name="discountLabel"
              value="${escapeHtml(cart.discountLabel)}"
              placeholder="Contoh: Promo Member"
              class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] text-espresso"
            />
          </div>
        </div>

        <div class="px-6 py-4 bg-foam/60 border-t border-latte flex justify-between gap-3">
          <button type="button" data-action="clear-order-discount" class="h-10 px-3 rounded-lg text-[13px] font-medium text-danger hover:bg-danger-bg transition">
            Hapus Diskon
          </button>
          <button type="submit" class="h-10 px-5 rounded-lg bg-espresso hover:opacity-92 text-paper text-[13px] font-semibold transition">
            Terapkan
          </button>
        </div>
      </form>
    </div>
  `;
}

export function renderSettingsModal() {
  const s = store.settings;
  return `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 sm:p-5">
      <form id="store-settings-form" class="w-full max-w-lg max-h-[90dvh] flex flex-col rounded-xl bg-paper border border-latte shadow-xl overflow-hidden animate-fade-up">
        <div class="px-6 py-5 border-b border-latte flex items-center justify-between">
          <h3 class="text-[17px] font-semibold text-espresso">Pengaturan Kedai</h3>
          <button type="button" data-action="close-modal" class="w-9 h-9 rounded-lg hover:bg-foam text-mocha flex items-center justify-center transition">
            ${icon('x', 18)}
          </button>
        </div>

        <div class="flex-1 overflow-y-auto px-6 py-6 space-y-5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block text-xs text-mocha mb-1.5">Nama Kedai</label>
              <input type="text" name="storeName" value="${escapeHtml(s.storeName)}" required class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] font-medium text-espresso" />
            </div>
            <div>
              <label class="block text-xs text-mocha mb-1.5">Telepon</label>
              <input type="text" name="storePhone" value="${escapeHtml(s.storePhone)}" class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] text-espresso" />
            </div>
          </div>

          <div>
            <label class="block text-xs text-mocha mb-1.5">Alamat pada Struk</label>
            <input type="text" name="storeAddress" value="${escapeHtml(s.storeAddress)}" class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] text-espresso" />
          </div>

          <div class="p-4 rounded-lg bg-foam border border-latte space-y-3.5">
            <div class="flex items-center justify-between gap-4">
              <span class="text-[13.5px] font-medium text-espresso">Pajak PB1</span>
              <div class="flex items-center gap-2">
                <input type="checkbox" name="taxEnabled" ${s.taxEnabled ? 'checked' : ''} class="w-4 h-4 accent-[#362924]" />
                <input type="number" name="taxRate" min="0" max="30" value="${s.taxRate}" class="num-tabular w-16 h-9 px-2.5 rounded-lg bg-paper border border-latte text-[13px] font-semibold text-center" />
                <span class="text-xs text-mocha">%</span>
              </div>
            </div>

            <div class="flex items-center justify-between gap-4 pt-3 border-t border-latte">
              <span class="text-[13.5px] font-medium text-espresso">Service Charge</span>
              <div class="flex items-center gap-2">
                <input type="checkbox" name="serviceEnabled" ${s.serviceEnabled ? 'checked' : ''} class="w-4 h-4 accent-[#362924]" />
                <input type="number" name="serviceRate" min="0" max="25" value="${s.serviceRate}" class="num-tabular w-16 h-9 px-2.5 rounded-lg bg-paper border border-latte text-[13px] font-semibold text-center" />
                <span class="text-xs text-mocha">%</span>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label class="block text-xs text-mocha mb-1.5">WiFi SSID</label>
              <input type="text" name="wifiSsid" value="${escapeHtml(s.wifiSsid)}" class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] text-espresso" />
            </div>
            <div>
              <label class="block text-xs text-mocha mb-1.5">Password WiFi</label>
              <input type="text" name="wifiPass" value="${escapeHtml(s.wifiPass)}" class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] text-espresso" />
            </div>
            <div>
              <label class="block text-xs text-mocha mb-1.5">Kertas Struk</label>
              <select name="defaultPaperSize" class="w-full h-10 px-3 rounded-lg bg-paper border border-latte text-[13.5px] font-medium text-espresso">
                <option value="80mm" ${s.defaultPaperSize === '80mm' ? 'selected' : ''}>80mm</option>
                <option value="58mm" ${s.defaultPaperSize === '58mm' ? 'selected' : ''}>58mm</option>
              </select>
            </div>
          </div>
        </div>

        <div class="px-6 py-4 bg-foam/60 border-t border-latte flex justify-end gap-2.5">
          <button type="button" data-action="close-modal" class="h-10 px-4 rounded-lg border border-latte bg-paper text-[13px] font-medium text-espresso hover:bg-foam transition">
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
