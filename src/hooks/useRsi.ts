import { createContext, useContext } from "react"
import type { RsiProps } from "../types"
import type { MarkRequired } from "ts-essentials"
import type { defaultRSIProps } from "../ReactSpreadsheetImport"
import type { Translations } from "../translationsRSIProps"
import { rsiRootClassName } from "../theme"

export const RsiContext = createContext({} as any)

export const useRsi = <T extends string>() =>
  useContext<MarkRequired<RsiProps<T>, keyof typeof defaultRSIProps> & { translations: Translations }>(RsiContext)

// The class names of the importer instance's root elements: rsi-root and a class of the instance's own, to which its
// Chakra system is scoped. Every element the importer portals out must carry them.
export const RsiRootClassNameContext = createContext(rsiRootClassName)

export const useRsiRootClassName = () => useContext(RsiRootClassNameContext)
