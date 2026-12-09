import type React from "react"
import { Tooltip as ChakraTooltip } from "@chakra-ui/react"
import { RsiPortal } from "./RsiPortal"

type Props = {
  content: React.ReactNode
  children: React.ReactElement
}

export const Tooltip = ({ content, children }: Props) => (
  <ChakraTooltip.Root openDelay={0} closeDelay={0} positioning={{ placement: "top" }}>
    <ChakraTooltip.Trigger asChild>{children}</ChakraTooltip.Trigger>
    <RsiPortal>
      <ChakraTooltip.Positioner>
        <ChakraTooltip.Content>
          <ChakraTooltip.Arrow>
            <ChakraTooltip.ArrowTip />
          </ChakraTooltip.Arrow>
          {content}
        </ChakraTooltip.Content>
      </ChakraTooltip.Positioner>
    </RsiPortal>
  </ChakraTooltip.Root>
)
