import { useCallback, useLayoutEffect, useRef, useState } from "react"
import ReactDOM from "react-dom"
import { components, type GroupBase, type SelectInstance } from "chakra-react-select"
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

// The area of the page a scrolled element shows its content in
const getScrollViewport = (scroller: Element) => {
  if (scroller === document.documentElement) {
    return { top: 0, left: 0, bottom: window.innerHeight, right: window.innerWidth }
  }
  const rect = scroller.getBoundingClientRect()
  const top = rect.top + scroller.clientTop
  const left = rect.left + scroller.clientLeft
  return { top, left, bottom: top + scroller.clientHeight, right: left + scroller.clientWidth }
}

// With menuPosition="fixed", react-select keeps the menu next to its control as anything scrolls, so the menu only
// has to close once a scroll takes the control entirely out of view. Closing it on every scroll would close it as
// soon as it opens whenever the browser scrolls a partly hidden control into view to focus it.
export const useCloseMenuOnScroll = () => {
  const selectRef = useRef<SelectInstance<SelectOption, false, GroupBase<SelectOption>>>(null)
  const closeMenuOnScroll = useCallback((event: Event) => {
    const control = selectRef.current?.controlRef
    if (!control) return false
    const scroller = event.target instanceof Element ? event.target : document.documentElement
    // Scrolls that cannot move the control, such as those of the menu itself, leave the menu open
    if (!scroller.contains(control)) return false
    const view = getScrollViewport(scroller)
    const rect = control.getBoundingClientRect()
    return rect.bottom <= view.top || rect.top >= view.bottom || rect.right <= view.left || rect.left >= view.right
  }, [])
  return { selectRef, closeMenuOnScroll }
}
