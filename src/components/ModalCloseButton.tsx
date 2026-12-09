import type React from "react"
import { IconButton } from "@chakra-ui/react"
import { CgClose } from "react-icons/cg"
import { ConfirmCloseAlert } from "./Alerts/ConfirmCloseAlert"
import { useState } from "react"
import { useRsiStyles } from "../hooks/useRsiStyles"

type ModalCloseButtonProps = {
  onClose: () => void
  ref?: React.Ref<HTMLButtonElement>
}

export const ModalCloseButton = ({ onClose, ref }: ModalCloseButtonProps) => {
  const [showModal, setShowModal] = useState(false)
  const styles = useRsiStyles("rsiModal")
  return (
    <>
      <ConfirmCloseAlert
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onConfirm={() => {
          setShowModal(false)
          onClose()
        }}
      />
      <IconButton
        ref={ref}
        variant="plain"
        aria-label="Close modal"
        css={styles.closeButton}
        onClick={() => setShowModal(true)}
        dir="ltr"
      >
        <CgClose />
      </IconButton>
    </>
  )
}
