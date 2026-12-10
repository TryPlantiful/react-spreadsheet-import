import { fireEvent, render, screen, waitFor } from "@testing-library/react"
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

describe("Closing the menu on scroll", () => {
  // A 300px tall scroll container at the top of the page, holding the select's control at `controlTop`
  let controlTop = 0
  const renderInScroller = () => {
    render(
      <ChakraProvider value={defaultSystem}>
        <RsiContext.Provider value={{ rtl: false }}>
          <div data-testid="unrelated" />
          <div data-testid="scroller">
            <MatchColumnSelect name="Column" onChange={() => {}} options={[{ label: "Phone", value: "phone" }]} />
          </div>
          <div id={SELECT_DROPDOWN_ID} />
        </RsiContext.Provider>
      </ChakraProvider>,
    )
    const scroller = screen.getByTestId("scroller")
    Object.defineProperties(scroller, { clientHeight: { value: 300 }, clientWidth: { value: 400 } })
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const top = this === scroller ? 0 : controlTop
      const height = this === scroller ? 300 : 40
      return DOMRect.fromRect({ x: 0, y: top, width: 200, height })
    })
    return scroller
  }

  afterEach(() => vi.restoreAllMocks())

  test("Keeps the menu open when a scroll leaves its control in view", async () => {
    controlTop = 280
    const scroller = renderInScroller()
    await userEvent.click(screen.getByLabelText("Column"))
    await screen.findByText("Phone")

    // The browser scrolls a partly hidden control into view as it focuses it
    controlTop = 200
    fireEvent.scroll(scroller)
    expect(screen.getByText("Phone")).toBeInTheDocument()
  })

  test("Keeps the menu open when something that does not hold its control scrolls", async () => {
    controlTop = 100
    renderInScroller()
    await userEvent.click(screen.getByLabelText("Column"))
    await screen.findByText("Phone")

    controlTop = 1000
    fireEvent.scroll(screen.getByTestId("unrelated"))
    fireEvent.scroll(screen.getByText("Phone"))
    expect(screen.getByText("Phone")).toBeInTheDocument()
  })

  test("Closes the menu once a scroll takes its control out of view", async () => {
    controlTop = 100
    const scroller = renderInScroller()
    await userEvent.click(screen.getByLabelText("Column"))
    await screen.findByText("Phone")

    controlTop = 300
    fireEvent.scroll(scroller)
    await waitFor(() => expect(screen.queryByText("Phone")).not.toBeInTheDocument())
  })
})
