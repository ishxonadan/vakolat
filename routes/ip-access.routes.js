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

  const findCustomerForIp = (customers, ipInt) => {
    if (ipInt == null) return null
    for (const customer of customers) {
      if (ipInt >= customer.startInt && ipInt <= customer.endInt) return customer
    }
    return null
  }

  const computeIpAccessStatistics = async ({ from, to, includeInactive = false }) => {
    const { rangeStart, rangeEnd } = resolveStatisticsDateRange({ from, to })

    const ipFilter = includeInactive ? {} : { active: "true" }
    const ipDocs = await IP.find(ipFilter).sort({ description: 1 }).lean()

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
      const ipInt = ipv4ToInt(group._id)
      const customer = findCustomerForIp(customers, ipInt)
      if (!customer) continue

      customer.totalRequests += group.totalRequests || 0
      customer.abstractRequests += group.abstractRequests || 0
      customer.fullTextViews += group.fullTextViews || 0
      customer.downloads += group.downloads || 0
      for (const day of group.days || []) {
        if (day) customer.days.add(day)
      }
      for (const docId of group.docs || []) {
        if (docId != null && docId !== "") customer.docs.add(String(docId))
      }
    }

    const razdelNameById = new Map()
    for (const razdel of razdels) {
      if (razdel.razdel_id != null) {
        razdelNameById.set(Number(razdel.razdel_id), razdel.name || `Yo'nalish ${razdel.razdel_id}`)
      }
    }

    const directionMap = new Map()
    for (const group of categoryGroups) {
      const ipInt = ipv4ToInt(group._id?.ip)
      const customer = findCustomerForIp(customers, ipInt)
      if (!customer) continue

      const categoryId = group._id?.category_id
      const key = categoryId == null ? "null" : String(categoryId)
      if (!directionMap.has(key)) {
        directionMap.set(key, {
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
      const row = directionMap.get(key)
      row.totalRequests += group.totalRequests || 0
      row.abstractRequests += group.abstractRequests || 0
      row.fullTextViews += group.fullTextViews || 0
      row.downloads += group.downloads || 0
    }

    const customerRows = customers.map((customer) => {
      const sessions = customer.days.size
      const uniqueDocuments = customer.docs.size
      return {
        _id: customer._id,
        description: customer.description,
        startIP: customer.startIP,
        endIP: customer.endIP,
        active: customer.active,
        ipRange:
          customer.startIP === customer.endIP
            ? customer.startIP
            : `${customer.startIP} – ${customer.endIP}`,
        sessions,
        totalRequests: customer.totalRequests,
        abstractRequests: customer.abstractRequests,
        fullTextViews: customer.fullTextViews,
        downloads: customer.downloads,
        uniqueDocuments,
      }
    })

    customerRows.sort((a, b) => b.totalRequests - a.totalRequests || a.description.localeCompare(b.description, "uz"))

    const directions = [...directionMap.values()].sort(
      (a, b) => b.totalRequests - a.totalRequests || a.name.localeCompare(b.name, "uz"),
    )

    const summary = customerRows.reduce(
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
      summary,
      customers: customerRows,
      directions,
    }
  }

  const buildExcelWorkbook = async (stats) => {
    const workbook = new ExcelJS.Workbook()
    workbook.creator = "Vakolat"
    workbook.created = new Date()

    const customersSheet = workbook.addWorksheet("Mijozlar", {
      views: [{ state: "frozen", ySplit: 8 }],
    })

    const headerPairs = [
      ["Hisobot nomi:", "IP orqali to'liq matnga ruxsat — foydalanish hisoboti"],
      ["Filtrlar:", "Faol IP mijozlar; barcha yo'nalishlar"],
      [
        "Hisobot atributlari:",
        "Tahlil darajasi=Mijoz; Metrika=Jami; Qidiruvlar IP bo'yicha yig'ilmaydi (global qidiruv alohida)",
      ],
      ["Yaratilgan sana:", formatYmd(new Date())],
      ["Hisobot davri:", `${formatYmd(stats.from)} — ${formatYmd(stats.to)}`],
      ["Global qidiruv so'rovlari:", Number(stats.summary.searchQueries || 0)],
    ]

    headerPairs.forEach(([label, value], index) => {
      const row = customersSheet.getRow(index + 1)
      row.getCell(1).value = label
      row.getCell(1).font = { bold: true }
      row.getCell(2).value = value
    })

    const tableHeaderRow = 8
    const columns = [
      { key: "description", header: "Mijoz / tashkilot", width: 36 },
      { key: "ipRange", header: "IP diapazoni", width: 28 },
      { key: "sessions", header: "Sessiyalar", width: 12 },
      { key: "totalRequests", header: "Jami so'rovlar", width: 14 },
      { key: "abstractRequests", header: "Annotatsiya so'rovlari", width: 18 },
      { key: "fullTextViews", header: "To'liq matn ko'rishlar", width: 18 },
      { key: "downloads", header: "Yuklab olishlar", width: 14 },
      { key: "uniqueDocuments", header: "Unikal hujjatlar", width: 16 },
    ]

    columns.forEach((col, idx) => {
      customersSheet.getColumn(idx + 1).width = col.width
      const cell = customersSheet.getRow(tableHeaderRow).getCell(idx + 1)
      cell.value = col.header
      cell.font = { bold: true }
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE8EEF4" },
      }
    })

    let rowIndex = tableHeaderRow + 1
    for (const customer of stats.customers) {
      const row = customersSheet.getRow(rowIndex)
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

    const totalsRow = customersSheet.getRow(rowIndex)
    totalsRow.getCell(1).value = "JAMI"
    totalsRow.getCell(1).font = { bold: true }
    totalsRow.getCell(3).value = stats.summary.sessions
    totalsRow.getCell(4).value = stats.summary.totalRequests
    totalsRow.getCell(5).value = stats.summary.abstractRequests
    totalsRow.getCell(6).value = stats.summary.fullTextViews
    totalsRow.getCell(7).value = stats.summary.downloads
    totalsRow.getCell(8).value = stats.summary.uniqueDocuments
    ;[3, 4, 5, 6, 7, 8].forEach((col) => {
      totalsRow.getCell(col).font = { bold: true }
    })

    const directionsSheet = workbook.addWorksheet("Yo'nalishlar", {
      views: [{ state: "frozen", ySplit: 7 }],
    })

    const dirHeaders = [
      ["Hisobot nomi:", "IP mijozlari bo'yicha yo'nalish (razdel) foydalanishi"],
      ["Filtrlar:", "Faqat IP ruxsatdagi mijozlarga tegishli faollik"],
      ["Hisobot atributlari:", "Tahlil darajasi=Yo'nalish; Metrika=Jami"],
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
      cell.font = { bold: true }
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE8EEF4" },
      }
    })

    let dirRowIndex = dirTableHeader + 1
    for (const direction of stats.directions) {
      const row = directionsSheet.getRow(dirRowIndex)
      row.getCell(1).value = direction.name
      row.getCell(2).value = direction.totalRequests
      row.getCell(3).value = direction.abstractRequests
      row.getCell(4).value = direction.fullTextViews
      row.getCell(5).value = direction.downloads
      dirRowIndex += 1
    }

    const dirTotals = stats.directions.reduce(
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

    return workbook
  }

  const requireIpAccess = [verifyToken, checkPermissions(["manage_ip_access"])]

  // Statistics must be registered before /:id
  router.get("/statistics", ...requireIpAccess, async (req, res) => {
    try {
      const includeInactive =
        String(req.query.includeInactive || "").toLowerCase() === "true" ||
        req.query.includeInactive === "1"
      const stats = await computeIpAccessStatistics({
        from: req.query.from,
        to: req.query.to,
        includeInactive,
      })
      res.json({
        success: true,
        from: stats.from,
        to: stats.to,
        summary: stats.summary,
        customers: stats.customers,
        directions: stats.directions,
      })
    } catch (error) {
      if (error.status === 400) {
        return res.status(400).json({ success: false, message: "Noto'g'ri sana oralig'i" })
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
      const stats = await computeIpAccessStatistics({
        from: req.query.from,
        to: req.query.to,
        includeInactive,
      })
      const workbook = await buildExcelWorkbook(stats)
      const runDate = formatYmd(new Date()).replace(/-/g, "")
      const fromPart = formatYmd(stats.from).replace(/-/g, "")
      const toPart = formatYmd(stats.to).replace(/-/g, "")
      const filename = `IP_Foydalanish_Hisoboti_${runDate}_${fromPart}_${toPart}.xlsx`

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      )
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`)
      await workbook.xlsx.write(res)
      res.end()
    } catch (error) {
      if (error.status === 400) {
        return res.status(400).json({ success: false, message: "Noto'g'ri sana oralig'i" })
      }
      console.error("Error exporting IP access statistics:", error)
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: "Excel eksportida xatolik" })
      }
    }
  })

  // Get all IPs with pagination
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

  // Get single IP by ID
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

  // Create new IP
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

  // Update IP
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

  // Toggle active status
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
