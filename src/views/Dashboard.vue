<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'

const stats = ref({
  todayVisitors: 0,
  currentUsers: 0,
  todayRegistrations: 0,
  oneTimeTickets: 0,
})

const loading = ref(true)
const skeletonTones = ['red', 'amber', 'green', 'blue']
const MIN_SKELETON_MS = 500
const now = ref(new Date())
let clockTimer = null

const uzMonths = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
]

const liveDate = computed(() => {
  const d = now.value
  return `${d.getDate()}-${uzMonths[d.getMonth()]}, ${d.getFullYear()}`
})

const liveClock = computed(() => {
  const d = now.value
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const ss = String(d.getSeconds()).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
})

const welcomeBannerSrc = computed(() => {
  const hour = now.value.getHours()
  const isNight = hour >= 18 || hour < 6
  return isNight ? '/cabinet-banner-night.jpg' : '/cabinet-banner.png'
})

const formatCount = (value) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return '0'
  return n.toLocaleString('uz-UZ')
}

const metrics = computed(() => [
  {
    title: "Ro'yxatdan o'tgan foydalanuvchilardan bugun tashrif buyurganlar",
    subtitle: 'Visitors today among registered users',
    value: stats.value.todayVisitors,
    tone: 'red',
    icon: 'how_to_reg',
    meta: null,
  },
  {
    title: "Kutubxonada joriy foydalanuvchilar (A'zo bo'lganlardan)",
    subtitle: 'Current users in the library among registered users',
    value: stats.value.currentUsers,
    tone: 'amber',
    icon: 'local_library',
    meta: null,
  },
  {
    title: "Bugun a'zo bo'lganlar",
    subtitle: 'Registers today',
    value: stats.value.todayRegistrations,
    tone: 'green',
    icon: 'person_add',
    meta: null,
  },
  {
    title: 'Bugun bir martalik chipta berildi',
    subtitle: 'One-time tickets given today',
    value: stats.value.oneTimeTickets,
    tone: 'blue',
    icon: 'confirmation_number',
    meta: null,
  },
])

const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms))

const fetchTvStats = async () => {
  loading.value = true
  const startedAt = Date.now()
  try {
    const token = localStorage.getItem('token')
    const branchId = localStorage.getItem('activeBranchId')
    const response = await fetch('/api/tv/stats', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(branchId ? { 'X-Branch-Id': branchId } : {}),
      },
    })
    if (response.ok) {
      const data = await response.json()
      stats.value = {
        todayVisitors: data.todayVisitors ?? 0,
        currentUsers: data.currentUsers ?? 0,
        todayRegistrations: data.todayRegistrations ?? 0,
        oneTimeTickets: data.oneTimeTickets ?? 0,
      }
    }
  } catch (error) {
    console.error('Error fetching home stats:', error)
  } finally {
    const elapsed = Date.now() - startedAt
    const remaining = MIN_SKELETON_MS - elapsed
    if (remaining > 0) await wait(remaining)
    loading.value = false
  }
}

onMounted(() => {
  fetchTvStats()
  clockTimer = window.setInterval(() => {
    now.value = new Date()
  }, 1000)
})

onUnmounted(() => {
  if (clockTimer) window.clearInterval(clockTimer)
})
</script>

<template>
  <div class="cabinet-home">
    <section class="welcome">
      <img
        :src="welcomeBannerSrc"
        alt="O'zbekiston Milliy kutubxonasi binosi"
        class="welcome-photo"
      />
      <div class="welcome-wash" aria-hidden="true"></div>

      <div class="welcome-card">
        <div class="welcome-icon" aria-hidden="true">
          <span class="material-symbols-outlined">menu_book</span>
        </div>
        <div class="welcome-copy">
          <h1>"Vakolat" dasturiga xush kelibsiz</h1>
          <p>O'zbekiston Milliy kutubxonasi — boshqaruv kabineti</p>
        </div>
      </div>

      <div class="welcome-status">
        <span class="welcome-status-dot" aria-hidden="true"></span>
        <span class="welcome-status-text">
          <span>{{ liveDate }}</span>
          ·
          <strong>{{ liveClock }}</strong>
          · Tizim faol
        </span>
      </div>
    </section>

    <section class="metrics" aria-label="Bugungi ko'rsatkichlar" :aria-busy="loading">
      <template v-if="loading">
        <article
          v-for="(tone, index) in skeletonTones"
          :key="`skeleton-${tone}`"
          class="metric metric-skeleton"
          :class="`tone-${tone}`"
          aria-hidden="true"
        >
          <div class="metric-accent"></div>
          <div class="metric-head">
            <div class="metric-copy">
              <div class="skel skel-title" :style="{ width: index % 2 ? '78%' : '92%' }"></div>
              <div class="skel skel-title skel-title-2" :style="{ width: index % 2 ? '64%' : '70%' }"></div>
              <div class="skel skel-sub" :style="{ width: index === 2 ? '42%' : '68%' }"></div>
            </div>
            <div class="skel skel-icon"></div>
          </div>
          <div class="metric-foot">
            <div class="skel skel-value"></div>
          </div>
        </article>
      </template>
      <template v-else>
        <article
          v-for="metric in metrics"
          :key="metric.title"
          class="metric"
          :class="`tone-${metric.tone}`"
        >
          <div class="metric-accent" aria-hidden="true"></div>
          <div class="metric-head">
            <div class="metric-copy">
              <h2>{{ metric.title }}</h2>
              <p>{{ metric.subtitle }}</p>
            </div>
            <div class="metric-icon" aria-hidden="true">
              <span class="material-symbols-outlined">{{ metric.icon }}</span>
            </div>
          </div>
          <div class="metric-foot">
            <p class="metric-value">{{ formatCount(metric.value) }}</p>
            <span v-if="metric.meta" class="metric-meta">{{ metric.meta }}</span>
          </div>
        </article>
      </template>
    </section>
  </div>
</template>

<style scoped>
.cabinet-home {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  font-family: 'Commissioner', 'Lato', sans-serif;
  color: var(--cabinet-ink, #0b1c30);
}

.welcome {
  position: relative;
  overflow: hidden;
  min-height: 248px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  padding: 1.5rem;
  border-radius: var(--cabinet-radius-xl, 24px);
  box-shadow: 0 4px 6px -1px rgba(11, 28, 48, 0.05), 0 2px 4px -2px rgba(11, 28, 48, 0.05);
}

.welcome-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 52%;
  filter: brightness(0.86) saturate(0.92);
}

.welcome-wash {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    118deg,
    color-mix(in srgb, #005444 36%, transparent) 0%,
    color-mix(in srgb, #0b1c30 14%, transparent) 46%,
    color-mix(in srgb, #dce9ff 28%, transparent) 100%
  );
}

.welcome-card {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 1rem;
  max-width: min(40rem, 100%);
  margin-top: 0.125rem;
  padding: 1.25rem 1.75rem;
  border-radius: var(--cabinet-radius-xl, 24px);
  background: linear-gradient(
    135deg,
    color-mix(in srgb, #ffffff 86%, transparent),
    color-mix(in srgb, #dce9ff 70%, transparent)
  );
  backdrop-filter: blur(24px) saturate(1.5);
  box-shadow: 0 10px 28px rgba(11, 28, 48, 0.14);
}

.welcome-icon {
  width: 3rem;
  height: 3rem;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--cabinet-radius-md, 12px);
  background: var(--cabinet-primary, #005444);
  color: var(--cabinet-on-primary, #fff);
  box-shadow: 0 1px 2px rgba(11, 28, 48, 0.12);
}

.welcome-icon .material-symbols-outlined {
  font-size: 26px;
  line-height: 1;
  font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
}

.welcome-copy h1 {
  margin: 0;
  font-family: 'Red Hat Display', 'Commissioner', sans-serif;
  font-size: 20px;
  line-height: 26px;
  font-weight: 600;
  color: var(--cabinet-ink, #0b1c30);
  text-wrap: balance;
}

.welcome-copy p {
  margin: 0.25rem 0 0;
  font-size: 14px;
  line-height: 20px;
  color: var(--cabinet-ink, #0b1c30);
  text-wrap: pretty;
}

.welcome-status {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.625rem 1rem;
  border-radius: var(--cabinet-radius-xl, 24px);
  background: linear-gradient(
    135deg,
    color-mix(in srgb, #ffffff 90%, transparent),
    color-mix(in srgb, #e7f5ef 76%, transparent)
  );
  backdrop-filter: blur(24px);
  box-shadow: 0 6px 18px rgba(11, 28, 48, 0.1);
}

.welcome-status-dot {
  width: 0.625rem;
  height: 0.625rem;
  border-radius: 999px;
  background: var(--metric-green, #047857);
  flex: 0 0 auto;
}

.welcome-status-text {
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  color: var(--cabinet-ink, #0b1c30);
  font-variant-numeric: tabular-nums;
}

.welcome-status-text strong {
  font-weight: 600;
}

.app-dark .welcome-photo {
  filter: brightness(0.72) saturate(0.9);
}

.app-dark .welcome-wash {
  background: linear-gradient(
    118deg,
    color-mix(in srgb, #005444 46%, transparent) 0%,
    color-mix(in srgb, #031427 34%, transparent) 48%,
    color-mix(in srgb, #84d6bf 18%, transparent) 100%
  );
}

.app-dark .welcome-card {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, #0b1c30 72%, transparent),
    color-mix(in srgb, #14324a 58%, transparent)
  );
}

.app-dark .welcome-status {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, #0b1c30 70%, transparent),
    color-mix(in srgb, #1a3d34 55%, transparent)
  );
}

.app-dark .welcome-card,
.app-dark .welcome-status {
  box-shadow: none;
}

.app-dark .welcome-copy h1,
.app-dark .welcome-status-text {
  color: #d3e4fe;
}

.app-dark .welcome-copy p {
  color: #bec9c4;
}

.metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.25rem;
  align-items: stretch;
}

.metric {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1.25rem;
  min-height: 100%;
  padding: 1.5rem;
  border-radius: var(--cabinet-radius-xl, 24px);
  background: var(--cabinet-surface, #fff);
  box-shadow: 0 4px 6px -1px rgba(11, 28, 48, 0.05), 0 2px 4px -2px rgba(11, 28, 48, 0.05);
}

.metric-accent {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
}

.metric.tone-red .metric-accent { background: var(--metric-red, #d92d20); }
.metric.tone-amber .metric-accent { background: var(--metric-amber, #b45309); }
.metric.tone-green .metric-accent { background: var(--metric-green, #047857); }
.metric.tone-blue .metric-accent { background: var(--metric-blue, #2563eb); }

.metric-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.metric-copy h2 {
  margin: 0;
  font-size: 16px;
  line-height: 22px;
  font-weight: 600;
  color: var(--cabinet-ink, #0b1c30);
  text-wrap: pretty;
}

.metric-copy p {
  margin: 0.25rem 0 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--cabinet-muted, #3f4945);
  text-wrap: balance;
}

.metric-icon {
  width: 2.5rem;
  height: 2.5rem;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--cabinet-radius-md, 12px);
}

.metric-icon .material-symbols-outlined {
  font-size: 20px;
  line-height: 1;
}

.metric.tone-red .metric-icon {
  background: color-mix(in srgb, var(--metric-red, #d92d20) 10%, transparent);
  color: var(--metric-red, #d92d20);
}
.metric.tone-amber .metric-icon {
  background: color-mix(in srgb, var(--metric-amber, #b45309) 10%, transparent);
  color: var(--metric-amber, #b45309);
}
.metric.tone-green .metric-icon {
  background: color-mix(in srgb, var(--metric-green, #047857) 10%, transparent);
  color: var(--metric-green, #047857);
}
.metric.tone-blue .metric-icon {
  background: color-mix(in srgb, var(--metric-blue, #2563eb) 10%, transparent);
  color: var(--metric-blue, #2563eb);
}

.metric-foot {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 10px 14px;
  border-radius: var(--cabinet-radius-md, 12px);
}

.metric.tone-red .metric-foot { background: color-mix(in srgb, var(--metric-red, #d92d20) 5%, transparent); }
.metric.tone-amber .metric-foot { background: color-mix(in srgb, var(--metric-amber, #b45309) 5%, transparent); }
.metric.tone-green .metric-foot { background: color-mix(in srgb, var(--metric-green, #047857) 5%, transparent); }
.metric.tone-blue .metric-foot { background: color-mix(in srgb, var(--metric-blue, #2563eb) 5%, transparent); }

.metric-value {
  margin: 0;
  font-family: 'Red Hat Display', 'Commissioner', sans-serif;
  font-size: 40px;
  line-height: 1;
  font-weight: 700;
  letter-spacing: -0.5px;
  font-variant-numeric: tabular-nums;
}

.metric.tone-red .metric-value { color: var(--metric-red, #d92d20); }
.metric.tone-amber .metric-value { color: var(--metric-amber, #b45309); }
.metric.tone-green .metric-value { color: var(--metric-green, #047857); }
.metric.tone-blue .metric-value { color: var(--metric-blue, #2563eb); }

.metric-meta {
  font-size: 12px;
  line-height: 18px;
  color: var(--cabinet-muted, #3f4945);
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.metric-skeleton {
  min-height: 11.5rem;
  pointer-events: none;
}

.skel {
  border-radius: 8px;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--cabinet-line, #bec9c4) 35%, #fff) 0%,
    color-mix(in srgb, var(--cabinet-bg-low, #eff4ff) 80%, #fff) 45%,
    color-mix(in srgb, var(--cabinet-line, #bec9c4) 35%, #fff) 100%
  );
  background-size: 200% 100%;
  animation: metric-skel-shimmer 1.2s ease-in-out infinite;
}

.skel-title {
  height: 14px;
  margin-bottom: 8px;
}

.skel-title-2 {
  margin-bottom: 10px;
}

.skel-sub {
  height: 10px;
}

.skel-icon {
  width: 2.5rem;
  height: 2.5rem;
  flex: 0 0 auto;
  border-radius: var(--cabinet-radius-md, 12px);
}

.skel-value {
  width: 3.25rem;
  height: 2.25rem;
  border-radius: 10px;
}

@keyframes metric-skel-shimmer {
  0% { background-position: 100% 0; }
  100% { background-position: -100% 0; }
}

@media (prefers-reduced-motion: reduce) {
  .skel {
    animation: none;
  }
}

@media (max-width: 1280px) {
  .metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .welcome {
    min-height: 0;
    padding: 1.25rem;
  }

  .welcome-card {
    padding: 1rem 1.25rem;
  }

  .welcome-copy h1 {
    font-size: 18px;
    line-height: 24px;
  }

  .metrics {
    grid-template-columns: 1fr;
  }

  .metric-value {
    font-size: 28px;
  }
}
</style>
