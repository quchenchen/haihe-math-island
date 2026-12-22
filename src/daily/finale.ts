// A small paper-cut postcard. The award and its caption stay centred even
// when the sides of the river panorama are cropped on narrow screens.
const star = (x: number, y: number, scale: number) =>
  `<path transform="translate(${x} ${y}) scale(${scale})" d="M0-13 4-5 14-4 7 3 9 13 0 8-9 13-7 3-14-4-4-5Z" fill="#ffdf52" stroke="#ad5f16" stroke-width="2" stroke-linejoin="round"/>`

function pennants(gold: boolean) {
  const colors = gold ? ['#ffcb42', '#fff2ac', '#fd815e'] : ['#ff735b', '#fff0a4', '#18a38d']
  const y = (x: number) => 24 - ((x - 91) / 18) ** 2
  const flags = Array.from({ length: 11 }, (_, n) => {
    const x = 4 + n * 18
    return `<path fill="${colors[n % 3]}" stroke="#28617c" stroke-width="1.2" d="M${x} ${y(x)}L${x + 7} ${y(x + 7) + 13} ${x + 14} ${y(x + 14)}Z"/>`
  }).join('')
  return `<path d="M0-2Q91 50 200-13" fill="none" stroke="#377090" stroke-width="2"/>${flags}`
}

const wheel = `<g transform="translate(475 81)">
  <g fill="none" stroke="#367998" stroke-width="2">
    <circle r="38"/><circle r="33" stroke="#f7fbf1"/>
    ${Array.from({ length: 6 }, (_, i) => `<path transform="rotate(${i * 30})" d="M0-38V38" stroke-width="1.2"/>`).join('')}
    <path d="M-20 45 0 0 20 45" stroke-width="5"/>
  </g>
  <circle r="6" fill="#ffc963" stroke="#205e7a" stroke-width="2"/>
  ${Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6
    return `<g transform="translate(${38 * Math.cos(a)} ${38 * Math.sin(a)})">
      <rect x="-5.5" y="-3" width="11" height="8" rx="2" fill="${i % 2 ? '#f96c55' : '#ffdc71'}" stroke="#246483" stroke-width="1.5"/>
      <path d="M-3.5-1h7" stroke="#fff" stroke-width="1.5"/></g>`
  }).join('')}
</g>`

const balloon = `<g class="dy-float-mail" stroke="#255975" stroke-width="1.9" stroke-linejoin="round">
  <path fill="none" d="m138 83 5 12h10l5-12"/>
  <path d="M148 40c-24 0-33 24-10 45h20c23-21 14-45-10-45Z" fill="#fb735e"/>
  <path d="M148 40q-17 15-5 45h10q12-30-5-45Z" fill="#fff9d9"/>
  <path d="M127 69q21 6 42 0l-3 6q-18 6-36 0Z" fill="#ffd861" stroke="none"/>
  <path d="M141 94h14l-1 9h-12Z" fill="#ffb249"/>
  <path d="m142 95 6 4 6-4" fill="#fff9ef" stroke-width="1.4"/>
</g>`

function prize(gold: boolean) {
  const wing = `<path d="M29 68C52 68 65 53 90 44Q93 60 75 69L84 68Q82 81 65 85L73 87Q58 103 28 91Z" fill="${gold ? '#ffce49' : '#fffce6'}"/>
    <path d="M42 74Q68 69 79 56M40 82Q56 82 69 76" stroke="${gold ? '#e38629' : '#85c6cb'}" fill="none"/>`
  return `<g transform="translate(300 0)" stroke="#6f421d" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
    ${wing}<g transform="scale(-1 1)">${wing}</g>
    <path d="M-10 94h20v10q0 10 14 13v6h-48v-6q14-3 14-13Z" fill="#ffba34"/>
    <path d="M-3 105v7l-6 4" stroke="#fff5a8" fill="none"/>
    <path d="M-38 40h76c0 42-14 62-38 62s-38-20-38-62Z" fill="#ffb029"/>
    <path d="M-36 44H29C27 89-3 109-26 82Q-36 70-36 44" stroke="none" fill="#ffdc57"/>
    <path d="M-28 51Q-28 62-25 67" stroke-width="5.5" stroke="#fff8cc"/>
    <rect x="-43" y="32" width="86" height="13" rx="5" fill="#ffcd32"/>
    <path d="M-37 37H21" stroke="#fff9c4" stroke-width="4"/>
    <g stroke="none">
      <ellipse cx="-15" cy="66" rx="3.7" ry="5" fill="#45312c"/>
      <ellipse cx="15" cy="66" rx="3.7" ry="5" fill="#45312c"/>
      <g fill="white"><circle cx="-16" cy="64" r="1.4"/><circle cx="14" cy="64" r="1.4"/></g>
      <g fill="#ff9360"><ellipse cx="-21" cy="74" rx="5" ry="2.6"/><ellipse cx="21" cy="74" rx="5" ry="2.6"/></g>
    </g>
    <path d="M-6 73q6 8 12 0" fill="none" stroke="#45312c" stroke-width="2.8"/>
    <rect x="-31" y="119" width="62" height="18" rx="4" fill="#237594" stroke="#173f5b"/>
    <rect x="-39" y="134" width="78" height="7" rx="3" fill="#ffbf41"/>
    <g stroke-width="1.8">
      <path d="M-13 118h26v17h-26Z" fill="#fff9db"/>
      <path d="m-12 119 12 9 12-9" fill="#ffe9b2"/>
      <circle cy="127" r="3.6" fill="#f8664f"/>
    </g>
    ${
      gold
        ? `<path d="m-23 30-5-16 16 7L0 7l12 14 16-7-5 16Z" fill="#ffc33c"/>
      <path d="m0 16 4 5-4 5-4-5Z" stroke="none" fill="#f85f44"/>`
        : star(0, 17, 0.84)
    }
  </g>`
}

export function finale(completeBonus: boolean): string {
  const flags = pennants(completeBonus)
  const glints = [
    [193, 53, 0.54],
    [229, 24, 0.65],
    [209, 110, 0.68],
    [372, 25, 0.5],
    [393, 103, 0.69],
    [414, 53, 0.48],
  ]
  return `<div class="dy-finale">
    <svg viewBox="0 0 600 152" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="300" cy="83" r="99" fill="#faffdf" opacity=".26"/>
      <circle cx="300" cy="83" r="79" fill="#fff1a0" opacity=".76"/>
      <path d="M0 69H20C24 53 40 52 46 57 55 37 88 44 90 66Q107 64 111 76H0M376 80Q382 67 394 70C399 55 420 51 426 67Q437 63 442 80M529 58Q535 42 551 48 570 24 588 46Q596 38 600 42V58" fill="#fffff2" opacity=".91"/>
      <path d="M0 126V92h24V79h10v-9h6v9h10v23h17V86h23v31h10V97h21v12h30v-5h17V86h15v21h22v-8h17v30h157V93h22v12h10V88h18v21h42V91h26v7h24V76h13V63h5v13h13v31h18V81h30v45Z" fill="#6cc0cc"/>
      <path d="M-10 125Q57 55 117 125M9 109v16m21-27v27m23-35v35m23-30v30m21-15v15" stroke="#387f99" stroke-width="4" fill="none"/>
      <path d="M0 119h137v7H0" fill="#fff8d5"/>
      <g class="dy-finale-balloon">${balloon}</g>
      <g class="dy-finale-wheel">${wheel}</g>
      <path d="M0 125h102q18-10 31-5 25-17 49-4 16-9 37 0 16-5 27 8h118q18-14 53-6 16-9 33 3h64q16-18 40-8 20-17 46-11v36H0Z" fill="#48a785"/>
      <path d="M0 126h600v26H0Z" fill="#2495aa"/>
      <path d="M0 130h78m12 7h38m-98 6h30m87-11h50m12 8h23m122-6h61m14 9h21m44-11h26m25 8h64" fill="none" stroke-width="3" stroke-linecap="round" stroke="#a5e9d9"/>
      <ellipse cx="300" cy="141" rx="64" ry="5.5" fill="#0d617d"/>
      ${flags}<g transform="translate(600 0) scale(-1 1)">${flags}</g>
      ${prize(completeBonus)}
      ${glints.map(([x, y, s], i) => `<g class="dy-glint" style="animation-delay:-${i * 0.43}s">${star(x, y, s)}</g>`).join('')}
    </svg>
    <div class="dy-finale-text">
      <strong>${completeBonus ? '金翼领航员' : '星邮领航员'}</strong>
      <p>${completeBonus ? '加分信也送达了，八座岛都为你挂起金旗！' : '必做信件全部送达，你把八座岛连起来啦！'}</p>
    </div>
  </div>`
}
