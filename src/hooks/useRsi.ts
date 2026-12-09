import { createContext, useContext } from "react"
import type { RsiProps } from "../types"
import type { MarkRequired } from "ts-essentials"
import type { defaultRSIProps } from "../ReactSpreadsheetImport"
import type { Translations } from "../translationsRSIProps"
import { rsiRootClassName } from "../theme"

export const RsiContext = createContext({} as any)

type RsiContextValue<T extends string> = MarkRequired<RsiProps<T>, keyof typeof defaultRSIProps> & {
  translations: Translations
}

// The explicit return type keeps declaration emit from inlining ts-essentials' internal DeepReadonly helpers
export const useRsi = <T extends string>(): RsiContextValue<T> => useContext<RsiContextValue<T>>(RsiContext)

// The class names of the importer instance's root elements: rsi-root and a class of the instance's own, to which its
// Chakra system is scoped. Every element the importer portals out must carry them.
export const RsiRootClassNameContext = createContext(rsiRootClassName)

export const useRsiRootClassName = () => useContext(RsiRootClassNameContext)
