<script setup lang="ts">
const preference = useAnalyticsPreference()
</script>

<template>
  <aside
    v-if="preference === 'unset'"
    class="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 rounded-lg border border-default bg-default p-4 shadow-lg sm:left-auto sm:max-w-sm"
    aria-label="Website analytics"
  >
    <p class="font-semibold text-highlighted">
      Website analytics
    </p>
    <p class="mt-1 text-sm text-muted">
      Allow Google Analytics to measure visits and how people find this site?
    </p>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <UButton type="button" color="neutral" variant="outline" class="min-h-11" @click="preference = 'allow'">
        Allow analytics
      </UButton>
      <UButton type="button" color="neutral" variant="outline" class="min-h-11" @click="preference = 'decline'">
        Decline
      </UButton>
      <NuxtLink to="/privacy" class="inline-flex min-h-11 items-center px-2 text-sm">
        Privacy
      </NuxtLink>
    </div>
  </aside>
</template>
