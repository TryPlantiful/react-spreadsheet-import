import type { ChakraStylesConfig } from "chakra-react-select"
import type { SelectOption } from "../../types"

const option: ChakraStylesConfig<SelectOption>["option"] = (provided, state) => ({
  ...provided,
  color: "textColor",
  bg: state.isSelected || state.isFocused ? "highlight" : "background",
  // The menu list is a flex column: with overflow hidden, options would otherwise shrink to fit it rather than scroll
  flexShrink: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  display: "block",
  whiteSpace: "nowrap",
  _hover: {
    bg: "highlight",
  },
})

const menu: ChakraStylesConfig<SelectOption>["menu"] = (provided) => ({ ...provided, p: 0, mt: 0 })

const menuList: ChakraStylesConfig<SelectOption>["menuList"] = (provided) => ({
  ...provided,
  bg: "background",
  borderColor: "border",
})

const noOptionsMessage: ChakraStylesConfig<SelectOption>["noOptionsMessage"] = (provided) => ({
  ...provided,
  color: "inactiveColor",
})

export const matchColumnSelectStyles: ChakraStylesConfig<SelectOption> = {
  control: (provided) => ({
    ...provided,
    borderColor: "border",
    _hover: {
      borderColor: "border",
    },
    "&[data-focus-visible]": {
      borderColor: "border",
      boxShadow: "none",
      outline: "none",
    },
  }),
  menu: (provided) => ({ ...provided, p: 0, mt: 2 }),
  menuList,
  option,
  placeholder: (provided) => ({
    ...provided,
    color: "inactiveColor",
  }),
  noOptionsMessage,
}

export const tableSelectStyles: ChakraStylesConfig<SelectOption> = {
  valueContainer: (provided) => ({
    ...provided,
    py: 0,
    px: 1.5,
  }),
  inputContainer: (provided) => ({ ...provided, py: 0 }),
  control: (provided) => ({ ...provided, border: "none", outline: "none", boxShadow: "none" }),
  input: (provided) => ({ ...provided, color: "textColor" }),
  menu,
  menuList,
  option,
  noOptionsMessage,
}
