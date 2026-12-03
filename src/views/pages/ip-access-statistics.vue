<script setup>
import { computed, onMounted, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useToast } from "primevue/usetoast"
import apiService from "@/service/api.service"

const toast = useToast()
const router = useRouter()
const route = useRoute()

const loading = ref(false)
const exporting = ref(false)
const periodPreset = ref("year_to_date")
const customRange = ref(null)
const selectedIpId = ref(route.query.ipId ? String(route.query.ipId) : null)
const selectedCustomers = ref([])

const stats = ref({
  from: null,
  to: null,
  customer: null,
  summary: {
    customerCount: 0,
    activeCustomers: 0,
    sessions: 0,
    totalRequests: 0,
    abstractRequests: 0,
    fullTextViews: 0,
    downloads: 0,
    uniqueDocuments: 0,
    searchQueries: 0,
  },
  customers: [],
  addresses: [],
  directions: [],
})

const periodOptions = [
  { label: "1-yanvardan hozirgacha", value: "year_to_date" },
  { label: "1-chorak (1-yanvar - 31-mart)", value: "q1" },
  { label: "2-chorak (1-aprel - 30-iyun)", value: "q2" },
  { label: "3-chorak (1-iyul - 30-sentabr)", value: "q3" },
  { label: "Yillik (1-yanvar - 31-dekabr)", value: "yearly" },
  { label: "Tanlash", value: "custom" },
]

const pad2 = (value) => String(value).padStart(2, "0")
const formatDateToYmd = (value) => {
  const date = new Date(value)
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}
const formatDateDisplay = (value) => {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "-"
  return date.toLocaleDateString("uz-UZ")
}
const formatNumber = (value) => Number(value || 0).toLocaleString("uz-UZ")

const getPresetRange = (preset) => {
  const now = new Date()
  const year = now.getFullYear()
  const yearStart = new Date(year, 0, 1)

  if (preset === "q1") return { from: yearStart, to: new Date(year, 2, 31) }
  if (preset === "q2") return { from: new Date(year, 3, 1), to: new Date(year, 5, 30) }
  if (preset === "q3") return { from: new Date(year, 6, 1), to: new Date(year, 8, 30) }
  if (preset === "yearly") return { from: yearStart, to: new Date(year, 11, 31) }
  return { from: yearStart, to: now }
}

const activePeriodLabel = computed(() => {
  const presetLabel = periodOptions.find((option) => option.value === periodPreset.value)?.label
  if (periodPreset.value !== "custom" && presetLabel) {
    return presetLabel
  }
  const from = formatDateDisplay(stats.value.from)
  const to = formatDateDisplay(stats.value.to)
  return `${from} - ${to}`
})

const isPeriodOptionDisabled = (value) => {
  const now = new Date()
  const year = now.getFullYear()
  if (value === "q1") return now < new Date(year, 3, 1)
  if (value === "q2") return now < new Date(year, 6, 1)
  if (value === "q3") return now < new Date(year, 9, 1)
  if (value === "yearly") return now < new Date(year, 11, 1)
  return false
}

const presetButtons = computed(() =>
  periodOptions.map((option) => ({
    ...option,
    disabled: isPeriodOptionDisabled(option.value),
  })),
)

const selectedCustomerLabel = computed(() => {
  if (stats.value.customer?.description) return stats.value.customer.description
  const found = stats.value.customers.find((row) => row._id === selectedIpId.value)
  return found?.description || null
})

const selectedGroupIds = computed(() =>
  (selectedCustomers.value || []).map((row) => row._id).filter(Boolean),
)

const selectedGroupSummary = computed(() => {
  const rows = selectedCustomers.value || []
  return rows.reduce(
    (acc, row) => {
      acc.count += 1
      acc.totalRequests += Number(row.totalRequests || 0)
      acc.downloads += Number(row.downloads || 0)
      acc.sessions += Number(row.sessions || 0)
      acc.abstractRequests += Number(row.abstractRequests || 0)
      acc.fullTextViews += Number(row.fullTextViews || 0)
      return acc
    },
    {
      count: 0,
      totalRequests: 0,
      downloads: 0,
      sessions: 0,
      abstractRequests: 0,
      fullTextViews: 0,
    },
  )
})

const canExportExcel = computed(() => {
  if (selectedIpId.value) return true
  return selectedGroupIds.value.length > 0
})

const exportButtonLabel = computed(() => {
  if (selectedIpId.value) return "Excel yuklab olish"
  const count = selectedGroupIds.value.length
  if (count > 1) return `Excel (guruh: ${count})`
  if (count === 1) return "Excel yuklab olish"
  return "Excel yuklab olish"
})

const statCards = computed(() => {
  if (selectedIpId.value) {
    return [
      {
        key: "sessions",
        title: "Sessiyalar",
        value: stats.value.summary.sessions,
        hint: "Kunlik faollik",
        icon: "pi pi-calendar",
        color: "#6366f1",
      },
      {
        key: "totalRequests",
        title: "Jami so'rovlar",
        value: stats.value.summary.totalRequests,
        hint: "Shu mijoz bo'yicha",
        icon: "pi pi-bolt",
        color: "var(--primary-color)",
      },
      {
        key: "abstractRequests",
        title: "Annotatsiya so'rovlari",
        value: stats.value.summary.abstractRequests,
        hint: "Preview ko'rishlar",
        icon: "pi pi-eye",
        color: "#14b8a6",
      },
      {
        key: "fullTextViews",
        title: "To'liq matn ko'rishlar",
        value: stats.value.summary.fullTextViews,
        hint: "Sahifa ko'rishlari",
        icon: "pi pi-book",
        color: "#3b82f6",
      },
      {
        key: "downloads",
        title: "Yuklab olishlar",
        value: stats.value.summary.downloads,
        hint: "Shu mijoz bo'yicha",
        icon: "pi pi-download",
        color: "#ef4444",
      },
      {
        key: "uniqueDocuments",
        title: "Unikal hujjatlar",
        value: stats.value.summary.uniqueDocuments,
        hint: "Shu mijoz bo'yicha",
        icon: "pi pi-file",
        color: "#8b5cf6",
      },
    ]
  }

  if (selectedGroupIds.value.length > 0) {
    return [
      {
        key: "groupCount",
        title: "Tanlangan mijozlar",
        value: selectedGroupSummary.value.count,
        hint: "Guruh eksporti uchun",
        icon: "pi pi-check-square",
        color: "#0ea5e9",
      },
      {
        key: "totalRequests",
        title: "Jami so'rovlar",
        value: selectedGroupSummary.value.totalRequests,
        hint: "Tanlangan guruh",
        icon: "pi pi-bolt",
        color: "var(--primary-color)",
      },
      {
        key: "sessions",
        title: "Sessiyalar",
        value: selectedGroupSummary.value.sessions,
        hint: "Tanlangan guruh",
        icon: "pi pi-calendar",
        color: "#6366f1",
      },
      {
        key: "downloads",
        title: "Yuklab olishlar",
        value: selectedGroupSummary.value.downloads,
        hint: "Tanlangan guruh",
        icon: "pi pi-download",
        color: "#ef4444",
      },
    ]
  }

  return [
    {
      key: "activeCustomers",
      title: "Faol mijozlar",
      value: stats.value.summary.activeCustomers,
      hint: `Jami mijozlar: ${formatNumber(stats.value.summary.customerCount)}`,
      icon: "pi pi-building",
      color: "#0ea5e9",
    },
    {
      key: "totalRequests",
      title: "Jami so'rovlar",
      value: stats.value.summary.totalRequests,
      hint: "Barcha mijozlar",
      icon: "pi pi-bolt",
      color: "var(--primary-color)",
    },
    {
      key: "downloads",
      title: "Yuklab olishlar",
      value: stats.value.summary.downloads,
      hint: "Umumiy ko'rsatkich",
      icon: "pi pi-download",
      color: "#ef4444",
    },
  ]
})

const syncIpIdQuery = (ipId) => {
  const nextQuery = { ...route.query }
  if (ipId) nextQuery.ipId = ipId
  else delete nextQuery.ipId
  router.replace({ query: nextQuery })
}

const currentRangeParams = () => {
  if (periodPreset.value === "custom") {
    return {
      from: stats.value.from ? formatDateToYmd(stats.value.from) : undefined,
      to: stats.value.to ? formatDateToYmd(stats.value.to) : undefined,
    }
  }
  const range = getPresetRange(periodPreset.value)
  return {
    from: formatDateToYmd(range.from),
    to: formatDateToYmd(range.to),
  }
}

const loadStatistics = async ({ from, to, ipId } = {}) => {
  try {
    loading.value = true
    const resolvedIpId = ipId === undefined ? selectedIpId.value : ipId
    const data = await apiService.get("/ip-access/statistics", {
      params: {
        from: from ? formatDateToYmd(from) : undefined,
        to: to ? formatDateToYmd(to) : undefined,
        ipId: resolvedIpId || undefined,
      },
    })
    stats.value = {
      from: data?.from || null,
      to: data?.to || null,
      customer: data?.customer || null,
      summary: {
        customerCount: Number(data?.summary?.customerCount || 0),
        activeCustomers: Number(data?.summary?.activeCustomers || 0),
        sessions: Number(data?.summary?.sessions || 0),
        totalRequests: Number(data?.summary?.totalRequests || 0),
        abstractRequests: Number(data?.summary?.abstractRequests || 0),
        fullTextViews: Number(data?.summary?.fullTextViews || 0),
        downloads: Number(data?.summary?.downloads || 0),
        uniqueDocuments: Number(data?.summary?.uniqueDocuments || 0),
        searchQueries: Number(data?.summary?.searchQueries || 0),
      },
      customers: Array.isArray(data?.customers) ? data.customers : [],
      addresses: Array.isArray(data?.addresses) ? data.addresses : [],
      directions: Array.isArray(data?.directions) ? data.directions : [],
    }

    if (!resolvedIpId) {
      const selectedIdSet = new Set(selectedGroupIds.value)
      selectedCustomers.value = stats.value.customers.filter((row) => selectedIdSet.has(row._id))
    }
  } catch (error) {
    toast.add({
      severity: "error",
      summary: "Xato",
      detail: error.message || "Statistikani yuklab bo'lmadi",
      life: 3000,
    })
  } finally {
    loading.value = false
  }
}

const loadPresetStatistics = async () => {
  const range = getPresetRange(periodPreset.value)
  await loadStatistics(range)
}

const applyCustomRange = async () => {
  const values = Array.isArray(customRange.value) ? customRange.value : []
  if (values.length < 2 || !values[0] || !values[1]) {
    toast.add({
      severity: "warn",
      summary: "Ogohlantirish",
      detail: "Tanlash davri uchun boshlanish va tugash sanasini tanlang",
      life: 3000,
    })
    return
  }
  const first = new Date(values[0])
  const second = new Date(values[1])
  const from = first <= second ? first : second
  const to = first <= second ? second : first
  await loadStatistics({ from, to })
}

const selectCustomer = async (ipId) => {
  selectedIpId.value = ipId
  selectedCustomers.value = []
  syncIpIdQuery(ipId)
  const params = currentRangeParams()
  await loadStatistics({
    from: params.from,
    to: params.to,
    ipId,
  })
}

const clearCustomer = async () => {
  selectedIpId.value = null
  syncIpIdQuery(null)
  const params = currentRangeParams()
  await loadStatistics({
    from: params.from,
    to: params.to,
    ipId: null,
  })
}

const clearGroupSelection = () => {
  selectedCustomers.value = []
}

const downloadBlobFile = (blob, filename) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

const exportExcel = async () => {
  const params = currentRangeParams()
  let exportParams = {
    from: params.from,
    to: params.to,
  }

  if (selectedIpId.value) {
    exportParams.ipId = selectedIpId.value
  } else if (selectedGroupIds.value.length > 0) {
    exportParams.ipIds = selectedGroupIds.value.join(",")
  } else {
    toast.add({
      severity: "warn",
      summary: "Ogohlantirish",
      detail: "Excel uchun checkbox orqali kamida bitta IP tanlang",
      life: 3000,
    })
    return
  }

  try {
    exporting.value = true
    const { blob, filename } = await apiService.download("/ip-access/statistics/export", {
      params: exportParams,
      filename: "IP_Foydalanish_Hisoboti.xlsx",
    })
    downloadBlobFile(blob, filename)
    toast.add({
      severity: "success",
      summary: "Eksport",
      detail:
        selectedGroupIds.value.length > 1 && !selectedIpId.value
          ? `${selectedGroupIds.value.length} ta IP uchun guruh hisoboti yuklandi`
          : "Excel hisobot yuklab olindi",
      life: 2500,
    })
  } catch (error) {
    toast.add({
      severity: "error",
      summary: "Xato",
      detail: error.message || "Excel eksportida xatolik",
      life: 3000,
    })
  } finally {
    exporting.value = false
  }
}

watch(periodPreset, async (value) => {
  if (value === "custom") return
  await loadPresetStatistics()
})

watch(
  () => route.query.ipId,
  async (value) => {
    const next = value ? String(value) : null
    if (next === selectedIpId.value) return
    selectedIpId.value = next
    if (next) selectedCustomers.value = []
    const params = currentRangeParams()
    await loadStatistics({
      from: params.from,
      to: params.to,
      ipId: next,
    })
  },
)

onMounted(async () => {
  await loadPresetStatistics()
})
</script>

<template>
  <div class="ip-stats-page">
    <div class="flex justify-between items-start mb-4 gap-3 flex-wrap">
      <div>
        <div class="flex items-center gap-2 mb-2">
          <Button
            icon="pi pi-arrow-left"
            text
            rounded
            severity="secondary"
            v-tooltip.top="'IP ruxsatlariga qaytish'"
            @click="router.push('/diss/ip-access')"
          />
          <h1 class="text-xl font-semibold m-0">IP ruxsat statistikasi</h1>
        </div>
        <p class="text-sm text-color-secondary mt-0 mb-0">
          Checkbox bilan bir nechta IP ni guruhlab Excel yuklang; yoki bitta mijozni ochib alohida ko‘ring.
        </p>
      </div>
      <div class="flex items-center gap-2 flex-wrap">
        <Tag severity="contrast" :value="`Davr: ${activePeriodLabel}`" />
        <Tag
          v-if="selectedCustomerLabel"
          severity="info"
          :value="selectedCustomerLabel"
        />
        <Tag
          v-else-if="selectedGroupIds.length"
          severity="info"
          :value="`Guruh: ${selectedGroupIds.length} ta`"
        />
        <Button
          v-if="selectedIpId"
          label="Barcha mijozlar"
          icon="pi pi-list"
          severity="secondary"
          outlined
          :disabled="loading"
          @click="clearCustomer"
        />
        <Button
          v-if="!selectedIpId && selectedGroupIds.length"
          label="Tanlovni tozalash"
          icon="pi pi-times"
          severity="secondary"
          outlined
          :disabled="loading || exporting"
          @click="clearGroupSelection"
        />
        <Button
          :label="exportButtonLabel"
          icon="pi pi-file-excel"
          severity="success"
          :loading="exporting"
          :disabled="loading || !canExportExcel"
          @click="exportExcel"
        />
      </div>
    </div>

    <div class="flex flex-wrap gap-2 mb-4">
      <Button
        v-for="option in presetButtons"
        :key="option.value"
        :label="option.label"
        size="small"
        :severity="periodPreset === option.value ? 'primary' : 'secondary'"
        :outlined="periodPreset !== option.value"
        :disabled="option.disabled"
        @click="periodPreset = option.value"
      />
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
      <Calendar
        v-if="periodPreset === 'custom'"
        v-model="customRange"
        selectionMode="range"
        dateFormat="dd.mm.yy"
        showIcon
        :manualInput="false"
        placeholder="Tanlash davri"
      />
      <Button
        v-if="periodPreset === 'custom'"
        label="Tanlangan davrni qo'llash"
        icon="pi pi-check"
        severity="success"
        :loading="loading"
        @click="applyCustomRange"
      />
    </div>

    <div class="ip-stats-grid mb-5">
      <div
        v-for="card in statCards"
        :key="card.key"
        class="ip-stat-card surface-50 dark:surface-900 border-1 surface-border rounded-xl p-4"
      >
        <div class="flex justify-between items-start gap-3 mb-3">
          <h3 class="ip-stat-title m-0">{{ card.title }}</h3>
          <i :class="card.icon" class="ip-stat-icon" :style="{ color: card.color }" />
        </div>
        <div class="ip-stat-number" :style="{ color: card.color }">
          <span v-if="loading" class="pi pi-spin pi-spinner text-2xl" />
          <span v-else>{{ formatNumber(card.value) }}</span>
        </div>
        <div class="ip-stat-meta">{{ card.hint }}</div>
      </div>
    </div>

    <div v-if="!selectedIpId" class="card mb-5">
      <div class="flex justify-between items-center mb-3 gap-2 flex-wrap">
        <div>
          <h2 class="text-lg font-semibold m-0">IP mijozlar</h2>
          <p class="text-sm text-color-secondary m-0 mt-1">
            Guruh uchun checkbox belgilang, bitta mijoz uchun «Ochish» ni bosing.
          </p>
        </div>
        <span class="text-sm text-color-secondary">
          {{ formatNumber(stats.customers.length) }} ta
          <template v-if="selectedGroupIds.length">
            · tanlangan {{ formatNumber(selectedGroupIds.length) }}
          </template>
        </span>
      </div>
      <DataTable
        v-model:selection="selectedCustomers"
        :value="stats.customers"
        :loading="loading"
        dataKey="_id"
        responsiveLayout="scroll"
        sortField="totalRequests"
        :sortOrder="-1"
        paginator
        :rows="25"
        :rowsPerPageOptions="[10, 25, 50, 100]"
      >
        <Column selectionMode="multiple" headerStyle="width: 3rem" />
        <Column field="description" header="Mijoz / tashkilot" sortable style="min-width: 14rem" />
        <Column field="ipRange" header="IP diapazoni" sortable style="min-width: 12rem">
          <template #body="{ data }">
            <span class="font-mono text-sm">{{ data.ipRange }}</span>
          </template>
        </Column>
        <Column field="addressCount" header="IP soni" sortable style="width: 7rem">
          <template #body="{ data }">{{ formatNumber(data.addressCount) }}</template>
        </Column>
        <Column field="totalRequests" header="Jami so'rovlar" sortable style="width: 8rem">
          <template #body="{ data }">{{ formatNumber(data.totalRequests) }}</template>
        </Column>
        <Column field="downloads" header="Yuklab olish" sortable style="width: 8rem">
          <template #body="{ data }">{{ formatNumber(data.downloads) }}</template>
        </Column>
        <Column header="Amallar" :exportable="false" style="width: 9rem">
          <template #body="{ data }">
            <Button
              label="Ochish"
              icon="pi pi-chart-bar"
              size="small"
              text
              @click.stop="selectCustomer(data._id)"
            />
          </template>
        </Column>
        <template #empty>
          <div class="text-center text-color-secondary py-4">Ma'lumot topilmadi</div>
        </template>
      </DataTable>
    </div>

    <template v-else>
      <div class="card mb-5">
        <div class="flex justify-between items-center mb-3 gap-2 flex-wrap">
          <div>
            <h2 class="text-lg font-semibold m-0">IP manzillar (alohida)</h2>
            <p class="text-sm text-color-secondary m-0 mt-1">
              {{ stats.customer?.ipRange }} — har bir IP manzil o‘z statistikasi bilan
            </p>
          </div>
          <span class="text-sm text-color-secondary">{{ formatNumber(stats.addresses.length) }} ta IP</span>
        </div>
        <DataTable
          :value="stats.addresses"
          :loading="loading"
          dataKey="ip"
          responsiveLayout="scroll"
          sortField="totalRequests"
          :sortOrder="-1"
          paginator
          :rows="25"
          :rowsPerPageOptions="[10, 25, 50, 100]"
        >
          <Column field="ip" header="IP manzil" sortable style="min-width: 10rem">
            <template #body="{ data }">
              <span class="font-mono text-sm">{{ data.ip }}</span>
            </template>
          </Column>
          <Column field="sessions" header="Sessiyalar" sortable style="width: 7rem">
            <template #body="{ data }">{{ formatNumber(data.sessions) }}</template>
          </Column>
          <Column field="totalRequests" header="Jami so'rovlar" sortable style="width: 8rem">
            <template #body="{ data }">{{ formatNumber(data.totalRequests) }}</template>
          </Column>
          <Column field="abstractRequests" header="Annotatsiya" sortable style="width: 8rem">
            <template #body="{ data }">{{ formatNumber(data.abstractRequests) }}</template>
          </Column>
          <Column field="fullTextViews" header="To'liq matn" sortable style="width: 8rem">
            <template #body="{ data }">{{ formatNumber(data.fullTextViews) }}</template>
          </Column>
          <Column field="downloads" header="Yuklab olish" sortable style="width: 8rem">
            <template #body="{ data }">{{ formatNumber(data.downloads) }}</template>
          </Column>
          <Column field="uniqueDocuments" header="Unikal hujjatlar" sortable style="width: 9rem">
            <template #body="{ data }">{{ formatNumber(data.uniqueDocuments) }}</template>
          </Column>
          <template #empty>
            <div class="text-center text-color-secondary py-4">Bu davrda faollik yo‘q</div>
          </template>
        </DataTable>
      </div>

      <div class="card">
        <div class="flex justify-between items-center mb-3 gap-2 flex-wrap">
          <h2 class="text-lg font-semibold m-0">Yo'nalishlar (shu mijoz)</h2>
          <span class="text-sm text-color-secondary">{{ formatNumber(stats.directions.length) }} ta</span>
        </div>
        <DataTable
          :value="stats.directions"
          :loading="loading"
          dataKey="name"
          responsiveLayout="scroll"
          sortField="totalRequests"
          :sortOrder="-1"
          paginator
          :rows="15"
          :rowsPerPageOptions="[10, 15, 25, 50]"
        >
          <Column field="name" header="Yo'nalish" sortable style="min-width: 14rem" />
          <Column field="totalRequests" header="Jami so'rovlar" sortable style="width: 9rem">
            <template #body="{ data }">{{ formatNumber(data.totalRequests) }}</template>
          </Column>
          <Column field="abstractRequests" header="Annotatsiya" sortable style="width: 8rem">
            <template #body="{ data }">{{ formatNumber(data.abstractRequests) }}</template>
          </Column>
          <Column field="fullTextViews" header="To'liq matn" sortable style="width: 8rem">
            <template #body="{ data }">{{ formatNumber(data.fullTextViews) }}</template>
          </Column>
          <Column field="downloads" header="Yuklab olish" sortable style="width: 8rem">
            <template #body="{ data }">{{ formatNumber(data.downloads) }}</template>
          </Column>
          <template #empty>
            <div class="text-center text-color-secondary py-4">Ma'lumot topilmadi</div>
          </template>
        </DataTable>
      </div>
    </template>
  </div>
</template>

<style scoped>
.ip-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}

.ip-stat-card {
  background: var(--surface-card);
  border: 1px solid var(--surface-border);
  border-radius: 12px;
  box-shadow: var(--card-shadow, 0 4px 12px rgba(0, 0, 0, 0.08));
}

.ip-stat-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--text-color);
  line-height: 1.35;
}

.ip-stat-icon {
  font-size: 1.15rem;
  opacity: 0.9;
}

.ip-stat-number {
  font-size: clamp(1.6rem, 2.6vw, 2.1rem);
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.ip-stat-meta {
  margin-top: 0.65rem;
  font-size: 0.8rem;
  color: var(--text-color-secondary);
}
</style>
