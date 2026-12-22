import { scryptAsync } from '@noble/hashes/scrypt.js'
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js'

// v1 fixes the cost locally, so corrupted storage cannot supply arbitrary memory or CPU settings.
export type PinRecord = { v: 1; salt: string; hash: string }

export function validPin(pin: string): boolean {
  return typeof pin === 'string' && /^[0-9]{4,8}$/.test(pin)
}

export function isPinRecord(value: unknown): value is PinRecord {
  if (!value || typeof value !== 'object') return false
  const { v, salt, hash } = value as Partial<PinRecord>
  return (
    v === 1 &&
    typeof salt === 'string' &&
    /^[a-f0-9]{32}$/.test(salt) &&
    typeof hash === 'string' &&
    /^[a-f0-9]{64}$/.test(hash)
  )
}

async function derive(pin: string, salt: Uint8Array) {
  // Keep the main work buffer at 16 MiB and yield to rendering on phones.
  // LAN HTTP pages have getRandomValues but may not have crypto.subtle.
  const key = await scryptAsync(pin, salt, { N: 16384, r: 8, p: 5, dkLen: 32, asyncTick: 10 })
  return bytesToHex(key)
}

export async function createPin(pin: string): Promise<PinRecord> {
  if (!validPin(pin)) throw new Error('家长密码需要 4 至 8 位数字。')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return { v: 1, salt: bytesToHex(salt), hash: await derive(pin, salt) }
}

export async function matchPin(pin: string, record: PinRecord): Promise<boolean> {
  if (!validPin(pin) || !isPinRecord(record)) return false
  return (await derive(pin, hexToBytes(record.salt))) === record.hash
}
