/** Text is shown verbatim. Examples use separate situations, independent of the live task. */
export type Method = {
  name: string
  observe: string
  solve: string
  check: string
  example: string
  reflect: string
}
export function method(
  name: string,
  observe: string,
  solve: string,
  check: string,
  example: string,
  reflect: string,
): Method {
  return { name, observe, solve, check, example, reflect }
}
