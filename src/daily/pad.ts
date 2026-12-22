// The scratch sheet stays in the task DOM when children switch between
// their solution, a hint, and the worked method. No handwriting is uploaded.
export function scratchpad(host: HTMLElement) {
  host.innerHTML = `<div><b>画线段、列竖式都可以</b><button type="button">撤一笔</button><button type="button">清空</button></div>
    <svg viewBox="0 0 480 248" role="img" aria-label="草稿区，可用手指或鼠标写画">
    <defs><pattern id="dy-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#bbd7ed" stroke-width="1.4"/></pattern></defs>
    <rect width="100%" height="100%" fill="url(#dy-grid)"/>
    <g stroke="#18486d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"></g></svg>`
  const svg = host.querySelector('svg')!
  const paper = svg.querySelector('g')!
  let stroke: SVGPolylineElement | undefined
  const [undo, clear] = host.querySelectorAll('button')
  undo.onclick = () => paper.lastElementChild?.remove()
  clear.onclick = () => paper.replaceChildren()
  function draw(e: PointerEvent) {
    if (!stroke || !svg.hasPointerCapture(e.pointerId)) return
    const ctm = svg.getScreenCTM()
    if (!ctm) return
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    stroke.points.appendItem(pt.matrixTransform(ctm.inverse()))
  }
  svg.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return
    svg.setPointerCapture(e.pointerId)
    stroke = document.createElementNS('http://www.w3.org/2000/svg', 'polyline')
    paper.append(stroke)
    draw(e)
    draw(e)
  }
  svg.onpointermove = draw
  svg.onlostpointercapture = () => {
    stroke = undefined
  }
}
