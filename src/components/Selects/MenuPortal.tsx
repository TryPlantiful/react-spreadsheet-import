import { useLayoutEffect, useState } from "react"
import ReactDOM from "react-dom"
import { components, type GroupBase } from "chakra-react-select"
import { useRsi } from "../../hooks/useRsi"
import { useRsiRootClassName } from "../../hooks/useRsi"
import type { SelectOption } from "../../types"

function createWrapperAndAppendToBody(wrapperId: string) {
  const wrapperElement = document.createElement("div")
  wrapperElement.setAttribute("id", wrapperId)
  document.body.appendChild(wrapperElement)
  return wrapperElement
}

// ModalWrapper renders this element inside the dialog
export const SELECT_DROPDOWN_ID = "react-select-dropdown-wrapper"

type MenuPortalProps = Parameters<typeof components.MenuPortal<SelectOption, false, GroupBase<SelectOption>>>[0]

const MenuPortal = (props: MenuPortalProps) => {
  const { rtl } = useRsi()
  const rootClassName = useRsiRootClassName()
  const [wrapperElement, setWrapperElement] = useState<HTMLElement | null>(null)

  useLayoutEffect(() => {
    // Look inside this importer's own dialog first, so that with several importers open each menu stays in its own
    const ownRoot = rootClassName
      .split(" ")
      .map((className) => `.${className}`)
      .join("")
    let element =
      document.querySelector<HTMLElement>(`${ownRoot} #${SELECT_DROPDOWN_ID}`) ??
      document.getElementById(SELECT_DROPDOWN_ID)
    let systemCreated = false
    if (!element) {
      systemCreated = true
      element = createWrapperAndAppendToBody(SELECT_DROPDOWN_ID)
    }
    // The portal target only exists once the DOM node above is created, so it has to be set from the effect
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWrapperElement(element)

    return () => {
      if (systemCreated && element?.parentNode) {
        element.parentNode.removeChild(element)
      }
    }
  }, [rootClassName])

  // wrapperElement state will be null on very first render.
  if (wrapperElement === null) return null

  // With menuPosition="fixed", react-select positions the menu against its control and keeps it there
  return ReactDOM.createPortal(
    <div className={rootClassName} dir={rtl ? "rtl" : "ltr"} style={{ position: "relative", zIndex: 1 }}>
      <components.MenuPortal {...props} />
    </div>,
    wrapperElement,
  )
}

export const customComponents = {
  MenuPortal,
}

// Close the menu when something other than the menu scrolls, as its control may have scrolled out of view
export const closeMenuOnScroll = (event: Event) =>
  !(event.target instanceof Element && event.target.closest(`#${SELECT_DROPDOWN_ID}`))
