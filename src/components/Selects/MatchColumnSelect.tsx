import { Select } from "chakra-react-select"
import type { SelectOption } from "../../types"
import { customComponents, useCloseMenuOnScroll } from "./MenuPortal"
import { matchColumnSelectStyles } from "./styles"

interface Props {
  onChange: (value: SelectOption | null) => void
  value?: SelectOption
  options: readonly SelectOption[]
  placeholder?: string
  name?: string
}

export const MatchColumnSelect = ({ onChange, value, options, placeholder, name }: Props) => {
  const { selectRef, closeMenuOnScroll } = useCloseMenuOnScroll()
  return (
    <Select<SelectOption, false>
      ref={selectRef}
      value={value || null}
      onChange={onChange}
      placeholder={placeholder}
      options={options}
      chakraStyles={matchColumnSelectStyles}
      menuPosition="fixed"
      closeMenuOnScroll={closeMenuOnScroll}
      components={customComponents}
      aria-label={name}
    />
  )
}
