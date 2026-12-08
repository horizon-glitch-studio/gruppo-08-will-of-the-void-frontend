import { UsersThreeIcon } from '@phosphor-icons/react'
import { useCallback, useState, type FormEvent } from 'react'
import { Button, ButtonLink } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { Skeleton } from '@/shared/components/Loading'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useCurrentUser } from '@/shared/hooks/useCurrentUser'
import { orbitName } from '@/shared/orbits'
import { communityService } from '../api/community'
import { FriendsAddButton } from '../components/FriendsAddButton'
import { SummonerRow, SummonerRows, SummonerRowsSkeleton } from '../components/SummonerRow'
import { TrophyCount } from '../components/TrophyCount'
import { useUrlParams } from '../hooks/useUrlParams'
import { paths } from '../routes/paths'
import styles from './CommunityPage.module.css'

/**
 * Community screen: find a Summoner by name, send a friend request from the result or open the profile; the way to the friends list.
 * The name searched stays in the URL (?name=), so the back link of the profile returns to the result.
 * The API finds only the exact name for now (G14): the results are that Summoner or none.
 */
export function CommunityPage() {
  const [params, update] = useUrlParams()
  const searched = params.get('name')?.trim() ?? ''
  const [name, setName] = useState(searched)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    update({ name: name.trim() || undefined })
  }

  return (
    <div className="column gap-l">
      <ButtonLink to={paths.friends} className={styles.friends} icon={<UsersThreeIcon size={20} weight="bold" />}>
        Your friends
      </ButtonLink>

      <section aria-labelledby="community-search" className="column gap-s">
        <h2 id="community-search" className="h3">
          Find Summoners
        </h2>
        <search>
          <form className={styles.search} onSubmit={submit} noValidate>
            <Field label="Summoner name" value={name} onChange={(event) => setName(event.target.value)} autoCapitalize="none" spellCheck={false} />
            <Button type="submit" disabled={name.trim() === ''}>
              Search
            </Button>
          </form>
        </search>
        <p className={styles.hint}>Type the whole name: partial names are not found yet.</p>
        {searched && <Results username={searched} />}
      </section>
    </div>
  )
}

/** The Summoner found with that exact name, or a sentence when there is none. */
function Results({ username }: { username: string }) {
  const { user } = useCurrentUser()
  const load = useCallback((signal: AbortSignal) => communityService.searchSummoners(username, signal), [username])
  const { status, data, errorMessage, reload } = useApiQuery(load)

  return (
    <Skeleton loading={status === 'loading'} label="Searching…" fallback={<SummonerRowsSkeleton count={1} actions={['Add friend']} />}>
      {status === 'error' && <ErrorBox message={errorMessage} onRetry={reload} />}
      {data &&
        (data.length === 0 ? (
          <p className={`wrap-anywhere ${styles.empty}`}>No Summoner is called {username}.</p>
        ) : (
          <SummonerRows label="Results">
            {data.map((player) => (
              <li key={player.id}>
                <SummonerRow
                  username={player.username}
                  avatar={player.avatar}
                  detail={
                    <>
                      <TrophyCount trophies={player.trophies} /> · {orbitName(player.league)}
                      {player.id === user.id && ' · You'}
                    </>
                  }
                  actions={player.id !== user.id && <FriendsAddButton username={player.username} />}
                />
              </li>
            ))}
          </SummonerRows>
        ))}
    </Skeleton>
  )
}
