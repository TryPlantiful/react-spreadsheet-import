import type React from "react"
import { Portal } from "@chakra-ui/react"
import { useRsi } from "../hooks/useRsi"
import { rsiRootClassName } from "../theme"

type Props = {
  children: React.ReactNode
  id?: string
}

// Portals content to the end of the body, inside an element that carries the importer's theme and text direction
export const RsiPortal = ({ children, id }: Props) => {
  const { rtl } = useRsi()
  return (
    <Portal>
      <div id={id} className={rsiRootClassName} dir={rtl ? "rtl" : "ltr"}>
        {children}
      </div>
    </Portal>
  )
}
