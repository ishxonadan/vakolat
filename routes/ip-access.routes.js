module.exports = (diss) => {
  const express = require("express")
  const router = express.Router()
  const mongoose = require("mongoose")
  const ExcelJS = require("exceljs")
  const { verifyToken, checkPermissions } = require("../src/middleware/auth.middleware")

  const ipSchema = new mongoose.Schema(
    {
      startIP: { type: String, required: true },
      endIP: { type: String, required: true },
      description: { type: String, required: true },
      active: { type: String, default: "true" },
    },
    {
      collection: "ip",
      timestamps: true,
    },
  )

  const readmarkSchema = new mongoose.Schema(
    {
      id: String,
      ip: String,
      page: Number,
      isDownload: Boolean,
      preview: Boolean,
      timestamp: Date,
      category_id: Number,
      user: mongoose.Schema.Types.Mixed,
    },
    { collection: "readmarks" },
  )

  const searchHistorySchema = new mongoose.Schema(
    {
      query: String,
      count: Number,
      timestamp: Date,
    },
    { collection: "searchHistory" },
  )

  const razdelSchema = new mongoose.Schema(
    {
      name: String,
      razdel_id: Number,
    },
    { collection: "razdel" },
  )

  const IP = diss.models.IP || diss.model("IP", ipSchema)
  const Readmark = diss.models.ReadmarkIpStats || diss.model("ReadmarkIpStats", readmarkSchema)
  const SearchHistory =
    diss.models.SearchHistoryIpStats || diss.model("SearchHistoryIpStats", searchHistorySchema)
  const Razdel = diss.models.RazdelIpStats || diss.model("RazdelIpStats", razdelSchema)

  const ensureIndex = async (collection, keys, name) => {
    try {
      await collection.createIndex(keys, { name })
    } catch (error) {
      const alreadyExists =
        error.code === 85 || error.code === 86 || /already exists/i.test(error.message || "")
      if (!alreadyExists) {
        console.error(`IP-access index ${name} failed:`, error.message)
      }
    }
  }

  const ensureReadmarkIndexes = () => {
    try {
      const collection = Readmark.collection
      Promise.all([
        ensureIndex(collection, { timestamp: 1, ip: 1 }, "readmarks_timestamp_ip"),
        ensureIndex(collection, { ip: 1, timestamp: 1 }, "readmarks_ip_timestamp"),
      ]).then(() => console.log("IP-access readmark indexes ready"))
    } catch (error) {
      console.error("IP-access index setup skipped:", error.message)
    }
  }

  if (diss.readyState === 1) {
    ensureReadmarkIndexes()
  } else {
    diss.once("connected", ensureReadmarkIndexes)
  }

  const ipv4ToInt = (ip) => {
    if (!ip || typeof ip !== "string") return null
    const parts = ip.trim().split(".")
    if (parts.length !== 4) return null
    let value = 0
    for (const part of parts) {
      if (!/^\d+$/.test(part)) return null
      const n = Number(part)
      if (n < 0 || n > 255) return null
      value = (value << 8) + n
    }
    return value >>> 0
  }

  const startOfDay = (value) => {
    const date = new Date(value)
    date.setHours(0, 0, 0, 0)
    return date
  }

  const endOfDay = (value) => {
    const date = new Date(value)
    date.setHours(23, 59, 59, 999)
    return date
  }

  const isValidDate = (value) => value instanceof Date && !Number.isNaN(value.getTime())

  const pad2 = (value) => String(value).padStart(2, "0")

  const formatYmd = (value) => {
    const date = new Date(value)
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
  }

  const resolveStatisticsDateRange = ({ from, to }) => {
    const now = new Date()
    const yearStart = new Date(now.getFullYear(), 0, 1)

    const parsedFrom = from ? new Date(from) : null
    const parsedTo = to ? new Date(to) : null

    if (from && !isValidDate(parsedFrom)) {
      const error = new Error("INVALID_FROM_DATE")
      error.status = 400
      throw error
    }
    if (to && !isValidDate(parsedTo)) {
      const error = new Error("INVALID_TO_DATE")
      error.status = 400
      throw error
    }

    const rangeStart = parsedFrom ? startOfDay(parsedFrom) : yearStart
    const rangeEnd = parsedTo ? endOfDay(parsedTo) : now
    if (rangeStart > rangeEnd) {
      const error = new Error("INVALID_DATE_RANGE")
      error.status = 400
      throw error
    }

    return { rangeStart, rangeEnd }
  }

  const emptyMetrics = () => ({
    sessions: 0,
    totalRequests: 0,
    abstractRequests: 0,
    fullTextViews: 0,
    downloads: 0,
    uniqueDocuments: 0,
  })

  const metricsFromGroup = (group) => {
    const days = new Set((group.days || []).filter(Boolean))
    const docs = new Set(
      (group.docs || []).filter((docId) => docId != null && docId !== "").map(String),
    )
    return {
      sessions: days.size,
      totalRequests: group.totalRequests || 0,
      abstractRequests: group.abstractRequests || 0,
      fullTextViews: group.fullTextViews || 0,
      downloads: group.downloads || 0,
      uniqueDocuments: docs.size,
      days,
      docs,
    }
  }

  const findCustomerForIp = (customers, ipInt) => {
    if (ipInt == null) return null
    for (const customer of customers) {
      if (ipInt >= customer.startInt && ipInt <= customer.endInt) return customer
    }
    return null
  }

  const formatIpRange = (startIP, endIP) =>
    startIP === endIP ? startIP : `${startIP} – ${endIP}`

  const sanitizeSheetName = (name, used) => {
    const cleaned = String(name || "Mijoz")
      .replace(/[\\/*?:\[\]]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 28)
    let candidate = cleaned || "Mijoz"
    let i = 2
    while (used.has(candidate.toLowerCase())) {
      const suffix = ` ${i}`
      candidate = `${(cleaned || "Mijoz").slice(0, 28 - suffix.length)}${suffix}`
      i += 1
    }
    used.add(candidate.toLowerCase())
    return candidate
  }

  const slugifyForFilename = (value) =>
    String(value || "mijoz")
      .replace(/[^\p{L}\p{N}]+/gu, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40) || "mijoz"

  const normalizeIpIds = ({ ipId = null, ipIds = null } = {}) => {
    const raw = []
    if (ipId) raw.push(ipId)
    if (Array.isArray(ipIds)) {
      raw.push(...ipIds)
    } else if (typeof ipIds === "string" && ipIds.trim()) {
      raw.push(...ipIds.split(/[,\s]+/))
    }
    const unique = [...new Set(raw.map((value) => String(value || "").trim()).filter(Boolean))]
    for (const id of unique) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        const error = new Error("INVALID_IP_ID")
        error.status = 400
        throw error
      }
    }
    return unique
  }

  const computeIpAccessStatistics = async ({
    from,
    to,
    includeInactive = false,
    ipId = null,
    ipIds = null,
  }) => {
    const { rangeStart, rangeEnd } = resolveStatisticsDateRange({ from, to })
    const selectedIds = normalizeIpIds({ ipId, ipIds })

    const ipFilter = {}
    // Explicit selection always includes those records; otherwise default to active only.
    if (!selectedIds.length && !includeInactive) {
      ipFilter.active = "true"
    }
    if (selectedIds.length === 1) {
      ipFilter._id = selectedIds[0]
    } else if (selectedIds.length > 1) {
      ipFilter._id = { $in: selectedIds }
    }

    const ipDocs = await IP.find(ipFilter).sort({ description: 1 }).lean()
    if (selectedIds.length && ipDocs.length === 0) {
      const error = new Error("IP_NOT_FOUND")
      error.status = 404
      throw error
    }

    const customers = ipDocs
      .map((doc) => {
        const startInt = ipv4ToInt(doc.startIP)
        const endInt = ipv4ToInt(doc.endIP)
        if (startInt == null || endInt == null) return null
        const low = Math.min(startInt, endInt)
        const high = Math.max(startInt, endInt)
        return {
          _id: String(doc._id),
          startIP: doc.startIP,
          endIP: doc.endIP,
          description: doc.description || "",
          active: doc.active,
          startInt: low,
          endInt: high,
          addresses: [],
          directionMap: new Map(),
          days: new Set(),
          docs: new Set(),
          ...emptyMetrics(),
        }
      })
      .filter(Boolean)

    const activityFilter = {
      timestamp: { $gte: rangeStart, $lte: rangeEnd },
      ip: { $type: "string", $ne: "" },
    }

    const [ipGroups, categoryGroups, searchQueries, razdels] = await Promise.all([
      Readmark.aggregate(
        [
          { $match: activityFilter },
          {
            $group: {
              _id: "$ip",
              totalRequests: { $sum: 1 },
              abstractRequests: {
                $sum: { $cond: [{ $eq: ["$preview", true] }, 1, 0] },
              },
              fullTextViews: {
                $sum: {
                  $cond: [
                    {
                      $and: [{ $ne: ["$isDownload", true] }, { $ne: ["$preview", true] }],
                    },
                    1,
                    0,
                  ],
                },
              },
              downloads: {
                $sum: { $cond: [{ $eq: ["$isDownload", true] }, 1, 0] },
              },
              days: {
                $addToSet: {
                  $dateToString: { format: "%Y-%m-%d", date: "$timestamp" },
                },
              },
              docs: { $addToSet: "$id" },
            },
          },
        ],
        { allowDiskUse: true },
      ),
      Readmark.aggregate(
        [
          { $match: activityFilter },
          {
            $group: {
              _id: { ip: "$ip", category_id: "$category_id" },
              totalRequests: { $sum: 1 },
              abstractRequests: {
                $sum: { $cond: [{ $eq: ["$preview", true] }, 1, 0] },
              },
              fullTextViews: {
                $sum: {
                  $cond: [
                    {
                      $and: [{ $ne: ["$isDownload", true] }, { $ne: ["$preview", true] }],
                    },
                    1,
                    0,
                  ],
                },
              },
              downloads: {
                $sum: { $cond: [{ $eq: ["$isDownload", true] }, 1, 0] },
              },
            },
          },
        ],
        { allowDiskUse: true },
      ),
      SearchHistory.countDocuments({
        timestamp: { $gte: rangeStart, $lte: rangeEnd },
      }),
      Razdel.find({}).lean(),
    ])

    for (const group of ipGroups) {
      const ipAddress = group._id
      const ipInt = ipv4ToInt(ipAddress)
      const customer = findCustomerForIp(customers, ipInt)
      if (!customer) continue

      const metrics = metricsFromGroup(group)
      customer.addresses.push({
        ip: ipAddress,
        sessions: metrics.sessions,
        totalRequests: metrics.totalRequests,
        abstractRequests: metrics.abstractRequests,
        fullTextViews: metrics.fullTextViews,
        downloads: metrics.downloads,
        uniqueDocuments: metrics.uniqueDocuments,
      })

      customer.totalRequests += metrics.totalRequests
      customer.abstractRequests += metrics.abstractRequests
      customer.fullTextViews += metrics.fullTextViews
      customer.downloads += metrics.downloads
      for (const day of metrics.days) customer.days.add(day)
      for (const docId of metrics.docs) customer.docs.add(docId)
    }

    const razdelNameById = new Map()
    for (const razdel of razdels) {
      if (razdel.razdel_id != null) {
        razdelNameById.set(Number(razdel.razdel_id), razdel.name || `Yo'nalish ${razdel.razdel_id}`)
      }
    }

    for (const group of categoryGroups) {
      const ipInt = ipv4ToInt(group._id?.ip)
      const customer = findCustomerForIp(customers, ipInt)
      if (!customer) continue

      const categoryId = group._id?.category_id
      const key = categoryId == null ? "null" : String(categoryId)
      if (!customer.directionMap.has(key)) {
        customer.directionMap.set(key, {
          categoryId: categoryId == null ? null : Number(categoryId),
          name:
            categoryId == null
              ? "Noma'lum yo'nalish"
              : razdelNameById.get(Number(categoryId)) || `Yo'nalish ${categoryId}`,
          totalRequests: 0,
          abstractRequests: 0,
          fullTextViews: 0,
          downloads: 0,
        })
      }
      const row = customer.directionMap.get(key)
      row.totalRequests += group.totalRequests || 0
      row.abstractRequests += group.abstractRequests || 0
      row.fullTextViews += group.fullTextViews || 0
      row.downloads += group.downloads || 0
    }

    const customerRows = customers.map((customer) => {
      customer.addresses.sort(
        (a, b) => b.totalRequests - a.totalRequests || a.ip.localeCompare(b.ip),
      )
      const directions = [...customer.directionMap.values()].sort(
        (a, b) => b.totalRequests - a.totalRequests || a.name.localeCompare(b.name, "uz"),
      )
      return {
        _id: customer._id,
        description: customer.description,
        startIP: customer.startIP,
        endIP: customer.endIP,
        active: customer.active,
        ipRange: formatIpRange(customer.startIP, customer.endIP),
        sessions: customer.days.size,
        totalRequests: customer.totalRequests,
        abstractRequests: customer.abstractRequests,
        fullTextViews: customer.fullTextViews,
        downloads: customer.downloads,
        uniqueDocuments: customer.docs.size,
        addressCount: customer.addresses.length,
        addresses: customer.addresses,
        directions,
      }
    })

    customerRows.sort(
      (a, b) => b.totalRequests - a.totalRequests || a.description.localeCompare(b.description, "uz"),
    )

    const selected = selectedIds.length === 1 ? customerRows[0] || null : null
    const isGroupSelection = selectedIds.length > 1

    const summarySource = selectedIds.length ? customerRows : customerRows
    const summary = summarySource.reduce(
      (acc, row) => {
        acc.totalRequests += row.totalRequests
        acc.abstractRequests += row.abstractRequests
        acc.fullTextViews += row.fullTextViews
        acc.downloads += row.downloads
        acc.sessions += row.sessions
        acc.uniqueDocuments += row.uniqueDocuments
        if (row.totalRequests > 0) acc.activeCustomers += 1
        return acc
      },
      {
        customerCount: customerRows.length,
        activeCustomers: 0,
        sessions: 0,
        totalRequests: 0,
        abstractRequests: 0,
        fullTextViews: 0,
        downloads: 0,
        uniqueDocuments: 0,
        searchQueries,
      },
    )

    return {
      from: rangeStart.toISOString(),
      to: rangeEnd.toISOString(),
      includeInactive: Boolean(includeInactive),
      ipId: selected ? selected._id : null,
      ipIds: selectedIds,
      isGroupSelection,
      customer: selected,
      summary,
      customers: customerRows.map((row) => ({
        _id: row._id,
        description: row.description,
        startIP: row.startIP,
        endIP: row.endIP,
        active: row.active,
        ipRange: row.ipRange,
        sessions: row.sessions,
        totalRequests: row.totalRequests,
        abstractRequests: row.abstractRequests,
        fullTextViews: row.fullTextViews,
        downloads: row.downloads,
        uniqueDocuments: row.uniqueDocuments,
        addressCount: row.addressCount,
      })),
      addresses: selected ? selected.addresses : [],
      directions: selected ? selected.directions : [],
      reports: selectedIds.length ? customerRows : customerRows,
    }
  }

  const styleHeaderCell = (cell) => {
    cell.font = { bold: true }
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE8EEF4" },
    }
  }

  const writeCustomerReportSheets = (workbook, stats, customer, usedNames) => {
    const mainName = sanitizeSheetName(customer.description, usedNames)
    const dirName = sanitizeSheetName(`${customer.description} yon`, usedNames)

    const sheet = workbook.addWorksheet(mainName, {
      views: [{ state: "frozen", ySplit: 9 }],
    })

    const headerPairs = [
      ["Hisobot nomi:", "IP orqali to'liq matnga ruxsat — foydalanish hisoboti"],
      ["Muassasa / mijoz:", customer.description],
      ["IP diapazoni:", customer.ipRange],
      ["Filtrlar:", `Mijoz=${customer.description}; Yo'nalish=Barcha`],
      [
        "Hisobot atributlari:",
        "Tahlil darajasi=IP manzil; Metrika=Jami; Har bir IP alohida",
      ],
      ["Yaratilgan sana:", formatYmd(new Date())],
      ["Hisobot davri:", `${formatYmd(stats.from)} — ${formatYmd(stats.to)}`],
    ]

    headerPairs.forEach(([label, value], index) => {
      const row = sheet.getRow(index + 1)
      row.getCell(1).value = label
      row.getCell(1).font = { bold: true }
      row.getCell(2).value = value
    })

    const summaryRow = sheet.getRow(8)
    summaryRow.getCell(1).value = "Jami (mijoz):"
    summaryRow.getCell(1).font = { bold: true }
    summaryRow.getCell(2).value =
      `So'rovlar ${customer.totalRequests}; Annotatsiya ${customer.abstractRequests}; To'liq matn ${customer.fullTextViews}; Yuklab olish ${customer.downloads}; Sessiyalar ${customer.sessions}`

    const tableHeaderRow = 10
    const columns = [
      { header: "IP manzil", width: 18 },
      { header: "Sessiyalar", width: 12 },
      { header: "Jami so'rovlar", width: 14 },
      { header: "Annotatsiya so'rovlari", width: 18 },
      { header: "To'liq matn ko'rishlar", width: 18 },
      { header: "Yuklab olishlar", width: 14 },
      { header: "Unikal hujjatlar", width: 16 },
    ]
    columns.forEach((col, idx) => {
      sheet.getColumn(idx + 1).width = col.width
      const cell = sheet.getRow(tableHeaderRow).getCell(idx + 1)
      cell.value = col.header
      styleHeaderCell(cell)
    })

    let rowIndex = tableHeaderRow + 1
    const addressRows = customer.addresses?.length
      ? customer.addresses
      : [
          {
            ip: customer.ipRange,
            sessions: 0,
            totalRequests: 0,
            abstractRequests: 0,
            fullTextViews: 0,
            downloads: 0,
            uniqueDocuments: 0,
          },
        ]

    for (const address of addressRows) {
      const row = sheet.getRow(rowIndex)
      row.getCell(1).value = address.ip
      row.getCell(2).value = address.sessions
      row.getCell(3).value = address.totalRequests
      row.getCell(4).value = address.abstractRequests
      row.getCell(5).value = address.fullTextViews
      row.getCell(6).value = address.downloads
      row.getCell(7).value = address.uniqueDocuments
      rowIndex += 1
    }

    const totalsRow = sheet.getRow(rowIndex)
    totalsRow.getCell(1).value = "JAMI"
    totalsRow.getCell(1).font = { bold: true }
    totalsRow.getCell(2).value = customer.sessions
    totalsRow.getCell(3).value = customer.totalRequests
    totalsRow.getCell(4).value = customer.abstractRequests
    totalsRow.getCell(5).value = customer.fullTextViews
    totalsRow.getCell(6).value = customer.downloads
    totalsRow.getCell(7).value = customer.uniqueDocuments
    ;[2, 3, 4, 5, 6, 7].forEach((col) => {
      totalsRow.getCell(col).font = { bold: true }
    })

    const directionsSheet = workbook.addWorksheet(dirName, {
      views: [{ state: "frozen", ySplit: 7 }],
    })
    const dirHeaders = [
      ["Hisobot nomi:", "Yo'nalish (razdel) bo'yicha foydalanish"],
      ["Muassasa / mijoz:", customer.description],
      ["IP diapazoni:", customer.ipRange],
      ["Yaratilgan sana:", formatYmd(new Date())],
      ["Hisobot davri:", `${formatYmd(stats.from)} — ${formatYmd(stats.to)}`],
    ]
    dirHeaders.forEach(([label, value], index) => {
      const row = directionsSheet.getRow(index + 1)
      row.getCell(1).value = label
      row.getCell(1).font = { bold: true }
      row.getCell(2).value = value
    })

    const dirTableHeader = 7
    const dirColumns = [
      { header: "Yo'nalish", width: 36 },
      { header: "Jami so'rovlar", width: 14 },
      { header: "Annotatsiya", width: 14 },
      { header: "To'liq matn", width: 14 },
      { header: "Yuklab olishlar", width: 14 },
    ]
    dirColumns.forEach((col, idx) => {
      directionsSheet.getColumn(idx + 1).width = col.width
      const cell = directionsSheet.getRow(dirTableHeader).getCell(idx + 1)
      cell.value = col.header
      styleHeaderCell(cell)
    })

    let dirRowIndex = dirTableHeader + 1
    for (const direction of customer.directions || []) {
      const row = directionsSheet.getRow(dirRowIndex)
      row.getCell(1).value = direction.name
      row.getCell(2).value = direction.totalRequests
      row.getCell(3).value = direction.abstractRequests
      row.getCell(4).value = direction.fullTextViews
      row.getCell(5).value = direction.downloads
      dirRowIndex += 1
    }

    const dirTotals = (customer.directions || []).reduce(
      (acc, row) => {
        acc.totalRequests += row.totalRequests
        acc.abstractRequests += row.abstractRequests
        acc.fullTextViews += row.fullTextViews
        acc.downloads += row.downloads
        return acc
      },
      { totalRequests: 0, abstractRequests: 0, fullTextViews: 0, downloads: 0 },
    )
    const dirTotalRow = directionsSheet.getRow(dirRowIndex)
    dirTotalRow.getCell(1).value = "JAMI"
    dirTotalRow.getCell(1).font = { bold: true }
    dirTotalRow.getCell(2).value = dirTotals.totalRequests
    dirTotalRow.getCell(3).value = dirTotals.abstractRequests
    dirTotalRow.getCell(4).value = dirTotals.fullTextViews
    dirTotalRow.getCell(5).value = dirTotals.downloads
    ;[2, 3, 4, 5].forEach((col) => {
      dirTotalRow.getCell(col).font = { bold: true }
    })
  }

  const writeGroupSummarySheet = (workbook, stats, reports) => {
    const sheet = workbook.addWorksheet("Guruh jami", {
      views: [{ state: "frozen", ySplit: 7 }],
    })
    const headerPairs = [
      ["Hisobot nomi:", "IP mijozlar guruhi — umumiy foydalanish hisoboti"],
      ["Filtrlar:", `Tanlangan mijozlar: ${reports.length} ta`],
      ["Hisobot atributlari:", "Har bir mijoz alohida varaqda; bu varaq guruh jami"],
      ["Yaratilgan sana:", formatYmd(new Date())],
      ["Hisobot davri:", `${formatYmd(stats.from)} — ${formatYmd(stats.to)}`],
    ]
    headerPairs.forEach(([label, value], index) => {
      const row = sheet.getRow(index + 1)
      row.getCell(1).value = label
      row.getCell(1).font = { bold: true }
      row.getCell(2).value = value
    })

    const tableHeaderRow = 7
    const columns = [
      { header: "Mijoz / tashkilot", width: 36 },
      { header: "IP diapazoni", width: 28 },
      { header: "Sessiyalar", width: 12 },
      { header: "Jami so'rovlar", width: 14 },
      { header: "Annotatsiya", width: 14 },
      { header: "To'liq matn", width: 14 },
      { header: "Yuklab olishlar", width: 14 },
      { header: "Unikal hujjatlar", width: 16 },
    ]
    columns.forEach((col, idx) => {
      sheet.getColumn(idx + 1).width = col.width
      const cell = sheet.getRow(tableHeaderRow).getCell(idx + 1)
      cell.value = col.header
      styleHeaderCell(cell)
    })

    let rowIndex = tableHeaderRow + 1
    for (const customer of reports) {
      const row = sheet.getRow(rowIndex)
      row.getCell(1).value = customer.description
      row.getCell(2).value = customer.ipRange
      row.getCell(3).value = customer.sessions
      row.getCell(4).value = customer.totalRequests
      row.getCell(5).value = customer.abstractRequests
      row.getCell(6).value = customer.fullTextViews
      row.getCell(7).value = customer.downloads
      row.getCell(8).value = customer.uniqueDocuments
      rowIndex += 1
    }

    const totals = reports.reduce(
      (acc, row) => {
        acc.sessions += row.sessions
        acc.totalRequests += row.totalRequests
        acc.abstractRequests += row.abstractRequests
        acc.fullTextViews += row.fullTextViews
        acc.downloads += row.downloads
        acc.uniqueDocuments += row.uniqueDocuments
        return acc
      },
      {
        sessions: 0,
        totalRequests: 0,
        abstractRequests: 0,
        fullTextViews: 0,
        downloads: 0,
        uniqueDocuments: 0,
      },
    )
    const totalsRow = sheet.getRow(rowIndex)
    totalsRow.getCell(1).value = "JAMI"
    totalsRow.getCell(1).font = { bold: true }
    totalsRow.getCell(3).value = totals.sessions
    totalsRow.getCell(4).value = totals.totalRequests
    totalsRow.getCell(5).value = totals.abstractRequests
    totalsRow.getCell(6).value = totals.fullTextViews
    totalsRow.getCell(7).value = totals.downloads
    totalsRow.getCell(8).value = totals.uniqueDocuments
    ;[3, 4, 5, 6, 7, 8].forEach((col) => {
      totalsRow.getCell(col).font = { bold: true }
    })
  }

  const buildExcelWorkbook = async (stats) => {
    const workbook = new ExcelJS.Workbook()
    workbook.creator = "Vakolat"
    workbook.created = new Date()
    const usedNames = new Set(["guruh jami"])
    const reports = stats.reports || []
    if (reports.length > 1) {
      writeGroupSummarySheet(workbook, stats, reports)
    }
    for (const customer of reports) {
      writeCustomerReportSheets(workbook, stats, customer, usedNames)
    }
    if (!reports.length) {
      const empty = workbook.addWorksheet("Bo'sh")
      empty.getCell(1, 1).value = "Tanlangan davr uchun ma'lumot topilmadi"
    }
    return workbook
  }

  const requireIpAccess = [verifyToken, checkPermissions(["manage_ip_access"])]

  router.get("/statistics", ...requireIpAccess, async (req, res) => {
    try {
      const includeInactive =
        String(req.query.includeInactive || "").toLowerCase() === "true" ||
        req.query.includeInactive === "1"
      const stats = await computeIpAccessStatistics({
        from: req.query.from,
        to: req.query.to,
        includeInactive,
        ipId: req.query.ipId || null,
        ipIds: req.query.ipIds || null,
      })
      res.json({
        success: true,
        from: stats.from,
        to: stats.to,
        ipId: stats.ipId,
        ipIds: stats.ipIds,
        isGroupSelection: stats.isGroupSelection,
        customer: stats.customer
          ? {
              _id: stats.customer._id,
              description: stats.customer.description,
              startIP: stats.customer.startIP,
              endIP: stats.customer.endIP,
              ipRange: stats.customer.ipRange,
              active: stats.customer.active,
            }
          : null,
        summary: stats.summary,
        customers: stats.customers,
        addresses: stats.addresses,
        directions: stats.directions,
      })
    } catch (error) {
      if (error.status === 400) {
        return res.status(400).json({ success: false, message: "Noto'g'ri so'rov parametrlari" })
      }
      if (error.status === 404) {
        return res.status(404).json({ success: false, message: "IP topilmadi" })
      }
      console.error("Error loading IP access statistics:", error)
      res.status(500).json({ success: false, message: "Statistikani yuklashda xatolik" })
    }
  })

  router.get("/statistics/export", ...requireIpAccess, async (req, res) => {
    try {
      const includeInactive =
        String(req.query.includeInactive || "").toLowerCase() === "true" ||
        req.query.includeInactive === "1"
      const selectedIds = normalizeIpIds({
        ipId: req.query.ipId || null,
        ipIds: req.query.ipIds || null,
      })
      if (!selectedIds.length) {
        return res.status(400).json({
          success: false,
          message: "Excel eksporti uchun kamida bitta IP mijozini tanlang",
        })
      }
      const stats = await computeIpAccessStatistics({
        from: req.query.from,
        to: req.query.to,
        includeInactive,
        ipIds: selectedIds,
      })
      const workbook = await buildExcelWorkbook(stats)
      const runDate = formatYmd(new Date()).replace(/-/g, "")
      const fromPart = formatYmd(stats.from).replace(/-/g, "")
      const toPart = formatYmd(stats.to).replace(/-/g, "")
      const org =
        selectedIds.length === 1
          ? slugifyForFilename(stats.customer?.description || stats.reports?.[0]?.description)
          : `Guruh_${selectedIds.length}`
      const filename = `IP_Foydalanish_Hisoboti_${org}_${runDate}_${fromPart}_${toPart}.xlsx`

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      )
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`)
      await workbook.xlsx.write(res)
      res.end()
    } catch (error) {
      if (error.status === 400) {
        return res.status(400).json({ success: false, message: "Noto'g'ri so'rov parametrlari" })
      }
      if (error.status === 404) {
        return res.status(404).json({ success: false, message: "IP topilmadi" })
      }
      console.error("Error exporting IP access statistics:", error)
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: "Excel eksportida xatolik" })
      }
    }
  })

  router.get("/", ...requireIpAccess, async (req, res) => {
    try {
      let page = Number.parseInt(req.query.page, 10)
      let limit = Number.parseInt(req.query.limit, 10)

      if (!Number.isFinite(page) || page < 1) page = 1
      if (!Number.isFinite(limit) || limit < 1) limit = 50
      if (limit > 500) limit = 500

      const filter = {}

      if (req.query.search) {
        const searchRegex = new RegExp(req.query.search, "i")
        filter.$or = [
          { startIP: searchRegex },
          { endIP: searchRegex },
          { description: searchRegex },
        ]
      }

      let sort = { active: -1, _id: -1 }
      if (req.query.sortField) {
        sort = { [req.query.sortField]: req.query.sortOrder === "asc" ? 1 : -1 }
      }

      const total = await IP.countDocuments(filter)
      const totalPages = total > 0 ? Math.ceil(total / limit) : 0

      if (totalPages > 0 && page > totalPages) page = totalPages

      const skip = (page - 1) * limit
      const ips = await IP.find(filter).sort(sort).skip(skip).limit(limit).lean()

      res.json({
        success: true,
        data: ips,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      })
    } catch (error) {
      console.error("Error fetching IPs:", error)
      res.status(500).json({ success: false, message: "Server error", error: error.message })
    }
  })

  router.get("/:id", ...requireIpAccess, async (req, res) => {
    try {
      const ip = await IP.findById(req.params.id).lean()
      if (!ip) {
        return res.status(404).json({ success: false, message: "IP not found" })
      }
      res.json({ success: true, data: ip })
    } catch (error) {
      console.error("Error fetching IP:", error)
      res.status(500).json({ success: false, message: "Server error" })
    }
  })

  router.post("/", ...requireIpAccess, async (req, res) => {
    try {
      const { startIP, endIP, description, active } = req.body

      if (!startIP || !endIP || !description) {
        return res.status(400).json({
          success: false,
          message: "startIP, endIP, and description are required",
        })
      }

      const newIP = new IP({
        startIP,
        endIP,
        description,
        active: active || "true",
      })

      await newIP.save()
      res.status(201).json({ success: true, data: newIP })
    } catch (error) {
      console.error("Error creating IP:", error)
      res.status(500).json({ success: false, message: "Server error" })
    }
  })

  router.put("/:id", ...requireIpAccess, async (req, res) => {
    try {
      const { startIP, endIP, description, active } = req.body

      const updateData = {}
      if (startIP !== undefined) updateData.startIP = startIP
      if (endIP !== undefined) updateData.endIP = endIP
      if (description !== undefined) updateData.description = description
      if (active !== undefined) updateData.active = active

      const updatedIP = await IP.findByIdAndUpdate(req.params.id, updateData, {
        new: true,
        runValidators: true,
      })

      if (!updatedIP) {
        return res.status(404).json({ success: false, message: "IP not found" })
      }

      res.json({ success: true, data: updatedIP })
    } catch (error) {
      console.error("Error updating IP:", error)
      res.status(500).json({ success: false, message: "Server error" })
    }
  })

  router.patch("/:id/toggle", ...requireIpAccess, async (req, res) => {
    try {
      const ip = await IP.findById(req.params.id)
      if (!ip) {
        return res.status(404).json({ success: false, message: "IP not found" })
      }

      ip.active = ip.active === "true" ? "false" : "true"
      await ip.save()

      res.json({ success: true, data: ip })
    } catch (error) {
      console.error("Error toggling IP status:", error)
      res.status(500).json({ success: false, message: "Server error" })
    }
  })

  return router
}
