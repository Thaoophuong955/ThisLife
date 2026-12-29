/* fold27.js — thư mục có họa tiết và màu, vẽ bằng SVG. Fold.svg(họa tiết, màu) */
(function () {
  'use strict';
  let uid = 0;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (h, t, k) => { const a = rgb(h), b = rgb(t); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const lum = h => { const [r, g, b] = rgb(h); return (r * .299 + g * .587 + b * .114) / 255; };
  const PAT = {
    none: ['Trơn', () => null],
    dots: ['Chấm bi', (c, i) => [26, 26, `<g fill="${i}"><circle cx="6" cy="6" r="3.6"/><circle cx="19" cy="19" r="3.6"/></g>`]],
    stripe: ['Sọc chéo', (c, i) => [18, 18, `<rect width="9" height="18" fill="${i}" opacity=".62"/>`, 'rotate(38)']],
    pin: ['Sọc mảnh', (c, i) => [16, 16, `<path d="M4 0v16M8 0v16" stroke="${i}" stroke-width="1.3"/>`]],
    ging: ['Ca rô', (c, i) => [24, 24, `<g fill="${i}" opacity=".45"><path d="M0 0h12v24H0z"/><path d="M0 0h24v12H0z"/></g>`]],
    plaid: ['Kẻ tartan', (c, i) => [40, 40, `<g fill="${i}"><path opacity=".28" d="M6 0h14v40H6z"/><path opacity=".28" d="M0 6h40v14H0z"/><path opacity=".7" d="M29 0h1.600v40H29zM0 29h40v1.600H0zM12 0h1v40h-1zM0 12h40v1H0z"/></g>`]],
    heart: ['Trái tim', (c, i) => [34, 30, `<g fill="${i}"><path id="h" d="M9 14C2 8 4 3 7 3c1.600 0 2 1.400 2 1.400S9.500 3 11 3c3 0 5 5-2 11z"/><path transform="translate(17 14)" d="M9 14C2 8 4 3 7 3c1.600 0 2 1.400 2 1.400S9.500 3 11 3c3 0 5 5-2 11z"/></g>`]],
    leo: ['Da báo', (c) => { const d = lum(c) < .3 ? mix(c, '#ffffff', .55) : mix(c, '#1a0c06', .82), m = lum(c) < .3 ? mix(c, '#ffffff', .22) : mix(c, '#5a2a10', .5); const sp = (x, y, s, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><ellipse rx="5" ry="3.600" fill="${m}"/><path d="M-7-1C-7-6 0-8 4-5M7-1C8 4 3 7-1 6M-4.500 5C-7 4-7.500 2-7.200 1.300" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round"/></g>`; return [58, 50, sp(12, 11, .95, 10) + sp(37, 8, .8, 80) + sp(49, 26, 1, 160) + sp(25, 29, 1.050, 215) + sp(8, 40, .8, 300) + sp(43, 44, .75, 30) + `<g fill="${d}"><circle cx="25" cy="14" r="1.800"/><circle cx="36" cy="36" r="1.800"/><circle cx="55" cy="10" r="1.700"/><circle cx="11" cy="26" r="1.700"/></g>`]; }],
    zebra: ['Vằn', (c) => { const d = lum(c) < .45 ? '#f6efe6' : '#17110f', T = Math.PI * 2 / 200; let o = ''; for (let k = 0; k < 7; k++) { const a = [], b = [], p = k * 1.900; for (let x = 0; x <= 200; x += 5) { const y = 11 + k * 22 + 9 * Math.sin(T * x + p * .35) + 3 * Math.sin(T * 3 * x + p), t = Math.max(0, 6.200 + 5.500 * Math.sin(T * 2 * x + p * 1.300) + 2 * Math.sin(T * 5 * x + p)); a.push(x + ' ' + (y - t).toFixed(1)); b.unshift(x + ' ' + (y + t * .8).toFixed(1)); } o += 'M' + a.join('L') + 'L' + b.join('L') + 'z'; } return [200, 154, `<path d="${o}" fill="${d}"/>`]; }],
    croc: ['Da cá sấu', (c) => { const g = mix(c, '#000000', .6), a = mix(c, '#ffffff', .07), b = mix(c, '#ffffff', .42); let z = 11, y = 0, o = `<rect width="200" height="112" fill="${g}"/>`; const r = () => (z = (z * 9301 + 49297) % 233280) / 233280; [17, 13, 18, 14, 17, 15, 18].forEach(h => { let x = -4 - r() * 6; while (x < 200) { const m = 1 - Math.abs(x + 8 - 100) / 100, w = 9 + m * 19 + r() * 5; o += `<rect x="${(x + .8).toFixed(1)}" y="${(y + .8 + r()).toFixed(1)}" width="${(w - 1.600).toFixed(1)}" height="${h - 2.200}" rx="${(3.500 + (1 - m) * 3).toFixed(1)}" fill="${mix(a, r() > .5 ? '#ffffff' : '#000000', r() * .1)}"/><path d="M${(x + 4).toFixed(1)} ${y + 4.300}h${Math.max(1, w - 9).toFixed(1)}" stroke="${b}" stroke-width="1.700" stroke-linecap="round" opacity=".7"/>`; x += w; } y += h; }); return [200, 112, o]; }],
    quilt: ['Chần bông', (c) => [30, 30, `<path d="M0 15 15 0l15 15-15 15z" fill="${mix(c, '#ffffff', .13)}"/><path d="M0 15 15 0l15 15-15 15z" fill="none" stroke="${mix(c, '#000000', .35)}" stroke-width="1.200"/><circle cx="15" cy="0" r="1.800" fill="${mix(c, '#ffffff', .6)}"/><circle cx="15" cy="30" r="1.800" fill="${mix(c, '#ffffff', .6)}"/><circle cx="0" cy="15" r="1.800" fill="${mix(c, '#ffffff', .6)}"/><circle cx="30" cy="15" r="1.800" fill="${mix(c, '#ffffff', .6)}"/>`]],
    bow: ['Nơ', (c, i) => [46, 40, ['translate(12 11)', 'translate(35 31)'].map(t => `<g transform="${t}" fill="${i}"><path d="M-1 0C-6-6-11-6-11-2s4 7 10 3zM1 0C6-6 11-6 11-2s-4 7-10 3z"/><path d="M-1 2-5 9M1 2l4 7" stroke="${i}" stroke-width="1.800" stroke-linecap="round"/><circle r="2.200"/></g>`).join('')]],
    flower: ['Hoa nhí', (c, i) => [40, 36, [[10, 10], [30, 27]].map(p => `<g transform="translate(${p})" fill="${i}">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-4.600" rx="2.900" ry="4" transform="rotate(${a})"/>`).join('')}<circle r="2" fill="${c}"/></g>`).join('')]],
    star: ['Bầu trời', (c, i) => { const s = (x, y, r) => `<path d="M${x} ${y - r}l${r * .27} ${r * .73} ${r * .73} ${r * .27}-${r * .73} ${r * .27}-${r * .27} ${r * .73}-${r * .27}-${r * .73}-${r * .73}-${r * .27} ${r * .73}-${r * .27}z"/>`; return [62, 54, `<g fill="${i}">${s(13, 13, 7)}${s(45, 38, 5)}<circle cx="35" cy="9" r="1.300"/><circle cx="55" cy="16" r="1"/><circle cx="9" cy="38" r="1.200"/><circle cx="27" cy="46" r="1"/><circle cx="29" cy="27" r=".9"/><path d="M53 3a5 5 0 1 0 4 7 5 5 0 0 1-4-7z" opacity=".8"/></g>`]; }]
  };
  const COLORS = [['Đỏ mận', '#6d1534'], ['Rượu vang', '#4a0d22'], ['Hồng phấn', '#eab4c0'], ['Hồng đất', '#c67a86'], ['Caramel', '#c0905c'], ['Nâu cacao', '#5b3422'], ['Vàng bơ', '#efdca0'], ['Kem', '#f3eadc'], ['Xanh rêu', '#75804a'], ['Xanh sage', '#a9bd98'], ['Xanh ngọc', '#2f7f7a'], ['Xanh trời', '#a5c1e4'], ['Xanh blue', '#2f5fb3'], ['Xanh đêm', '#15244d'], ['Oải hương', '#b7a6d6'], ['Đen', '#1b1719']];
  const ink = c => lum(c) > .68 ? mix(c, '#5a1a2c', .34) : lum(c) > .42 ? mix(c, '#ffffff', .62) : mix(c, '#fff4ee', .82);
  function def(p, c) {
    const id = 'fp' + (++uid), r = (PAT[p] || PAT.none)[1](c, ink(c));
    return r ? [id, `<pattern id="${id}" width="${r[0]}" height="${r[1]}" patternUnits="userSpaceOnUse"${r[3] ? ` patternTransform="${r[3]}"` : ''}>${r[2].replace(' id="h"', '')}</pattern>`] : [null, ''];
  }
  window.Fold = {
    PAT, COLORS, mix, lum,
    svg(p, c, cls) {
      const [id, d] = def(p, c), g = 'fg' + (++uid), F = 'M6 58c0-7 5-12 12-12h164c7 0 12 5 12 12v80c0 7-5 12-12 12H18c-7 0-12-5-12-12z', shiny = p === 'croc' || p === 'none' || p === 'quilt';
      return `<svg class="fold ${cls || ''}" viewBox="0 0 200 156" aria-hidden="true"><defs>${d}<linearGradient id="${g}" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${shiny ? .42 : .24}"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient></defs><path d="M10 26c0-9 5-14 14-14h48c7 0 10 2 13 7l5 8h88c8 0 12 4 12 12v60H10z" fill="${mix(c, '#000000', lum(c) > .6 ? .16 : .3)}"/><path d="M20 34h160v40H20z" fill="#fffdfa"/><path d="M20 39h160v35H20z" fill="#efe7e2"/><path d="${F}" fill="${c}"/>${id ? `<path d="${F}" fill="url(#${id})"/>` : ''}<path d="${F}" fill="url(#${g})"/><path d="M18 48.500h164" stroke="#fff" stroke-opacity=".5" stroke-width="1.600" stroke-linecap="round"/></svg>`;
    },
    // nền họa tiết cho dải bìa
    fill(p, c) { const [id, d] = def(p, c); return `<svg class="fillpat" width="100%" height="100%" aria-hidden="true"><defs>${d}</defs><rect width="100%" height="100%" fill="${c}"/>${id ? `<rect width="100%" height="100%" fill="url(#${id})" opacity=".8"/>` : ''}</svg>`; }
  };
})();
