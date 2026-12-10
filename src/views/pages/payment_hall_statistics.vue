<script setup>
import { computed, onMounted, ref } from "vue"
import { useToast } from "primevue/usetoast"
import Calendar from "primevue/calendar"
import apiService from "@/service/api.service"

const toast = useToast()
const loading = ref(false)
const preset = ref("this_month")
const customRange = ref(null)
const report = ref({
  from: null,
  to: null,
  totals: { amount: 0, quantity: 0, provisions: 0, activeHalls: 0 },
  halls: [],
})

const presets = [
  { id: "this_month", label: "Shu oy" },
  { id: "year_to_date", label: "Shu yil" },
  { id: "custom", label: "Tanlash" },
]

const formatMoney = (value) => `${Math.trunc(Number(value || 0)).toLocaleString("en-US")} so'm`
const formatCount = (value) => Math.trunc(Number(value || 0)).toLocaleString("en-US")
const pad2 = (value) => String(value).padStart(2, "0")
const formatYmd = (value) => {
  const date = value instanceof Date ? value : new Date(value)
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}
const formatDisplay = (value) => {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)}.${date.getFullYear()}`
}

const periodLabel = computed(() => {
  const from = formatDisplay(report.value.from)
  const to = formatDisplay(report.value.to)
  if (!from || !to) return ""
  return `${from} — ${to}`
})

const rangeForPreset = (id) => {
  const now = new Date()
  if (id === "year_to_date") return { from: new Date(now.getFullYear(), 0, 1), to: now }
  if (id === "custom") {
    const range = customRange.value
    if (!range || range.length < 2 || !range[0] || !range[1]) return null
    return { from: range[0], to: range[1] }
  }
  return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now }
}

const loadReport = async () => {
  const range = rangeForPreset(preset.value)
  if (!range) return
  try {
    loading.value = true
    const data = await apiService.get("/members/payment/hall-statistics", {
      params: { from: formatYmd(range.from), to: formatYmd(range.to) },
    })
    report.value = {
      from: data?.from || range.from,
      to: data?.to || range.to,
      totals: data?.totals || { amount: 0, quantity: 0, provisions: 0, activeHalls: 0 },
      halls: data?.halls || [],
    }
  } catch (error) {
    toast.add({ severity: "error", summary: "Xato", detail: error.message, life: 3000 })
  } finally {
    loading.value = false
  }
}

const setPreset = (id) => {
  preset.value = id
  if (id !== "custom") loadReport()
}

const onCustomRange = () => {
  if (preset.value !== "custom") return
  if (rangeForPreset("custom")) loadReport()
}

onMounted(loadReport)
</script>

<template>
  <div class="hall-stats-page">
    <header class="hall-stats-head">
      <div>
        <h1>Zallar statistikasi</h1>
        <p>Tanlangan davrda har bir zal qaysi xizmatlarni ko'rsatgani.</p>
      </div>
      <div class="hall-stats-period">
        <button
          v-for="item in presets"
          :key="item.id"
          type="button"
          :class="{ 'is-active': preset === item.id }"
          @click="setPreset(item.id)"
        >
          {{ item.label }}
        </button>
        <Calendar
          v-if="preset === 'custom'"
          v-model="customRange"
          selectionMode="range"
          :manualInput="false"
          dateFormat="dd.mm.yy"
          placeholder="Sana oralig'i"
          class="hall-stats-calendar"
          @date-select="onCustomRange"
        />
      </div>
    </header>

    <p v-if="periodLabel" class="hall-stats-range">{{ periodLabel }}</p>

    <div class="hall-stats-totals">
      <article>
        <span>Jami summa</span>
        <strong>{{ formatMoney(report.totals.amount) }}</strong>
      </article>
      <article>
        <span>Xizmatlar soni</span>
        <strong>{{ formatCount(report.totals.quantity) }}</strong>
      </article>
      <article>
        <span>Murojaatlar</span>
        <strong>{{ formatCount(report.totals.provisions) }}</strong>
      </article>
      <article>
        <span>Xizmat ko'rsatgan zallar</span>
        <strong>{{ formatCount(report.totals.activeHalls) }}</strong>
      </article>
    </div>

    <p v-if="loading" class="hall-stats-empty">Yuklanmoqda…</p>
    <p v-else-if="!report.halls.length" class="hall-stats-empty">Bu davrda xizmat ko'rsatilmagan.</p>

    <section v-for="hall in report.halls" :key="hall.id || hall.name" class="hall-card">
      <header class="hall-card-head">
        <div>
          <h2>{{ hall.name }}</h2>
          <p>
            {{ formatCount(hall.quantity) }} ta xizmat · {{ formatCount(hall.provisions) }} ta murojaat
            <template v-if="hall.code"> · {{ hall.code }}</template>
          </p>
        </div>
        <strong>{{ formatMoney(hall.amount) }}</strong>
      </header>
      <table v-if="hall.services.length">
        <thead>
          <tr>
            <th>Xizmat</th>
            <th>Soni</th>
            <th>Murojaat</th>
            <th>Summa</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="service in hall.services" :key="service.name">
            <td>{{ service.name }}</td>
            <td>{{ formatCount(service.quantity) }}</td>
            <td>{{ formatCount(service.provisions) }}</td>
            <td>{{ formatMoney(service.amount) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="hall-card-empty">Bu davrda xizmat yo'q.</p>
    </section>
  </div>
</template>

<style scoped>
.hall-stats-page {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
  font-family: 'Commissioner', 'Lato', sans-serif;
  color: var(--cabinet-ink, #0b1c30);
}

.hall-stats-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
}

.hall-stats-head h1,
.hall-card h2 {
  margin: 0;
  font-family: 'Red Hat Display', 'Commissioner', sans-serif;
  font-weight: 600;
}

.hall-stats-head h1 {
  font-size: 22px;
  line-height: 28px;
}

.hall-stats-head p,
.hall-stats-range,
.hall-card-head p,
.hall-stats-empty,
.hall-card-empty {
  margin: 4px 0 0;
  color: var(--cabinet-muted, #3f4945);
  font-size: 13px;
  line-height: 18px;
}

.hall-stats-period {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.hall-stats-period button {
  min-height: 36px;
  padding: 0 0.85rem;
  border: 0;
  border-radius: 999px;
  background: #f4f7fb;
  color: var(--cabinet-muted, #3f4945);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.hall-stats-period button.is-active {
  background: #005444;
  color: #fff;
}

.hall-stats-calendar {
  min-width: 14rem;
}

.hall-stats-totals {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
}

.hall-stats-totals article,
.hall-card {
  border-radius: 18px;
  background: var(--cabinet-surface, #fff);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.hall-stats-totals article {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 1rem 1.1rem;
}

.hall-stats-totals span {
  color: var(--cabinet-muted, #3f4945);
  font-size: 13px;
}

.hall-stats-totals strong,
.hall-card-head strong {
  font-family: 'Red Hat Display', 'Commissioner', sans-serif;
  font-size: 22px;
  line-height: 28px;
  font-weight: 600;
  letter-spacing: -0.03em;
}

.hall-card {
  padding: 1rem 1.1rem 0.4rem;
}

.hall-card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.hall-card h2 {
  font-size: 18px;
  line-height: 24px;
}

.hall-card table {
  width: 100%;
  border-collapse: collapse;
}

.hall-card th,
.hall-card td {
  padding: 0.7rem 0.4rem;
  border-top: 1px solid #eef2f6;
  text-align: left;
  font-size: 14px;
}

.hall-card th {
  color: var(--cabinet-muted, #5c6b7a);
  font-size: 12px;
  font-weight: 600;
}

.hall-card td:nth-child(n + 2),
.hall-card th:nth-child(n + 2) {
  text-align: right;
  white-space: nowrap;
}

@media (max-width: 900px) {
  .hall-stats-totals {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
