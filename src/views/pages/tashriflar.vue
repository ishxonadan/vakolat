<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import axios from 'axios'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Calendar from 'primevue/calendar'
import Tag from 'primevue/tag'
import VisitUserDialog from '@/components/VisitUserDialog.vue'
import { resolveMemberCategoryLabel } from '@/utils/memberCategories'
import { pageSize, ROWS_PER_PAGE_OPTIONS } from '@/service/pagination.service'

const router = useRouter()
const toast = useToast()

// Create axios instance with proper base URL
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  }
})

// Add auth token to requests
const apiInterceptor = api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// State
const visits = ref([])
const loading = ref(false)
const totalRecords = ref(0)
const currentPage = ref(1)
const searchQuery = ref('')
const dateRangeFilter = ref(null) // For filtering table
const dateRangeStats = ref(null) // For statistics only
const photoCache = new Map()
let visitsRequestId = 0

// Dialog state
const showUserDialog = ref(false)
const selectedUser = ref(null)
const userHistory = ref([])
const loadingHistory = ref(false)

// Statistics
const todayStats = ref({ total: 0, unique: 0, current: 0 })
const monthStats = ref({ total: 0, unique: 0, average: 0 })
const periodStats = ref({ total: 0, unique: 0, days: 0, average: 0 })

// Auto-refresh state
const autoRefreshEnabled = ref(true) // ON by default
const autoRefreshInterval = ref(null)
const lastFetchTime = ref(0)
const REFRESH_INTERVAL = 10000 // 10 seconds
const SLOW_STATS_INTERVAL = 60000
const MIN_FETCH_INTERVAL = 1000 // 1 second throttle
let lastSlowStatsAt = 0

const formatLocalDate = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const withCachedPhotos = (rows) =>
  rows.map((visit) => {
    if (!photoCache.has(visit.id)) return visit
    const photo = photoCache.get(visit.id)
    return photo ? { ...visit, userPhoto: photo } : visit
  })

const fetchPhotos = async (rows, requestId) => {
  const ids = [...new Set(rows.map((visit) => visit.id).filter((id) => id && !photoCache.has(id)))]
  if (!ids.length) return

  try {
    const response = await api.get('/visits/photos', { params: { ids: ids.join(',') } })
    const photos = response.data?.photos || {}
    for (const id of ids) {
      photoCache.set(id, photos[id] || null)
    }

    if (selectedUser.value && photoCache.has(selectedUser.value.id)) {
      const photo = photoCache.get(selectedUser.value.id)
      if (photo) {
        selectedUser.value = { ...selectedUser.value, userPhoto: photo }
      }
    }

    if (requestId !== visitsRequestId) return
    visits.value = withCachedPhotos(visits.value)
  } catch (error) {
    console.error('❌ Error fetching visit photos:', error)
  }
}

// Get photo URL - handle base64 images
const getPhotoUrl = (photo) => {
  if (!photo) return null
  
  // If it's already a data URL (base64), return as is
  if (photo.startsWith('data:image/')) {
    return photo
  }
  
  // If it looks like base64 without the data URL prefix, add it
  if (photo.match(/^[A-Za-z0-9+/=]+$/)) {
    return `data:image/jpeg;base64,${photo}`
  }
  
  // If it's a regular URL
  if (photo.startsWith('http://') || photo.startsWith('https://')) {
    return photo
  }
  
  // If it's a relative path
  return `${window.location.origin}${photo.startsWith('/') ? '' : '/'}${photo}`
}

// Check if visitor should still be shown as "in library"
const isStillInLibrary = (visit) => {
  // If they have a ketdi time, they've left
  if (visit.ketdi) return false
  
  const now = new Date()
  const today = formatLocalDate(now)
  const currentHour = now.getHours()
  const currentMinute = now.getMinutes()
  
  // If visit is from a previous day, they must have left
  if (visit.date !== today) return false
  
  // If it's after 21:21 today, library is closed
  if (currentHour > 21 || (currentHour === 21 && currentMinute >= 21)) {
    return false
  }
  
  // Otherwise, they're still in the library
  return true
}

// Fetch user visit history
const fetchUserHistory = async (userId) => {
  loadingHistory.value = true
  try {
    const response = await api.get(`/visits/user/${userId}`)
    userHistory.value = response.data.visits || []
    console.log('📜 User history loaded:', userHistory.value.length, 'visits')
  } catch (error) {
    console.error('❌ Error fetching user history:', error)
    toast.add({
      severity: 'error',
      summary: 'Xato',
      detail: 'Foydalanuvchi tarixini yuklashda xatolik',
      life: 3000,
    })
  } finally {
    loadingHistory.value = false
  }
}

// Show user details
const showUserDetails = async (user) => {
  selectedUser.value = withCachedPhotos([user])[0]
  showUserDialog.value = true
  if (!selectedUser.value.userPhoto) {
    fetchPhotos([user], visitsRequestId)
  }
  await fetchUserHistory(user.id)
}

// Fetch visits
const fetchVisits = async (isAutoRefresh = false) => {
  // Throttle: don't fetch if less than 1 second since last fetch
  const now = Date.now()
  if (now - lastFetchTime.value < MIN_FETCH_INTERVAL) {
    console.log('⏱️ Throttled: Too soon since last fetch')
    return
  }
  
  lastFetchTime.value = now
  const requestId = ++visitsRequestId
  
  // Only show loading spinner for manual refresh, not auto-refresh
  if (!isAutoRefresh) {
    loading.value = true
  }
  
  try {
    console.log('🔄 Fetching visits for page:', currentPage.value)
    
    // Build query string manually to ensure it's sent correctly
    const params = new URLSearchParams()
    params.append('page', currentPage.value.toString())
    params.append('limit', pageSize.value.toString())
    
    if (searchQuery.value) {
      params.append('search', searchQuery.value)
    }

    if (dateRangeFilter.value && dateRangeFilter.value.length === 2 && dateRangeFilter.value[1]) {
      params.append('startDate', formatLocalDate(dateRangeFilter.value[0]))
      params.append('endDate', formatLocalDate(dateRangeFilter.value[1]))
    }

    const queryString = params.toString()
    console.log('📤 Query string:', queryString)

    const response = await api.get(`/visits?${queryString}`)
    if (requestId !== visitsRequestId) return
    
    console.log('📥 Response:', {
      visitsCount: response.data.visits.length,
      pagination: response.data.pagination
    })
    
    visits.value = withCachedPhotos(response.data.visits)
    totalRecords.value = response.data.pagination.total
    fetchPhotos(response.data.visits, requestId)
    
    if (response.data.visits.length > 0) {
      console.log('📍 First visit:', response.data.visits[0].date, response.data.visits[0].keldi)
      console.log('📍 Last visit:', response.data.visits[response.data.visits.length - 1].date, response.data.visits[response.data.visits.length - 1].keldi)
    }
  } catch (error) {
    console.error('❌ Error fetching visits:', error)
    toast.add({
      severity: 'error',
      summary: 'Xato',
      detail: 'Tashriflarni yuklashda xatolik',
      life: 3000,
    })
  } finally {
    if (requestId === visitsRequestId) {
      loading.value = false
    }
  }
}

// Fetch statistics. Year-long period stats stay off the 10s refresh.
const fetchStatistics = async ({ includeSlow = true } = {}) => {
  try {
    console.log('📊 Fetching statistics...')

    const requests = [api.get('/visits/stats/today')]
    if (includeSlow) {
      requests.push(api.get('/visits/stats/month'))
      if (dateRangeStats.value && dateRangeStats.value.length === 2 && dateRangeStats.value[1]) {
        const startDate = formatLocalDate(dateRangeStats.value[0])
        const endDate = formatLocalDate(dateRangeStats.value[1])
        requests.push(api.get('/visits/stats/period', { params: { startDate, endDate } }))
      }
    }

    const [today, month, period] = await Promise.all(requests)

    todayStats.value = today.data
    if (month) monthStats.value = month.data
    if (period) {
      periodStats.value = period.data
    } else if (includeSlow) {
      periodStats.value = { total: 0, unique: 0, days: 0, average: 0 }
    }
  } catch (error) {
    console.error('❌ Error fetching statistics:', error)
    console.error('❌ Error details:', error.response?.data || error.message)
    
    toast.add({
      severity: 'error',
      summary: 'Statistika yuklashda xatolik',
      detail: error.response?.data?.error || error.message,
      life: 5000
    })
  }
}

// Computed
const totalPages = computed(() => Math.ceil(totalRecords.value / pageSize.value))

// Methods
const onVisitRowClick = (event) => {
  if (event?.data) showUserDetails(event.data)
}

const onPageChange = (event) => {
  console.log('📄 Page change event:', event)
  if (event.rows != null && event.rows !== pageSize.value) {
    pageSize.value = event.rows
    return
  }
  currentPage.value = event.page + 1
  console.log('📄 New current page:', currentPage.value)
  fetchVisits(false)
}

const onSearch = () => {
  console.log('🔍 Search triggered:', searchQuery.value)
  currentPage.value = 1
  fetchVisits(false)
}

const onDateFilterChange = () => {
  console.log('📅 Date filter changed:', dateRangeFilter.value)
  currentPage.value = 1
  fetchVisits(false)
}

const onDateStatsChange = () => {
  console.log('📊 Date stats changed:', dateRangeStats.value)
  fetchStatistics()
}

const clearFilters = () => {
  console.log('🧹 Clearing filters')
  searchQuery.value = ''
  dateRangeFilter.value = null
  dateRangeStats.value = null
  currentPage.value = 1
  periodStats.value = { total: 0, unique: 0, days: 0, average: 0 }
  fetchVisits(false)
  fetchStatistics()
}

const formatTime = (time) => {
  if (!time) return '—'
  return time
}

const positionLabel = (value) => {
  const text = resolveMemberCategoryLabel(value)
  if (!text || text === '-' || text === '—' || /^noma.?lum$/i.test(text)) return ''
  return text
}

const formatDate = (date) => {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('uz-UZ')
}

const formatDateTime = (date, time) => {
  if (!date) return '-'
  return `${formatDate(date)} ${time || ''}`
}

const getStatusSeverity = (visit) => {
  if (isStillInLibrary(visit)) return 'success'
  return 'secondary'
}

const getStatusText = (visit) => {
  if (isStillInLibrary(visit)) return 'Kutubxonada'
  return 'Chiqdi'
}

const startAutoRefresh = () => {
  autoRefreshEnabled.value = true
  if (autoRefreshInterval.value) {
    clearInterval(autoRefreshInterval.value)
  }
  autoRefreshInterval.value = setInterval(() => {
    fetchVisits(true)
    const now = Date.now()
    const includeSlow = now - lastSlowStatsAt >= SLOW_STATS_INTERVAL
    if (includeSlow) lastSlowStatsAt = now
    fetchStatistics({ includeSlow })
  }, REFRESH_INTERVAL)
  console.log('▶️ Auto-refresh started (10 seconds)')
}

const stopAutoRefresh = () => {
  autoRefreshEnabled.value = false
  if (autoRefreshInterval.value) {
    clearInterval(autoRefreshInterval.value)
    autoRefreshInterval.value = null
  }
  console.log('⏸️ Auto-refresh stopped')
}

const manualRefresh = () => {
  lastSlowStatsAt = Date.now()
  fetchVisits(false)
  fetchStatistics({ includeSlow: true })
}

// Watch for rows per page changes
watch(pageSize, (newValue) => {
  console.log('📊 Rows per page changed:', newValue)
  currentPage.value = 1
  fetchVisits(false)
})

// Lifecycle
onMounted(() => {
  console.log('🚀 Component mounted')
  
  // Set default date range to this year (January 1 till today)
  const today = new Date()
  const startOfYear = new Date(today.getFullYear(), 0, 1) // January 1 of current year
  dateRangeStats.value = [startOfYear, today]
  lastSlowStatsAt = Date.now()
  
  // Show the table first. Year stats run after that response, not in front of it.
  fetchVisits(false).finally(() => {
    fetchStatistics({ includeSlow: true })
  })
  startAutoRefresh()
})

onUnmounted(() => {
  stopAutoRefresh() // Clean up on unmount
})
</script>

<template>
  <div class="tashriflar-page">
    <div class="visit-stats">
      <article class="visit-stat">
        <div class="visit-stat-icon tone-blue">
          <span class="material-symbols-outlined">calendar_today</span>
        </div>
        <div class="visit-stat-copy">
          <h3>Bugungi tashriflar</h3>
          <p>
            <strong>{{ todayStats.total }}</strong>
            <span>{{ todayStats.unique }} noyob | {{ todayStats.current }} hozir kutubxonada</span>
          </p>
        </div>
      </article>

      <article class="visit-stat">
        <div class="visit-stat-icon tone-green">
          <span class="material-symbols-outlined">monitoring</span>
        </div>
        <div class="visit-stat-copy">
          <h3>Shu oy</h3>
          <p>
            <strong>{{ monthStats.total }}</strong>
            <span>{{ monthStats.unique }} noyob | O'rtacha: {{ monthStats.average }}/kun</span>
          </p>
        </div>
      </article>

      <article class="visit-stat">
        <div class="visit-stat-icon tone-amber">
          <span class="material-symbols-outlined">date_range</span>
        </div>
        <div class="visit-stat-copy">
          <h3>Tanlangan davr</h3>
          <p>
            <strong>{{ periodStats.total || 0 }}</strong>
            <span v-if="periodStats.days">{{ periodStats.days }} kun | O'rtacha: {{ periodStats.average }}/kun</span>
            <span v-else>Davrni tanlang</span>
          </p>
        </div>
        <Calendar
          v-model="dateRangeStats"
          selectionMode="range"
          :manualInput="false"
          dateFormat="dd.mm.yy"
          placeholder="Sana oralig'ini tanlang"
          @date-select="onDateStatsChange"
          class="visit-stat-calendar"
        />
      </article>
    </div>

    <section class="visit-registry">
      <div class="visit-toolbar">
        <div class="visit-toolbar-head">
          <div>
            <h2>Tashriflar ro'yxati</h2>
            <p>Kutubxona tashrif qiluvchilar ma'lumotlari (eng oxirgi avval)</p>
          </div>
          <div class="visit-toolbar-icons">
            <Button
              v-if="!autoRefreshEnabled"
              class="visit-icon-btn"
              @click="startAutoRefresh"
              v-tooltip.bottom="'Avtomatik yangilashni yoqish'"
            >
              <span class="material-symbols-outlined visit-mi">play_arrow</span>
            </Button>
            <Button
              v-if="autoRefreshEnabled"
              class="visit-icon-btn"
              @click="stopAutoRefresh"
              v-tooltip.bottom="'Avtomatik yangilashni to\'xtatish'"
            >
              <span class="material-symbols-outlined visit-mi">pause</span>
            </Button>
            <Button
              class="visit-icon-btn"
              @click="manualRefresh"
              v-tooltip.bottom="'Qo\'lda yangilash'"
            >
              <span class="material-symbols-outlined visit-mi">refresh</span>
            </Button>
          </div>
        </div>

        <div class="visit-toolbar-filters">
          <label class="visit-search">
            <span class="material-symbols-outlined">search</span>
            <InputText
              v-model="searchQuery"
              placeholder="Ism yoki ID..."
              @keyup.enter="onSearch"
            />
          </label>
          <Calendar
            v-model="dateRangeFilter"
            selectionMode="range"
            :manualInput="false"
            dateFormat="dd.mm.yy"
            placeholder="Sana filtri"
            @date-select="onDateFilterChange"
            class="visit-filter-calendar"
          />
          <Button class="visit-action-btn visit-action-btn-primary" @click="onSearch">
            <span class="material-symbols-outlined visit-mi">search</span>
            Qidirish
          </Button>
          <Button class="visit-action-btn" @click="clearFilters">
            <span class="material-symbols-outlined visit-mi">filter_alt_off</span>
            Tozalash
          </Button>
        </div>
      </div>

      <!-- Table -->
      <DataTable
        :value="visits"
        :loading="loading"
        :rows="pageSize"
        :totalRecords="totalRecords"
        :lazy="true"
        :paginator="true"
        @page="onPageChange"
        @row-click="onVisitRowClick"
        v-model:rows="pageSize"
        paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
        :rowsPerPageOptions="ROWS_PER_PAGE_OPTIONS"
        currentPageReportTemplate="{first}–{last} / {totalRecords}"
        class="visit-table"
        tableStyle="width: 100%"
      >
        <Column field="userName" header="Tashrif buyuruvchi" headerClass="visit-col-person" bodyClass="visit-col-person" style="width: 46%">
          <template #body="{ data }">
            <div class="visit-person">
              <img
                v-if="data.userPhoto"
                :src="getPhotoUrl(data.userPhoto)"
                :alt="data.userName"
                class="visit-avatar"
              />
              <div v-else class="visit-avatar visit-avatar-empty">
                {{ data.userName?.charAt(0) || '?' }}
              </div>
              <div class="visit-person-text">
                <strong>{{ data.userName || data.id }}</strong>
                <small>{{ data.id }}<template v-if="positionLabel(data.userPosition)"> · {{ positionLabel(data.userPosition) }}</template></small>
              </div>
            </div>
          </template>
        </Column>

        <Column field="date" header="Sana" style="width: 12%">
          <template #body="{ data }">
            <span class="visit-meta">{{ formatDate(data.date) }}</span>
          </template>
        </Column>

        <Column field="keldi" header="Keldi" style="width: 11%">
          <template #body="{ data }">
            <span class="visit-time">{{ formatTime(data.keldi) }}</span>
          </template>
        </Column>

        <Column field="ketdi" header="Ketdi" style="width: 11%">
          <template #body="{ data }">
            <span class="visit-time">{{ formatTime(data.ketdi) }}</span>
          </template>
        </Column>

        <Column field="duration" header="Davomiyligi" style="width: 12%">
          <template #body="{ data }">
            <span class="visit-meta">{{ data.duration || '—' }}</span>
          </template>
        </Column>

        <Column field="status" header="Holat" style="width: 16%">
          <template #body="{ data }">
            <Tag :value="getStatusText(data)" :severity="getStatusSeverity(data)" />
          </template>
        </Column>
      </DataTable>
    </section>

    <VisitUserDialog
      v-model:visible="showUserDialog"
      :user="selectedUser"
      :history="userHistory"
      :loading="loadingHistory"
    />
  </div>
</template>

<style scoped>
.tashriflar-page {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  min-width: 0;
  font-family: 'Commissioner', 'Lato', sans-serif;
  color: var(--cabinet-ink, #0b1c30);
}

.visit-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.25rem;
}

.visit-stat {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.9rem;
  min-width: 0;
  padding: 1.25rem 1.35rem;
  border-radius: var(--cabinet-radius-xl, 24px);
  background: var(--cabinet-surface, #fff);
  box-shadow: 0 4px 6px -1px rgba(11, 28, 48, 0.05), 0 2px 4px -2px rgba(11, 28, 48, 0.05);
}

.visit-stat-icon {
  width: 2.75rem;
  height: 2.75rem;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--cabinet-radius-md, 12px);
}

.visit-stat-icon .material-symbols-outlined {
  font-size: 22px;
}

.visit-stat-icon.tone-blue {
  background: color-mix(in srgb, var(--metric-blue, #2563eb) 12%, transparent);
  color: var(--metric-blue, #2563eb);
}

.visit-stat-icon.tone-green {
  background: color-mix(in srgb, var(--metric-green, #047857) 12%, transparent);
  color: var(--metric-green, #047857);
}

.visit-stat-icon.tone-amber {
  background: color-mix(in srgb, var(--metric-amber, #b45309) 12%, transparent);
  color: var(--metric-amber, #b45309);
}

.visit-stat-copy {
  flex: 1 1 8rem;
  min-width: 0;
}

.visit-stat-copy h3 {
  margin: 0;
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  color: var(--cabinet-muted, #3f4945);
}

.visit-stat-copy p {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.45rem 0.7rem;
  margin: 0.2rem 0 0;
}

.visit-stat-copy strong {
  font-family: 'Red Hat Display', 'Commissioner', sans-serif;
  font-size: 28px;
  line-height: 32px;
  font-weight: 600;
  color: var(--cabinet-ink, #0b1c30);
}

.visit-stat-copy span {
  font-size: 13px;
  line-height: 18px;
  color: var(--cabinet-muted, #3f4945);
}

.visit-stat-calendar {
  flex: 1 0 100%;
}

.visit-registry {
  overflow: hidden;
  border-radius: var(--cabinet-radius-xl, 24px);
  background: var(--cabinet-surface, #fff);
  box-shadow: 0 4px 6px -1px rgba(11, 28, 48, 0.05), 0 2px 4px -2px rgba(11, 28, 48, 0.05);
}

.visit-toolbar {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 24px;
  background: linear-gradient(
    to right,
    var(--cabinet-surface, #fff),
    var(--cabinet-surface, #fff),
    color-mix(in srgb, var(--cabinet-mint, #c9eade) 25%, var(--cabinet-surface, #fff))
  );
}

.visit-toolbar-head,
.visit-toolbar-filters,
.visit-toolbar-icons {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.visit-toolbar-head {
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
}

.visit-toolbar h2 {
  margin: 0;
  font-family: 'Red Hat Display', 'Commissioner', sans-serif;
  font-size: 20px;
  line-height: 26px;
  font-weight: 600;
  color: var(--cabinet-ink, #0b1c30);
}

.visit-toolbar-head p {
  margin: 0.15rem 0 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--cabinet-muted, #3f4945);
}

.visit-mi {
  font-size: 18px;
  line-height: 1;
}

.visit-toolbar-filters {
  flex-wrap: wrap;
  align-items: center;
}

.visit-search {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex: 1 1 16rem;
  min-width: 14rem;
  min-height: 40px;
  padding: 0 0.85rem;
  border-radius: var(--cabinet-radius-md, 12px);
  background: var(--cabinet-bg-low, #eff4ff);
}

.visit-search .material-symbols-outlined {
  color: var(--cabinet-muted, #3f4945);
  font-size: 20px;
}

.visit-search :deep(.p-inputtext) {
  flex: 1;
  min-width: 0;
  border: 0;
  box-shadow: none;
  background: transparent;
  padding: 0.45rem 0;
  color: var(--cabinet-ink, #0b1c30);
}

.visit-icon-btn.p-button,
.visit-action-btn.p-button {
  min-height: 40px;
  border: 0;
  border-radius: var(--cabinet-radius-md, 12px);
  background: var(--cabinet-bg-low, #eff4ff);
  color: var(--cabinet-ink, #0b1c30);
  box-shadow: none;
}

.visit-icon-btn.p-button {
  width: 40px;
  padding: 0;
}

.visit-action-btn.p-button {
  gap: 8px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 500;
}

.visit-action-btn-primary.p-button {
  background: var(--cabinet-primary, #005444);
  color: var(--cabinet-on-primary, #fff);
}

.visit-icon-btn.p-button:hover,
.visit-action-btn.p-button:hover {
  background: color-mix(in srgb, var(--cabinet-bg-low, #eff4ff) 70%, #d3e4fe);
  color: var(--cabinet-ink, #0b1c30);
}

.visit-action-btn-primary.p-button:hover {
  background: #0f6e5b;
  color: #fff;
}

.visit-filter-calendar {
  flex: 0 1 14rem;
}

:deep(.visit-filter-calendar .p-inputtext),
:deep(.visit-stat-calendar .p-inputtext),
:deep(.visit-filter-calendar input),
:deep(.visit-stat-calendar input) {
  min-height: 40px;
  border: 0;
  border-radius: var(--cabinet-radius-md, 12px);
  background: var(--cabinet-bg-low, #eff4ff);
  color: var(--cabinet-ink, #0b1c30);
}

:deep(.visit-table .p-datatable-thead > tr > th) {
  padding: 0.85rem 1.25rem;
  text-align: left;
  font-size: 13px;
  line-height: 18px;
  font-weight: 600;
  color: var(--cabinet-muted, #3f4945);
  background: color-mix(in srgb, var(--cabinet-bg-low, #eff4ff) 80%, #fff);
  border: 0;
}

:deep(.visit-table .p-datatable-column-header-content) {
  justify-content: flex-start;
}

:deep(.visit-table .p-datatable-tbody > tr) {
  cursor: pointer;
}

:deep(.visit-table .p-datatable-tbody > tr:nth-child(even)) {
  background: color-mix(in srgb, var(--cabinet-bg-low, #eff4ff) 45%, transparent);
}

:deep(.visit-table .p-datatable-tbody > tr:hover) {
  background: color-mix(in srgb, var(--cabinet-mint, #c9eade) 25%, transparent);
}

:deep(.visit-table .p-datatable-tbody > tr > td) {
  padding: 0.85rem 1.25rem;
  text-align: left;
  vertical-align: middle;
  border: 0;
  color: var(--cabinet-ink, #0b1c30);
  font-size: 15px;
  line-height: 22px;
}

.visit-person {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.visit-avatar {
  width: 120px;
  height: 120px;
  border-radius: 999px;
  object-fit: cover;
  object-position: center top;
  flex-shrink: 0;
  background: var(--cabinet-mint, #c9eade);
}

.visit-avatar-empty {
  display: grid;
  place-items: center;
  color: var(--cabinet-primary, #005444);
  font-weight: 600;
  font-size: 36px;
}

.visit-person-text {
  min-width: 0;
}

.visit-person-text strong,
.visit-person-text small {
  display: block;
}

.visit-person-text strong {
  font-size: 16px;
  line-height: 22px;
  font-weight: 600;
  color: var(--cabinet-ink, #0b1c30);
}

.visit-person-text small {
  margin-top: 4px;
  color: var(--cabinet-muted, #3f4945);
  font-size: 13px;
  line-height: 18px;
}

.visit-meta,
.visit-time {
  color: var(--cabinet-ink, #0b1c30);
  font-size: 15px;
  line-height: 22px;
}

.visit-time {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

:deep(.visit-table .p-tag) {
  border-radius: var(--cabinet-radius-md, 12px);
  padding: 6px 12px;
  background: var(--cabinet-bg-low, #eff4ff);
  color: var(--cabinet-ink, #0b1c30);
  font-size: 13px;
  font-weight: 600;
}

:deep(.visit-table .p-tag-success) {
  background: var(--cabinet-mint, #c9eade);
  color: var(--cabinet-primary, #005444);
}

:deep(.visit-table .p-datatable-paginator-bottom) {
  border: 0;
  padding: 16px 24px;
  background: color-mix(in srgb, var(--cabinet-bg-low, #eff4ff) 60%, transparent);
}

:deep(.visit-table .p-paginator) {
  background: transparent;
  border: 0;
}

:deep(.visit-table .p-paginator-page),
:deep(.visit-table .p-paginator-prev),
:deep(.visit-table .p-paginator-next),
:deep(.visit-table .p-paginator-first),
:deep(.visit-table .p-paginator-last) {
  min-width: 36px;
  height: 36px;
  border: 0;
  border-radius: var(--cabinet-radius-md, 12px);
  background: var(--cabinet-surface, #fff);
  color: var(--cabinet-ink, #0b1c30);
}

:deep(.visit-table .p-paginator-page.p-paginator-page-selected) {
  background: var(--cabinet-primary, #005444);
  color: var(--cabinet-on-primary, #fff);
}

@media (max-width: 1100px) {
  .visit-stats {
    grid-template-columns: 1fr;
  }
}
</style>

