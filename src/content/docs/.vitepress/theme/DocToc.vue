<script setup lang="ts">
defineProps<{
  headings: Array<{ slug: string; title: string; sub: boolean }>;
  active: string;
}>();
defineEmits<{ navigate: [] }>();
</script>

<template>
  <ul class="docsite-toc__list">
    <li v-for="heading in headings" :key="heading.slug" class="docsite-toc__item">
      <a
        :href="'#' + heading.slug"
        class="docsite-toc__link"
        :class="{ 'docsite-toc__link--sub': heading.sub, 'is-active': heading.slug === active }"
        :aria-current="heading.slug === active ? 'true' : undefined"
        @click="$emit('navigate')"
      >{{ heading.title }}</a>
    </li>
  </ul>
</template>
