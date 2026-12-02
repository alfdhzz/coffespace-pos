import { store } from '../state/store.js';
import { formatRp, formatNum, formatDateTime, formatTimeOnly, escapeHtml } from '../utils/helpers.js';
import { icon } from '../utils/icons.js';
import { renderReceiptStampLogo } from '../utils/logo.js';

/**
 * Generate pure HTML markup for Customer Thermal Receipt OR Barista Kitchen Checker Ticket
 * Used both inside on-screen preview AND inside #thermal-print-root for @media print.
 */
export function buildThermalTicketMarkup(tx, ticketMode = 'customer') {
  const s = store.settings;
  const orderTarget = tx.orderType === 'Dine-In'
    ? `DINE-IN · MEJA ${tx.tableNumber || '-'}${tx.customerName ? ` (${tx.customerName})` : ''}`
    : tx.orderType === 'Takeaway'
      ? `TAKEAWAY · ${tx.customerName || 'Pelanggan'}`
      : `${tx.deliveryPlatform || 'DELIVERY'} · ${tx.deliveryOrderCode || '-'}`;

  // --- BARISTA / KITCHEN CHECKER TICKET (Enlarged Modifiers for Barista Accuracy) ---
  if (ticketMode === 'kitchen') {
    const shortSeq = (tx.invoiceNumber || '').split('-').pop() || '001';
    return `
      <div class="text-black bg-white p-4">
        <div class="border-b-2 border-black pb-2 mb-2.5">
          <div class="flex items-baseline justify-between">
            <span class="text-xs font-bold uppercase tracking-wider">TIKET BARISTA / CHECKER</span>
            <span class="text-lg font-extrabold">#${escapeHtml(shortSeq)}</span>
          </div>
          <div class="mt-1 py-1.5 px-2 bg-black text-white font-extrabold text-sm uppercase tracking-wide text-center">
            ${escapeHtml(orderTarget)}
          </div>
          <div class="flex justify-between text-[11px] mt-1.5">
            <span>Waktu: ${escapeHtml(formatTimeOnly(tx.createdAt))}</span>
            <span>Kasir: ${escapeHtml(tx.cashierName)}</span>
          </div>
        </div>

        <div class="space-y-3">
          ${tx.items
            .map((item) => {
              const m = item.modifiers || {};
              const modPills = [];
              if (m.temp) modPills.push(m.temp.toUpperCase());
              if (m.size) modPills.push(m.size.toUpperCase());
              return `
                <div class="border-b border-dashed border-black pb-2.5">
                  <div class="flex items-start gap-2">
                    <span class="text-base font-extrabold">${item.qty}x</span>
                    <div class="flex-1">
                      <div class="text-sm font-extrabold leading-snug uppercase">${escapeHtml(item.name)}</div>

                      ${modPills.length > 0 ? `
                        <div class="mt-1 font-extrabold text-[13px] tracking-wide">
                          [ ${escapeHtml(modPills.join(' · '))} ]
                        </div>
                      ` : ''}

                      <div class="mt-1 space-y-0.5 text-[12.5px] font-bold">
                        ${m.milk ? `<div>• Susu: ${escapeHtml(m.milk)}</div>` : ''}
                        ${m.sugar ? `<div>• Gula: ${escapeHtml(m.sugar)}</div>` : ''}
                        ${m.temp === 'Iced' && m.ice ? `<div>• Es: ${escapeHtml(m.ice)}</div>` : ''}
                        ${m.warmOption ? `<div>• Saji: ${escapeHtml(m.warmOption)}</div>` : ''}
                        ${Array.isArray(m.extras) && m.extras.length > 0
                          ? m.extras.map((ex) => `<div>+ EXTRA: ${escapeHtml(ex.name.toUpperCase())}</div>`).join('')
                          : ''}
                      </div>

                      ${item.note ? `
                        <div class="mt-1.5 p-1.5 border border-black font-extrabold text-[12px]">
                          CATATAN: "${escapeHtml(item.note)}"
                        </div>
                      ` : ''}
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>

        <div class="pt-2 text-center text-[10px] font-bold uppercase">
          Total Item: ${tx.totalQty} · Periksa Kembali Sebelum Disajikan
        </div>
      </div>
    `;
  }

  // --- CUSTOMER RECEIPT (58mm / 80mm Standard Coffee Space Receipt) ---
  return `
    <div class="text-black bg-white p-4">
      ${tx.status === 'voided' ? `
        <div class="mb-2 py-1 px-2 border-2 border-black text-center font-extrabold text-xs uppercase">
          *** TRANSAKSI DIBATALKAN (VOID) ***
        </div>
      ` : ''}

      <!-- Store Brand Header with Monochrome Stamp Logo -->
      <div class="text-center border-b border-dashed border-black pb-2.5 mb-2.5">
        ${renderReceiptStampLogo(40)}
        <div class="font-extrabold text-base tracking-widest">${escapeHtml(s.storeName)}</div>
        <div class="text-[10.5px] font-semibold">${escapeHtml(s.storeTagline || 'Specialty Coffee & Roastery')}</div>
        <div class="text-[10px] mt-0.5 leading-snug">${escapeHtml(s.storeAddress)}</div>
        ${s.storePhone ? `<div class="text-[10px]">Telp: ${escapeHtml(s.storePhone)}</div>` : ''}
      </div>

      <!-- Meta Info -->
      <div class="text-[10.5px] space-y-0.5 border-b border-dashed border-black pb-2 mb-2.5">
        <div class="flex justify-between">
          <span>No. Struk</span>
          <span class="font-bold">${escapeHtml(tx.invoiceNumber)}</span>
        </div>
        <div class="flex justify-between">
          <span>Waktu</span>
          <span>${escapeHtml(formatDateTime(tx.createdAt))}</span>
        </div>
        <div class="flex justify-between">
          <span>Kasir</span>
          <span>${escapeHtml(tx.cashierName)}</span>
        </div>
        <div class="flex justify-between">
          <span>Tipe</span>
          <span class="font-bold text-right">${escapeHtml(orderTarget)}</span>
        </div>
      </div>

      <!-- Order Items -->
      <div class="space-y-2 border-b border-dashed border-black pb-2.5 mb-2.5">
        ${tx.items
          .map((item) => {
            const m = item.modifiers || {};
            const details = [];
            if (m.temp) details.push(m.temp);
            if (m.size) details.push(m.size);
            if (m.milk && m.milk !== 'Tanpa Susu') details.push(m.milk);
            if (m.sugar) details.push(m.sugar);
            if (m.temp === 'Iced' && m.ice) details.push(m.ice);
            if (m.warmOption) details.push(m.warmOption);

            return `
              <div>
                <div class="flex justify-between font-bold">
                  <span class="pr-2">${escapeHtml(item.name)}</span>
                  <span class="shrink-0">${formatNum(item.lineNet)}</span>
                </div>
                <div class="text-[10px] text-neutral-700">
                  ${item.qty} x ${formatNum(item.unitGross)}
                  ${item.itemDiscount > 0 ? ` (Diskon -${formatNum(item.itemDiscount)})` : ''}
                </div>
                ${details.length > 0 ? `
                  <div class="text-[10px] leading-snug">
                    - ${escapeHtml(details.join(', '))}
                  </div>
                ` : ''}
                ${Array.isArray(m.extras) && m.extras.length > 0 ? `
                  <div class="text-[10px] leading-snug">
                    + ${escapeHtml(m.extras.map((e) => e.name).join(', '))}
                  </div>
                ` : ''}
                ${item.note ? `
                  <div class="text-[10px] italic">*Catatan: ${escapeHtml(item.note)}</div>
                ` : ''}
              </div>
            `;
          })
          .join('')}
      </div>

      <!-- Totals -->
      <div class="text-[11px] space-y-0.5 border-b border-dashed border-black pb-2.5 mb-2.5">
        <div class="flex justify-between">
          <span>Subtotal (${tx.totalQty} item)</span>
          <span>${formatRp(tx.grossSubtotal)}</span>
        </div>
        ${tx.totalDiscount > 0 ? `
          <div class="flex justify-between">
            <span>Diskon${tx.orderDiscountLabel ? ` (${escapeHtml(tx.orderDiscountLabel)})` : ''}</span>
            <span>-${formatRp(tx.totalDiscount)}</span>
          </div>
        ` : ''}
        ${tx.serviceCharge > 0 ? `
          <div class="flex justify-between">
            <span>Service (${tx.serviceRate}%)</span>
            <span>${formatRp(tx.serviceCharge)}</span>
          </div>
        ` : ''}
        <div class="flex justify-between">
          <span>PB1 (${tx.taxRate}%)</span>
          <span>${formatRp(tx.taxAmount)}</span>
        </div>
        <div class="flex justify-between font-extrabold text-sm pt-1 border-t border-black mt-1">
          <span>TOTAL</span>
          <span>${formatRp(tx.grandTotal)}</span>
        </div>
      </div>

      <!-- Payment Info -->
      <div class="text-[10.5px] space-y-0.5 border-b border-dashed border-black pb-2.5 mb-2.5">
        <div class="flex justify-between font-bold">
          <span>Metode Bayar</span>
          <span>${escapeHtml(tx.paymentChannel || tx.paymentMethod)}</span>
        </div>
        ${Array.isArray(tx.splitPayments) ? tx.splitPayments
          .map(
            (sp, i) => `
            <div class="flex justify-between text-[10px]">
              <span>• Bagian ${i + 1} (${escapeHtml(sp.method)})</span>
              <span>${formatRp(sp.amount)}</span>
            </div>
          `
          )
          .join('') : ''}
        <div class="flex justify-between">
          <span>Dibayar</span>
          <span>${formatRp(tx.paidAmount)}</span>
        </div>
        <div class="flex justify-between">
          <span>Kembalian</span>
          <span>${formatRp(tx.changeAmount || 0)}</span>
        </div>
        ${tx.referenceCode ? `
          <div class="flex justify-between text-[10px]">
            <span>Ref / Approval</span>
            <span>${escapeHtml(tx.referenceCode)}</span>
          </div>
        ` : ''}
      </div>

      <!-- WiFi & Footer -->
      <div class="text-center text-[10px] space-y-1">
        ${s.wifiSsid ? `
          <div class="py-1.5 px-2 border border-black rounded">
            <div class="font-bold">FREE WIFI KEDAI</div>
            <div>SSID: <span class="font-bold">${escapeHtml(s.wifiSsid)}</span></div>
            <div>Pass: <span class="font-bold">${escapeHtml(s.wifiPass)}</span></div>
          </div>
        ` : ''}
        <p class="pt-1 leading-snug">${escapeHtml(s.footerNote || 'Terima kasih atas kunjungan Anda.')}</p>
      </div>
    </div>
  `;
}

export function triggerThermalPrint(htmlContent, paperSize = '80mm') {
  const printRoot = document.getElementById('thermal-print-root');
  if (!printRoot) return;
  const widthClass = paperSize === '58mm' ? 'print-58mm' : 'print-80mm';
  printRoot.innerHTML = `<div class="${widthClass}">${htmlContent}</div>`;
  window.print();
}

export function renderReceiptModal(modalState) {
  const { transaction: tx, ticketMode = 'customer', paperSize = store.settings.defaultPaperSize || '80mm' } = modalState;
  const ticketHtml = buildThermalTicketMarkup(tx, ticketMode);

  return `
    <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-espresso/45 backdrop-blur-[2px] p-0 sm:p-5">
      <div class="w-full sm:max-w-lg max-h-[94dvh] flex flex-col rounded-t-2xl sm:rounded-2xl modal-surface overflow-hidden animate-fade-up">
        <!-- Header -->
        <div class="px-6 py-5 border-b border-latte flex items-center justify-between gap-4">
          <div>
            <h3 class="text-[16px] font-semibold text-espresso">Transaksi Selesai · ${escapeHtml(tx.invoiceNumber)}</h3>
            <p class="text-[13px] text-mocha mt-0.5">
              Kembalian: <span class="num-tabular font-semibold text-espresso">${formatRp(tx.changeAmount || 0)}</span>
            </p>
          </div>
          <button
            type="button"
            data-action="close-modal"
            class="w-9 h-9 rounded-lg hover:bg-foam text-mocha hover:text-espresso flex items-center justify-center transition"
          >
            ${icon('x', 18)}
          </button>
        </div>

        <!-- Mode & Paper Size Controls -->
        <div class="px-6 py-3 bg-foam border-b border-latte flex flex-wrap items-center justify-between gap-2.5">
          <div class="inline-flex rounded-lg bg-oat p-0.5 border border-latte">
            <button
              type="button"
              data-receipt-action="set-ticket-mode"
              data-value="customer"
              class="px-3 py-1.5 rounded-md text-xs font-medium transition ${
                ticketMode === 'customer' ? 'bg-paper text-espresso font-semibold shadow-2xs' : 'text-mocha hover:text-espresso'
              }"
            >
              Struk Pelanggan
            </button>
            <button
              type="button"
              data-receipt-action="set-ticket-mode"
              data-value="kitchen"
              class="px-3 py-1.5 rounded-md text-xs font-medium transition ${
                ticketMode === 'kitchen' ? 'bg-paper text-espresso font-semibold shadow-2xs' : 'text-mocha hover:text-espresso'
              }"
            >
              Tiket Barista
            </button>
          </div>

          <div class="inline-flex rounded-lg bg-oat p-0.5 border border-latte">
            ${['58mm', '80mm']
              .map(
                (sz) => `
                <button
                  type="button"
                  data-receipt-action="set-paper-size"
                  data-value="${sz}"
                  class="num-tabular px-2.5 py-1.5 rounded-md text-xs font-medium transition ${
                    paperSize === sz ? 'bg-paper text-espresso font-semibold shadow-2xs' : 'text-mocha hover:text-espresso'
                  }"
                >
                  ${sz}
                </button>
              `
              )
              .join('')}
          </div>
        </div>

        <!-- Scrollable Receipt Paper Preview -->
        <div class="flex-1 overflow-y-auto p-6 flex justify-center bg-foam/70">
          <div class="shadow-sm border border-latte bg-white h-fit ${paperSize === '58mm' ? 'thermal-paper-58' : 'thermal-paper-80'}">
            ${ticketHtml}
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="px-6 py-4 bg-paper border-t border-latte flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            data-action="close-modal"
            class="h-10 px-4 rounded-lg border border-latte bg-paper hover:bg-foam text-[13px] font-medium text-espresso transition"
          >
            Pesanan Baru
          </button>

          <div class="flex items-center gap-2">
            <button
              type="button"
              data-receipt-action="print-kitchen"
              class="h-10 px-4 rounded-lg border border-latte bg-paper hover:bg-foam text-[13px] font-medium text-espresso transition"
            >
              Cetak Tiket Bar
            </button>

            <button
              type="button"
              data-receipt-action="print-current"
              class="h-10 px-5 rounded-xl btn-roast text-[13px] font-semibold"
            >
              Cetak Struk (${paperSize})
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}
