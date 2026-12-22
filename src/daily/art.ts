import {
  createElement,
  type IconNode,
  Rocket,
  Compass,
  Flower2,
  MapPinned,
  Origami,
  CupSoda,
  Luggage,
  Clapperboard,
} from 'lucide'
import { routes } from './route.ts'

export const icon = (node: IconNode, size = 19) =>
  createElement(node, { width: size, height: size, 'stroke-width': 2.35, 'aria-hidden': 'true' }).outerHTML
export const emblems = [Rocket, Compass, Flower2, MapPinned, Origami, CupSoda, Luggage, Clapperboard]

// Tiny perforated postal collectibles. Reuse the same colors on the island balloons.
export function stamp(island: number, earned: boolean) {
  const route = routes[island]
  return `<span class="dy-stamp ${earned ? 'dy-ink' : ''}" style="--seal:${route.color}" aria-hidden="true"><i>
    ${icon(emblems[island], 38)}<b>${route.stamp}</b></i></span>`
}

export function riverSky(island: number) {
  const tint = routes[island].color
  return `<svg class="dy-sky" viewBox="0 0 310 140" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
    <circle cx="198" cy="65" r="47" fill="#ffeb9c"/>
    <path d="M17 68h38v-7h17v-7h30v7h13v8h19M225 18h12v-5h28v5h24v7h-64" fill="#fff" opacity=".78"/>
    <path d="M14 120h30V98h20v-6h30v14h24V85h18V68h14v17h17v18h27V91h11V62h7V38h5v24h7v29h10V68h34v26h13V79h32v61H14" fill="#76bdd0"/>
    <g stroke="#246994" stroke-width="3" fill="none"><circle cx="242" cy="77" r="45"/>
    <path d="M242 32v90M197 77h90M210 45l64 64M210 109l64-64" stroke-width="1.5"/>
    <path d="M220 124l22-47 22 47" stroke-width="5"/></g>
    ${Array.from({ length: 12 }, (_, i) => `<rect width="9" height="7" x="${237.5 + 45 * Math.cos((i * Math.PI) / 6)}" y="${74 + 45 * Math.sin((i * Math.PI) / 6)}" fill="${i % 2 ? '#df5e3c' : '#ffe29b'}" stroke="#315979" rx="2"/>`).join('')}
    <path d="M6 137l32-24h63l12-9h26l16-9h41l17 17h60l19-12h18v40H6" fill="#46a483"/>
    <path d="M0 124h310v16H0" fill="#34a4c6"/>
    <path d="M8 133h57m24-5h22m47 4h37m61 1h52" stroke="#8ee2e5" stroke-width="3"/>
    <g class="dy-balloon" stroke="#224962" stroke-linejoin="round" stroke-width="2.4">
      <path d="M125 68l7 18h16l7-18" fill="none"/>
      <path d="M105 41c0-42 70-42 70 0 0 14-12 24-21 34h-28c-9-10-21-20-21-34Z" fill="${tint}"/>
      <path d="M140 10q-31 19-7 65h14q24-46-7-65" fill="#fff3cd"/>
      <path d="M110 56q30 11 60 0l-6 9q-24 7-48 0Z" stroke="none" fill="#ffe179"/>
      <path d="M130 85h20l-2 13h-16Z" fill="#e88a45"/>
      <path d="M130 86l10 7 10-7" fill="#fff4dc"/>
    </g></svg>`
}
