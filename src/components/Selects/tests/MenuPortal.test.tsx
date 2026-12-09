import "@testing-library/jest-dom"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { ChakraProvider, defaultSystem } from "@chakra-ui/react"
import { RsiContext, RsiRootClassNameContext } from "../../../hooks/useRsi"
import { MatchColumnSelect } from "../MatchColumnSelect"
import { SELECT_DROPDOWN_ID } from "../MenuPortal"

test("Opens the menu inside its own importer when several are open", async () => {
  render(
    <ChakraProvider value={defaultSystem}>
      <RsiContext.Provider value={{ rtl: false }}>
        <div className="rsi-root rsi-root-a" data-testid="first">
          <div id={SELECT_DROPDOWN_ID} />
        </div>
        <div className="rsi-root rsi-root-b" data-testid="second">
          <RsiRootClassNameContext.Provider value="rsi-root rsi-root-b">
            <MatchColumnSelect name="Column" onChange={() => {}} options={[{ label: "Phone", value: "phone" }]} />
          </RsiRootClassNameContext.Provider>
          <div id={SELECT_DROPDOWN_ID} />
        </div>
      </RsiContext.Provider>
    </ChakraProvider>,
  )

  await userEvent.click(screen.getByLabelText("Column"))
  const option = await screen.findByText("Phone")
  expect(screen.getByTestId("second").querySelector(`#${SELECT_DROPDOWN_ID}`)).toContainElement(option)
  expect(screen.getByTestId("first").querySelector(`#${SELECT_DROPDOWN_ID}`)).toBeEmptyDOMElement()
})
