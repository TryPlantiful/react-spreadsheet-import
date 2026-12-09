import { ChakraProvider, createSystem, LocaleProvider, type SystemConfig } from "@chakra-ui/react"
import { useMemo, useState } from "react"
import type { RsiProps } from "../types"
import { chakraBaseConfig } from "../theme"
import { createRsiToaster, Toaster, ToasterContext } from "./Toaster"
import { RsiContext } from "../hooks/useRsi"

type ProvidersProps<T extends string> = {
  children: React.ReactNode
  // Chakra UI system config applied on top of Chakra's default config
  theme: SystemConfig
  rsiValues: RsiProps<T>
}

export const Providers = <T extends string>({ children, theme, rsiValues }: ProvidersProps<T>) => {
  const system = useMemo(() => createSystem(chakraBaseConfig, theme), [theme])
  const [toaster] = useState(createRsiToaster)

  if (!rsiValues.fields) {
    throw new Error("Fields must be provided to react-spreadsheet-import")
  }

  return (
    <RsiContext.Provider value={rsiValues}>
      <ChakraProvider value={system}>
        <LocaleProvider locale={rsiValues.rtl ? "ar" : "en-US"}>
          <ToasterContext.Provider value={toaster}>
            {children}
            <Toaster toaster={toaster} />
          </ToasterContext.Provider>
        </LocaleProvider>
      </ChakraProvider>
    </RsiContext.Provider>
  )
}
