import { apiRequest } from '@/shared/api/client'

interface ShardGrant {
  username: string
  amount: number
  shardBalance: number
}

/** Credits a positive number of Shards through the administrator API. */
export function grantShards(username: string, amount: number) {
  return apiRequest<ShardGrant>(`/backoffice/players/${encodeURIComponent(username)}/shards`, {
    authenticated: true,
    method: 'POST',
    json: { amount },
  })
}
