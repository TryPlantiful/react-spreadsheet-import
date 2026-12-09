// Small type helpers for the importer's public types, so that consumers need no type-only dependency to use them

// T with the keys K made required
export type MarkRequired<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>

// T with every property at every depth made optional. Functions are kept as they are.
export type DeepPartial<T> = T extends (...args: any[]) => unknown
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T

// T with every property and array at every depth made readonly. Functions are kept as they are.
export type DeepReadonly<T> = T extends (...args: any[]) => unknown
  ? T
  : T extends readonly (infer Item)[]
    ? ReadonlyArray<DeepReadonly<Item>>
    : T extends object
      ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
      : T
