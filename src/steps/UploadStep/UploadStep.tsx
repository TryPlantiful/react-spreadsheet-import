import type XLSX from "xlsx-ugnis"
import { Box, Dialog, Heading, Text } from "@chakra-ui/react"
import { DropZone } from "./components/DropZone"
import { useRsi } from "../../hooks/useRsi"
import { ExampleTable } from "./components/ExampleTable"
import { useCallback, useState } from "react"
import { FadingOverlay } from "./components/FadingOverlay"
import { useRsiStyles } from "../../hooks/useRsiStyles"

type UploadProps = {
  onContinue: (data: XLSX.WorkBook, file: File) => Promise<void>
}

export const UploadStep = ({ onContinue }: UploadProps) => {
  const [isLoading, setIsLoading] = useState(false)
  const styles = useRsiStyles("rsiUploadStep")
  const modalStyles = useRsiStyles("rsiModal")
  const { translations, fields } = useRsi()
  const handleOnContinue = useCallback(
    async (data: XLSX.WorkBook, file: File) => {
      setIsLoading(true)
      await onContinue(data, file)
      setIsLoading(false)
    },
    [onContinue],
  )
  return (
    <Dialog.Body css={modalStyles.body}>
      <Heading css={styles.heading}>{translations.uploadStep.title}</Heading>
      <Text css={styles.title}>{translations.uploadStep.manifestTitle}</Text>
      <Text css={styles.subtitle}>{translations.uploadStep.manifestDescription}</Text>
      <Box css={styles.tableWrapper}>
        <ExampleTable fields={fields} />
        <FadingOverlay />
      </Box>
      <DropZone onContinue={handleOnContinue} isLoading={isLoading} />
    </Dialog.Body>
  )
}
