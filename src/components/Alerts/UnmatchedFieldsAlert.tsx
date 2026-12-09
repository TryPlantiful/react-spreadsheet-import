import { Button, Text, Box } from "@chakra-ui/react"
import { useRef } from "react"
import { useRsi } from "../../hooks/useRsi"
import { AlertDialog } from "./AlertDialog"

interface Props {
  isOpen: boolean
  onClose: () => void
  fields: string[]
}

export const UnmatchedFieldsAlert = ({ isOpen, onClose, fields }: Props) => {
  const { translations } = useRsi()
  const cancelRef = useRef<HTMLButtonElement | null>(null)

  return (
    <AlertDialog
      isOpen={isOpen}
      onClose={onClose}
      initialFocusRef={cancelRef}
      title={translations.alerts.unmatchedRequiredFields.headerTitle}
      titleProps={{ fontSize: "lg", fontWeight: "bold" }}
      footer={
        <Button ref={cancelRef} onClick={onClose} variant="plain" color="inherit">
          {translations.alerts.unmatchedRequiredFields.cancelButtonTitle}
        </Button>
      }
    >
      {translations.alerts.unmatchedRequiredFields.bodyText}
      <Box pt={3}>
        <Text display="inline">{translations.alerts.unmatchedRequiredFields.listTitle}</Text>
        <Text display="inline" fontWeight="bold">
          {" "}
          {fields.join(", ")}
        </Text>
      </Box>
    </AlertDialog>
  )
}
