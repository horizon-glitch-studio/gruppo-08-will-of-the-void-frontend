import { useState } from 'react'

/**
 * Counts the changes of a value from one render to the next (only those `counted` accepts), for an effect that plays at each one:
 * an element keyed by the count is new at every change, so its CSS animation starts again.
 * 0 until the first change: nothing plays when the screen opens.
 */
export function useChangeCount<T>(value: T, counted: (previous: T, next: T) => boolean = () => true) {
  const [previous, setPrevious] = useState(value)
  const [count, setCount] = useState(0)
  if (!Object.is(previous, value)) {
    setPrevious(value)
    if (counted(previous, value)) setCount(count + 1)
  }
  return count
}
