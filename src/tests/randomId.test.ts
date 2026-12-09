import { randomId } from "../utils/randomId"

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

test("returns a v4 UUID", () => {
  expect(randomId()).toMatch(UUID_V4)
})

test("falls back to getRandomValues when randomUUID is unavailable (insecure context)", () => {
  const randomUUID = crypto.randomUUID
  Object.defineProperty(crypto, "randomUUID", { value: undefined, configurable: true })
  try {
    const ids = new Set(Array.from({ length: 100 }, randomId))
    expect(ids.size).toBe(100)
    ids.forEach((id) => expect(id).toMatch(UUID_V4))
  } finally {
    Object.defineProperty(crypto, "randomUUID", { value: randomUUID, configurable: true })
  }
})
