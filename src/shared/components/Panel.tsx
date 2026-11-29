import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react'

/** Outline of a neon frame. */
export type PanelShape = 'chamfered' | 'pointed'

/** Color of a neon frame: the accent, the color of a game area, or danger for actions that cannot be undone. */
export type Tone = 'accent' | 'shop' | 'ship' | 'arena' | 'void' | 'danger'

/** Props of {@link Panel}: its own options plus the props of the element it renders. */
export type PanelProps<E extends ElementType> = {
  /** Element to render, for example 'header', 'section', 'button' or a router Link. Default: div. */
  as?: E
  shape?: PanelShape
  tone?: Tone
  /**
   * Inner wrappers as span instead of div, for content that allows only inline elements: a button, or a link inside a paragraph.
   * A link inside a block (a list item, a section) can keep the div wrappers, and hold headings and paragraphs.
   */
  inline?: boolean
  className?: string
  children: ReactNode
} & Omit<ComponentPropsWithoutRef<E>, 'as' | 'children' | 'className'>

/**
 * Neon frame with cut corners or pointed sides, used for bars, boxes and big buttons.
 * Styles in src/styles/components/panel.css, shared with the static pages.
 */
export function Panel<E extends ElementType = 'div'>({ as, shape = 'chamfered', tone = 'accent', inline = false, className, children, ...props }: PanelProps<E>) {
  const Element: ElementType = as ?? 'div'
  const Wrapper = inline ? 'span' : 'div'
  return (
    <Element className={className ? `panel ${className}` : 'panel'} data-shape={shape} data-tone={tone} {...props}>
      <Wrapper className="panel-shape">
        <Wrapper className="panel-content">{children}</Wrapper>
      </Wrapper>
    </Element>
  )
}
