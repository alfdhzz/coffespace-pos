/**
 * Bespoke "Coffee Space" Brand Emblem (Orbital Coffee Bean Crest)
 * - Full-color gradient badge for Navbar & UI
 * - Subtle watermark variant for empty states
 * - Monochrome stamp variant for 58mm / 80mm thermal receipts
 */
let uidCounter = 0;

export function renderBrandLogo(size = 36, className = '') {
  const uid = `cs-logo-${++uidCounter}`;
  return `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="${size}"
      height="${size}"
      viewBox="0 0 48 48"
      fill="none"
      class="inline-block shrink-0 ${className}"
      aria-label="Coffee Space Logo"
    >
      <defs>
        <linearGradient id="${uid}-bg" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#4A3A34"/>
          <stop offset="55%" stop-color="#77574A"/>
          <stop offset="100%" stop-color="#A8836C"/>
        </linearGradient>
        <linearGradient id="${uid}-orbit" x1="8" y1="34" x2="40" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#D0AE92"/>
          <stop offset="55%" stop-color="#F9F2E4"/>
          <stop offset="100%" stop-color="#EBD7BE"/>
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#${uid}-bg)"/>
      <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="11.25" stroke="#F9F2E4" stroke-opacity="0.24" stroke-width="1"/>

      <path
        d="M10.4 31.2 C7.8 26.3, 12.6 18.8, 21.1 14.3 C29.6 9.8, 38.6 10.1, 41.2 15.0"
        stroke="url(#${uid}-orbit)"
        stroke-width="1.65"
        stroke-linecap="round"
        opacity="0.55"
      />

      <g transform="rotate(-26 24 24)">
        <ellipse cx="24" cy="24" rx="7.8" ry="10.8" fill="#F9F2E4"/>
        <path
          d="M24 13.2 C21.2 18.2, 26.8 29.8, 24 34.8"
          stroke="#4A3A34"
          stroke-width="2.2"
          stroke-linecap="round"
        />
      </g>

      <path
        d="M41.2 15.0 C43.8 19.9, 39.0 27.4, 30.5 31.9 C22.0 36.4, 13.0 36.1, 10.4 31.2"
        stroke="url(#${uid}-orbit)"
        stroke-width="1.85"
        stroke-linecap="round"
      />

      <path
        d="M36.8 9.2 L37.55 11.25 L39.6 12.0 L37.55 12.75 L36.8 14.8 L36.05 12.75 L34.0 12.0 L36.05 11.25 Z"
        fill="#F9F2E4"
      />
    </svg>
  `;
}

/**
 * Monochrome Stamp Version specifically for Thermal Paper Receipts (58mm / 80mm)
 */
export function renderReceiptStampLogo(size = 40) {
  return `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="${size}"
      height="${size}"
      viewBox="0 0 48 48"
      fill="none"
      class="mx-auto block mb-1.5"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="21" stroke="#000000" stroke-width="1.5"/>
      <path
        d="M11.2 30.8 C8.8 26.2, 13.3 19.2, 21.3 15.0 C29.3 10.8, 37.8 11.0, 40.2 15.6"
        stroke="#000000"
        stroke-width="1.4"
        stroke-linecap="round"
        stroke-dasharray="2 2"
      />
      <g transform="rotate(-26 24 24)">
        <ellipse cx="24" cy="24" rx="7.2" ry="10.2" fill="#FFFFFF" stroke="#000000" stroke-width="1.8"/>
        <path
          d="M24 14.0 C21.4 18.6, 26.6 29.4, 24 34.0"
          stroke="#000000"
          stroke-width="1.8"
          stroke-linecap="round"
        />
      </g>
      <path
        d="M40.2 15.6 C42.6 20.2, 38.1 27.2, 30.1 31.4 C22.1 35.6, 13.6 35.4, 11.2 30.8"
        stroke="#000000"
        stroke-width="1.6"
        stroke-linecap="round"
      />
    </svg>
  `;
}
