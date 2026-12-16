import type { RouterConfig } from '@nuxt/schema'

// https://router.vuejs.org/api/#routeroptions
// Export the object literal itself. Nuxt reads it at build time to confirm it
// leaves `routes` alone, or it turns off `experimental.early404` (NUXT_B4020).
export default {
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition)
      return savedPosition
    if (to.hash)
      return { el: to.hash, behavior: 'smooth', top: 96 }
    if (from.path !== to.path)
      return { top: 0, behavior: 'smooth' }
    return { top: 0 }
  },
} satisfies RouterConfig
