import { ArrowLeftIcon } from '@phosphor-icons/react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { PackOdds } from '@/play/components/PackOdds'
import { UnsavedChangesModal } from '@/play/components/UnsavedChangesModal'
import { useUnsavedChanges } from '@/play/hooks/useUnsavedChanges'
import { deviceClockBehind } from '@/shared/api/error-message'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { LoadingStatus } from '@/shared/components/Loading'
import { Modal } from '@/shared/components/Modal'
import { Panel } from '@/shared/components/Panel'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useFormErrorFocus } from '@/shared/hooks/useFormErrorFocus'
import { adminEventsService, type EventPack, type EventPackInput } from '../api/events'
import { AdminPageHeader } from '../components/AdminPageHeader'
import { EventPackSummary } from '../components/EventPackSummary'
import styles from '../components/EventPacks.module.css'
import { EventWandererFields } from '../components/EventWandererFields'
import shopStyles from './ShopAdminPages.module.css'

function utcField(value: string) {
  return new Date(value).toISOString().slice(0, 16)
}

function draftFrom(event: EventPack | null): EventPackInput {
  return {
    name: event?.name ?? '',
    availableFrom: event ? utcField(event.availableFrom) : '',
    availableUntil: event ? utcField(event.availableUntil) : '',
    eventCardIds: event ? event.eventCards.map(({ id }) => id).sort((a, b) => a - b) : [],
  }
}

function toInstant(value: string) {
  return new Date(value + 'Z').toISOString()
}

/** Loads an event pack for viewing and editing, or opens the creation form. */
export function EventPackPage() {
  const { eventId } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const events = typeof state?.events === 'string' && /^\/events(?:\?|$)/.test(state.events) ? state.events : '/events'
  const load = useCallback((signal: AbortSignal) => (eventId ? adminEventsService.get(eventId, signal) : Promise.resolve(null)), [eventId])
  const picked = useApiQuery(load)
  const created = state?.created === true

  useEffect(() => {
    if (created && picked.status === 'success') void navigate('.', { replace: true, state: { events } })
  }, [created, events, navigate, picked.status])

  if (picked.status === 'success') {
    return <EventEditor key={eventId ?? 'new'} initialEvent={picked.data} events={events} created={created} />
  }

  return (
    <section className={`column gap-m ${shopStyles.shop}`}>
      <EventHeader title={eventId ? 'Event pack' : 'New event pack'} events={events} />
      {picked.status === 'loading' ? <LoadingStatus label="Loading event pack…" /> : <ErrorBox message={picked.errorMessage} onRetry={picked.reload} />}
    </section>
  )
}

function EventHeader({ title, events }: { title: string; events: string }) {
  return (
    <div className="column gap-2xs">
      <div>
        <Link className="row gap-3xs" to={events}>
          <ArrowLeftIcon size={16} aria-hidden="true" />
          Back to events
        </Link>
      </div>
      <AdminPageHeader title={title} />
    </div>
  )
}

function EventEditor({ initialEvent, events, created }: { initialEvent: EventPack | null; events: string; created: boolean }) {
  const navigate = useNavigate()
  const [event, setEvent] = useState(initialEvent)
  const [draft, setDraft] = useState(() => draftFrom(initialEvent))
  const [confirm, setConfirm] = useState(false)
  const [notice, setNotice] = useState(created ? 'Event pack scheduled.' : '')
  const scheduled = event?.status === 'SCHEDULED'
  const onSale = event?.status === 'ON_SALE'
  const canEditSetup = !event || scheduled
  const persisted = draftFrom(event)
  const dirty = JSON.stringify(draft) !== JSON.stringify(persisted)
  const { blocker, markSaved } = useUnsavedChanges(dirty)
  const save = useApiAction(async () => {
    setNotice('')
    if (!event) {
      const result = await adminEventsService.create({
        name: draft.name.trim(),
        availableFrom: toInstant(draft.availableFrom),
        availableUntil: toInstant(draft.availableUntil),
        eventCardIds: draft.eventCardIds,
      })
      markSaved()
      await navigate(`/events/${result.id}`, { replace: true, state: { events, created: true } })
      return
    }

    // Only send changed fields. A sale in progress only accepts a change to its end.
    const input: Partial<EventPackInput> = {
      availableUntil: draft.availableUntil !== persisted.availableUntil ? toInstant(draft.availableUntil) : undefined,
    }
    if (scheduled) {
      if (draft.name !== persisted.name) input.name = draft.name.trim()
      if (draft.availableFrom !== persisted.availableFrom) input.availableFrom = toInstant(draft.availableFrom)
      if (draft.eventCardIds.join(',') !== persisted.eventCardIds.join(',')) input.eventCardIds = draft.eventCardIds
    }
    const result = await adminEventsService.update(event.id, input)
    setEvent(result)
    setDraft(draftFrom(result))
    setNotice('Event pack saved.')
  })

  const finish = useApiAction(async () => {
    if (!event) return
    setNotice('')
    if (scheduled) {
      await adminEventsService.cancel(event.id)
      setEvent({ ...event, status: 'CANCELLED' })
      setNotice('Event pack cancelled.')
    } else {
      // The API reads an end up to one minute in the past as its own now. Half of that allows for a device clock off by 30 seconds either way
      const availableUntil = new Date(Date.now() - 30_000).toISOString()
      const result = await adminEventsService.update(event.id, { availableUntil }).catch(deviceClockBehind)
      setEvent(result)
      setDraft(draftFrom(result))
      setNotice(result.status === 'ENDED' ? 'Event pack sale ended.' : 'Event pack end time updated.')
    }
    setConfirm(false)
  })

  const { formRef } = useFormErrorFocus(save)
  const busy = save.pending || finish.pending
  const wandererError = Object.entries(save.fieldErrors).find(([field]) => field.startsWith('eventCardIds'))?.[1]
  const finishLabel = scheduled ? 'Cancel event' : 'End sale'

  function change<K extends keyof EventPackInput>(field: K, value: EventPackInput[K]) {
    setNotice('')
    setDraft((current) => ({ ...current, [field]: value }))
  }

  function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (busy || !dirty || (canEditSetup && (!draft.name.trim() || draft.eventCardIds.length === 0))) return
    void save.run()
  }

  return (
    <section className={`column gap-m ${shopStyles.shop}`}>
      <EventHeader title={event?.name ?? 'New event pack'} events={events} />
      {notice && <output className={styles.success}>{notice}</output>}
      {event && <EventDetails event={event} />}
      {(canEditSetup || onSale) && (
        <Panel tone="shop" className={styles.panel}>
          <form ref={formRef} onSubmit={submit} className="column gap-s">
            {event && <h2 className="h3">Edit event pack</h2>}
            <fieldset disabled={busy} className="column gap-s">
              <legend className="visually-hidden">Event pack settings</legend>
              {canEditSetup && (
                <Field name="name" label="Event name" value={draft.name} required maxLength={100} onChange={(input) => change('name', input.target.value)} error={save.fieldErrors.name} />
              )}
              <div className={styles.schedule}>
                {canEditSetup && (
                  <Field
                    name="availableFrom"
                    label="Starts (UTC)"
                    type="datetime-local"
                    value={draft.availableFrom}
                    required
                    onChange={(input) => change('availableFrom', input.target.value)}
                    error={save.fieldErrors.availableFrom}
                  />
                )}
                <Field
                  name="availableUntil"
                  label="Ends (UTC)"
                  type="datetime-local"
                  value={draft.availableUntil}
                  required
                  onChange={(input) => change('availableUntil', input.target.value)}
                  error={save.fieldErrors.availableUntil}
                />
              </div>
              {canEditSetup && <EventWandererFields selected={draft.eventCardIds} onChange={(ids) => change('eventCardIds', ids)} error={wandererError} />}
            </fieldset>
            {save.errorMessage && <ErrorBox message={save.errorMessage} />}
            <div className="row gap-xs">
              <Button variant="primary" tone="shop" type="submit" pending={save.pending} disabled={busy || !dirty || (canEditSetup && (!draft.name.trim() || draft.eventCardIds.length === 0))}>
                {save.pending ? 'Saving…' : event ? 'Save changes' : 'Schedule event'}
              </Button>
              {event && (
                <Button tone="danger" disabled={busy || dirty} onClick={() => setConfirm(true)}>
                  {finishLabel}
                </Button>
              )}
            </div>
            {!confirm && finish.errorMessage && <ErrorBox message={finish.errorMessage} />}
          </form>
        </Panel>
      )}
      <UnsavedChangesModal blocker={blocker} />
      {event && (
        <Modal open={confirm} onClose={() => setConfirm(false)} title={`${finishLabel}?`}>
          <div className="column gap-s">
            <p>{scheduled ? `${event.name} will be cancelled and will remain in the event list.` : `${event.name} will stop selling immediately. Packs already opened stay in players’ histories.`}</p>
            {finish.errorMessage && <ErrorBox message={finish.errorMessage} />}
            <div className="row gap-xs">
              <Button tone="shop" onClick={() => setConfirm(false)}>
                Keep event
              </Button>
              <Button variant="primary" tone="danger" pending={finish.pending} disabled={finish.pending} onClick={finish.run}>
                {finish.pending ? 'Updating…' : finishLabel}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}

function EventDetails({ event }: { event: EventPack }) {
  return (
    <Panel as="section" aria-label="Event pack details" tone="shop" className={styles.panel}>
      <div className="column gap-m">
        <EventPackSummary event={event} />
        <div className="column gap-2xs">
          <h2 className="h4">Event Wanderers</h2>
          <ul className="list-plain row gap-xs">
            {event.eventCards.map(({ id, name }) => (
              <li key={id}>
                <Link to={`/cards/${id}`}>{name}</Link>
              </li>
            ))}
          </ul>
        </div>
        {event.slots.length > 0 && (
          <details className={styles.odds}>
            <summary>Drop rates</summary>
            <PackOdds pack={event} />
          </details>
        )}
      </div>
    </Panel>
  )
}
