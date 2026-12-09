import { ChakraProvider, LocaleProvider } from "@chakra-ui/react"
import { useId, useMemo, useState } from "react"
import type { RsiProps } from "../types"
import { createRsiSystem, rsiRootClassName, type CustomTheme } from "../theme"
import { createRsiToaster, Toaster, ToasterContext } from "./Toaster"
import { RsiContext, RsiRootClassNameContext } from "../hooks/useRsi"

type ProvidersProps<T extends string> = {
  children: React.ReactNode
  // Theme overrides merged into the default theme
  theme?: CustomTheme
  rsiValues: RsiProps<T>
}

export const Providers = <T extends string>({ children, theme, rsiValues }: ProvidersProps<T>) => {
  // Each importer scopes its Chakra system to a class of its own, so importers with different themes don't clash
  const instanceClassName = `${rsiRootClassName}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const system = useMemo(() => createRsiSystem(instanceClassName, theme), [instanceClassName, theme])
  const [toaster] = useState(createRsiToaster)

  if (!rsiValues.fields) {
    throw new Error("Fields must be provided to react-spreadsheet-import")
  }

  return (
    <RsiContext.Provider value={rsiValues}>
      <RsiRootClassNameContext.Provider value={`${rsiRootClassName} ${instanceClassName}`}>
        <ChakraProvider value={system}>
          <LocaleProvider locale={rsiValues.rtl ? "ar" : "en-US"}>
            <ToasterContext.Provider value={toaster}>
              {children}
              <Toaster toaster={toaster} />
            </ToasterContext.Provider>
          </LocaleProvider>
        </ChakraProvider>
      </RsiRootClassNameContext.Provider>
    </RsiContext.Provider>
  )
}
