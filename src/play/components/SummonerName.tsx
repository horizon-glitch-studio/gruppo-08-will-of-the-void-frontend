import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { SkeletonBlock, SkeletonText } from '@/shared/components/Loading'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { useBackToHere } from '../hooks/usePageMeta'
import { useSummonerAvatar } from '../hooks/useSummonerAvatar'
import { paths } from '../routes/paths'
import { Avatar } from './Avatar'
import styles from './SummonerName.module.css'

/** Props of {@link SummonerName}. */
interface SummonerNameProps {
  username: string
  /** Avatar key, null without one. Left out where the data does not carry it: it comes from the public profile. */
  avatar?: string | null
  /** Where the name leads. Default: the public profile, whose back link returns here (yours: your Profile). */
  to?: string
  /** Text of the link. Default: the username. */
  label?: ReactNode
  /** The name as a heading, where the Summoner titles a panel or a list item. */
  heading?: 'h2' | 'h3'
  /** Lines under the name, muted and small. */
  detail?: ReactNode
  className?: string
  /** On the avatar: sets --avatar-size, or hides it on narrow screens. */
  avatarClassName?: string
}

/** A Summoner wherever one is listed: avatar, then the name (a link) with the detail lines under it, the same look on every screen. */
export function SummonerName({ username, avatar, to, label, heading: Heading, detail, className, avatarClassName }: SummonerNameProps) {
  const { user } = useCurrentUser()
  const backHere = useBackToHere()
  const shown = useSummonerAvatar(username, avatar)
  const you = username.toLowerCase() === user.username.toLowerCase()
  const link = (
    <Link to={to ?? (you ? paths.profile : paths.summoner(username))} state={to || you ? undefined : backHere} className={styles.name}>
      {label ?? username}
    </Link>
  )

  return (
    <div className={className ? `${styles.identity} ${className}` : styles.identity}>
      <Avatar avatar={shown} username={username} className={avatarClassName} />
      <div className={styles.text}>
        {Heading ? <Heading className={styles.heading}>{link}</Heading> : link}
        {detail && <div className={styles.detail}>{detail}</div>}
      </div>
    </div>
  )
}

/** Placeholder of {@link SummonerName}: the avatar, the name and the detail lines (default one). Same classes, so it takes the same size. */
export function SummonerNameSkeleton({ heading, lines = 1, className, avatarClassName }: { heading?: 'h2' | 'h3'; lines?: number; className?: string; avatarClassName?: string }) {
  return (
    <div className={className ? `${styles.identity} ${className}` : styles.identity}>
      <SkeletonBlock shape="avatar" className={avatarClassName ? `${styles.avatarSkeleton} ${avatarClassName}` : styles.avatarSkeleton} />
      <div className={styles.text}>
        <SkeletonText as={heading ?? 'span'} className={styles.heading} width="8rem" />
        {Array.from({ length: lines }, (_, index) => (
          <SkeletonText key={index} as="span" className={styles.detail} width={index === 0 ? '10rem' : '8rem'} />
        ))}
      </div>
    </div>
  )
}
