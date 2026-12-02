import { store } from '../state/store.js';
import { formatRp, escapeHtml, generateQrisSvg } from '../utils/helpers.js';
import { icon } from '../utils/icons.js';

export function createCheckoutDraft() {
  const totals = store.getCartTotals();
  const half = Math.floor(totals.grandTotal / 2000) * 1000;
  return {
    method: 'Cash',
    cashReceived: totals.grandTotal,
    cardType: 'Debit BCA',
    ewalletType: 'GoPay',
    referenceCode: '',
    split1Method: 'Cash',
    split1Amount: half > 0 ? half : Math.round(totals.grandTotal / 2),
    split1CashTendered: half > 0 ? half : Math.round(totals.grandTotal / 2),
    split2Method: 'QRIS',
    splitRefCode: '',
  };
}

export function validateAndBuildPayment(draft) {
  const totals = store.getCartTotals();
  const grandTotal = totals.grandTotal;

  if (draft.method === 'Cash') {
    const paid = Math.round(Number(draft.cashReceived) || 0);
    if (paid < grandTotal) {
      return {
        valid: false,
        reason: `Kurang ${formatRp(grandTotal - paid)}`,
      };
    }
    return {
      valid: true,
      payload: {
        paymentMethod: 'Cash',
        paymentChannel: 'Tunai',
        paidAmount: paid,
        changeAmount: paid - grandTotal,
        referenceCode: '',
        splitPayments: null,
      },
    };
  }

  if (draft.method === 'QRIS') {
    return {
      valid: true,
      payload: {
        paymentMethod: 'QRIS',
        paymentChannel: 'QRIS',
        paidAmount: grandTotal,
        changeAmount: 0,
        referenceCode: draft.referenceCode.trim() || `QR-${Date.now().toString().slice(-6)}`,
        splitPayments: null,
      },
    };
  }

  if (draft.method === 'Card') {
    return {
      valid: true,
      payload: {
        paymentMethod: 'Card',
        paymentChannel: draft.cardType,
        paidAmount: grandTotal,
        changeAmount: 0,
        referenceCode: draft.referenceCode.trim(),
        splitPayments: null,
      },
    };
  }

  if (draft.method === 'E-Wallet') {
    return {
      valid: true,
      payload: {
        paymentMethod: 'E-Wallet',
        paymentChannel: draft.ewalletType,
        paidAmount: grandTotal,
        changeAmount: 0,
        referenceCode: draft.referenceCode.trim(),
        splitPayments: null,
      },
    };
  }

  const amt1 = Math.round(Number(draft.split1Amount) || 0);
  const amt2 = grandTotal - amt1;
  if (amt1 <= 0 || amt2 <= 0) {
    return {
      valid: false,
      reason: 'Nominal Bagian 1 harus di antara Rp 1 dan total tagihan.',
    };
  }

  let change = 0;
  let totalPaid = grandTotal;
  if (draft.split1Method === 'Cash') {
    const tendered = Math.round(Number(draft.split1CashTendered) || 0);
    if (tendered < amt1) {
      return {
        valid: false,
        reason: `Tunai Bagian 1 kurang ${formatRp(amt1 - tendered)}`,
      };
    }
    change = tendered - amt1;
    totalPaid = tendered + amt2;
  }

  return {
    valid: true,
    payload: {
      paymentMethod: 'Split Bill',
      paymentChannel: `${draft.split1Method} + ${draft.split2Method}`,
      paidAmount: totalPaid,
      changeAmount: change,
      referenceCode: draft.splitRefCode.trim(),
      splitPayments: [
        { method: draft.split1Method, amount: amt1 },
        { method: draft.split2Method, amount: amt2 },
      ],
    },
  };
}

export function renderCheckoutModal(draft) {
  const totals = store.getCartTotals();
  const grandTotal = totals.grandTotal;
  const validation = validateAndBuildPayment(draft);

  const quickCashList = [
    { label: 'Uang Pas', value: grandTotal },
    { label: 'Rp 20.000', value: 20000 },
    { label: 'Rp 50.000', value: 50000 },
    { label: 'Rp 100.000', value: 100000 },
  ];
  if (grandTotal > 100000) {
    const nextFifty = Math.ceil(grandTotal / 50000) * 50000;
    if (!quickCashList.some((q) => q.value === nextFifty)) {
      quickCashList.push({ label: formatRp(nextFifty), value: nextFifty });
    }
  }

  const cashDiff = Math.round(Number(draft.cashReceived) || 0) - grandTotal;
  const split2Amount = Math.max(0, grandTotal - Math.round(Number(draft.split1Amount) || 0));

  return `
    <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-espresso/45 backdrop-blur-[2px] p-0 sm:p-5">
      <div class="w-full sm:max-w-lg max-h-[93dvh] flex flex-col rounded-t-2xl sm:rounded-2xl modal-surface overflow-hidden animate-fade-up">
        <!-- Header with Signature Roast Gradient -->
        <div class="px-6 py-5 bg-roast-banner flex items-center justify-between">
          <div>
            <p class="text-xs text-oat/90">Total Tagihan · ${escapeHtml(store.cart.orderType)}</p>
            <h3 class="num-tabular text-2xl font-bold text-foam mt-0.5">${formatRp(grandTotal)}</h3>
          </div>
          <button
            type="button"
            data-action="close-modal"
            class="w-9 h-9 rounded-lg bg-foam/15 hover:bg-foam/25 text-foam flex items-center justify-center transition"
            aria-label="Tutup"
          >
            ${icon('x', 18)}
          </button>
        </div>

        <!-- Body -->
        <div class="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          <!-- Payment Method Switcher -->
          <div>
            <label class="block text-[13px] font-medium text-mocha mb-2">Metode Pembayaran</label>
            <div class="grid grid-cols-3 sm:grid-cols-5 gap-2">
              ${[
                { id: 'Cash', label: 'Tunai' },
                { id: 'QRIS', label: 'QRIS' },
                { id: 'Card', label: 'Kartu EDC' },
                { id: 'E-Wallet', label: 'E-Wallet' },
                { id: 'Split Bill', label: 'Split Bill' },
              ]
                .map((pm) => {
                  const active = draft.method === pm.id;
                  return `
                    <button
                      type="button"
                      data-pay-action="set-method"
                      data-value="${pm.id}"
                      class="h-10 px-2 rounded-lg text-[13px] font-medium transition ${
                        active
                          ? 'btn-roast font-semibold'
                          : 'bg-paper/90 border border-latte/80 text-espresso hover:bg-foam'
                      }"
                    >
                      ${pm.label}
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>

          <!-- 1. CASH -->
          ${draft.method === 'Cash' ? `
            <div class="space-y-4">
              <div>
                <label class="block text-[13px] font-medium text-mocha mb-2">Uang Diterima (Rp)</label>
                <input
                  id="checkout-cash-input"
                  type="number"
                  min="0"
                  step="500"
                  data-pay-input="cash-received"
                  value="${draft.cashReceived}"
                  class="num-tabular w-full h-12 px-4 rounded-lg bg-paper border border-latte/85 focus:border-mocha text-lg font-semibold text-espresso focus:outline-none transition"
                />
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                ${quickCashList
                  .map(
                    (qc) => `
                    <button
                      type="button"
                      data-pay-action="quick-cash"
                      data-value="${qc.value}"
                      class="h-10 px-3 rounded-lg border text-[13px] num-tabular transition ${
                        Number(draft.cashReceived) === qc.value
                          ? 'bg-sand-gradient border-mocha text-espresso font-semibold'
                          : 'bg-paper/90 border-latte/80 text-espresso hover:bg-foam font-medium'
                      }"
                    >
                      ${qc.label}
                    </button>
                  `
                  )
                  .join('')}
              </div>

              <div
                id="checkout-change-box"
                class="px-4 py-3.5 rounded-lg border flex items-center justify-between gap-4 ${
                  cashDiff >= 0
                    ? 'bg-success-bg border-success/25 text-success'
                    : 'bg-danger-bg border-danger/25 text-danger'
                }"
              >
                <span class="text-[13.5px] font-medium">
                  ${cashDiff >= 0 ? 'Kembalian' : 'Nominal Kurang'}
                </span>
                <span class="num-tabular text-lg font-bold shrink-0">
                  ${formatRp(Math.abs(cashDiff))}
                </span>
              </div>
            </div>
          ` : ''}

          <!-- 2. QRIS -->
          ${draft.method === 'QRIS' ? `
            <div class="p-5 rounded-xl bg-sand-gradient text-center space-y-4">
              <div class="inline-block p-3 rounded-xl bg-paper border border-latte/75 shadow-xs">
                ${generateQrisSvg(`COFFEESPACE|${grandTotal}|${store.cart.tableNumber}`, 184)}
              </div>
              <div>
                <p class="num-tabular text-lg font-bold text-espresso">${formatRp(grandTotal)}</p>
                <p class="text-xs text-mocha mt-0.5">Pindai melalui aplikasi bank atau e-wallet</p>
              </div>
              <div class="text-left pt-2">
                <label class="block text-xs text-mocha mb-1.5">Nomor Referensi (Opsional)</label>
                <input
                  type="text"
                  data-pay-input="ref-code"
                  value="${escapeHtml(draft.referenceCode)}"
                  placeholder="Otomatis jika dikosongkan"
                  class="w-full h-10 px-3 rounded-lg bg-paper border border-latte/80 text-[13.5px] text-espresso focus:outline-none focus:border-mocha"
                />
              </div>
            </div>
          ` : ''}

          <!-- 3. CARD -->
          ${draft.method === 'Card' ? `
            <div class="space-y-4">
              <div>
                <label class="block text-[13px] font-medium text-mocha mb-2">Jenis Kartu / EDC</label>
                <div class="grid grid-cols-2 gap-2.5">
                  ${['Debit BCA', 'Debit Mandiri', 'Debit BNI / BRI', 'Kartu Kredit']
                    .map(
                      (ct) => `
                      <button
                        type="button"
                        data-pay-action="set-card-type"
                        data-value="${ct}"
                        class="h-11 px-3.5 rounded-lg text-[13.5px] text-left transition ${
                          draft.cardType === ct
                            ? 'btn-roast font-semibold'
                            : 'bg-paper/90 border border-latte/80 text-espresso hover:bg-foam font-medium'
                        }"
                      >
                        ${ct}
                      </button>
                    `
                    )
                    .join('')}
                </div>
              </div>

              <div>
                <label class="block text-[13px] font-medium text-mocha mb-2">Approval Code (Opsional)</label>
                <input
                  type="text"
                  data-pay-input="ref-code"
                  value="${escapeHtml(draft.referenceCode)}"
                  placeholder="6 digit kode approval EDC"
                  class="w-full h-10 px-3.5 rounded-lg bg-paper border border-latte/80 text-[13.5px] text-espresso focus:outline-none focus:border-mocha"
                />
              </div>
            </div>
          ` : ''}

          <!-- 4. E-WALLET -->
          ${draft.method === 'E-Wallet' ? `
            <div class="space-y-4">
              <div>
                <label class="block text-[13px] font-medium text-mocha mb-2">Dompet Digital</label>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  ${['GoPay', 'OVO', 'DANA', 'ShopeePay']
                    .map(
                      (ew) => `
                      <button
                        type="button"
                        data-pay-action="set-ewallet-type"
                        data-value="${ew}"
                        class="h-11 px-3 rounded-lg text-[13.5px] text-center transition ${
                          draft.ewalletType === ew
                            ? 'btn-roast font-semibold'
                            : 'bg-paper/90 border border-latte/80 text-espresso hover:bg-foam font-medium'
                        }"
                      >
                        ${ew}
                      </button>
                    `
                    )
                    .join('')}
                </div>
              </div>

              <div>
                <label class="block text-[13px] font-medium text-mocha mb-2">Nomor Referensi (Opsional)</label>
                <input
                  type="text"
                  data-pay-input="ref-code"
                  value="${escapeHtml(draft.referenceCode)}"
                  placeholder="ID referensi pembayaran"
                  class="w-full h-10 px-3.5 rounded-lg bg-paper border border-latte/80 text-[13.5px] text-espresso focus:outline-none focus:border-mocha"
                />
              </div>
            </div>
          ` : ''}

          <!-- 5. SPLIT BILL -->
          ${draft.method === 'Split Bill' ? `
            <div class="space-y-4">
              <div class="p-4 rounded-xl bg-sand-gradient space-y-3">
                <div class="flex items-center justify-between text-[13px]">
                  <span class="font-semibold text-espresso">Pembayaran 1</span>
                  <span class="text-mocha">Masukkan nominal</span>
                </div>
                <div class="grid grid-cols-12 gap-2.5">
                  <div class="col-span-5">
                    <select
                      data-pay-input="split1-method"
                      class="w-full h-10 px-3 rounded-lg bg-paper border border-latte/80 text-[13.5px] font-medium text-espresso"
                    >
                      ${['Cash', 'QRIS', 'Card', 'E-Wallet']
                        .map((m) => `<option value="${m}" ${draft.split1Method === m ? 'selected' : ''}>${m}</option>`)
                        .join('')}
                    </select>
                  </div>
                  <div class="col-span-7">
                    <input
                      type="number"
                      min="1000"
                      max="${Math.max(1000, grandTotal - 1000)}"
                      step="1000"
                      data-pay-input="split1-amount"
                      value="${draft.split1Amount}"
                      class="num-tabular w-full h-10 px-3 rounded-lg bg-paper border border-latte/80 text-[14px] font-semibold text-espresso"
                    />
                  </div>
                </div>
                ${draft.split1Method === 'Cash' ? `
                  <div>
                    <label class="block text-xs text-mocha mb-1">Tunai Diterima (Bagian 1)</label>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      data-pay-input="split1-tendered"
                      value="${draft.split1CashTendered}"
                      class="num-tabular w-full h-10 px-3 rounded-lg bg-paper border border-latte/80 text-[13.5px] font-semibold text-espresso"
                    />
                  </div>
                ` : ''}
              </div>

              <div class="p-4 rounded-xl bg-paper/90 border border-latte/80 space-y-3">
                <div class="flex items-center justify-between">
                  <span class="text-[13px] font-semibold text-espresso">Pembayaran 2 (Sisa)</span>
                  <span id="split2-remaining-label" class="num-tabular text-[15px] font-bold text-espresso">
                    ${formatRp(split2Amount)}
                  </span>
                </div>
                <div class="grid grid-cols-12 gap-2.5">
                  <div class="col-span-5">
                    <select
                      data-pay-input="split2-method"
                      class="w-full h-10 px-3 rounded-lg bg-paper border border-latte/80 text-[13.5px] font-medium text-espresso"
                    >
                      ${['QRIS', 'Card', 'E-Wallet', 'Cash']
                        .map((m) => `<option value="${m}" ${draft.split2Method === m ? 'selected' : ''}>${m}</option>`)
                        .join('')}
                    </select>
                  </div>
                  <div class="col-span-7">
                    <input
                      type="text"
                      data-pay-input="split-ref"
                      value="${escapeHtml(draft.splitRefCode)}"
                      placeholder="Catatan / Ref (Opsional)"
                      class="w-full h-10 px-3 rounded-lg bg-paper border border-latte/80 text-[13.5px] text-espresso"
                    />
                  </div>
                </div>
              </div>
            </div>
          ` : ''}
        </div>

        <!-- Footer -->
        <div class="px-6 py-4 bg-sand-gradient border-t border-latte/65 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <p id="checkout-validation-hint" class="text-xs ${validation.valid ? 'text-mocha' : 'text-danger font-medium'}">
            ${validation.valid
              ? 'Tekan Enter untuk konfirmasi pembayaran.'
              : escapeHtml(validation.reason)}
          </p>
          <button
            id="checkout-confirm-btn"
            type="button"
            data-pay-action="confirm-payment"
            ${!validation.valid ? 'disabled' : ''}
            class="h-11 px-6 rounded-xl btn-roast font-semibold text-[14px] shrink-0"
          >
            Selesaikan Pembayaran
          </button>
        </div>
      </div>
    </div>
  `;
}
