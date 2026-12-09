import { Box, Button, Text } from "@chakra-ui/react"
import { type FileError, useDropzone } from "react-dropzone"
import * as XLSX from "@e965/xlsx"
import { useState } from "react"
import { useRsi } from "../../../hooks/useRsi"
import { readFileAsync } from "../utils/readFilesAsync"
import { useRsiStyles } from "../../../hooks/useRsiStyles"
import { useToast } from "../../../components/Toaster"
import type { Translations } from "../../../translationsRSIProps"
import { keepCsvErrorsAsText } from "../../../utils/keepCsvErrorsAsText"

// 1048576 -> "1 MB", 1536 -> "1.5 KB"
const formatFileSize = (bytes: number) => {
  const units = ["bytes", "KB", "MB", "GB"]
  const exponent = Math.min(Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1024)), units.length - 1)
  const size = bytes / 1024 ** exponent
  return `${exponent === 0 ? size : Number(size.toFixed(1))} ${units[exponent]}`
}

// react-dropzone's own messages list MIME types and byte counts, so explain the usual reasons in plain words
const describeRejection = (error: FileError, translations: Translations, maxFileSize?: number) => {
  const messages = translations.uploadStep.dropzone.fileRejection
  switch (error.code) {
    case "file-invalid-type":
      return messages.invalidType
    case "file-too-large":
      return maxFileSize === undefined ? error.message : messages.tooLarge(formatFileSize(maxFileSize))
    case "too-many-files":
      return messages.tooManyFiles
    default:
      return error.message
  }
}

type DropZoneProps = {
  onContinue: (data: XLSX.WorkBook, file: File) => void
  isLoading: boolean
}

export const DropZone = ({ onContinue, isLoading }: DropZoneProps) => {
  const { translations, maxFileSize, dateFormat, parseRaw } = useRsi()
  const styles = useRsiStyles("rsiUploadStep")
  const toast = useToast()
  const [loading, setLoading] = useState(false)
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    noClick: true,
    noKeyboard: true,
    maxFiles: 1,
    maxSize: maxFileSize,
    accept: {
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "text/csv": [".csv"],
    },
    onDropRejected: (fileRejections) => {
      setLoading(false)
      fileRejections.forEach((fileRejection) => {
        toast({
          type: "error",
          title: `${fileRejection.file.name} ${translations.uploadStep.dropzone.errorToastDescription}`,
          description: describeRejection(fileRejection.errors[0], translations, maxFileSize),
        })
      })
    },
    onDropAccepted: async ([file]) => {
      setLoading(true)
      const arrayBuffer = await readFileAsync(file)
      const workbook = XLSX.read(arrayBuffer, {
        cellDates: true,
        dateNF: dateFormat,
        raw: parseRaw,
        dense: true,
        codepage: 65001,
      })
      if (file.type === "text/csv" || /\.csv$/i.test(file.name)) keepCsvErrorsAsText(workbook)
      setLoading(false)
      onContinue(workbook, file)
    },
  })

  return (
    <Box
      {...getRootProps()}
      css={styles.dropzone}
      width="100%"
      display="flex"
      justifyContent="center"
      alignItems="center"
      flexDirection="column"
      flex={1}
    >
      <input {...getInputProps()} data-testid="rsi-dropzone" />
      {isDragActive ? (
        <Text css={styles.dropzoneText}>{translations.uploadStep.dropzone.activeDropzoneTitle}</Text>
      ) : loading || isLoading ? (
        <Text css={styles.dropzoneText}>{translations.uploadStep.dropzone.loadingTitle}</Text>
      ) : (
        <>
          <Text css={styles.dropzoneText}>{translations.uploadStep.dropzone.title}</Text>
          <Button css={styles.dropzoneButton} onClick={open}>
            {translations.uploadStep.dropzone.buttonTitle}
          </Button>
        </>
      )}
    </Box>
  )
}
