<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import apiService from '@/service/api.service'

const STORAGE_KEY = 'nazorat-visitors'
const ENTRANCE_STORAGE_KEY = 'nazorat-visitors-kirish'
const LEGACY_STORAGE_KEY = 'tashrif-visitors'
const PLACE_KEY = 'nazorat-place'

const visitors = ref([])
const userId = ref('')
const numberInput = ref(null)
const place = ref('oddiy')

/** Same split as Nazorat: letter code (default AAA) plus up to 10 digits. */
const splitVisitorId = (raw) => {
  const value = String(raw ?? '').trim().toUpperCase().replace(/\s+/g, '')
  const tagged = value.match(/^(AAA|AAB|AAC|AAD)(\d{1,10})$/)
  if (tagged) return { code: tagged[1], number: tagged[2] }
  if (/^\d{1,10}$/.test(value)) return { code: 'AAA', number: value }
  return null
}
const duplicate = ref(false)
const wrongId = ref(false)
const flood = ref(false)
const adding = ref(false)
const exporting = ref(false)
const excelError = ref('')
const confirmClear = ref(false)

const RU_CATEGORY = {
  студент: 'Talaba',
  ученик: "O'quvchi",
  школьник: "O'quvchi",
  абитуриент: 'Abituriyent',
  магистр: 'Magistr',
  магистрант: 'Magistr',
  'научный сотрудник': 'Ilmiy xodim',
  'научный работник': 'Ilmiy xodim',
  аспирант: 'Ilmiy xodim',
  докторант: 'Ilmiy xodim',
  соискатель: 'Ilmiy xodim',
  исследователь: 'Ilmiy xodim',
  доцент: 'Dotsent',
  профессор: 'Professor',
  служащий: 'Xizmatchi',
  рабочий: 'Ishchi',
  безработный: 'Ishsiz',
  пенсионер: 'Pensioner',
  иностранец: 'Chet el',
  академик: 'Akademik',
  преподаватель: "O'qituvchi",
  учитель: "O'qituvchi",
  врач: 'Shifokor',
  предприниматель: 'Tadbirkor',
  другое: 'Boshqa',
}

const uzbekLevel = (value) => {
  const raw = String(value ?? '').trim().replace(/\s+/g, ' ')
  if (!raw) return 'noaniq'
  const key = raw.toLowerCase().replace(/ё/g, 'е')
  return RU_CATEGORY[key] || raw
}

const newestFirst = computed(() => visitors.value.slice().reverse())

const entryTime = () => {
  const now = new Date()
  const hours = now.getHours().toString().padStart(2, '0')
  const minutes = now.getMinutes().toString().padStart(2, '0')
  return `${hours}:${minutes}`
}

const listKey = () => (place.value === 'darvoza' ? ENTRANCE_STORAGE_KEY : STORAGE_KEY)

const readList = (key) => {
  const saved = localStorage.getItem(key)
  if (!saved) return []
  const parsed = JSON.parse(saved)
  return Array.isArray(parsed) ? parsed : []
}

const persist = () => {
  try {
    localStorage.setItem(listKey(), JSON.stringify(visitors.value))
  } catch (error) {
    console.error('Nazorat list save failed:', error)
  }
}

const loadList = () => {
  try {
    if (place.value === 'darvoza') {
      visitors.value = readList(ENTRANCE_STORAGE_KEY)
      return
    }
    const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!saved) {
      visitors.value = []
      return
    }
    const parsed = JSON.parse(saved)
    visitors.value = Array.isArray(parsed) ? parsed : []
  } catch {
    visitors.value = []
  }
}

const selectPlace = (next) => {
  if (next !== 'darvoza' && next !== 'oddiy') return
  if (next === place.value) return
  persist()
  place.value = next
  duplicate.value = false
  wrongId.value = false
  flood.value = false
  try {
    localStorage.setItem(PLACE_KEY, next)
  } catch {
    /* the choice still applies for this visit */
  }
  loadList()
  numberInput.value?.focus()
}

onMounted(() => {
  try {
    if (localStorage.getItem(PLACE_KEY) === 'darvoza') place.value = 'darvoza'
  } catch {
    place.value = 'oddiy'
  }
  loadList()
  numberInput.value?.focus()
})

watch(visitors, persist, { deep: true })

const removeVisitor = (id) => {
  visitors.value = visitors.value.filter((row) => row.id !== id)
}

const addVisitor = async () => {
  duplicate.value = false
  wrongId.value = false
  flood.value = false
  excelError.value = ''

  const parts = splitVisitorId(userId.value)
  if (!parts) {
    wrongId.value = true
    return
  }

  const title = parts.code + parts.number
  const entrance = place.value === 'darvoza'
  if (!entrance && visitors.value.some((row) => row.title === title)) {
    duplicate.value = true
    return
  }

  adding.value = true
  try {
    const person = await apiService.post('/tashrif/lookup', {
      code: parts.code,
      id: parts.number,
      place: entrance ? 'darvoza' : 'oddiy',
    })
    if (person.visitStatus === 'flood') {
      flood.value = true
      userId.value = ''
      await nextTick()
      numberInput.value?.focus()
      return
    }
    visitors.value.push({
      id: Date.now(),
      title: person.title || title,
      creds: person.creds || 'noaniq',
      level: uzbekLevel(person.level),
      muassasa: person.muassasa || '',
      jinsi: person.jinsi || 'noaniq',
      avatar: person.avatar || '',
      enter: entryTime(),
    })
    userId.value = ''
    await nextTick()
    numberInput.value?.focus()
  } catch (error) {
    console.error('Nazorat lookup failed:', error)
    wrongId.value = true
  } finally {
    adding.value = false
  }
}

const downloadExcel = async () => {
  excelError.value = ''
  exporting.value = true
  try {
    const token = localStorage.getItem('token')
    const rows = visitors.value.map(({ title, creds, level, jinsi, muassasa, enter }) => ({
      title,
      creds,
      level: uzbekLevel(level),
      jinsi,
      muassasa,
      enter,
    }))
    const response = await fetch('/api/tashrif/excel', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ data: rows }),
    })
    if (response.status === 401) {
      window.location.href = '/auth/login'
      return
    }
    if (!response.ok) {
      excelError.value = 'Excel yuklanmadi'
      return
    }
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const formattedDate = new Date().toLocaleDateString('uz-UZ')
    link.href = url
    const mode = place.value === 'darvoza' ? 'Kirish' : 'Zallar'
    link.download = `Nazorat ${mode} hisobot ${formattedDate}.xlsx`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  } catch (error) {
    console.error('Nazorat excel failed:', error)
    excelError.value = 'Excel yuklanmadi'
  } finally {
    exporting.value = false
  }
}

const clearList = () => {
  visitors.value = []
  confirmClear.value = false
}
</script>

<template>
  <div class="nazorat-desk">
    <section class="nazorat-col">
      <div class="nazorat-head">
        <h2>Tashrif buyurganlar</h2>
        <button
          v-if="visitors.length >= 5"
          type="button"
          class="nazorat-btn nazorat-btn-muted"
          @click="confirmClear = true"
        >
          Tozalash
        </button>
      </div>

      <ul class="nazorat-list">
        <li v-for="row in newestFirst" :key="row.id">
          <img
            v-if="row.avatar"
            :src="`data:image/*;base64,${row.avatar}`"
            alt=""
          />
          <div v-else class="nazorat-photo-empty" aria-hidden="true">
            <i class="pi pi-user"></i>
          </div>
          <div class="nazorat-person">
            <div>Foydalanuvchi: {{ row.title }}</div>
            <div>Ism Sharifi: {{ row.creds }}</div>
            <div>Toifasi: {{ uzbekLevel(row.level) }}</div>
            <button type="button" class="nazorat-btn nazorat-btn-danger" @click="removeVisitor(row.id)">
              O'chirish
            </button>
          </div>
        </li>
      </ul>
    </section>

    <section class="nazorat-col">
      <div class="nazorat-head">
        <button
          type="button"
          class="nazorat-btn nazorat-btn-ok"
          :disabled="exporting"
          @click="downloadExcel"
        >
          <i class="pi pi-download"></i>
          Excel yuklab olish
        </button>
      </div>
      <p v-if="excelError" class="nazorat-error">{{ excelError }}</p>

      <div class="nazorat-mode" role="group" aria-label="Nazorat rejimi">
        <button
          type="button"
          class="nazorat-mode-btn"
          :class="{ 'is-on': place === 'darvoza' }"
          @click="selectPlace('darvoza')"
        >
          Kirish
        </button>
        <button
          type="button"
          class="nazorat-mode-btn"
          :class="{ 'is-on': place === 'oddiy' }"
          @click="selectPlace('oddiy')"
        >
          Zallar
        </button>
      </div>

      <form class="nazorat-form" @submit.prevent="addVisitor">
        <label for="nazorat-id">Foydalanuvchi ID'si:</label>
        <input
          id="nazorat-id"
          ref="numberInput"
          v-model="userId"
          type="text"
          autocomplete="off"
          spellcheck="false"
        />
        <p v-if="duplicate" class="nazorat-error">Bu foydalanuvchida allaqachon yozilgan</p>
        <p v-if="wrongId" class="nazorat-error">ID noto'g'ri terildi</p>
        <p v-if="flood" class="nazorat-error">Bir daqiqa ichida qayta yozib bo'lmaydi</p>
        <button type="submit" class="nazorat-btn nazorat-btn-primary" :disabled="adding">
          Qo'shish
        </button>
      </form>
    </section>

    <div v-if="confirmClear" class="nazorat-modal" role="dialog" aria-modal="true">
      <div class="nazorat-modal-card">
        <p>Rostan ham hamma qo'shilgan tashrif buyurganlar ro'yxatini tozalamoqchimisiz?</p>
        <div class="nazorat-modal-actions">
          <button type="button" class="nazorat-btn nazorat-btn-muted" @click="confirmClear = false">
            Bekor
          </button>
          <button type="button" class="nazorat-btn nazorat-btn-primary" @click="clearList">Xa!</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nazorat-desk {
  display: flex;
  gap: 1.5rem;
  align-items: flex-start;
  margin-left: 105px;
}

.nazorat-col {
  width: 50%;
  min-width: 0;
}

.nazorat-head {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.nazorat-head h2 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
}

.nazorat-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.nazorat-list li {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.nazorat-list img,
.nazorat-photo-empty {
  width: 118px;
  height: 114px;
  flex-shrink: 0;
  object-fit: cover;
  user-select: none;
  border-radius: 8px;
  background: var(--cabinet-bg-low, #eff4ff);
}

.nazorat-photo-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--cabinet-muted, #5c6b7a);
  font-size: 1.5rem;
}

.nazorat-person {
  flex: 1;
  min-width: 0;
}

.nazorat-mode {
  display: inline-flex;
  gap: 0.35rem;
  margin-bottom: 1rem;
  padding: 0.3rem;
  border-radius: 12px;
  background: var(--cabinet-bg-low, #eff4ff);
}

.nazorat-mode-btn {
  border: 0;
  border-radius: 9px;
  padding: 0.45rem 1rem;
  background: transparent;
  color: #3f4945;
  font-weight: 700;
  cursor: pointer;
}

.nazorat-mode-btn.is-on {
  background: #fff;
  color: #005444;
  box-shadow: 0 1px 2px rgba(11, 28, 48, 0.12);
}

:global(.app-dark) .nazorat-mode-btn {
  color: #e7eef6;
}

:global(.app-dark) .nazorat-mode-btn.is-on {
  color: #005444;
}

.nazorat-form label {
  display: block;
  margin-bottom: 0.5rem;
  font-size: 0.875rem;
  font-weight: 700;
}

.nazorat-form input {
  display: block;
  width: 18rem;
  max-width: 100%;
  margin-bottom: 0.75rem;
  border: 1px solid var(--surface-border, #d5dde8);
  border-radius: 6px;
  padding: 0.55rem 0.75rem;
  background: #fff;
  color: #0b1c30;
}

.nazorat-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border: 0;
  border-radius: 8px;
  padding: 0.45rem 0.9rem;
  font-weight: 700;
  color: #fff;
  cursor: pointer;
}

.nazorat-btn:disabled {
  opacity: 0.6;
  cursor: default;
}

.nazorat-btn-primary {
  background: #3b82f6;
}

.nazorat-btn-ok {
  background: #22c55e;
}

.nazorat-btn-danger {
  background: #ef4444;
  margin-top: 0.35rem;
}

.nazorat-btn-muted {
  background: #6366f1;
}

.nazorat-error {
  color: #ef4444;
  margin: 0 0 0.5rem;
}

.nazorat-modal {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(11, 28, 48, 0.35);
}

.nazorat-modal-card {
  width: min(28rem, calc(100% - 2rem));
  background: var(--cabinet-surface, #fff);
  color: var(--cabinet-ink, #0b1c30);
  border-radius: 12px;
  padding: 1.5rem;
}

.nazorat-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

@media (max-width: 900px) {
  .nazorat-desk {
    flex-direction: column;
  }

  .nazorat-col {
    width: 100%;
  }
}
</style>
