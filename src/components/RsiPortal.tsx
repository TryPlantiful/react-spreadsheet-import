import type React from "react"
import { Portal } from "@chakra-ui/react"
import { useRsi, useRsiRootClassName } from "../hooks/useRsi"

type Props = {
  children: React.ReactNode
  id?: string
}

// Portals content to the end of the body, inside an element that carries the importer's theme and text direction
export const RsiPortal = ({ children, id }: Props) => {
  const { rtl } = useRsi()
  const rootClassName = useRsiRootClassName()
  return (
    <Portal>
      <div id={id} className={rootClassName} dir={rtl ? "rtl" : "ltr"}>
        {children}
      </div>
    </Portal>
  )
}
