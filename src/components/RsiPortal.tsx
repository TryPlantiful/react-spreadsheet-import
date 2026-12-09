import type React from "react"
import { Portal } from "@chakra-ui/react"
import { useRsi, useRsiRootClassName } from "../hooks/useRsi"

type Props = React.HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode
}

// Portals content to the end of the body, inside an element that carries the importer's theme and text direction
export const RsiPortal = ({ children, ...props }: Props) => {
  const { rtl } = useRsi()
  const rootClassName = useRsiRootClassName()
  return (
    <Portal>
      <div {...props} className={rootClassName} dir={rtl ? "rtl" : "ltr"}>
        {children}
      </div>
    </Portal>
  )
}
