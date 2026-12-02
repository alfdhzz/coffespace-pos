import { icon } from './icons.js';

/**
 * Format integer amount to Indonesian Rupiah (Rp 24.000)
 */
export function formatRp(amount) {
  const num = Math.round(Number(amount) || 0);
  const abs = Math.abs(num);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return num < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

/**
 * Format raw number with thousand dots (24.000)
 */
export function formatNum(amount) {
  const num = Math.round(Number(amount) || 0);
  const abs = Math.abs(num);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return num < 0 ? `-${formatted}` : formatted;
}

/**
 * Format ISO timestamp to concise Indonesian date + time
 */
export function formatDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return (
    d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }) +
    ', ' +
    d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })
  );
}

export function formatTimeOnly(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function toLocalDateKey(iso) {
  const d = iso ? new Date(iso) : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Generate Invoice ID e.g. CS-20261202-0001
 */
export function generateInvoiceNumber(existingTransactions = []) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const datePart = `${y}${m}${d}`;
  const prefix = `CS-${datePart}-`;

  const todayCount = existingTransactions.filter(
    (t) => typeof t.invoiceNumber === 'string' && t.invoiceNumber.startsWith(prefix)
  ).length;

  const seq = String(todayCount + 1).padStart(4, '0');
  return `${prefix}${seq}`;
}

/**
 * Safe HTML escape to avoid XSS when rendering user inputs
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Deterministic crisp SVG QRIS Matrix Generator
 */
export function generateQrisSvg(payloadString = 'COFFEESPACE-QRIS', size = 196) {
  const modules = 25;
  const grid = Array.from({ length: modules }, () => Array(modules).fill(false));

  const drawFinder = (r0, c0) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isBorder || isInner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, modules - 7);
  drawFinder(modules - 7, 0);

  for (let r = 16; r <= 20; r++) {
    for (let c = 16; c <= 20; c++) {
      const isBorder = r === 16 || r === 20 || c === 16 || c === 20;
      const isCenter = r === 18 && c === 18;
      grid[r][c] = isBorder || isCenter;
    }
  }

  for (let i = 8; i < modules - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  let hash = 2166136261;
  for (let i = 0; i < payloadString.length; i++) {
    hash ^= payloadString.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isReserved = (r, c) => {
    if (r <= 7 && c <= 7) return true;
    if (r <= 7 && c >= modules - 8) return true;
    if (r >= modules - 8 && c <= 7) return true;
    if (r >= 16 && r <= 20 && c >= 16 && c <= 20) return true;
    if (r === 6 || c === 6) return true;
    if (r >= 10 && r <= 14 && c >= 10 && c <= 14) return true;
    return false;
  };

  let state = hash >>> 0 || 123456789;
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (isReserved(r, c)) continue;
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      grid[r][c] = (state >>> 0) % 11 < 5;
    }
  }

  const cell = size / (modules + 2);
  let rects = '';
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (grid[r][c]) {
        const x = ((c + 1) * cell).toFixed(2);
        const y = ((r + 1) * cell).toFixed(2);
        const w = (cell + 0.25).toFixed(2);
        rects += `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="1.1" fill="#4A3A34"/>`;
      }
    }
  }

  const centerPos = (11 * cell).toFixed(2);
  const centerSize = (5 * cell).toFixed(2);

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="mx-auto block">
      <rect width="${size}" height="${size}" rx="10" fill="#FFFFFF"/>
      ${rects}
      <rect x="${centerPos}" y="${centerPos}" width="${centerSize}" height="${centerSize}" rx="4" fill="#4A3A34"/>
      <text x="${size / 2}" y="${size / 2 + 3.5}" text-anchor="middle" fill="#F9F2E4" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="10">QRIS</text>
    </svg>
  `;
}

/**
 * Download text content as a file (CSV or JSON)
 */
export function downloadFile(filename, content, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Refined Coffee Space Toast Alert Notification
 * Harmonizes with the warm #4A3A34 - #F9F2E4 gradient aesthetic, includes semantic icon & manual close.
 */
export function showToast(message, type = 'default', customTitle = '') {
  const root = document.getElementById('toast-root');
  if (!root) return;

  // Keep stack tidy (max 3 simultaneous toasts)
  while (root.children.length >= 3) {
    root.firstElementChild?.remove();
  }

  const variants = {
    default: {
      title: customTitle || 'Informasi',
      iconName: 'coffee',
      accentBar: 'bg-mocha',
      iconStyle: 'bg-oat text-espresso',
    },
    success: {
      title: customTitle || 'Berhasil',
      iconName: 'check',
      accentBar: 'bg-success',
      iconStyle: 'bg-success-bg text-success',
    },
    warning: {
      title: customTitle || 'Perhatian',
      iconName: 'alert',
      accentBar: 'bg-warning',
      iconStyle: 'bg-warning-bg text-warning',
    },
    danger: {
      title: customTitle || 'Tidak Dapat Diproses',
      iconName: 'ban',
      accentBar: 'bg-danger',
      iconStyle: 'bg-danger-bg text-danger',
    },
  };

  const v = variants[type] || variants.default;

  const el = document.createElement('div');
  el.setAttribute('role', type === 'danger' || type === 'warning' ? 'alert' : 'status');
  el.className =
    'pointer-events-auto relative overflow-hidden rounded-xl modal-surface pl-4 pr-3 py-3 flex items-start gap-3 animate-fade-up';

  el.innerHTML = `
    <span class="absolute left-0 inset-y-0 w-1 ${v.accentBar}"></span>
    <span class="w-7 h-7 rounded-lg ${v.iconStyle} flex items-center justify-center shrink-0 mt-0.5">
      ${icon(v.iconName, 15)}
    </span>
    <div class="flex-1 min-w-0 pr-1">
      <p class="text-[12.5px] font-semibold text-espresso leading-snug">${escapeHtml(v.title)}</p>
      <p class="text-[12.5px] text-mocha leading-relaxed mt-0.5">${escapeHtml(message)}</p>
    </div>
    <button
      type="button"
      class="toast-close-btn w-6 h-6 rounded-md hover:bg-oat/60 text-mocha hover:text-espresso flex items-center justify-center shrink-0 transition"
      aria-label="Tutup notifikasi"
    >
      ${icon('x', 13)}
    </button>
  `;

  let removed = false;
  const dismiss = () => {
    if (removed) return;
    removed = true;
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
    el.style.transition = 'opacity 0.18s ease, transform 0.18s ease';
    setTimeout(() => el.remove(), 200);
  };

  el.querySelector('.toast-close-btn')?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    dismiss();
  });

  root.appendChild(el);
  setTimeout(dismiss, type === 'danger' || type === 'warning' ? 3800 : 2800);
}

/**
 * Custom Branded Confirmation / Alert Modal Dialog
 * Replaces native browser window.confirm() & window.alert() with a cohesive Coffee Space dialog.
 *
 * @param {Object} options
 * @param {string} options.title
 * @param {string} options.message
 * @param {string} [options.detail] - Optional highlighted callout text
 * @param {string} [options.confirmText='Ya, Lanjutkan']
 * @param {string|null} [options.cancelText='Batal'] - Pass null for single-button alert mode
 * @param {'roast'|'danger'|'warning'} [options.variant='roast']
 * @returns {Promise<boolean>}
 */
export function confirmDialog({
  title,
  message,
  detail = '',
  confirmText = 'Ya, Lanjutkan',
  cancelText = 'Batal',
  variant = 'roast',
}) {
  return new Promise((resolve) => {
    const root = document.getElementById('dialog-root');
    if (!root) {
      resolve(window.confirm(`${title}\n\n${message}`));
      return;
    }

    const badgeMap = {
      roast: { ic: 'alert', cls: 'bg-oat text-espresso' },
      warning: { ic: 'alert', cls: 'bg-warning-bg text-warning' },
      danger: { ic: 'ban', cls: 'bg-danger-bg text-danger' },
    };
    const btnMap = {
      roast: 'btn-roast',
      warning: 'btn-roast',
      danger: 'bg-danger hover:opacity-92 text-white shadow-xs',
    };

    const badge = badgeMap[variant] || badgeMap.roast;
    const confirmBtnCls = btnMap[variant] || btnMap.roast;

    const wrapper = document.createElement('div');
    wrapper.className =
      'fixed inset-0 z-[85] flex items-center justify-center bg-espresso/50 backdrop-blur-[2px] p-4';

    wrapper.innerHTML = `
      <div
        role="alertdialog"
        aria-modal="true"
        class="w-full max-w-md rounded-2xl modal-surface overflow-hidden animate-fade-up"
      >
        <div class="px-6 pt-6 pb-5 flex items-start gap-4">
          <span class="w-10 h-10 rounded-xl ${badge.cls} flex items-center justify-center shrink-0 mt-0.5">
            ${icon(badge.ic, 19)}
          </span>
          <div class="flex-1 min-w-0">
            <h3 class="text-[16.5px] font-semibold text-espresso leading-snug">
              ${escapeHtml(title)}
            </h3>
            <p class="text-[13.5px] text-mocha leading-relaxed mt-1.5">
              ${escapeHtml(message)}
            </p>
            ${detail ? `
              <div class="mt-3 px-3.5 py-2.5 rounded-xl bg-sand-gradient text-[12.5px] font-medium text-espresso leading-relaxed">
                ${escapeHtml(detail)}
              </div>
            ` : ''}
          </div>
        </div>

        <div class="px-6 py-4 bg-sand-gradient border-t border-latte/65 flex items-center justify-end gap-2.5">
          ${cancelText !== null ? `
            <button
              type="button"
              data-dialog-cancel
              class="h-10 px-4 rounded-xl border border-latte/80 bg-paper/90 hover:bg-paper text-[13px] font-medium text-espresso transition"
            >
              ${escapeHtml(cancelText)}
            </button>
          ` : ''}
          <button
            type="button"
            data-dialog-confirm
            class="h-10 px-5 rounded-xl ${confirmBtnCls} text-[13px] font-semibold transition"
          >
            ${escapeHtml(confirmText)}
          </button>
        </div>
      </div>
    `;

    const cleanup = (result) => {
      document.removeEventListener('keydown', onKey);
      wrapper.remove();
      resolve(result);
    };

    const onKey = (ev) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        cleanup(false);
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        cleanup(true);
      }
    };

    wrapper.addEventListener('click', (ev) => {
      if (ev.target === wrapper) cleanup(false);
    });
    wrapper.querySelector('[data-dialog-cancel]')?.addEventListener('click', () => cleanup(false));
    wrapper.querySelector('[data-dialog-confirm]')?.addEventListener('click', () => cleanup(true));

    document.addEventListener('keydown', onKey, true);
    root.appendChild(wrapper);
    wrapper.querySelector('[data-dialog-confirm]')?.focus();
  });
}
