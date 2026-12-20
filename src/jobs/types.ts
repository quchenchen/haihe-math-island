/** Each group has three distinct versions. seed changes the numbers within a version. */
export type Maker = (group: number, stage: number, seed: number) => Job
export type Job = {
  title: string
  prompt: string
  hints: [string, string]
  why: string
  mount: (host: HTMLElement) => () => true | string
}
export function rng(seed: number) {
  let n = seed >>> 0
  return (min: number, max: number) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return min + Math.floor((n / 4294967296) * (max - min + 1))
  }
}
/** Append accessible numeric answer field(s). Returns NaN for a blank or invalid number. */
export function numberField(host: HTMLElement, label: string, unit = ''): () => number {
  const el = document.createElement('label')
  el.className = 'task-input'
  el.innerHTML =
    '<span>' +
    label +
    '</span><input autocomplete="off" type="text" inputmode="numeric" maxlength="16" placeholder="?" /><span>' +
    unit +
    '</span>'
  host.append(el)
  const input = el.querySelector('input')!
  return () => {
    const text = input.value.normalize('NFKC').trim()
    return /^-?[0-9]+$/.test(text) ? Number(text) : NaN
  }
}
/** Append button choices. Returns the selected zero-based index or -1. */
export function choices(host: HTMLElement, labels: string[]): () => number {
  const el = document.createElement('div')
  el.className = 'task-options'
  let selected = -1
  for (let i = 0; i < labels.length; i++) {
    const b = document.createElement('button')
    b.innerHTML = labels[i]
    b.type = 'button'
    b.setAttribute('aria-pressed', 'false')
    b.onclick = () => {
      selected = i
      Array.from(el.children).forEach((child, j) => child.setAttribute('aria-pressed', String(i === j)))
    }
    el.append(b)
  }
  host.append(el)
  return () => selected
}
