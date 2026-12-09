import type React from "react"
import { Dialog } from "@chakra-ui/react"
import { RsiPortal } from "../RsiPortal"

type Props = {
  isOpen: boolean
  onClose: () => void
  title: React.ReactNode
  titleProps?: Dialog.TitleProps
  // Focused when the dialog opens. Use the least destructive action.
  initialFocusRef: React.RefObject<HTMLElement | null>
  children: React.ReactNode
  footer: React.ReactNode
}

export const AlertDialog = ({ isOpen, onClose, title, titleProps, initialFocusRef, children, footer }: Props) => (
  <Dialog.Root
    open={isOpen}
    onOpenChange={({ open }) => {
      if (!open) onClose()
    }}
    role="alertdialog"
    placement="center"
    initialFocusEl={() => initialFocusRef.current}
    lazyMount
    unmountOnExit
  >
    <RsiPortal>
      <Dialog.Backdrop />
      <Dialog.Positioner>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title {...titleProps}>{title}</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>{children}</Dialog.Body>
          <Dialog.Footer>{footer}</Dialog.Footer>
        </Dialog.Content>
      </Dialog.Positioner>
    </RsiPortal>
  </Dialog.Root>
)
