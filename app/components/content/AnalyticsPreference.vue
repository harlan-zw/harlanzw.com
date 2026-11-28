<script setup lang="ts">
const preference = useAnalyticsPreference()
</script>

<template>
  <div>
    <p role="status">
      {{ preference === 'allow' ? 'Analytics is on.' : 'Analytics is off.' }}
    </p>
    <UButton
      v-if="preference === 'allow'"
      type="button"
      color="neutral"
      variant="outline"
      class="min-h-11"
      @click="preference = 'decline'"
    >
      Turn off analytics
    </UButton>
    <UButton
      v-else
      type="button"
      color="neutral"
      variant="outline"
      class="min-h-11"
      :disabled="preference === 'pending'"
      @click="preference = 'allow'"
    >
      Allow analytics
    </UButton>
  </div>
</template>
