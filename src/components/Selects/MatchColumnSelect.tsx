import { Select } from "chakra-react-select"
import type { SelectOption } from "../../types"
import { closeMenuOnScroll, customComponents } from "./MenuPortal"
import { matchColumnSelectStyles } from "./styles"

interface Props {
  onChange: (value: SelectOption | null) => void
  value?: SelectOption
  options: readonly SelectOption[]
  placeholder?: string
  name?: string
}

export const MatchColumnSelect = ({ onChange, value, options, placeholder, name }: Props) => (
  <Select<SelectOption, false>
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
