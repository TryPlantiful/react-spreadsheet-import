import { useSlotRecipe, type SystemStyleObject } from "@chakra-ui/react"

type RsiSlotRecipes = {
  rsiModal: "content" | "header" | "body" | "footer" | "closeButton" | "backButton" | "continueButton"
  rsiUploadStep: "heading" | "title" | "subtitle" | "tableWrapper" | "dropzone" | "dropzoneText" | "dropzoneButton"
  rsiSelectSheetStep: "heading" | "radio" | "radioLabel"
  rsiSelectHeaderStep: "heading"
  rsiMatchColumnsStep:
    | "heading"
    | "title"
    | "userTableHeader"
    | "userTableCell"
    | "ignoreButton"
    | "selectColumnText"
    | "accordionLabel"
    | "selectLabel"
  rsiValidationStep: "heading"
}

// Styles of one of the importer's own slot recipes (see slotRecipes in theme.ts), keyed by slot
export const useRsiStyles = <K extends keyof RsiSlotRecipes>(key: K) => {
  const recipe = useSlotRecipe({ key })
  return recipe() as Record<RsiSlotRecipes[K], SystemStyleObject>
}
