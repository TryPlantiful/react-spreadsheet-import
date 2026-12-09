import type React from "react"
import { useRef } from "react"
import { Dialog } from "@chakra-ui/react"
import { ModalCloseButton } from "./ModalCloseButton"
import { RsiPortal } from "./RsiPortal"
import { SELECT_DROPDOWN_ID } from "./Selects/MenuPortal"
import { useRsiStyles } from "../hooks/useRsiStyles"

type Props = {
  children: React.ReactNode
  isOpen: boolean
  onClose: () => void
}

export const ModalWrapper = ({ children, isOpen, onClose }: Props) => {
  const styles = useRsiStyles("rsiModal")
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  return (
    <Dialog.Root
      open={isOpen}
      closeOnEscape={false}
      closeOnInteractOutside={false}
      scrollBehavior="inside"
      lazyMount
      unmountOnExit
      // The close button sits outside the dialog content, which would otherwise block pointer events to it
      persistentElements={[() => closeButtonRef.current]}
    >
      <RsiPortal>
        <Dialog.Backdrop />
        {isOpen && <ModalCloseButton ref={closeButtonRef} onClose={onClose} />}
        <Dialog.Positioner>
          <Dialog.Content css={styles.content}>
            {children}
            {/* Select menus render here, inside the dialog, so they stay interactive */}
            <div id={SELECT_DROPDOWN_ID} />
          </Dialog.Content>
        </Dialog.Positioner>
      </RsiPortal>
    </Dialog.Root>
  )
}
