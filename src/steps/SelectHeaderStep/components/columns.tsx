import { type Column, type RenderCellContentProps, useRowSelection } from "react-data-grid"
import { RadioGroup } from "@chakra-ui/react"
import type { RawData } from "../../../types"

const SELECT_COLUMN_KEY = "select-row"
const SELECTED = "selected"

function SelectFormatter(props: RenderCellContentProps<unknown>) {
  const { isRowSelected, onRowSelectionChange } = useRowSelection()

  return (
    <RadioGroup.Root value={isRowSelected ? SELECTED : null}>
      <RadioGroup.Item value={SELECTED}>
        <RadioGroup.ItemHiddenInput
          aria-label="Select"
          onChange={(event) => {
            onRowSelectionChange({
              row: props.row,
              checked: Boolean(event.target.checked),
              isShiftClick: (event.nativeEvent as MouseEvent).shiftKey,
            })
          }}
        />
        <RadioGroup.ItemIndicator bg="white" />
      </RadioGroup.Item>
    </RadioGroup.Root>
  )
}

export const SelectColumn: Column<any, any> = {
  key: SELECT_COLUMN_KEY,
  name: "",
  width: 35,
  minWidth: 35,
  maxWidth: 35,
  resizable: false,
  sortable: false,
  frozen: true,
  cellClass: "rdg-radio",
  renderCell: (props) => <SelectFormatter {...props} />,
}

export const generateSelectionColumns = (data: RawData[]) => {
  const longestRowLength = data.reduce((acc, curr) => (acc > curr.length ? acc : curr.length), 0)
  return [
    SelectColumn,
    ...Array.from(Array(longestRowLength), (_, index) => ({
      key: index.toString(),
      name: "",
    })),
  ]
}
