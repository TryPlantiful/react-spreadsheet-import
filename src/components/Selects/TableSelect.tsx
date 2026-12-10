import { Select } from "chakra-react-select"
import type { SelectOption } from "../../types"
import { customComponents, useCloseMenuOnScroll } from "./MenuPortal"
import { tableSelectStyles } from "./styles"

interface Props {
  onChange: (value: SelectOption | null) => void
  value?: SelectOption
  options: readonly SelectOption[]
}

export const TableSelect = ({ onChange, value, options }: Props) => {
  const { selectRef, closeMenuOnScroll } = useCloseMenuOnScroll()
  return (
    <Select<SelectOption, false>
      ref={selectRef}
      autoFocus
      size="sm"
      value={value}
      onChange={onChange}
      placeholder=" "
      closeMenuOnScroll={closeMenuOnScroll}
      menuPosition="fixed"
      menuIsOpen
      components={customComponents}
      options={options}
      chakraStyles={tableSelectStyles}
    />
  )
}
