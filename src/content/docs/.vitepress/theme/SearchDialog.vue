<script setup lang="ts">
import localSearchIndex from '@localSearchIndex';
import MiniSearch, { type SearchResult } from 'minisearch';
import { useData, useRouter, type DefaultTheme } from 'vitepress';
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue';

import DocIcon from './DocIcon.vue';

interface Section {
  title: string;
  titles: string[];
  text?: string;
}

const emit = defineEmits<{ close: [] }>();
const { localeIndex, theme } = useData<DefaultTheme.Config>();
const router = useRouter();
const query = ref('');
const selected = ref(0);
const input = ref<HTMLInputElement>();
const list = ref<HTMLElement>();
const inputBar = ref<HTMLElement>();
const unavailable = ref(false);
const index = shallowRef<MiniSearch<Section>>();
const results = computed(() =>
  (index.value?.search(query.value.trim()) ?? []).slice(0, 12) as Array<SearchResult & Section>,
);

onMounted(async () => {
  input.value?.focus();
  try {
    const loader = localSearchIndex[localeIndex.value];
    const content = (await loader()).default;
    const options = theme.value.search?.provider === 'local'
      ? theme.value.search.options?.miniSearch?.options
      : undefined;
    index.value = MiniSearch.loadJSON<Section>(content, {
      fields: ['title', 'titles', 'text'],
      storeFields: ['title', 'titles', 'text'],
      searchOptions: { prefix: true, combineWith: 'AND', boost: { title: 4, titles: 2 } },
      ...options,
    });
  } catch {
    unavailable.value = true;
  }
});

watch(query, () => { selected.value = 0; });
watch(selected, async () => {
  await nextTick();
  list.value?.children[selected.value]?.scrollIntoView({ block: 'nearest' });
});

function snippet(result: SearchResult & Section) {
  const text = (result.text ?? '').replace(/\s+/g, ' ').trim();
  const terms = Object.keys(result.match).sort((a, b) => b.length - a.length);
  if (!terms.length || !text) return [{ text, hit: false }];

  const pattern = terms.map(term => term.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&')).join('|');
  const match = new RegExp(pattern, 'i').exec(text);
  const start = Math.max(0, (match?.index ?? 0) - 20);
  const end = Math.min(text.length, start + 106);
  const excerpt = (start ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
  return excerpt.split(new RegExp('(' + pattern + ')', 'gi')).map((part, i) => ({
    text: part,
    hit: i % 2 === 1,
  }));
}

function open(result: SearchResult) {
  emit('close');
  void router.go(String(result.id));
}

function handleKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    emit('close');
    return;
  }
  if (event.key === 'Tab') {
    const controls = [
      ...(inputBar.value?.querySelectorAll<HTMLElement>('input,button') ?? []),
      ...(list.value?.querySelectorAll<HTMLElement>('button') ?? []),
    ];
    const first = controls.at(0);
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
    return;
  }

  const count = results.value.length;
  if (event.target !== input.value || event.isComposing || !count) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    selected.value = (selected.value + (event.key === 'ArrowDown' ? 1 : -1) + count) % count;
  } else if (event.key === 'Enter') {
    event.preventDefault();
    open(results.value[selected.value]);
  }
}
</script>

<template>
  <div class="docsite-search-layer">
    <div class="docsite-search-backdrop" aria-hidden="true" @click="emit('close')" />
    <div class="docsite-search" role="dialog" aria-modal="true" aria-label="搜索文档" @keydown="handleKey">
      <div ref="inputBar" class="docsite-search__bar">
        <DocIcon name="search" />
        <input
          id="localsearch-input"
          ref="input"
          v-model="query"
          class="docsite-search__input"
          type="text"
          inputmode="search"
          placeholder="搜索文档标题与内容…"
          aria-label="搜索关键词"
          spellcheck="false"
          autocomplete="off"
        />
        <span class="docsite-search__hint" aria-hidden="true">Esc 关闭</span>
        <button type="button" class="docsite-search__close" aria-label="关闭搜索" @click="emit('close')">
          <DocIcon name="close" />
        </button>
      </div>
      <div id="localsearch-list" ref="list" class="docsite-search__results" role="listbox" aria-label="搜索结果">
        <button
          v-for="(result, i) in results"
          :key="result.id"
          type="button"
          role="option"
          :aria-selected="i === selected"
          class="docsite-search__option"
          :class="{ 'is-selected': i === selected }"
          @mouseenter="selected = i"
          @click="open(result)"
        >
          <span class="docsite-search__option-page">
            <span class="docsite-search__option-title">{{ result.titles[0] || result.title }}</span>
            <span v-if="result.titles.length" class="docsite-search__option-section">{{ result.title }}</span>
          </span>
          <span v-if="result.text" class="docsite-search__option-snippet">
            <template v-for="(segment, part) in snippet(result)" :key="part">
              <mark v-if="segment.hit">{{ segment.text }}</mark>
              <template v-else>{{ segment.text }}</template>
            </template>
          </span>
        </button>
        <p v-if="unavailable" class="docsite-search__empty">搜索暂不可用，请刷新后重试。</p>
        <p v-else-if="!query.trim()" class="docsite-search__info">
          输入关键词搜索全部文档，<kbd>↑</kbd><kbd>↓</kbd> 选择，<kbd>Enter</kbd> 打开。
        </p>
        <p v-else-if="!index" class="docsite-search__info">正在加载搜索索引…</p>
        <p v-else-if="!results.length" class="docsite-search__empty">
          没有找到与「{{ query.trim() }}」相关的内容。
        </p>
      </div>
    </div>
  </div>
</template>
