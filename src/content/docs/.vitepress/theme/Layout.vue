<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, computed, watch } from 'vue';
import { Content, useData, useRoute, withBase, type DefaultTheme } from 'vitepress';

import avatar from '../../../../components/brand/avatar.webp';
import wordmark from '../../../../components/brand/wordmark.webp';
import { discordUrl, footerNote, qqUrl } from '../../../../site';
import { productRepository } from '../../../../site-metadata';
import DocIcon from './DocIcon.vue';
import DocToc from './DocToc.vue';
import SearchDialog from './SearchDialog.vue';

const { page, theme: config } = useData<DefaultTheme.Config>();
const route = useRoute();
const groups = computed(() => Array.isArray(config.value.sidebar) ? config.value.sidebar : []);
const pages = computed(() => groups.value.flatMap(group => (group.items ?? [])
  .map(item => ({ text: item.text, href: withBase(item.link ?? '/'), group: group.text }))));
const isCurrent = (href: string) => href.replace(/\/$/, '') === route.path.replace(/\/$/, '');
const pageIndex = computed(() => pages.value.findIndex(item => isCurrent(item.href)));
const previous = computed(() => pages.value[pageIndex.value - 1]);
const next = computed(() => pageIndex.value >= 0 ? pages.value[pageIndex.value + 1] : undefined);
const headings = computed(() => (page.value.headers ?? []).flatMap(heading => [
  { slug: heading.slug, title: heading.title, sub: false },
  ...heading.children.map(child => ({ slug: child.slug, title: child.title, sub: true })),
]));
const editUrl = computed(() => {
  const edit = config.value.editLink;
  return typeof edit?.pattern === 'string' ? edit.pattern.replace(':path', page.value.relativePath) : '';
});

const searchOpen = ref(false);
const drawerOpen = ref(false);
const tocOpen = ref(false);
const activeHeading = ref('');
const article = ref<HTMLElement>();
const sidebar = ref<HTMLElement>();
const searchButton = ref<HTMLButtonElement>();
const menuButton = ref<HTMLButtonElement>();
const hotkey = ref('Ctrl K');
const looks = ['system', 'light', 'dark'] as const;
type Appearance = typeof looks[number];
const look = ref<Appearance>('system');
const lookLabels = { system: '跟随系统', light: '浅色', dark: '深色' };
const appearanceKey = 'vitepress-theme-appearance';

let frame = 0;
let drawerMedia: MediaQueryList;
let systemTheme: MediaQueryList;

function updateTheme() {
  const dark = look.value === 'dark' || (look.value === 'system' && systemTheme.matches);
  document.documentElement.classList.toggle('dark', dark);
}

function cycleTheme() {
  look.value = looks[(looks.indexOf(look.value) + 1) % looks.length];
  try {
    if (look.value === 'system') localStorage.removeItem(appearanceKey);
    else localStorage.setItem(appearanceKey, look.value);
  } catch { /* 外观仍可在当前会话切换。 */ }
  updateTheme();
}

function openSearch() {
  searchOpen.value = true;
  drawerOpen.value = false;
  tocOpen.value = false;
}

function closeSearch() {
  searchOpen.value = false;
  void nextTick(() => searchButton.value?.focus({ preventScroll: true }));
}

function closeDrawer(restoreFocus = true) {
  drawerOpen.value = false;
  if (restoreFocus) void nextTick(() => menuButton.value?.focus({ preventScroll: true }));
}

function layoutChanged(event: MediaQueryListEvent) {
  if (!event.matches) closeDrawer(false);
}

function handleKey(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openSearch();
    return;
  }
  if (!drawerOpen.value) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closeDrawer();
  } else if (event.key === 'Tab') {
    const controls = [...(sidebar.value?.querySelectorAll<HTMLElement>('a[href],button') ?? [])];
    const first = controls.at(0);
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }
}

function scrollHeading() {
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    const elements = [...(article.value?.querySelectorAll<HTMLElement>('h2[id],h3[id]') ?? [])];
    let current = '';
    for (const heading of elements) {
      if (heading.getBoundingClientRect().top > 110) break;
      current = heading.id;
    }
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
      current = elements.at(-1)?.id ?? current;
    }
    activeHeading.value = current;
  });
}

watch(() => searchOpen.value || drawerOpen.value, (locked, _, cleanup) => {
  if (!locked) return;
  const html = document.documentElement;
  const { overflow, scrollbarGutter } = html.style;
  const bodyOverflow = document.body.style.overflow;
  html.style.overflow = 'hidden';
  html.style.scrollbarGutter = 'stable';
  document.body.style.overflow = 'visible';
  cleanup(() => {
    html.style.overflow = overflow;
    html.style.scrollbarGutter = scrollbarGutter;
    document.body.style.overflow = bodyOverflow;
  });
});

watch(drawerOpen, open => {
  if (open) void nextTick(() => sidebar.value?.querySelector<HTMLElement>('button,a')?.focus());
});

watch(() => route.path, () => {
  drawerOpen.value = false;
  searchOpen.value = false;
  tocOpen.value = false;
  void nextTick(scrollHeading);
});

onMounted(() => {
  systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  drawerMedia = window.matchMedia('(max-width: 1080px), (max-width: 1280px) and (hover: none) and (pointer: coarse)');
  try {
    const stored = localStorage.getItem(appearanceKey);
    if (stored === 'light' || stored === 'dark') look.value = stored;
  } catch { /* 默认沿用系统深浅外观。 */ }
  updateTheme();
  if (/Mac|iPhone|iPad/i.test(navigator.platform)) hotkey.value = '⌘ K';
  systemTheme.addEventListener('change', updateTheme);
  drawerMedia.addEventListener('change', layoutChanged);
  window.addEventListener('keydown', handleKey);
  window.addEventListener('scroll', scrollHeading, { passive: true });
  scrollHeading();
});

onBeforeUnmount(() => {
  systemTheme?.removeEventListener('change', updateTheme);
  drawerMedia?.removeEventListener('change', layoutChanged);
  window.removeEventListener('keydown', handleKey);
  window.removeEventListener('scroll', scrollHeading);
  if (frame) cancelAnimationFrame(frame);
});
</script>

<template>
  <div class="docsite" :data-docs-theme="look">
    <header class="docsite-header" :inert="searchOpen || drawerOpen">
      <div class="docsite-header__inner">
        <a class="docsite-header__brand" href="/" target="_self" aria-label="返回 Pudding 首页">
          <img :src="avatar" class="docsite-header__mark" alt="" draggable="false" />
          <img :src="wordmark" class="docsite-header__name" alt="Pudding" draggable="false" />
        </a>
        <button ref="searchButton" type="button" class="docsite-header__search" aria-label="搜索文档" @click="openSearch">
          <DocIcon name="search" />
          <span class="docsite-header__search-label">搜索文档</span>
          <span class="docsite-header__search-kbd" aria-hidden="true">{{ hotkey }}</span>
        </button>
        <div class="docsite-header__actions">
          <a class="docsite-icon-btn" :href="productRepository" target="_blank" rel="noopener noreferrer" aria-label="Pudding 软件源码仓库（GitHub）">
            <DocIcon name="github" />
          </a>
          <button
            type="button"
            class="docsite-icon-btn"
            :aria-label="'文档外观：' + lookLabels[look] + '，点击切换'"
            :title="'文档外观：' + lookLabels[look]"
            @click="cycleTheme"
          >
            <DocIcon :name="look === 'light' ? 'sun' : look === 'dark' ? 'moon' : 'system'" />
          </button>
          <button
            ref="menuButton"
            type="button"
            class="docsite-icon-btn docsite-menu-btn"
            :aria-expanded="drawerOpen"
            aria-controls="docsite-nav"
            aria-label="打开文档菜单"
            @click="drawerOpen = true"
          >
            <DocIcon name="menu" />
          </button>
        </div>
      </div>
    </header>

    <div class="docsite-body" :inert="searchOpen">
      <Transition name="doc-overlay">
        <div v-if="drawerOpen" class="docsite-drawer-backdrop" aria-hidden="true" @click="closeDrawer()" />
      </Transition>
      <aside
        id="docsite-nav"
        ref="sidebar"
        class="docsite-sidebar"
        :class="{ 'is-open': drawerOpen }"
        :role="drawerOpen ? 'dialog' : undefined"
        :aria-modal="drawerOpen || undefined"
        :aria-label="drawerOpen ? '文档菜单' : '文档导航'"
      >
        <div class="docsite-drawer-head">
          <span class="docsite-drawer-head__title">文档菜单</span>
          <button
            type="button"
            class="docsite-icon-btn docsite-drawer-head__close"
            aria-label="关闭文档菜单"
            @click="closeDrawer()"
          >
            <DocIcon name="close" />
          </button>
        </div>
        <div v-for="group in groups" :key="group.text" class="docsite-nav__group">
          <div class="docsite-nav__group-title">{{ group.text }}</div>
          <ul class="docsite-nav__list">
            <li v-for="item in group.items" :key="item.link">
              <a
                :href="withBase(item.link ?? '/')"
                class="docsite-nav__link"
                :class="{ 'is-active': isCurrent(withBase(item.link ?? '/')) }"
                :aria-current="isCurrent(withBase(item.link ?? '/')) ? 'page' : undefined"
                @click="closeDrawer(false)"
              >{{ item.text }}</a>
            </li>
          </ul>
        </div>
      </aside>

      <main id="docsite-main" class="docsite-main" :inert="drawerOpen">
        <template v-if="!page.isNotFound">
          <nav class="docsite-breadcrumb" aria-label="面包屑">
            <a href="/" target="_self">首页</a>
            <span aria-hidden="true">/</span>
            <span v-if="page.relativePath === 'index.md'" aria-current="page">帮助文档</span>
            <template v-else>
              <a :href="withBase('/')">帮助文档</a>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{{ page.title }}</span>
            </template>
          </nav>

          <div v-if="headings.length" class="docsite-toc-inline">
            <button
              type="button"
              class="docsite-toc-inline__toggle"
              :aria-expanded="tocOpen"
              aria-controls="docsite-toc-inline-list"
              @click="tocOpen = !tocOpen"
            >
              本页目录
              <DocIcon name="chevron" />
            </button>
            <Transition name="doc-overlay">
              <div v-if="tocOpen" id="docsite-toc-inline-list" class="docsite-toc-inline__list">
                <DocToc :headings="headings" :active="activeHeading" @navigate="tocOpen = false" />
              </div>
            </Transition>
          </div>

          <article
            :key="page.relativePath"
            ref="article"
            class="docsite-article"
            :class="{ 'docsite-article--reference': page.frontmatter.referenceTables }"
          >
            <Content class="docsite-prose" />
            <div v-if="editUrl" class="docsite-article__meta">
              <a :href="editUrl" target="_blank" rel="noopener noreferrer">
                <DocIcon name="edit" />
                在 GitHub 上编辑此页
              </a>
            </div>
          </article>

          <nav class="docsite-pager" aria-label="前后篇">
            <a v-if="previous" class="docsite-pager__link" :href="previous.href" rel="prev">
              <span class="docsite-pager__hint">上一篇 · {{ previous.group }}</span>
              <span class="docsite-pager__title"><DocIcon name="previous" /> {{ previous.text }}</span>
            </a>
            <span v-else class="docsite-pager__placeholder" aria-hidden="true" />
            <a v-if="next" class="docsite-pager__link docsite-pager__link--next" :href="next.href" rel="next">
              <span class="docsite-pager__hint">下一篇 · {{ next.group }}</span>
              <span class="docsite-pager__title">{{ next.text }} <DocIcon name="next" /></span>
            </a>
            <span v-else class="docsite-pager__placeholder" aria-hidden="true" />
          </nav>
        </template>

        <div v-else class="docsite-notfound">
          <h1 class="docsite-notfound__title">文档未找到</h1>
          <p>可以回到文档总览，或搜索需要的内容。</p>
          <a :href="withBase('/')">返回文档中心</a>
        </div>
      </main>

      <aside v-if="!page.isNotFound && headings.length" class="docsite-toc" aria-label="本页目录" :inert="drawerOpen">
        <div class="docsite-toc__title">本页目录</div>
        <DocToc :headings="headings" :active="activeHeading" />
      </aside>
    </div>

    <footer class="footer" :inert="searchOpen || drawerOpen">
      <div class="footer__inner">
        <span class="footer__brand">{{ footerNote }}</span>
        <nav class="footer__links" aria-label="页脚">
          <a :href="discordUrl" target="_blank" rel="noreferrer">Discord 社区 ↗</a>
          <a :href="qqUrl" target="_blank" rel="noreferrer">QQ 交流群 ↗</a>
        </nav>
      </div>
    </footer>
    <Transition name="doc-overlay">
      <SearchDialog v-if="searchOpen" @close="closeSearch" />
    </Transition>
  </div>
</template>
