<script setup lang="ts">
const paths = {
  search: 'm20 20-3.5-3.5',
  sun: 'M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5 5l1.6 1.6M17.4 17.4 19 19M19 5l-1.6 1.6M6.6 17.4 5 19',
  moon: 'M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z',
  system: 'M12 3.5v17a8.5 8.5 0 0 0 0-17Z',
  github: 'M12 2.2a9.8 9.8 0 0 0-3.1 19.1c.5.1.7-.2.7-.5v-1.7c-2.7.6-3.3-1.3-3.3-1.3-.4-.9-.9-1.1-.9-1.1-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.1 1.9.8 2.4.6.1-.6.3-1.1.6-1.3-2.2-.2-4.4-1.1-4.4-4.8 0-1 .4-1.9 1-2.6-.1-.3-.4-1.3.1-2.6 0 0 .8-.3 2.7 1a9.3 9.3 0 0 1 4.9 0c1.9-1.3 2.7-1 2.7-1 .5 1.3.2 2.3.1 2.6.6.7 1 1.5 1 2.6 0 3.7-2.3 4.5-4.4 4.8.3.3.6.9.6 1.8v2.7c0 .3.2.6.7.5A9.8 9.8 0 0 0 12 2.2Z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  chevron: 'm6 9.5 6 6 6-6',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z',
  previous: 'M19 12H5m0 0 6-6m-6 6 6 6',
  next: 'M5 12h14m0 0-6-6m6 6-6 6',
};
defineProps<{ name: keyof typeof paths }>();
</script>

<template>
  <svg
    width="19"
    height="19"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <circle v-if="name === 'search'" cx="11" cy="11" r="7" />
    <circle v-else-if="name === 'sun'" cx="12" cy="12" r="4.2" />
    <circle v-else-if="name === 'system'" cx="12" cy="12" r="8.5" />
    <path :d="paths[name]" :fill="name === 'system' ? 'currentColor' : undefined" />
  </svg>
</template>
