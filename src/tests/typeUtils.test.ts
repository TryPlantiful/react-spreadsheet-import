import type { Fields } from "../types"
import type { DeepPartial, DeepReadonly } from "../typeUtils"

declare const brand: unique symbol
type Key = string & { readonly [brand]: "Key" }

// These are checked by `pnpm run ts`; at run time they only assert nothing
test("keeps branded field keys assignable to their key type", () => {
  expectTypeOf<Fields<Key>[number]["key"]>().toEqualTypeOf<Key>()
  expectTypeOf<DeepReadonly<{ key: Key }>>().toEqualTypeOf<{ readonly key: Key }>()
  expectTypeOf<DeepPartial<{ key: Key }>>().toEqualTypeOf<{ key?: Key }>()
})

test("makes nested objects and arrays readonly, and keeps functions", () => {
  type Value = { list: { name: string }[]; format: (value: string) => string }
  expectTypeOf<DeepReadonly<Value>>().toEqualTypeOf<{
    readonly list: ReadonlyArray<{ readonly name: string }>
    readonly format: (value: string) => string
  }>()
  expectTypeOf<DeepPartial<{ nested: { name: string } }>>().toEqualTypeOf<{ nested?: { name?: string } }>()
})
