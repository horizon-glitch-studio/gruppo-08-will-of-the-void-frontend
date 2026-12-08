import { CurrencyEthIcon } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { usersService } from '@/shared/api/users'
import { Button } from '@/shared/components/Button'
import { ErrorBox } from '@/shared/components/ErrorBox'
import { Field } from '@/shared/components/Field'
import { Modal } from '@/shared/components/Modal'
import { Panel } from '@/shared/components/Panel'
import { useApiAction } from '@/shared/hooks/useApiAction'
import { useFormErrorFocus } from '@/shared/hooks/useFormErrorFocus'
import { grantShards } from '../api/shards'
import { AdminPageHeader } from '../components/AdminPageHeader'
import styles from './ShopAdminPages.module.css'

interface Grant {
  username: string
  amount: number
}

const numbers = new Intl.NumberFormat('en-US')

/** Credits Shards to a Summoner after confirming the resolved account and amount. */
export function ShardsPage() {
  const [username, setUsername] = useState('')
  const [amount, setAmount] = useState('')
  const [confirmation, setConfirmation] = useState<Grant>()
  const [receipt, setReceipt] = useState<Awaited<ReturnType<typeof grantShards>>>()
  const lookup = useApiAction(async (name: string, quantity: number) => {
    const player = await usersService.getPublic(name)
    setConfirmation({ username: player.username, amount: quantity })
  })
  const grant = useApiAction(async (credit: Grant) => {
    const result = await grantShards(credit.username, credit.amount)
    setReceipt(result)
    setConfirmation(undefined)
    setUsername('')
    setAmount('')
  })
  const { formRef } = useFormErrorFocus(lookup)
  const pending = lookup.pending || grant.pending

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !username.trim() || !event.currentTarget.reportValidity()) return
    setReceipt(undefined)
    void lookup.run(username.trim(), Number(amount))
  }

  return (
    <section className={`column gap-m ${styles.shop}`}>
      <AdminPageHeader title="Grant Shards" />
      <Panel as="section" tone="shop" className={styles.formPanel} aria-label="Shard grant details">
        <form ref={formRef} className="column gap-s" onSubmit={review}>
          <Field
            label="Summoner name"
            name="username"
            value={username}
            required
            maxLength={20}
            autoCapitalize="none"
            spellCheck={false}
            disabled={pending}
            onChange={(event) => setUsername(event.target.value)}
          />
          <Field
            label="Shards to grant"
            name="amount"
            type="number"
            value={amount}
            min={1}
            max={2_147_483_647}
            step={1}
            required
            disabled={pending}
            onChange={(event) => setAmount(event.target.value)}
          />
          {lookup.errorMessage && <ErrorBox message={lookup.errorMessage} />}
          {!confirmation && grant.errorMessage && !receipt && <ErrorBox message={grant.errorMessage} />}
          <div>
            <Button type="submit" tone="shop" variant="primary" icon={<CurrencyEthIcon size={20} />} disabled={pending || !username.trim()}>
              {lookup.pending ? 'Looking up Summoner…' : 'Review grant'}
            </Button>
          </div>
          {receipt && (
            <output className={styles.receipt}>
              Granted {numbers.format(receipt.amount)} Shards to <strong>{receipt.username}</strong>. New balance: {numbers.format(receipt.shardBalance)} Shards.
            </output>
          )}
        </form>
      </Panel>
      <Modal open={Boolean(confirmation)} onClose={() => setConfirmation(undefined)} title="Confirm Shard grant">
        {confirmation && (
          <div className="column gap-s">
            <p>
              Credit <strong>{numbers.format(confirmation.amount)} Shards</strong> to <strong>{confirmation.username}</strong>? The grant will appear in the Summoner’s transaction history.
            </p>
            {grant.errorMessage && <ErrorBox message={grant.errorMessage} />}
            <div className="row gap-xs">
              <Button tone="shop" onClick={() => setConfirmation(undefined)}>
                Cancel
              </Button>
              <Button tone="shop" variant="primary" disabled={grant.pending} onClick={() => void grant.run(confirmation)}>
                {grant.pending ? 'Granting…' : 'Grant Shards'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  )
}
