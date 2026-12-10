<template>
  <div class="member-registry">
    <div class="member-registry-toolbar">
      <div class="member-registry-header">
        <div class="min-w-0">
          <h1 class="member-registry-title">{{ title }}</h1>
          <p class="member-registry-subtitle">
            {{ formattedTotal }} ta yozuv
          </p>
        </div>
        <div class="member-registry-actions">
          <Button
            type="button"
            severity="secondary"
            outlined
            class="member-action-btn"
            @click="toggleColumns"
          >
            <span class="material-symbols-outlined member-mi" aria-hidden="true">view_column</span>
            <span>Ustunlar</span>
          </Button>
          <Button
            type="button"
            severity="secondary"
            outlined
            class="member-action-btn"
            :loading="exporting"
            @click="$emit('export-excel')"
          >
            <span class="material-symbols-outlined member-mi" aria-hidden="true">table_view</span>
            <span>Excelga eksport</span>
          </Button>
          <Button
            type="button"
            severity="secondary"
            outlined
            class="member-action-btn"
            :loading="loading"
            @click="$emit('refresh')"
          >
            <span class="material-symbols-outlined member-mi" aria-hidden="true">refresh</span>
            <span>Yangilash</span>
          </Button>
          <Button
            v-if="showAddButton && canManageMembers"
            type="button"
            class="member-action-btn member-action-btn-primary"
            @click="$emit('add-member')"
          >
            <span class="material-symbols-outlined member-mi" aria-hidden="true">add</span>
            <span>{{ addLabel }}</span>
          </Button>
        </div>
      </div>

      <Popover ref="columnsPopover" class="member-columns-popover">
        <div class="member-columns-panel">
          <div class="member-columns-panel-title">Ko'rinadigan ustunlar</div>
          <div
            v-for="column in allColumns"
            :key="column.field"
            class="member-columns-item"
          >
            <Checkbox
              v-model="visibleFields"
              :inputId="`member-col-${column.field}`"
              :value="column.field"
              :disabled="column.always"
              @change="persistVisibleFields"
            />
            <label :for="`member-col-${column.field}`">{{ column.header }}</label>
          </div>
        </div>
      </Popover>

      <div class="member-search-row">
        <div class="member-search">
          <label class="member-search-label" for="member-global-search">Qidiruv</label>
          <div class="member-search-shell" :class="{ 'is-filled': hasActiveQuery }">
            <span class="material-symbols-outlined member-search-icon" aria-hidden="true">search</span>
            <InputText
              id="member-global-search"
              :modelValue="searchQuery"
              class="member-search-input"
              :placeholder="searchPlaceholder"
              autocomplete="off"
              @update:modelValue="onSearchInput"
              @keydown.enter="applySearchNow"
            />
            <button
              v-if="hasActiveQuery"
              type="button"
              class="member-search-clear"
              aria-label="Tozalash"
              @click="clearSearch"
            >
              <i class="pi pi-times" />
            </button>
          </div>
        </div>

        <div class="member-filter-groups">
          <div class="member-category-chips" role="group" aria-label="Jinsi bo'yicha saralash">
            <button
              type="button"
              class="member-chip"
              :class="{ 'is-active': genderChip == null }"
              @click="selectGenderChip(null)"
            >
              <span>Barchasi</span>
            </button>
            <button
              type="button"
              class="member-chip"
              :class="{ 'is-active': genderChip === 'M' }"
              @click="selectGenderChip('M')"
            >
              <span class="material-symbols-outlined member-mi" aria-hidden="true">male</span>
              <span>Erkak</span>
            </button>
            <button
              type="button"
              class="member-chip"
              :class="{ 'is-active': genderChip === 'F' }"
              @click="selectGenderChip('F')"
            >
              <span class="material-symbols-outlined member-mi" aria-hidden="true">female</span>
              <span>Ayol</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <DataTable
      v-model:selection="selectedRow"
      v-model:filters="columnFilterState"
      :value="members"
      :loading="loading"
      :lazy="true"
      :paginator="true"
      :rows="rowsPerPage"
      :first="first"
      :totalRecords="totalRecords"
      :rowsPerPageOptions="ROWS_PER_PAGE_OPTIONS"
      dataKey="USER_NO"
      selectionMode="single"
      :metaKeySelection="false"
      :rowHover="true"
      filterDisplay="menu"
      sortMode="single"
      :sortField="sortField"
      :sortOrder="sortOrder"
      removableSort
      resizableColumns
      columnResizeMode="expand"
      responsiveLayout="scroll"
      paginatorTemplate="RowsPerPageDropdown CurrentPageReport PrevPageLink PageLinks NextPageLink"
      currentPageReportTemplate="{first}–{last} / {totalRecords}"
      tableStyle="min-width: 72rem"
      class="member-registry-table"
      @page="onPage"
      @sort="onSort"
      @filter="onFilter"
      @column-resize-end="onColumnResizeEnd"
      @row-click="onRowClick"
    >
      <template #paginatorstart>
        <span class="member-page-size-label">Sahifada</span>
      </template>
      <template #empty>
        <div class="member-empty">Mos yozuv topilmadi</div>
      </template>

      <Column
        v-if="isVisible('USER_NO')"
        field="USER_NO"
        header="ID"
        sortable
        :showFilterMatchModes="true"
        :filterMatchModeOptions="textMatchModeOptions"
        :style="columnStyle('USER_NO', '8.5rem')"
      >
        <template #body="{ data }">
          <button type="button" class="member-cell-link" @click.stop="$emit('row-dblclick', data)">
            <span class="font-semibold">{{ displayValue(data.USER_NO) }}</span>
          </button>
        </template>
        <template #filter="{ filterModel }">
          <InputText v-model="filterModel.value" type="text" class="w-full" placeholder="ID" />
        </template>
      </Column>

      <Column
        v-if="isVisible('PHOTO')"
        field="PHOTO"
        header="Rasm"
        :sortable="false"
        :showFilterMenu="false"
        bodyClass="member-photo-td"
        :style="columnStyle('PHOTO', '112px', '112px')"
      >
        <template #body="{ data }">
          <div class="member-avatar" aria-hidden="true">
            <img
              v-if="photoSrc(data.PHOTO)"
              :src="photoSrc(data.PHOTO)"
              alt=""
              class="member-avatar-img"
            />
            <span v-else class="member-avatar-fallback">{{ initialsFor(data) }}</span>
          </div>
        </template>
      </Column>

      <Column
        v-if="isVisible('USER_NAME')"
        field="USER_NAME"
        header="Ism"
        sortable
        :showFilterMatchModes="true"
        :filterMatchModeOptions="textMatchModeOptions"
        :style="columnStyle('USER_NAME', '16rem')"
      >
        <template #body="{ data }">
          <button type="button" class="member-cell-link" @click.stop="$emit('row-dblclick', data)">
            <span>{{ displayValue(data.USER_NAME) }}</span>
          </button>
        </template>
        <template #filter="{ filterModel }">
          <InputText v-model="filterModel.value" type="text" class="w-full" placeholder="Ism" />
        </template>
      </Column>

      <Column
        v-if="isVisible('USER_POSITION')"
        field="USER_POSITION"
        header="Toifa"
        sortable
        :showFilterMatchModes="false"
        :style="columnStyle('USER_POSITION', '10rem')"
      >
        <template #body="{ data }">
          <span class="member-category-pill" :class="categoryPillClass(data.USER_POSITION)">
            {{ displayPosition(data.USER_POSITION) }}
          </span>
        </template>
        <template #filter="{ filterModel }">
          <MultiSelect
            v-model="filterModel.value"
            :options="categories"
            optionLabel="label"
            optionValue="value"
            placeholder="Toifani tanlang"
            display="chip"
            class="w-full"
            :maxSelectedLabels="2"
          />
        </template>
      </Column>

      <Column
        v-if="isVisible('CARD_NO')"
        field="CARD_NO"
        header="Karta raqami"
        sortable
        :showFilterMatchModes="true"
        :filterMatchModeOptions="textMatchModeOptions"
        :style="columnStyle('CARD_NO', '10rem')"
      >
        <template #body="{ data }">{{ displayValue(data.CARD_NO) }}</template>
        <template #filter="{ filterModel }">
          <InputText v-model="filterModel.value" type="text" class="w-full" placeholder="Karta" />
        </template>
      </Column>

      <Column
        v-if="isVisible('TEL_NO')"
        field="TEL_NO"
        header="Telefon"
        sortable
        :showFilterMatchModes="true"
        :filterMatchModeOptions="textMatchModeOptions"
        :style="columnStyle('TEL_NO', '10rem')"
      >
        <template #body="{ data }">{{ displayValue(data.TEL_NO) }}</template>
        <template #filter="{ filterModel }">
          <InputText v-model="filterModel.value" type="text" class="w-full" placeholder="Telefon" />
        </template>
      </Column>

      <Column
        v-if="isVisible('BIRTHDAY')"
        field="BIRTHDAY"
        header="Tug'ilgan sana"
        sortable
        :showFilterMatchModes="false"
        dataType="date"
        :style="columnStyle('BIRTHDAY', '10rem')"
      >
        <template #body="{ data }">{{ formatDate(data.BIRTHDAY) }}</template>
        <template #filter="{ filterModel }">
          <div class="member-date-filter">
            <label>Dan</label>
            <Calendar
              :modelValue="dateRangePart(filterModel, 0)"
              dateFormat="dd.mm.yy"
              placeholder="Boshlanish"
              showIcon
              showButtonBar
              class="w-full"
              @update:modelValue="(value) => setDateRangePart(filterModel, 0, value)"
            />
            <label>Gacha</label>
            <Calendar
              :modelValue="dateRangePart(filterModel, 1)"
              dateFormat="dd.mm.yy"
              placeholder="Tugash"
              showIcon
              showButtonBar
              class="w-full"
              @update:modelValue="(value) => setDateRangePart(filterModel, 1, value)"
            />
          </div>
        </template>
      </Column>

      <Column
        v-if="isVisible('ADDRS')"
        field="ADDRS"
        header="Manzil"
        :showFilterMatchModes="true"
        :filterMatchModeOptions="textMatchModeOptions"
        :style="columnStyle('ADDRS', '14rem')"
      >
        <template #body="{ data }">{{ displayValue(data.ADDRS) }}</template>
        <template #filter="{ filterModel }">
          <InputText v-model="filterModel.value" type="text" class="w-full" placeholder="Manzil" />
        </template>
      </Column>

      <Column
        v-if="isVisible('EMAIL')"
        field="EMAIL"
        header="Email"
        :showFilterMatchModes="true"
        :filterMatchModeOptions="textMatchModeOptions"
        :style="columnStyle('EMAIL', '12rem')"
      >
        <template #body="{ data }">{{ displayValue(data.EMAIL) }}</template>
        <template #filter="{ filterModel }">
          <InputText v-model="filterModel.value" type="text" class="w-full" placeholder="Email" />
        </template>
      </Column>

      <Column
        v-if="isVisible('PASSPORT_NUMBER')"
        field="PASSPORT_NUMBER"
        header="Pasport"
        :showFilterMatchModes="true"
        :filterMatchModeOptions="textMatchModeOptions"
        :style="columnStyle('PASSPORT_NUMBER', '10rem')"
      >
        <template #body="{ data }">
          {{ displayPassport(data) }}
        </template>
        <template #filter="{ filterModel }">
          <InputText v-model="filterModel.value" type="text" class="w-full" placeholder="Pasport" />
        </template>
      </Column>

      <Column
        v-if="isVisible('INSERT_DATE')"
        field="INSERT_DATE"
        header="Ro'yxatdan o'tgan"
        sortable
        :showFilterMatchModes="false"
        dataType="date"
        :style="columnStyle('INSERT_DATE', '11rem')"
      >
        <template #body="{ data }">{{ formatDate(data.INSERT_DATE) }}</template>
        <template #filter="{ filterModel }">
          <div class="member-date-filter">
            <label>Dan</label>
            <Calendar
              :modelValue="dateRangePart(filterModel, 0)"
              dateFormat="dd.mm.yy"
              placeholder="Boshlanish"
              showIcon
              showButtonBar
              class="w-full"
              @update:modelValue="(value) => setDateRangePart(filterModel, 0, value)"
            />
            <label>Gacha</label>
            <Calendar
              :modelValue="dateRangePart(filterModel, 1)"
              dateFormat="dd.mm.yy"
              placeholder="Tugash"
              showIcon
              showButtonBar
              class="w-full"
              @update:modelValue="(value) => setDateRangePart(filterModel, 1, value)"
            />
          </div>
        </template>
      </Column>

      <Column
        v-if="isVisible('STATUS_NAME')"
        field="STATUS_NAME"
        header="Holat"
        sortable
        :showFilterMatchModes="true"
        :filterMatchModeOptions="textMatchModeOptions"
        :style="columnStyle('STATUS_NAME', '8rem')"
      >
        <template #body="{ data }">{{ displayValue(data.STATUS_NAME) }}</template>
        <template #filter="{ filterModel }">
          <InputText v-model="filterModel.value" type="text" class="w-full" placeholder="Holat" />
        </template>
      </Column>
    </DataTable>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import Button from 'primevue/button'
import Calendar from 'primevue/calendar'
import Checkbox from 'primevue/checkbox'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import InputText from 'primevue/inputtext'
import MultiSelect from 'primevue/multiselect'
import Popover from 'primevue/popover'
import { ROWS_PER_PAGE_OPTIONS } from '@/service/pagination.service'
import authService from '@/service/auth.service'
import { resolveMemberCategoryLabel } from '@/utils/memberCategories'

const EMPTY = '—'
const canManageMembers = computed(() => authService.hasPermission('manage_members'))

const allColumns = [
  { field: 'USER_NO', header: 'ID', always: true },
  { field: 'PHOTO', header: 'Rasm' },
  { field: 'USER_NAME', header: 'Ism' },
  { field: 'USER_POSITION', header: 'Toifa' },
  { field: 'CARD_NO', header: 'Karta raqami' },
  { field: 'TEL_NO', header: 'Telefon' },
  { field: 'BIRTHDAY', header: "Tug'ilgan sana" },
  { field: 'ADDRS', header: 'Manzil' },
  { field: 'EMAIL', header: 'Email', hiddenByDefault: true },
  { field: 'PASSPORT_NUMBER', header: 'Pasport', hiddenByDefault: true },
  { field: 'INSERT_DATE', header: "Ro'yxatdan o'tgan" },
  { field: 'STATUS_NAME', header: 'Holat', hiddenByDefault: true },
]

const defaultVisibleFields = allColumns
  .filter((column) => column.always || !column.hiddenByDefault)
  .map((column) => column.field)

const props = defineProps({
  title: {
    type: String,
    default: "A'zo bo'lganlar"
  },
  addLabel: {
    type: String,
    default: "Yangi a'zo qo'shish"
  },
  showAddButton: {
    type: Boolean,
    default: true
  },
  exportFileName: {
    type: String,
    default: 'azo-bolganlar'
  },
  storageKey: {
    type: String,
    default: 'azo-bolganlar'
  },
  members: {
    type: Array,
    required: true
  },
  loading: {
    type: Boolean,
    default: false
  },
  exporting: {
    type: Boolean,
    default: false
  },
  totalRecords: {
    type: Number,
    default: 0
  },
  currentPage: {
    type: Number,
    default: 1
  },
  rowsPerPage: {
    type: Number,
    default: 30
  },
  searchQuery: {
    type: String,
    default: ''
  },
  sortField: {
    type: String,
    default: 'INSERT_DATE'
  },
  sortOrder: {
    type: Number,
    default: -1
  },
  searchPlaceholder: {
    type: String,
    default: 'ID, ism, karta raqami, telefon, manzil yoki toifa bo\'yicha qidirish'
  },
  categories: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits([
  'add-member',
  'update:current-page',
  'update:rows-per-page',
  'update:searchQuery',
  'update:sortField',
  'update:sortOrder',
  'apply-search',
  'refresh',
  'export-excel',
  'row-dblclick'
])

const columnsPopover = ref()
const selectedRow = ref(null)
const visibleFields = ref([...defaultVisibleFields])
const columnWidths = ref({})
const genderChip = ref(null)
let searchDebounce = null

function selectGenderChip(value) {
  genderChip.value = value
  if (value == null) {
    columnFilterState.value.SEX = { value: null, matchMode: 'in' }
  } else if (value === 'M') {
    columnFilterState.value.SEX = { value: ['M', '0001', 'ERKAK', 'Erkak'], matchMode: 'in' }
  } else {
    columnFilterState.value.SEX = { value: ['F', '0002', 'AYOL', 'Ayol'], matchMode: 'in' }
  }
  emit('apply-search')
}

function initialsFor(data) {
  const name = String(data?.USER_NAME || '').trim()
  if (!name) return '?'
  const parts = name.split(/\s+/).filter(Boolean)
  const a = parts[0]?.[0] || ''
  const b = parts[1]?.[0] || parts[0]?.[1] || ''
  return `${a}${b}`.toUpperCase()
}

function categoryPillClass(value) {
  const label = String(resolveMemberCategoryLabel(value, props.categories) || '').toLowerCase()
  if (label.includes('talaba')) return 'tone-student'
  if (label.includes('abitur')) return 'tone-applicant'
  if (label.includes('ilmiy') || label.includes('xodim')) return 'tone-staff'
  return 'tone-default'
}

const textMatchModeOptions = [
  { label: "O'z ichiga oladi", value: 'contains' },
  { label: 'Boshlanadi', value: 'startsWith' },
  { label: 'Tugaydi', value: 'endsWith' },
  { label: 'Teng', value: 'equals' },
  { label: 'Teng emas', value: 'notEquals' },
  { label: "O'z ichiga olmaydi", value: 'notContains' },
]

const columnFilterState = ref({
  USER_NO: { value: null, matchMode: 'contains' },
  USER_NAME: { value: null, matchMode: 'contains' },
  USER_POSITION: { value: null, matchMode: 'in' },
  SEX: { value: null, matchMode: 'in' },
  CARD_NO: { value: null, matchMode: 'contains' },
  TEL_NO: { value: null, matchMode: 'contains' },
  BIRTHDAY: { value: null, matchMode: 'between' },
  ADDRS: { value: null, matchMode: 'contains' },
  EMAIL: { value: null, matchMode: 'contains' },
  PASSPORT_NUMBER: { value: null, matchMode: 'contains' },
  INSERT_DATE: { value: null, matchMode: 'between' },
  STATUS_NAME: { value: null, matchMode: 'contains' },
})

function toLocalYmd(value) {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function dateRangePart(filterModel, index) {
  const value = filterModel?.value
  if (!Array.isArray(value)) return null
  return value[index] || null
}

function setDateRangePart(filterModel, index, value) {
  const next = Array.isArray(filterModel.value) ? [...filterModel.value] : [null, null]
  next[index] = value
  filterModel.value = next
}

const activeFilters = computed(() => {
  const filters = []
  for (const [field, meta] of Object.entries(columnFilterState.value)) {
    if (!meta) continue
    if (meta.matchMode === 'between') {
      const range = Array.isArray(meta.value) ? meta.value : []
      const from = toLocalYmd(range[0])
      const to = toLocalYmd(range[1])
      if (!from && !to) continue
      filters.push({ field, matchMode: 'between', from, to })
      continue
    }
    if (meta.matchMode === 'in') {
      const value = Array.isArray(meta.value) ? meta.value.filter(Boolean) : []
      if (!value.length) continue
      filters.push({ field, matchMode: 'in', value })
      continue
    }
    const value = meta.value == null ? '' : String(meta.value).trim()
    if (!value) continue
    filters.push({ field, matchMode: meta.matchMode || 'contains', value })
  }
  return filters
})

function onFilter() {
  emit('apply-search')
}

const first = computed(() => Math.max(0, (props.currentPage - 1) * props.rowsPerPage))

const formattedTotal = computed(() => Number(props.totalRecords || 0).toLocaleString('en-US'))

const hasActiveQuery = computed(() => Boolean(props.searchQuery?.trim()))

function isVisible(field) {
  return visibleFields.value.includes(field)
}

const includePhoto = computed(() => visibleFields.value.includes('PHOTO'))

function photoSrc(photo) {
  const raw = String(photo || '').trim()
  if (!raw) return ''
  if (raw.startsWith('data:') || raw.startsWith('blob:') || raw.startsWith('http')) return raw
  return `data:image/jpeg;base64,${raw}`
}

function displayValue(value) {
  if (value == null || String(value).trim() === '') return EMPTY
  return value
}

function displayPosition(value) {
  const label = resolveMemberCategoryLabel(value, props.categories)
  return displayValue(label)
}

function displayPassport(data) {
  const series = String(data?.PASSPORT_SERIES || '').trim()
  const number = String(data?.PASSPORT_NUMBER || '').trim()
  const combined = `${series} ${number}`.trim()
  return combined || EMPTY
}

function toggleColumns(event) {
  columnsPopover.value.toggle(event)
}

function persistVisibleFields() {
  if (!visibleFields.value.includes('USER_NO')) {
    visibleFields.value = ['USER_NO', ...visibleFields.value]
  }
  try {
    localStorage.setItem(`vakolat.memberList.columns.${props.storageKey}`, JSON.stringify(visibleFields.value))
  } catch {
    // ignore storage errors
  }
}

let columnsHydrated = false

watch(includePhoto, (enabled, wasEnabled) => {
  if (!columnsHydrated) return
  if (enabled === wasEnabled) return
  emit('refresh')
})

function columnStyle(field, defaultWidth, minWidth = '4.75rem') {
  const saved = columnWidths.value[field]
  return {
    width: saved || defaultWidth,
    minWidth
  }
}

function persistColumnWidths() {
  try {
    localStorage.setItem(
      `vakolat.memberList.colWidths.${props.storageKey}`,
      JSON.stringify(columnWidths.value)
    )
  } catch {
    // ignore storage errors
  }
}

function loadColumnWidths() {
  try {
    const raw = localStorage.getItem(`vakolat.memberList.colWidths.${props.storageKey}`)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') columnWidths.value = parsed
  } catch {
    // ignore storage errors
  }
}

function onColumnResizeEnd(event) {
  const th = event?.element
  if (!th) return
  const field = visibleFields.value[th.cellIndex]
  if (!field) return
  const width = `${Math.max(72, th.offsetWidth)}px`
  columnWidths.value = { ...columnWidths.value, [field]: width }
  persistColumnWidths()
}

function loadVisibleFields() {
  try {
    const raw = localStorage.getItem(`vakolat.memberList.columns.${props.storageKey}`)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return
    const allowed = new Set(allColumns.map((column) => column.field))
    const next = parsed.filter((field) => allowed.has(field))
    if (!next.includes('USER_NO')) next.unshift('USER_NO')
    if (next.length) visibleFields.value = next
  } catch {
    // ignore storage errors
  }
}

function onSearchInput(value) {
  emit('update:searchQuery', value)
  if (searchDebounce) clearTimeout(searchDebounce)
  searchDebounce = setTimeout(() => {
    emit('apply-search')
  }, 300)
}

function applySearchNow() {
  if (searchDebounce) clearTimeout(searchDebounce)
  emit('apply-search')
}

function clearSearch() {
  if (searchDebounce) clearTimeout(searchDebounce)
  emit('update:searchQuery', '')
  emit('apply-search')
}

function onSort(event) {
  emit('update:sortField', event.sortField || 'INSERT_DATE')
  emit('update:sortOrder', event.sortOrder || -1)
  emit('apply-search')
}

function onPage(event) {
  emit('update:current-page', event.page + 1)
  emit('update:rows-per-page', event.rows)
}

function onRowClick(event) {
  const target = event.originalEvent?.target
  if (target?.closest?.('button, a, input, .p-checkbox')) {
    return
  }
  emit('row-dblclick', event.data)
}

function formatDate(dateString) {
  if (!dateString) return EMPTY
  try {
    const raw = String(dateString).trim()
    let date
    let withTime = false
    if (raw.includes('/')) {
      const parts = raw.split('/')
      if (parts.length === 3) {
        date = new Date(parts[2], parts[1] - 1, parts[0])
      }
    } else if (raw.includes('-')) {
      date = new Date(raw)
      withTime = raw.includes('T') || raw.includes(':')
    } else if (/^\d{14}$/.test(raw)) {
      date = new Date(
        Number(raw.slice(0, 4)),
        Number(raw.slice(4, 6)) - 1,
        Number(raw.slice(6, 8)),
        Number(raw.slice(8, 10)),
        Number(raw.slice(10, 12)),
        Number(raw.slice(12, 14)),
      )
      withTime = true
    } else if (/^\d{8}$/.test(raw)) {
      date = new Date(Number(raw.slice(0, 4)), Number(raw.slice(4, 6)) - 1, Number(raw.slice(6, 8)))
    } else {
      date = new Date(raw)
    }

    if (isNaN(date.getTime())) {
      return raw
    }

    if (withTime) {
      return date.toLocaleString('uz-UZ', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    }
    return date.toLocaleDateString('uz-UZ')
  } catch {
    return dateString
  }
}

function csvValue(value) {
  const text = value == null ? '' : String(value)
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

function cellExportValue(row, field) {
  if (field === 'PHOTO') return row.PHOTO ? 'ha' : ''
  if (field === 'BIRTHDAY' || field === 'INSERT_DATE') return formatDate(row[field]) === EMPTY ? '' : formatDate(row[field])
  if (field === 'USER_POSITION') {
    return resolveMemberCategoryLabel(row.USER_POSITION, props.categories)
  }
  if (field === 'PASSPORT_NUMBER') {
    const value = displayPassport(row)
    return value === EMPTY ? '' : value
  }
  const value = row[field]
  return value == null ? '' : String(value)
}

function downloadCsv(rows = [], total = rows.length) {
  const columns = allColumns.filter((column) => visibleFields.value.includes(column.field))
  const header = columns.map((column) => csvValue(column.header)).join(',')
  const lines = rows.map((row) => columns.map((column) => csvValue(cellExportValue(row, column.field))).join(','))
  const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const stamp = new Date().toISOString().slice(0, 10)
  link.href = url
  link.download = `${props.exportFileName}-${stamp}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  return { exported: rows.length, total }
}

onMounted(() => {
  loadVisibleFields()
  loadColumnWidths()
  columnsHydrated = true
})

defineExpose({ downloadCsv, includePhoto, activeFilters })
</script>

<style scoped>
.member-registry {
  position: relative;
  overflow: hidden;
  border-radius: var(--cabinet-radius-xl, 24px);
  background: var(--cabinet-surface, #fff);
  box-shadow: 0 4px 6px -1px rgba(11, 28, 48, 0.05), 0 2px 4px -2px rgba(11, 28, 48, 0.05);
  font-family: 'Commissioner', 'Lato', sans-serif;
  color: var(--cabinet-ink, #0b1c30);
}

.member-registry-toolbar {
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

.member-registry-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
}

.member-registry-title {
  margin: 0;
  font-family: 'Red Hat Display', 'Commissioner', sans-serif;
  font-size: 20px;
  line-height: 26px;
  font-weight: 600;
  color: var(--cabinet-ink, #0b1c30);
}

.member-registry-subtitle {
  margin: 0.15rem 0 0;
  color: var(--cabinet-muted, #3f4945);
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
}

.member-registry-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  justify-content: flex-end;
}

.member-mi {
  font-size: 18px;
  line-height: 1;
  font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 20;
}

.member-registry-actions :deep(.member-action-btn.p-button) {
  min-height: 40px;
  padding: 8px 14px;
  gap: 8px;
  border-radius: var(--cabinet-radius-md, 12px);
  font-weight: 500;
  font-size: 13px;
  letter-spacing: 0.01em;
  box-shadow: none;
  border-color: transparent;
  color: var(--cabinet-ink, #0b1c30);
  background: var(--cabinet-bg-low, #eff4ff);
}

.member-registry-actions :deep(.member-action-btn.p-button:hover) {
  background: color-mix(in srgb, var(--cabinet-bg-low, #eff4ff) 70%, #d3e4fe);
  border-color: transparent;
  color: var(--cabinet-ink, #0b1c30);
}

.member-registry-actions :deep(.member-action-btn-primary.p-button) {
  background: var(--cabinet-primary, #005444);
  border-color: var(--cabinet-primary, #005444);
  color: var(--cabinet-on-primary, #fff);
}

.member-registry-actions :deep(.member-action-btn-primary.p-button:hover) {
  background: #0f6e5b;
  border-color: #0f6e5b;
  color: #fff;
}

.member-search-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}

.member-search {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  flex: 1 1 20rem;
  min-width: 16rem;
  margin: 0;
}

.member-search-label {
  font-weight: 500;
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--cabinet-muted, #3f4945);
}

.member-search-shell {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  min-height: 42px;
  padding: 0 0.9rem;
  border: 0;
  border-radius: var(--cabinet-radius-md, 12px);
  background: var(--cabinet-bg-low, #eff4ff);
  transition: background-color 0.12s ease, box-shadow 0.12s ease;
}

.member-search-shell:focus-within {
  background: var(--cabinet-surface, #fff);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--cabinet-primary, #005444) 25%, transparent);
}

.member-search-icon {
  flex: 0 0 auto;
  color: var(--cabinet-muted, #3f4945);
  font-size: 20px;
}

.member-search-input {
  flex: 1 1 auto;
  min-width: 0;
  width: 100%;
  border: 0 !important;
  box-shadow: none !important;
  background: transparent !important;
  padding: 0.55rem 0 !important;
  font-size: 14px;
  color: var(--cabinet-ink, #0b1c30);
}

.member-search-clear {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.7rem;
  height: 1.7rem;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--cabinet-muted, #3f4945) 12%, transparent);
  color: var(--cabinet-muted, #3f4945);
  cursor: pointer;
}

.member-search-clear:hover {
  color: var(--cabinet-ink, #0b1c30);
  background: color-mix(in srgb, var(--cabinet-muted, #3f4945) 22%, transparent);
}

.member-filter-groups {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.member-category-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.member-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 42px;
  padding: 0.5rem 0.9rem;
  border-radius: var(--cabinet-radius-md, 12px);
  border: 0;
  background: var(--cabinet-bg-low, #eff4ff);
  color: var(--cabinet-muted, #3f4945);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
}

.member-chip:hover {
  background: color-mix(in srgb, var(--cabinet-bg-low, #eff4ff) 70%, #d3e4fe);
  color: var(--cabinet-ink, #0b1c30);
}

.member-chip.is-active {
  background: var(--cabinet-mint, #c9eade);
  color: var(--cabinet-primary, #005444);
}

.member-cell-link {
  display: inline-flex;
  align-items: center;
  border: 0;
  background: transparent;
  color: inherit;
  padding: 0;
  cursor: pointer;
  text-align: center;
  max-width: 100%;
}

.member-cell-link span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.member-cell-link:hover span {
  text-decoration: underline;
}

.member-empty {
  text-align: center;
  padding: 1.5rem 0;
  color: var(--text-color-secondary);
}

.member-page-size-label {
  font-size: 0.875rem;
  color: var(--text-color-secondary);
  margin-right: 0.35rem;
}

.member-columns-panel {
  min-width: 14rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding: 0.15rem 0.1rem;
}

.member-columns-panel-title {
  font-weight: 600;
  font-size: 0.9rem;
  margin-bottom: 0.15rem;
}

.member-columns-item {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.member-columns-item label {
  cursor: pointer;
}

:deep(.member-registry-table) {
  border: 0;
}

:deep(.member-registry-table .p-datatable-table) {
  table-layout: fixed;
  border-collapse: collapse;
}

:deep(.member-registry-table .p-datatable-thead > tr > th) {
  white-space: nowrap;
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  letter-spacing: 0.02em;
  padding: 0.75rem 1rem;
  position: relative;
  user-select: none;
  overflow: hidden;
  text-align: center;
  color: var(--cabinet-muted, #3f4945);
  background: color-mix(in srgb, var(--cabinet-bg-low, #eff4ff) 80%, #fff);
  border: 0;
}

:deep(.member-registry-table .p-datatable-thead > tr > th[aria-sort="ascending"]),
:deep(.member-registry-table .p-datatable-thead > tr > th[aria-sort="descending"]) {
  background: var(--cabinet-mint, #c9eade);
  color: var(--cabinet-primary, #005444);
}

:deep(.member-registry-table [data-pc-section="headercontent"]),
:deep(.member-registry-table .p-datatable-column-header-content) {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  width: 100%;
  min-width: 0;
}

:deep(.member-registry-table [data-pc-section="title"]),
:deep(.member-registry-table .p-datatable-column-title) {
  overflow: hidden;
  text-overflow: ellipsis;
}

:deep(.member-registry-table [data-pc-section="sort"]),
:deep(.member-registry-table [data-pc-section="sorticon"]),
:deep(.member-registry-table .p-datatable-sort-icon) {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  width: 0.95rem;
  height: 0.95rem;
  flex: 0 0 auto;
  margin: 0;
  color: var(--text-color-secondary);
  opacity: 0;
  background: none;
  overflow: visible;
  transition: opacity 0.12s ease, color 0.12s ease;
}

:deep(.member-registry-table [data-pc-section="sort"] svg),
:deep(.member-registry-table [data-pc-section="sorticon"] svg),
:deep(.member-registry-table .p-datatable-sort-icon svg),
:deep(.member-registry-table .p-datatable-sort-icon i) {
  width: 0.85rem !important;
  height: 0.85rem !important;
  opacity: 1;
}

:deep(.member-registry-table .p-datatable-thead > tr > th:hover [data-pc-section="sort"]),
:deep(.member-registry-table .p-datatable-thead > tr > th:hover [data-pc-section="sorticon"]),
:deep(.member-registry-table .p-datatable-thead > tr > th:hover .p-datatable-sort-icon) {
  opacity: 0.7;
}

:deep(.member-registry-table th[aria-sort="ascending"] [data-pc-section="sort"]),
:deep(.member-registry-table th[aria-sort="descending"] [data-pc-section="sort"]),
:deep(.member-registry-table th[aria-sort="ascending"] [data-pc-section="sorticon"]),
:deep(.member-registry-table th[aria-sort="descending"] [data-pc-section="sorticon"]),
:deep(.member-registry-table th[aria-sort="ascending"] .p-datatable-sort-icon),
:deep(.member-registry-table th[aria-sort="descending"] .p-datatable-sort-icon) {
  opacity: 1;
  color: var(--p-primary-color, var(--primary-color));
}

:deep(.member-registry-table [data-pc-section="filtermenubutton"]),
:deep(.member-registry-table [data-pc-section="filterbutton"]),
:deep(.member-registry-table .p-datatable-column-filter-button) {
  position: relative;
  z-index: 3;
  margin-left: 0;
  margin-right: 0;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 8px;
  color: var(--cabinet-muted, #3f4945);
  opacity: 1;
  pointer-events: auto;
  transition: opacity 0.12s ease, background-color 0.12s ease, color 0.12s ease;
}

:deep(.member-registry-table .p-datatable-thead > tr > th:hover [data-pc-section="filtermenubutton"]),
:deep(.member-registry-table .p-datatable-thead > tr > th:hover [data-pc-section="filterbutton"]),
:deep(.member-registry-table .p-datatable-thead > tr > th:hover .p-datatable-column-filter-button),
:deep(.member-registry-table [data-pc-section="filtermenubutton"]:hover),
:deep(.member-registry-table [data-pc-section="filterbutton"]:hover),
:deep(.member-registry-table .p-datatable-column-filter-button:hover) {
  opacity: 1;
}

:deep(.member-registry-table [data-pc-section="filtermenubutton"].p-highlight),
:deep(.member-registry-table [data-pc-section="filterbutton"].p-highlight),
:deep(.member-registry-table .p-datatable-column-filter-button.p-highlight),
:deep(.member-registry-table [data-pc-section="filtermenubutton"][aria-expanded="true"]),
:deep(.member-registry-table [data-pc-section="filterbutton"][aria-expanded="true"]) {
  opacity: 1;
  color: var(--p-primary-color, var(--primary-color));
  background: color-mix(in srgb, var(--p-primary-color, var(--primary-color)) 14%, transparent);
}

:deep(.member-registry-table .p-datatable-column-resizer),
:deep(.member-registry-table [data-pc-section="columnresizer"]) {
  width: 14px;
  right: 0;
  cursor: col-resize;
  z-index: 2;
}

:deep(.member-registry-table .p-datatable-column-resizer)::after,
:deep(.member-registry-table [data-pc-section="columnresizer"])::after {
  content: "";
  position: absolute;
  top: 22%;
  bottom: 22%;
  left: 50%;
  width: 2px;
  border-radius: 999px;
  background: transparent;
  transform: translateX(-50%);
  transition: background-color 0.12s ease, top 0.12s ease, bottom 0.12s ease, width 0.12s ease;
}

:deep(.member-registry-table .p-datatable-thead > tr > th:hover .p-datatable-column-resizer)::after,
:deep(.member-registry-table .p-datatable-thead > tr > th:hover [data-pc-section="columnresizer"])::after {
  background: color-mix(in srgb, var(--text-color-secondary) 38%, transparent);
}

:deep(.member-registry-table .p-datatable-column-resizer:hover)::after,
:deep(.member-registry-table [data-pc-section="columnresizer"]:hover)::after,
:deep(.member-registry-table .p-datatable-column-resizer:active)::after,
:deep(.member-registry-table [data-pc-section="columnresizer"]:active)::after {
  top: 10%;
  bottom: 10%;
  width: 3px;
  background: var(--p-primary-color, var(--primary-color));
}

:deep(.p-datatable-resize-helper),
:deep(.p-column-resizer-helper) {
  width: 2px;
  background: var(--p-primary-color, var(--primary-color));
}

:deep(.member-registry-table .p-datatable-tbody > tr) {
  cursor: pointer;
  transition: background-color 0.12s ease;
}

:deep(.member-registry-table .p-datatable-tbody > tr:nth-child(even)) {
  background: color-mix(in srgb, var(--cabinet-bg-low, #eff4ff) 45%, transparent);
}

:deep(.member-registry-table .p-datatable-tbody > tr:hover) {
  background: color-mix(in srgb, var(--cabinet-mint, #c9eade) 25%, transparent) !important;
}

:deep(.member-registry-table .p-datatable-tbody > tr > td) {
  padding: 0.75rem 1rem;
  font-size: 14px;
  line-height: 20px;
  vertical-align: middle;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border: 0;
  color: var(--cabinet-ink, #0b1c30);
}

:deep(.member-photo-td) {
  overflow: visible !important;
  text-align: center;
  text-overflow: clip !important;
  white-space: normal !important;
}

.member-avatar {
  width: 80px;
  height: 80px;
  border-radius: 999px;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--cabinet-mint, #c9eade);
  border: 1px solid var(--cabinet-line, #bec9c4);
  flex-shrink: 0;
  color: var(--cabinet-primary, #005444);
  font-size: 24px;
  font-weight: 500;
}

.member-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  display: block;
}

.member-avatar-fallback {
  line-height: 1;
}

.member-category-pill {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  padding: 0.15rem 0.65rem;
  border-radius: 999px;
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
}

.member-category-pill.tone-student {
  background: var(--cabinet-mint, #c9eade);
  color: var(--cabinet-primary, #005444);
}

.member-category-pill.tone-applicant {
  background: #dce9ff;
  color: var(--cabinet-ink, #0b1c30);
}

.member-category-pill.tone-staff {
  background: color-mix(in srgb, var(--metric-amber, #b45309) 18%, transparent);
  color: var(--metric-amber, #b45309);
}

.member-category-pill.tone-default {
  background: var(--cabinet-hover, #eff4ff);
  color: var(--cabinet-ink, #0b1c30);
}

:global(.app-dark) .member-category-pill.tone-student {
  background: color-mix(in srgb, var(--cabinet-primary, #84d6bf) 22%, transparent);
  color: var(--cabinet-primary, #84d6bf);
}

:global(.app-dark) .member-category-pill.tone-applicant {
  background: color-mix(in srgb, #93c5fd 22%, transparent);
  color: #bfdbfe;
}

:global(.app-dark) .member-category-pill.tone-staff {
  background: color-mix(in srgb, #f59e0b 24%, transparent);
  color: #fbbf24;
}

:global(.app-dark) .member-category-pill.tone-default {
  background: var(--cabinet-hover, #1b2b3f);
  color: var(--cabinet-ink, #d3e4fe);
}

:deep(.member-registry-table .p-datatable-paginator-bottom) {
  border: 0;
  padding: 16px 24px;
  background: color-mix(in srgb, var(--cabinet-bg-low, #eff4ff) 60%, transparent);
}

:deep(.member-registry-table .p-paginator) {
  background: transparent;
}

:deep(.member-registry-table .p-paginator-page),
:deep(.member-registry-table .p-paginator-prev),
:deep(.member-registry-table .p-paginator-next),
:deep(.member-registry-table .p-paginator-first),
:deep(.member-registry-table .p-paginator-last) {
  min-width: 36px;
  height: 36px;
  border: 0;
  border-radius: var(--cabinet-radius-md, 12px);
  background: var(--cabinet-surface, #fff);
  color: var(--cabinet-ink, #0b1c30);
}

:deep(.member-registry-table .p-paginator-page.p-paginator-page-selected) {
  background: var(--cabinet-primary, #005444);
  color: var(--cabinet-on-primary, #fff);
}

.member-date-filter {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 14rem;
}

.member-date-filter label {
  font-size: 0.75rem;
  color: var(--text-color-secondary);
}
</style>
