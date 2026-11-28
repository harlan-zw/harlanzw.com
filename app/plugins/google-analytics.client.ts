import { useLocalStorage } from '@vueuse/core'
import { ref, watch } from 'vue'
import { defineNuxtPlugin, onNuxtReady, useHead } from '#app'
import { useAnalyticsPreference } from '~/composables/useAnalyticsPreference'

const measurementId = 'G-RR3TC7H6R6'
const disableKey = `ga-disable-${measurementId}` as const
const googleTagScript = {
  key: 'google-analytics',
  src: `https://www.googletagmanager.com/gtag/js?id=${measurementId}`,
  async: true,
}

export default defineNuxtPlugin(() => {
  const preference = useAnalyticsPreference()
  const stored = useLocalStorage<string>('analytics-preference', 'unset', { writeDefaults: false, flush: 'sync' })
  const isProductionHost = window.location.hostname === 'harlanzw.com'
  const enabled = ref(false)
  const tagWindow: Window & { dataLayer?: unknown[], [disableKey]?: boolean } = window

  useHead(() => ({ script: enabled.value ? [googleTagScript] : [] }))

  onNuxtReady(() => {
    watch(stored, (value) => {
      preference.value = value === 'allow' || value === 'decline' ? value : 'unset'
    }, { immediate: true })

    watch(preference, (value) => {
      if (value === 'allow' || value === 'decline')
        stored.value = value

      if (!isProductionHost)
        return

      if (value === 'allow') {
        const dataLayer = tagWindow.dataLayer ??= []
        function googleTag(..._command: unknown[]) {
          // eslint-disable-next-line prefer-rest-params -- The Google tag queues commands as Arguments objects.
          dataLayer.push(arguments)
        }

        googleTag('js', new Date())
        googleTag('config', measurementId, {
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
          cookie_domain: 'none',
        })
        enabled.value = true
      }
      else if (enabled.value) {
        tagWindow[disableKey] = true
        enabled.value = false
        for (const cookie of ['_ga', `_ga_${measurementId.slice(2)}`])
          document.cookie = `${cookie}=; Max-Age=0; Path=/; Secure`
        window.location.reload()
      }
    }, { immediate: true, flush: 'sync' })
  })
})
