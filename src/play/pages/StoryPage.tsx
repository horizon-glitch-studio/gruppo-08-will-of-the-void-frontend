import { ArrowLeftIcon, ArrowRightIcon, CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { useCallback, useEffect } from 'react'
import { preload } from 'react-dom'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { ButtonLink } from '@/shared/components/Button'
import { Panel } from '@/shared/components/Panel'
import { story, type StoryChapter } from '../content/story'
import { paths } from '../routes/paths'
import styles from './StoryPage.module.css'

/*
 * The image box goes from 3:4 to 4:3 in the space under the top bar (StoryPage.module.css), and crops the square file with object-fit: cover.
 * The file must cover the long side of the box: the width (at most 4/3 of the free height) or the height (at most 4/3 of the width). 5.25rem: the top bar
 */
const sizes = 'max(min(100vw, (100vh - 5.25rem) * 4 / 3), min(100vh - 5.25rem, 100vw * 4 / 3))'

/*
 * Chapters replace each other in the browser history: Back leaves the story at once instead of going through nine pages.
 * One address per chapter still lets a reload keep the chapter. Chapters change at once, with no transition, and the page keeps its scroll position.
 */
const go = { replace: true, preventScrollReset: true } as const

/** The story before the game: one chapter per address (/story/1 to /story/9), then the tutorial. */
export function StoryPage() {
  const navigate = useNavigate()
  const number = Number(useParams().chapter)
  const valid = Number.isInteger(number) && number >= 1 && number <= story.length
  const chapter = valid ? story[number - 1] : undefined
  const previous = number > 1 ? paths.story(number - 1) : undefined
  const next = number < story.length ? paths.story(number + 1) : paths.tutorial

  // Arrow keys move between chapters, like the links
  useEffect(() => {
    if (!valid) return
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key === 'ArrowRight') void navigate(next, go)
      if (event.key === 'ArrowLeft' && previous) void navigate(previous, go)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate, next, previous, valid])

  // Height of the text box, for the image on low screens (StoryPage.module.css). The same in every chapter: it changes only with the window and the text size
  const measureBox = useCallback((box: HTMLElement | null) => {
    if (!box) return
    const observer = new ResizeObserver(() => box.parentElement?.style.setProperty('--_box', `${box.offsetHeight}px`))
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  if (!chapter) return <Navigate to={paths.story(1)} replace />

  const last = number === story.length

  // The images of the chapters before and after load in advance, so a chapter changes at once
  for (const near of [story[number - 2], story[number]]) {
    if (near) preload(near.image.src, { as: 'image', imageSrcSet: near.image.srcSet, imageSizes: sizes, fetchPriority: 'low' })
  }

  const body = (
    <div className={styles.body}>
      {/*
       * Every chapter's text in the same cell, hidden: the box keeps the height of the longest one, so the text box and the arrows never move.
       * The current text is in the same cell, and read aloud when the chapter changes
       */}
      <div className={styles.words}>
        {story.map((item, index) => (
          <ChapterText key={index} chapter={item} sizer />
        ))}
        <div aria-live="polite" className={styles.current}>
          <ChapterText chapter={chapter} />
        </div>
      </div>

      <nav className={styles.pager} aria-label="Story">
        {previous ? (
          <Link to={previous} {...go} className={styles.step} aria-label="Previous chapter">
            <CaretLeftIcon size={24} weight="bold" aria-hidden="true" />
          </Link>
        ) : (
          <span className={styles.step} aria-hidden="true" />
        )}
        <p className={styles.counter}>
          <span className="visually-hidden">Chapter </span>
          {number}
          <span aria-hidden="true">/</span>
          <span className="visually-hidden"> of </span>
          {story.length}
        </p>
        {last ? (
          <ButtonLink to={next} variant="primary">
            I&apos;m ready
          </ButtonLink>
        ) : (
          <Link to={next} {...go} className={styles.step} aria-label="Next chapter">
            <CaretRightIcon size={24} weight="bold" aria-hidden="true" />
          </Link>
        )}
      </nav>
    </div>
  )

  return (
    <article className={`fill-height ${styles.story}`} aria-label={`Chapter ${number} of ${story.length}`}>
      {/* The picture sets the scene behind the page; the text tells the story */}
      <div className={styles.scene}>
        <img className={styles.image} src={chapter.image.src} srcSet={chapter.image.srcSet} sizes={sizes} alt="" decoding="async" />
      </div>

      {/* The way back and the way past the story, as the back link of the other screens */}
      <div className={styles.links}>
        <Link to={paths.hub} className="glass glass-pill pill-link">
          <ArrowLeftIcon size={16} weight="bold" aria-hidden="true" />
          Hub
        </Link>
        {!last && (
          <Link to={paths.tutorial} className="glass glass-pill pill-link">
            Skip
            <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
          </Link>
        )}
      </div>

      {/* At the bottom of the screen, on glass. Only the voice of the Void gets a frame, so it stands out */}
      {chapter.voice ? (
        <Panel tone="void" className={styles.text} ref={measureBox}>
          {body}
        </Panel>
      ) : (
        <div className={`glass glass-box ${styles.text}`} ref={measureBox}>
          {body}
        </div>
      )}
    </article>
  )
}

/** The text of a chapter: plain, or a quote when the Void speaks. sizer: a copy that only gives its height to the text box, hidden and not read. */
function ChapterText({ chapter, sizer = false }: { chapter: StoryChapter; sizer?: boolean }) {
  const className = sizer ? styles.sizer : undefined
  if (!chapter.voice) {
    return (
      <p className={className} aria-hidden={sizer || undefined}>
        {chapter.text}
      </p>
    )
  }
  return (
    <blockquote className={sizer ? `${styles.quote} ${styles.sizer}` : styles.quote} aria-hidden={sizer || undefined}>
      <span className={styles.mark} data-side="open" aria-hidden="true">
        «
      </span>
      <p>{chapter.text}</p>
      <span className={styles.mark} data-side="close" aria-hidden="true">
        »
      </span>
    </blockquote>
  )
}
