import { useState, type CSSProperties } from 'react'
import { avatarImage } from '@/shared/api/avatars'
import { useAvatarOptions } from '../hooks/useAvatarOptions'
import styles from './Avatar.module.css'

/** Props of {@link Avatar}. */
interface AvatarProps {
  /** Avatar key from the profile, null when none is chosen, undefined while it is still being looked up (useSummonerAvatar). */
  avatar: string | null | undefined
  /** Its initial stands in when there is no avatar or its image cannot be shown. */
  username: string
  /** Width of the circle, any CSS length. Left out, --avatar-size from the CSS of the parent (default 2.5rem). */
  size?: string
  /** Width the image takes on screen, for sizes; default: size, else 5rem. Give a plain length when size is a calc() or clamp(). */
  sizes?: string
  className?: string
}

/**
 * Round avatar of a Summoner, from the avatar key of the profile. Decorative: the name is always written next to it.
 * While the avatar key, the list or the image loads, the circle pulses as a placeholder; without an avatar, or when it cannot be shown, the initial of the name.
 */
export function Avatar({ avatar, username, size, sizes, className }: AvatarProps) {
  const { avatars, failed } = useAvatarOptions(avatar !== null)
  const option = avatar ? avatars?.find((item) => item.key === avatar) : undefined
  const image = option ? avatarImage(option.imageUrl) : undefined
  const [shown, setShown] = useState<{ src: string; ok: boolean }>()
  const listWaiting = avatar !== null && !avatars && !failed
  const keyWaiting = avatar === undefined
  const imageWaiting = image !== undefined && shown?.src !== image.src
  const broken = image !== undefined && shown?.src === image.src && !shown.ok
  const waiting = keyWaiting || listWaiting || imageWaiting
  const style = size ? ({ '--avatar-size': size } as CSSProperties) : undefined

  return (
    <span className={`${styles.avatar}${waiting ? ' pulse' : ''}${className ? ` ${className}` : ''}`} style={style} data-loading={waiting || undefined} aria-hidden="true">
      {image && !broken ? (
        <img
          src={image.src}
          srcSet={image.srcSet}
          sizes={sizes ?? size ?? '5rem'}
          alt=""
          width={640}
          height={640}
          decoding="async"
          onLoad={() => setShown({ src: image.src, ok: true })}
          onError={() => setShown({ src: image.src, ok: false })}
        />
      ) : (
        !waiting && username.charAt(0).toUpperCase()
      )}
    </span>
  )
}
