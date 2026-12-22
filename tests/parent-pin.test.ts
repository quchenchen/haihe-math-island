import { test } from 'node:test'
import { deepStrictEqual, equal, notEqual, ok, rejects } from 'node:assert/strict'
import { scryptSync } from 'node:crypto'
import { createPin, isPinRecord, matchPin, validPin } from '../src/parent-pin.ts'

test('家长密码只接受 4 至 8 位数字，保留前导零', async () => {
  for (const candidate of ['0000', '01234', '12345678']) ok(validPin(candidate))
  for (const invalid of ['', '123', '123456789', '１２３４', ' 1234', '1234\n', '123a']) {
    equal(validPin(invalid), false)
    await rejects(createPin(invalid), /家长密码/)
  }
})

test('相同密码独立加盐，保存记录可恢复并与 Node scrypt 互通', async () => {
  const pin = '001234'
  const first = await createPin(pin)
  const second = await createPin(pin)
  notEqual(first.salt, second.salt)
  notEqual(first.hash, second.hash)
  const saved = JSON.parse(JSON.stringify(first))
  ok(isPinRecord(saved))
  const hash = scryptSync(pin, Buffer.from(first.salt, 'hex'), 32, { N: 16384, r: 8, p: 5 }).toString('hex')
  deepStrictEqual(saved, { v: 1, salt: first.salt, hash })
  ok(await matchPin(pin, saved))
  equal(await matchPin('1234', saved), false)
})

test('密码记录版本、类型或长度错误时拒绝校验', async () => {
  const sample = { v: 1, salt: 'a'.repeat(32), hash: 'b'.repeat(64) } as const
  ok(isPinRecord(sample))
  for (const bad of [
    null,
    '',
    {},
    [],
    { ...sample, v: 2 },
    { ...sample, hash: 0 },
    { ...sample, salt: 'z'.repeat(32) },
  ])
    equal(isPinRecord(bad), false)
  equal(await matchPin('1234', { ...sample, hash: sample.hash.slice(1) }), false)
})
