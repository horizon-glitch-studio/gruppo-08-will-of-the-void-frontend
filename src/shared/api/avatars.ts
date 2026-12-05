import { backendImage } from './assets'
import { apiRequest } from './client'

/** A preset avatar. Profiles carry only the key; imageUrl is the base path of the square files, in five widths. */
export interface AvatarOption {
  key: string
  imageUrl: string
}

const WIDTHS = [96, 160, 240, 320, 640] as const

let cached: AvatarOption[] | undefined
let loading: Promise<AvatarOption[]> | undefined

/** Preset avatars, in their order. The list is public and rarely changes: it is asked once per visit and shared by every avatar on screen. */
export const avatarsService = {
  /** The list once loaded, undefined before. */
  cached: () => cached,
  /** Loads the list, or returns the request already running. A failed request is asked again next time. */
  list() {
    loading ??= apiRequest<AvatarOption[]>('/avatars').then(
      (avatars) => (cached = avatars),
      (error: unknown) => {
        loading = undefined
        throw error
      },
    )
    return loading
  },
}

/** src and srcset of an avatar from its imageUrl. Add sizes where the image is used. */
export function avatarImage(imageUrl: string) {
  return backendImage(imageUrl, WIDTHS, 160)
}
