import { createPin, isPinRecord, matchPin, validPin, type PinRecord } from './parent-pin'
import { advance, defaults, emptyUsage, remaining, validLimits, validUsage, type Limits } from './playtime'

export const policyKey = 'haihe-island.family.v1'
const usageKey = 'haihe-island.playtime.v1'
type Policy = Limits & { pin?: PinRecord; failures: number; retryAt: number }
export type ParentInput = Limits & { pin: string; newPin: string; confirmPin: string }

function validPolicy(value: unknown): value is Policy {
  if (!value || typeof value !== 'object') return false
  const p = value as Policy
  return validLimits(p) && isPinRecord(p.pin) && Number.isInteger(p.failures) && Number.isSafeInteger(p.retryAt)
}

// Independent keys keep frequent timer updates from replacing a parent's PIN
// or policy in another window. With storage disabled, keep enforcing in memory.
export function familyClock() {
  let policy: Policy = { ...defaults, failures: 0, retryAt: 0 }
  let usage = emptyUsage(Date.now())
  let persistent = true
  let since: number | null = null

  function read(key: string): unknown {
    if (!persistent && key === usageKey) return
    try {
      return JSON.parse(localStorage.getItem(key) ?? 'null')
    } catch {
      persistent = false
    }
  }

  function write(key: string, value: unknown) {
    if (!persistent) return false
    try {
      localStorage.setItem(key, JSON.stringify(value))
      return true
    } catch {
      persistent = false
      return false
    }
  }

  function loadPolicy() {
    const latest = read(policyKey)
    if (validPolicy(latest)) policy = latest
    return policy
  }

  function sample(playing: boolean) {
    const now = Date.now()
    const stored = read(usageKey)
    if (validUsage(stored)) usage = stored
    const next = advance(usage, policy, since, now)
    if (!stored || next.lastPlayed !== usage.lastPlayed || next.day !== usage.day || next.session !== usage.session)
      write(usageKey, next)
    usage = next
    const left = remaining(usage, policy, now)
    since = playing && !left.lock ? now : null
    return left
  }

  async function configure(input: ParentInput) {
    const { daily, session, rest, pin, newPin, confirmPin } = input
    const original = loadPolicy()
    const unavailable = '设置未保存。请检查浏览器的本地存储权限和可用空间。'
    if (!persistent) return unavailable
    const changePin = !original.pin || newPin !== '' || confirmPin !== ''
    if (!validLimits(input)) return '请输入整分钟。每天和单次可设 1～1440，休息可设 1～120。'
    if (changePin && !validPin(newPin)) return '请设置 4～8 位数字密码。'
    if (changePin && newPin !== confirmPin) return '两次输入的新密码不一致，请再检查一下。'
    if (original.pin && !validPin(pin)) return '请输入 4～8 位数字的原密码。'
    const wait = Math.ceil((original.retryAt - Date.now()) / 1000)
    if (wait > 0) return '请等 ' + wait + ' 秒再试。'

    const verified = !original.pin || (await matchPin(pin, original.pin))
    const record = verified && changePin ? await createPin(newPin) : original.pin
    if (JSON.stringify(loadPolicy()) !== JSON.stringify(original)) return '另一窗口更新了家长设置，请重新打开。'
    if (!verified) {
      const failures = original.failures + 1
      const blocked = failures >= 5
      policy = { ...original, failures: blocked ? 0 : failures, retryAt: blocked ? Date.now() + 30_000 : 0 }
      write(policyKey, policy)
      return blocked ? '连续输错 5 次，请等 30 秒再试。' : '密码不正确，设置没有改变。'
    }
    const next = { daily, session, rest, pin: record, failures: 0, retryAt: 0 }
    if (!write(policyKey, next)) return unavailable
    policy = next
    return ''
  }

  loadPolicy()
  return {
    sample,
    configure,
    loadPolicy,
    get policy() {
      return policy
    },
    get persistent() {
      return persistent
    },
  }
}
