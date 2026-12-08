import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { UnsavedChangesModal } from '@/play/components/UnsavedChangesModal'
import { useUnsavedChanges } from '@/play/hooks/useUnsavedChanges'
import type { Card } from '@/shared/api/cards'
import { apiFieldMessage } from '@/shared/api/error-message'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { Modal } from '@/shared/components/Modal'
import { Panel } from '@/shared/components/Panel'
import { CardFace } from '@/shared/components/card/CardFace'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useApiQuery } from '@/shared/hooks/useApiQuery'
import { useFormErrorFocus } from '@/shared/hooks/useFormErrorFocus'
import { adminCardsService, type AdminCard, type CardInput } from '../api/cards'
import { FactionBalancePanel } from './FactionBalancePanel'
import styles from './CardEditorForm.module.css'

type Draft = Record<keyof CardInput, string>

interface EditorProps {
  card: AdminCard | null
  factions: Card['faction'][]
  rarities: Card['rarity'][]
  catalog: string
  created: boolean
}

const imagePath = '/cards/[a-z0-9\\-]+/[a-z0-9\\-]+'
const validImagePath = new RegExp(`^${imagePath}$`)

function makeDraft(card: AdminCard | null): Draft {
  return {
    name: card?.name ?? '',
    description: card?.description ?? '',
    imageUrl: card?.imageUrl ?? '',
    imageAlt: card?.imageAlt ?? '',
    factionId: String(card?.faction.id ?? ''),
    rarityId: String(card?.rarity.id ?? ''),
    attack: String(card?.attack ?? ''),
    defense: String(card?.defense ?? ''),
  }
}

function toCardInput(draft: Draft): CardInput | null {
  const attack = Number(draft.attack)
  const defense = Number(draft.defense)
  const name = draft.name.trim()
  const imageAlt = draft.imageAlt.trim()
  if (!name || !imageAlt || !draft.factionId || !draft.rarityId || !validImagePath.test(draft.imageUrl)) return null
  if (![attack, defense].every((value) => Number.isSafeInteger(value) && value >= 1 && value <= 2_147_483_647)) return null

  return {
    name,
    description: draft.description.trim() || null,
    imageUrl: draft.imageUrl,
    imageAlt,
    factionId: Number(draft.factionId),
    rarityId: Number(draft.rarityId),
    attack,
    defense,
  }
}

function useCardValidation(input: CardInput | null, cardId?: number) {
  const [debounced, setDebounced] = useState<typeof input>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(input), 350)
    return () => window.clearTimeout(timer)
  }, [input])

  const load = useCallback((signal: AbortSignal) => (input && debounced === input ? adminCardsService.validate(input, cardId, signal) : Promise.resolve(null)), [input, debounced, cardId])
  return useApiQuery(load)
}

/** Edits a card and checks the proposed change against the server's catalog rules. */
export function CardEditorForm({ card, factions, rarities, catalog, created }: EditorProps) {
  const navigate = useNavigate()
  const [current, setCurrent] = useState(card)
  const [draft, setDraft] = useState(() => makeDraft(card))
  const [statusOpen, setStatusOpen] = useState(false)
  const [notice, setNotice] = useState(created ? 'Card created.' : '')
  const [submitted, setSubmitted] = useState<CardInput>()
  const input = useMemo(() => toCardInput(draft), [draft])
  const validation = useCardValidation(input, current?.id)
  const dirty = JSON.stringify(draft) !== JSON.stringify(makeDraft(current))
  const { blocker, markSaved } = useUnsavedChanges(dirty)

  const save = useApiAction(async (value: CardInput) => {
    setNotice('')
    if (!current) {
      const createdCard = await adminCardsService.create(value)
      markSaved()
      await navigate(`/cards/${createdCard.id}`, { replace: true, state: { catalog, created: true } })
      return
    }

    const saved = await adminCardsService.update(current.id, value)
    setCurrent(saved)
    setDraft(makeDraft(saved))
    setNotice('Card saved.')
  })
  const changeStatus = useApiAction(async () => {
    if (!current) return
    setNotice('')
    const active = !current.active
    await adminCardsService.setActive(current.id, active)
    setCurrent({ ...current, active })
    validation.reload()
    setStatusOpen(false)
    setNotice(active ? 'Card activated.' : 'Card deactivated.')
  })
  const { formRef } = useFormErrorFocus(save)
  const errors = {
    ...Object.fromEntries(validation.data?.errors.map(({ field, code }) => [field, apiFieldMessage(code)]) ?? []),
    ...(input === submitted ? save.fieldErrors : {}),
  }
  const busy = save.pending || changeStatus.pending
  const canSave = Boolean(input && validation.data?.valid && !validation.errorMessage && !validation.refreshing && !busy && dirty)
  const faction = factions.find(({ id }) => String(id) === draft.factionId) ?? current?.faction
  const rarity = rarities.find(({ id }) => String(id) === draft.rarityId) ?? current?.rarity
  const action = current?.active ? 'Deactivate' : 'Activate'

  function update(field: keyof Draft, value: string) {
    setDraft((previous) => ({ ...previous, [field]: value }))
    setNotice('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (input && canSave) {
      setSubmitted(input)
      void save.run(input)
    }
  }

  return (
    <>
      {notice && <output className={styles.success}>{notice}</output>}
      <div className={styles.editor}>
        <Panel tone="ship" className={styles.formPanel}>
          <form ref={formRef} className="column gap-s" onSubmit={submit}>
            <fieldset disabled={busy} className="column gap-s">
              <legend className="visually-hidden">Card details</legend>
              <Field name="name" label="Card name" required maxLength={100} value={draft.name} onChange={(event) => update('name', event.target.value)} error={errors.name} />
              <Field
                as="textarea"
                name="description"
                label="Description"
                maxLength={300}
                value={draft.description}
                onChange={(event) => update('description', event.target.value)}
                error={errors.description}
              />
              <div className={styles.fields}>
                <Field
                  as="select"
                  name="factionId"
                  label="Faction"
                  required
                  disabled={Boolean(current)}
                  value={draft.factionId}
                  onChange={(event) => update('factionId', event.target.value)}
                  error={errors.factionId}
                >
                  <option value="">Select a faction</option>
                  {factions.map(({ id, name }) => (
                    <option value={id} key={id}>
                      {name}
                    </option>
                  ))}
                </Field>
                <Field
                  as="select"
                  name="rarityId"
                  label="Rarity"
                  required
                  disabled={Boolean(current)}
                  value={draft.rarityId}
                  onChange={(event) => update('rarityId', event.target.value)}
                  error={errors.rarityId}
                >
                  <option value="">Select a rarity</option>
                  {rarities.map(({ id, name }) => (
                    <option value={id} key={id}>
                      {name}
                    </option>
                  ))}
                </Field>
              </div>
              {current && <p className={styles.muted}>Faction and rarity are fixed after creation.</p>}
              <div className={styles.fields}>
                <Field
                  name="attack"
                  label="Attack"
                  type="number"
                  min={1}
                  max={2_147_483_647}
                  step={1}
                  required
                  value={draft.attack}
                  onChange={(event) => update('attack', event.target.value)}
                  error={errors.attack}
                />
                <Field
                  name="defense"
                  label="Defense"
                  type="number"
                  min={1}
                  max={2_147_483_647}
                  step={1}
                  required
                  value={draft.defense}
                  onChange={(event) => update('defense', event.target.value)}
                  error={errors.defense}
                />
              </div>
              {draft.attack && draft.defense && (
                <p className={styles.muted}>
                  {Number(draft.attack) + Number(draft.defense)} points assigned{current && ` · ${current.points} required`}
                </p>
              )}
              <Field
                name="imageUrl"
                label="Image path"
                required
                pattern={imagePath}
                placeholder="/cards/lava/basaltaur"
                aria-describedby="card-image-help"
                value={draft.imageUrl}
                onChange={(event) => update('imageUrl', event.target.value)}
                error={errors.imageUrl}
              />
              <p className={styles.muted} id="card-image-help">
                Use the path of an image already on the server, without its width or extension.
              </p>
              <Field name="imageAlt" label="Image description" required maxLength={255} value={draft.imageAlt} onChange={(event) => update('imageAlt', event.target.value)} error={errors.imageAlt} />
            </fieldset>

            {input === submitted && save.errorMessage && <ErrorBox message={save.errorMessage} />}
            {validation.errorMessage && <ErrorBox message={validation.errorMessage} onRetry={validation.reload} />}
            {!input && <p className={styles.muted}>Complete the required details to check the card.</p>}
            {input && !validation.data && !validation.errorMessage && <output>Checking card rules…</output>}
            {validation.data && (
              <output className={validation.data.valid ? styles.success : styles.muted}>{validation.data.valid ? 'Card passes validation.' : 'Review the highlighted fields before saving.'}</output>
            )}
            <Button className={styles.save} type="submit" variant="primary" tone="ship" disabled={!canSave}>
              {save.pending ? 'Saving…' : current ? 'Save changes' : 'Create card'}
            </Button>
          </form>
        </Panel>

        {((faction && rarity) || current) && (
          <aside className="column gap-m">
            {faction && rarity && (
              <section className="column gap-s">
                <h2 className="h3">Card preview</h2>
                <CardFace
                  className={styles.preview}
                  sizes="16rem"
                  card={{
                    id: current?.id ?? 0,
                    name: draft.name.trim() || 'Untitled card',
                    description: draft.description,
                    imageUrl: validImagePath.test(draft.imageUrl) ? draft.imageUrl : null,
                    imageAlt: draft.imageAlt,
                    faction,
                    rarity,
                    attack: Number(draft.attack),
                    defense: Number(draft.defense),
                  }}
                />
              </section>
            )}
            {current && (
              <Panel as="section" tone="ship">
                <div className="column gap-xs">
                  <h2 className="h3">Catalog status</h2>
                  <p>{current.active ? 'Active' : 'Inactive'}</p>
                  {!statusOpen && changeStatus.errorMessage && <ErrorBox message={changeStatus.errorMessage} />}
                  <div>
                    <Button tone={current.active ? 'danger' : 'ship'} disabled={busy} onClick={() => setStatusOpen(true)}>
                      {action} card
                    </Button>
                  </div>
                </div>
              </Panel>
            )}
          </aside>
        )}
      </div>

      {validation.data?.balanceAfter && <FactionBalancePanel balance={validation.data.balanceAfter} heading={current && !dirty ? 'Faction balance' : 'Balance after this change'} />}
      <UnsavedChangesModal blocker={blocker} />
      {current && (
        <Modal open={statusOpen} onClose={() => setStatusOpen(false)} title={`${action} ${current.name}?`}>
          <div className="column gap-s">
            <p>
              {current.active
                ? 'The card will leave the public catalog and pack draws. Summoners will keep their copies.'
                : 'The card will return to the public catalog and can appear in eligible pack draws.'}
            </p>
            {changeStatus.errorMessage && <ErrorBox message={changeStatus.errorMessage} />}
            <div className="row gap-xs">
              <Button tone="ship" onClick={() => setStatusOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" tone={current.active ? 'danger' : 'ship'} disabled={changeStatus.pending} onClick={changeStatus.run}>
                {changeStatus.pending ? 'Updating…' : action}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
