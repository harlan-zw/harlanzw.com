import { useState } from '#app'

export type AnalyticsPreference = 'pending' | 'unset' | 'allow' | 'decline'

export function useAnalyticsPreference() {
  return useState<AnalyticsPreference>('analytics-preference', () => 'pending')
}
