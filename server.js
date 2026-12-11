require("dotenv").config()

const fs = require("fs")
const http = require("http")
const multer = require("multer")
const path = require("path")
const express = require("express")
const cors = require("cors")
const { createProxyMiddleware } = require("http-proxy-middleware")
const app = express()

app.set("trust proxy", true)

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true)
    callback(null, true)
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin", "X-Branch-Id"],
}

app.use(cors(corsOptions))
app.options("*", cors(corsOptions))
app.use(express.json({ limit: "5mb" }))

const { v4: uuidv4 } = require("uuid")
const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")
const { verifyToken, checkUserLevel, checkPermissions, requireBranch } = require("./src/middleware/auth.middleware")
const { createDbConnections } = require("./src/bootstrap/db-connections")
const { registerModels, attachCoreModelsToAppLocals } = require("./src/models")
const { seedPermissionsAndGroups } = require("./src/bootstrap/seed-permissions")
const {
  ensureDefaultStaffDepartment,
  ensureStaffPositionsSeed,
  migrateStaffPositionSortOrderToOneBased,
} = require("./src/bootstrap/seed-staff")
const { ensureMemberCategoriesSeed } = require("./src/bootstrap/seed-member-categories")
const { ensureMemberCompaniesSeed } = require("./src/bootstrap/seed-member-companies")
const { ensureDefaultBranch } = require("./src/bootstrap/ensure-default-branch")
const { ensureBranchesHaveMainCategories } = require("./src/bootstrap/copy-main-branch-categories")
const { attachApiAudit } = require("./src/services/audit.service")

const JWT_SECRET = process.env.JWT_SECRET

const { vakolat, yoqlama, nazorat } = createDbConnections()
const models = registerModels({ vakolat, yoqlama, nazorat })
const {
  Documents,
  Categories,
  Razdels,
  Levels,
  Languages,
  Fields,
  LibraryUsers,
  Tickets,
  Permission,
  PermissionGroup,
  Contestant,
  StaffDepartment,
  StaffPosition,
  MemberCategory,
  MemberCompany,
  User,
  Branch,
  PaymentAccount,
  PaymentTransaction,
  PaymentService,
  PaymentDepartment,
  UserDepartment,
  PaymentServiceProvision,
  SystemSettings,
  AuditLog,
  WebsiteRating,
  AutoRating,
  UserRating,
  SurveyVote,
  PlausibleCache,
} = models
attachCoreModelsToAppLocals(app, models)

const uploadsDir = path.resolve(process.cwd(), "uploads")
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true })
    }
    cb(null, uploadsDir)
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now()
    const randomValue = Math.random().toString(36).substring(2, 7)
    cb(null, `${timestamp}_${randomValue}.pdf`)
  },
})

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (path.extname(file.originalname) !== ".pdf") {
      return cb(new Error("Only .pdf files are allowed"))
    }
    cb(null, true)
  },
})

// Attach audit logging for all API routes (except /api/auth which is handled explicitly).
app.use((req, res, next) => {
  if (!req.path.startsWith("/api/") || req.path.startsWith("/api/auth")) {
    return next()
  }
  return attachApiAudit(req, res, next)
})

app.get("/api/admin/fix-indexes", checkUserLevel("admin"), async (req, res) => {
  try {
    console.log("🔧 FIXING DATABASE INDEXES...")

    try {
      await Tickets.collection.dropIndex("ticketId_1")
      console.log("✅ Dropped unique index ticketId_1")
    } catch (error) {
      console.log("ℹ️ Index ticketId_1 doesn't exist or already dropped")
    }

    try {
      await Tickets.collection.dropIndex({ ticketId: 1 })
      console.log("✅ Dropped ticketId index")
    } catch (error) {
      console.log("ℹ️ ticketId index doesn't exist or already dropped")
    }

    await Tickets.collection.createIndex({ passport: 1, date: 1 })
    await Tickets.collection.createIndex({ createdAt: -1 })
    await Tickets.collection.createIndex({ ticketId: 1, createdAt: -1 })

    console.log("✅ Created proper indexes")
    console.log("🎯 Database indexes fixed successfully - ticketId is now NON-UNIQUE")

    res.json({
      message: "Database indexes fixed successfully",
      details: "ticketId unique constraint removed - same user can have multiple tickets for different days",
    })
  } catch (error) {
    console.error("❌ Error fixing indexes:", error)
    res.status(500).json({ error: error.message })
  }
})

app.get("/api/admin/test-permissions", [verifyToken, checkPermissions(["manage_users"])], (req, res) => {
  res.json({ message: "You have manage_users permission!" })
})

seedPermissionsAndGroups({ Permission, PermissionGroup }).catch((e) =>
  console.error("Permission seed error:", e),
)

// Seed default categories (razdel) if none exist; each doc must have razdel_id (Number) and name
const seedCatsIfEmpty = async () => {
  const count = await Categories.countDocuments()
  if (count === 0) {
    await Categories.insertMany([
      { name: "Dissertatsiya", razdel_id: 1 },
      { name: "Avtoreferat", razdel_id: 2 },
    ])
    console.log("Seeded default categories (razdel)")
  }
}

app.get("/api/diss/cats", verifyToken, async (req, res) => {
  try {
    await seedCatsIfEmpty()
    const razdelData = await Categories.find()
      .sort({ razdel_id: 1 })
      .lean()
    // Ensure only valid entries (name + razdel_id) for dropdown
    const list = (Array.isArray(razdelData) ? razdelData : [])
      .filter((doc) => doc.name != null && doc.razdel_id != null)
      .map((doc) => ({ name: String(doc.name), razdel_id: Number(doc.razdel_id) }))
    res.json(list)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Categories for Kategoriya (collection 'razdels'); Documents.category_id -> razdel_id
const seedRazdelsIfEmpty = async () => {
  const count = await Razdels.countDocuments()
  if (count === 0) {
    await Razdels.insertMany([
      { name: "Dissertatsiya", name_ru: "Диссертация", name_en: "Dissertation", razdel_id: 1 },
      { name: "Avtoreferat", name_ru: "Автореферат", name_en: "Abstract", razdel_id: 2 },
    ])
    console.log("Seeded default categories (razdels)")
  }
  const defaults = [
    { name: "Dissertatsiya", name_ru: "Диссертация", name_en: "Dissertation" },
    { name: "Avtoreferat", name_ru: "Автореферат", name_en: "Abstract" },
  ]
  for (const row of defaults) {
    await Razdels.updateMany(
      { name: row.name, $or: [{ name_ru: { $exists: false } }, { name_ru: null }, { name_ru: "" }] },
      { $set: { name_ru: row.name_ru } },
    )
    await Razdels.updateMany(
      { name: row.name, $or: [{ name_en: { $exists: false } }, { name_en: null }, { name_en: "" }] },
      { $set: { name_en: row.name_en } },
    )
  }
}

function optionalName(value) {
  return String(value ?? "").trim()
}

async function nextRazdelId() {
  const max = await Razdels.findOne().sort({ razdel_id: -1 }).select("razdel_id").lean()
  const n = Number(max?.razdel_id)
  return Number.isFinite(n) ? n + 1 : 1
}

async function dissertationCountsByCategory() {
  const rows = await Documents.aggregate([
    { $group: { _id: "$category_id", count: { $sum: 1 } } },
  ])
  const map = new Map()
  for (const row of rows) {
    if (row._id == null) continue
    map.set(Number(row._id), row.count)
  }
  return map
}

app.get("/api/diss/razdels", verifyToken, async (req, res) => {
  try {
    await seedRazdelsIfEmpty()
    const includeCounts = String(req.query.includeCounts || "") === "true"
    const razdelsData = await Razdels.find().sort({ razdel_id: 1 }).lean()
    const counts = includeCounts ? await dissertationCountsByCategory() : null
    const list = (Array.isArray(razdelsData) ? razdelsData : [])
      .filter((doc) => doc.name != null && doc.razdel_id != null)
      .map((doc) => {
        const razdel_id = Number(doc.razdel_id)
        const item = {
          _id: doc._id,
          name: String(doc.name),
          name_ru: String(doc.name_ru || ""),
          name_en: String(doc.name_en || ""),
          razdel_id,
        }
        if (counts) item.dissertationCount = counts.get(razdel_id) || 0
        return item
      })
    res.json(list)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.post("/api/diss/razdels", checkPermissions(["manage_diss_categories"]), async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim()
    if (!name) {
      return res.status(400).json({ message: "Nomi majburiy" })
    }
    let razdel_id = req.body?.razdel_id != null ? Number(req.body.razdel_id) : null
    if (razdel_id == null || Number.isNaN(razdel_id)) {
      razdel_id = await nextRazdelId()
    }
    const existing = await Razdels.findOne({ razdel_id })
    if (existing) {
      return res.status(400).json({ message: "Bunday razdel_id allaqachon mavjud" })
    }
    const doc = await Razdels.create({
      name,
      name_ru: optionalName(req.body?.name_ru),
      name_en: optionalName(req.body?.name_en),
      razdel_id,
    })
    res.status(201).json(doc)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.put("/api/diss/razdels/:id", checkPermissions(["manage_diss_categories"]), async (req, res) => {
  try {
    const id = req.params.id
    const doc = await Razdels.findById(id)
    if (!doc) return res.status(404).json({ message: "Topilmadi" })
    if (req.body?.name !== undefined) {
      const name = String(req.body.name || "").trim()
      if (!name) return res.status(400).json({ message: "O'zbekcha nomi bo'sh bo'lmasligi kerak" })
      doc.name = name
    }
    if (req.body?.name_ru !== undefined) doc.name_ru = optionalName(req.body.name_ru)
    if (req.body?.name_en !== undefined) doc.name_en = optionalName(req.body.name_en)
    await doc.save()
    res.json(doc)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.delete("/api/diss/razdels/:id", checkPermissions(["manage_diss_categories"]), async (req, res) => {
  try {
    const doc = await Razdels.findById(req.params.id)
    if (!doc) return res.status(404).json({ message: "Topilmadi" })
    const razdelId = Number(doc.razdel_id)
    const used = await Documents.countDocuments({ category_id: razdelId })
    if (used > 0) {
      return res.status(400).json({
        message: `Bu kategoriyada ${used} ta dissertatsiya bor. Avval boshqa kategoriyaga ko'chiring`,
        dissertationCount: used,
      })
    }
    await Razdels.findByIdAndDelete(doc._id)
    res.json({ message: "O'chirildi" })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.post("/api/diss/razdels/move", checkPermissions(["manage_diss_categories"]), async (req, res) => {
  try {
    const fromId = Number(req.body?.fromRazdelId)
    const toId = Number(req.body?.toRazdelId)
    if (!Number.isFinite(fromId) || !Number.isFinite(toId)) {
      return res.status(400).json({ message: "fromRazdelId va toRazdelId majburiy" })
    }
    if (fromId === toId) {
      return res.status(400).json({ message: "Manba va nishon bir xil bo'lmasligi kerak" })
    }
    const [fromCat, toCat] = await Promise.all([
      Razdels.findOne({ razdel_id: fromId }).lean(),
      Razdels.findOne({ razdel_id: toId }).lean(),
    ])
    if (!fromCat) return res.status(404).json({ message: "Manba kategoriya topilmadi" })
    if (!toCat) return res.status(404).json({ message: "Nishon kategoriya topilmadi" })

    const result = await Documents.updateMany(
      { category_id: fromId },
      { $set: { category_id: toId, modified_date: new Date() } },
    )
    res.json({
      message: "Ko'chirildi",
      matched: result.matchedCount ?? result.n,
      modified: result.modifiedCount ?? result.nModified,
      fromRazdelId: fromId,
      toRazdelId: toId,
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Seed default academic degrees (levels) if none exist; ensure default levels are enabled
const defaultLevelMarks = ["nomzod", "doktor", "doktor_fan"]
const seedLevelsIfEmpty = async () => {
  const count = await Levels.countDocuments()
  if (count === 0) {
    await Levels.insertMany([
      { name: "Nomzod", mark: "nomzod", isActive: true },
      { name: "Doktor", mark: "doktor", isActive: true },
      { name: "Fan doktori", mark: "doktor_fan", isActive: true },
    ])
    console.log("Seeded default levels (nomzod, doktor, doktor_fan)")
  } else {
    await Levels.updateMany(
      { mark: { $in: defaultLevelMarks } },
      { $set: { isActive: true } }
    )
  }
}

app.get("/api/diss/levels", verifyToken, async (req, res) => {
  try {
    await seedLevelsIfEmpty()
    const levelData = await Levels.find({}).sort({ createdAt: 1 }).lean()
    res.json(levelData)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.post("/api/diss/levels", checkPermissions(["manage_diss_levels"]), async (req, res) => {
  try {
    const { name, mark, isActive = true } = req.body || {}
    if (!name || !mark) {
      return res.status(400).json({ message: "name va mark majburiy" })
    }
    const existing = await Levels.findOne({ mark: String(mark).trim() })
    if (existing) {
      return res.status(400).json({ message: "Bunday markali daraja mavjud" })
    }
    const doc = await Levels.create({
      name: name.trim(),
      mark: mark.trim(),
      isActive: !!isActive,
    })
    res.status(201).json(doc)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.put("/api/diss/levels/:id", checkPermissions(["manage_diss_levels"]), async (req, res) => {
  try {
    const id = req.params.id
    const { name, mark, isActive } = req.body || {}
    const update = {}
    if (name !== undefined) update.name = name.trim()
    if (mark !== undefined) update.mark = mark.trim()
    if (isActive !== undefined) update.isActive = !!isActive
    const doc = await Levels.findByIdAndUpdate(id, update, { new: true })
    if (!doc) return res.status(404).json({ message: "Topilmadi" })
    res.json(doc)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.delete("/api/diss/levels/:id", checkPermissions(["manage_diss_levels"]), async (req, res) => {
  try {
    const doc = await Levels.findByIdAndDelete(req.params.id)
    if (!doc) return res.status(404).json({ message: "Topilmadi" })
    res.json({ message: "O'chirildi" })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Seed default languages. Canonical codes (uz, ru, en) have long-form aliases (uzb, rus, eng). All seeded languages are enabled.
const defaultSeedLanguages = [
  { name: "O'zbekcha", code: "uz", aliases: ["uzb"], isActive: true },
  { name: "Русский", code: "ru", aliases: ["rus"], isActive: true },
  { name: "English", code: "en", aliases: ["eng"], isActive: true },
  { name: "Українська", code: "uk", aliases: ["ukr"], isActive: true },
  { name: "Қазақша", code: "kk", aliases: ["kaz"], isActive: true },
  { name: "Тоҷикӣ", code: "tg", aliases: ["tgk"], isActive: true },
  { name: "Кыргызча", code: "ky", aliases: ["kir"], isActive: true },
  { name: "Türkmençe", code: "tk", aliases: ["tuk"], isActive: true },
  { name: "Deutsch", code: "de", aliases: ["deu", "ger"], isActive: true },
  { name: "Français", code: "fr", aliases: ["fra", "fre"], isActive: true },
  { name: "Türkçe", code: "tr", aliases: ["tur"], isActive: true },
  { name: "العربية", code: "ar", aliases: ["ara"], isActive: true },
  { name: "فارسی", code: "fa", aliases: ["per", "fas"], isActive: true },
  { name: "中文", code: "zh", aliases: ["chi", "zho"], isActive: true },
  { name: "Qaraqalpaqsha", code: "kaa", aliases: [], isActive: true },
  { name: "ئۇيغۇرچە", code: "ug", aliases: ["uig", "uyghur"], isActive: true },
]
const defaultLanguageCodes = defaultSeedLanguages.map((l) => l.code)
const defaultLanguageAliases = { uz: ["uzb"], ru: ["rus"], en: ["eng"] }

const seedLanguagesIfEmpty = async () => {
  const count = await Languages.countDocuments()
  if (count === 0) {
    await Languages.insertMany(defaultSeedLanguages)
    console.log("Seeded", defaultSeedLanguages.length, "default languages")
    return
  }
  // Insert any default language that is missing (e.g. after user deleted some or all)
  for (const lang of defaultSeedLanguages) {
    const exists = await Languages.findOne({ code: lang.code })
    if (!exists) {
      await Languages.create(lang)
      console.log("Seeded missing language:", lang.code)
    }
  }
  // Migrate old codes (uzb, rus, eng) to canonical (uz, ru, en) and set aliases
  const migrations = [
    { oldCode: "uzb", newCode: "uz", aliases: ["uzb"] },
    { oldCode: "rus", newCode: "ru", aliases: ["rus"] },
    { oldCode: "eng", newCode: "en", aliases: ["eng"] },
  ]
  for (const { oldCode, newCode, aliases } of migrations) {
    const hasNew = await Languages.findOne({ code: newCode })
    if (hasNew) {
      await Languages.updateOne({ code: newCode }, { $set: { isActive: true, aliases } })
      continue
    }
    const hasOld = await Languages.findOne({ code: oldCode })
    if (hasOld) {
      await Languages.updateOne({ code: oldCode }, { $set: { code: newCode, aliases, isActive: true } })
      console.log("Migrated language code:", oldCode, "->", newCode)
    }
  }
  // Ensure all default languages are enabled
  await Languages.updateMany(
    { code: { $in: defaultLanguageCodes } },
    { $set: { isActive: true } }
  )
  // Backfill aliases for canonical codes that have a default alias list
  for (const [code, aliasList] of Object.entries(defaultLanguageAliases)) {
    const doc = await Languages.findOne({ code })
    if (doc && (!doc.aliases || doc.aliases.length === 0)) {
      await Languages.updateOne({ code }, { $set: { aliases: aliasList } })
      console.log("Backfilled aliases for language:", code)
    }
  }
}

app.get("/api/diss/languages", verifyToken, async (req, res) => {
  try {
    await seedLanguagesIfEmpty()
    const list = await Languages.find().sort({ createdAt: 1 }).lean()
    res.json(list)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.post("/api/diss/languages", checkPermissions(["manage_diss_languages"]), async (req, res) => {
  try {
    const { name, code, isActive = true, aliases } = req.body || {}
    if (!name || !code) {
      return res.status(400).json({ message: "name va code majburiy" })
    }
    const existing = await Languages.findOne({ code: code.trim() })
    if (existing) {
      return res.status(400).json({ message: "Bunday kodli til mavjud" })
    }
    const doc = await Languages.create({
      name: name.trim(),
      code: code.trim(),
      isActive: !!isActive,
      aliases: Array.isArray(aliases) ? aliases.map(a => String(a).trim()).filter(Boolean) : [],
    })
    res.status(201).json(doc)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.put("/api/diss/languages/:id", checkPermissions(["manage_diss_languages"]), async (req, res) => {
  try {
    const id = req.params.id
    const { name, code, isActive, aliases } = req.body || {}
    const update = {}
    if (name !== undefined) update.name = name.trim()
    if (code !== undefined) update.code = code.trim()
    if (isActive !== undefined) update.isActive = !!isActive
    if (aliases !== undefined) update.aliases = Array.isArray(aliases) ? aliases.map(a => String(a).trim()).filter(Boolean) : []
    const doc = await Languages.findByIdAndUpdate(id, update, { new: true })
    if (!doc) return res.status(404).json({ message: "Topilmadi" })
    res.json(doc)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.delete("/api/diss/languages/:id", checkPermissions(["manage_diss_languages"]), async (req, res) => {
  try {
    const doc = await Languages.findByIdAndDelete(req.params.id)
    if (!doc) return res.status(404).json({ message: "Topilmadi" })
    res.json({ message: "O'chirildi" })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Seed fields (soha) from content/soha.json only when DB has no data; after that all data is from DB
const seedFieldsIfEmpty = async () => {
  const count = await Fields.countDocuments()
  if (count > 0) return
  const sohaPath = path.join(__dirname, "content", "soha.json")
  if (!fs.existsSync(sohaPath)) {
    console.warn("content/soha.json not found, fields collection not seeded")
    return
  }
  const sohaList = JSON.parse(fs.readFileSync(sohaPath, "utf8"))
  if (Array.isArray(sohaList) && sohaList.length > 0) {
    await Fields.insertMany(sohaList.map(({ code, name }) => ({ code, name })))
    console.log("Seeded fields (soha) from content/soha.json:", sohaList.length, "items")
  }
}

app.get("/api/diss/fields", verifyToken, async (req, res) => {
  try {
    await seedFieldsIfEmpty()
    const list = await Fields.find().sort({ code: 1 }).lean()
    res.json(list)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.post("/api/diss/fields", checkPermissions(["manage_diss_fields"]), async (req, res) => {
  try {
    const { code, name } = req.body || {}
    if (!code || !name) {
      return res.status(400).json({ message: "code va name majburiy" })
    }
    const existing = await Fields.findOne({ code: String(code).trim() })
    if (existing) {
      return res.status(400).json({ message: "Bunday kodli soha mavjud" })
    }
    const doc = await Fields.create({
      code: String(code).trim(),
      name: String(name).trim()
    })
    res.status(201).json(doc)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.put("/api/diss/fields/:id", checkPermissions(["manage_diss_fields"]), async (req, res) => {
  try {
    const id = req.params.id
    const { code, name } = req.body || {}
    const update = {}
    if (code !== undefined) update.code = String(code).trim()
    if (name !== undefined) update.name = String(name).trim()
    const doc = await Fields.findByIdAndUpdate(id, update, { new: true })
    if (!doc) return res.status(404).json({ message: "Topilmadi" })
    res.json(doc)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.delete("/api/diss/fields/:id", checkPermissions(["manage_diss_fields"]), async (req, res) => {
  try {
    const doc = await Fields.findByIdAndDelete(req.params.id)
    if (!doc) return res.status(404).json({ message: "Topilmadi" })
    res.json({ message: "O'chirildi" })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

app.post("/api/diss/upload", verifyToken, upload.single("demo[]"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded or invalid file format" })
  }

  res.status(200).json({
    message: "File uploaded successfully",
    file: req.file,
  })
})

// Escape special regex characters so search term is matched literally
function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

app.get("/api/diss_list/:page?", checkPermissions(["view_dissertations"]), async (req, res) => {
  try {
    const page = Number.parseInt(req.params.page, 10) || 1
    const limit = Math.min(Number.parseInt(req.query.limit, 10) || 30, 100)
    const skip = (page - 1) * limit
    const search = (req.query.search || "").trim()

    const filter = {}
    if (search) {
      const pattern = escapeRegex(search)
      const regex = { $regex: pattern, $options: "i" }
      filter.$or = [
        { code: regex },
        { title: regex },
        { author: regex },
      ]
    }

    const [results, total] = await Promise.all([
      Documents.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("title uuid author code is_deleted filename")
        .lean(),
      Documents.countDocuments(filter)
    ])

    res.json({ results, total })
  } catch (error) {
    res.status(500).json({ error: "Error fetching research works", details: error.message })
  }
})

app.get("/api/diss_info/:uuid?", checkPermissions(["view_dissertations"]), async (req, res) => {
  try {
    const uuid = req.params.uuid
    const result = await Documents.findOne({ uuid: uuid })
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: "Error fetching research works", details: error.message })
  }
})

const folderplace = process.env.DISS_STORAGE_PATH || path.resolve(__dirname, "goal")
const backupFolder = path.resolve(__dirname, "backup")
const uploadFolder = uploadsDir

app.get("/api/diss_file/:uuid", checkPermissions(["download_dissertation"]), (req, res) => {
  const uuid = req.params.uuid
  const filePath = path.join(folderplace, `${uuid}.pdf`)

  if (fs.existsSync(filePath)) {
    res.setHeader("Content-Type", "application/pdf")
    res.setHeader("Content-Disposition", `inline; filename="${uuid}.pdf"`)
    res.sendFile(filePath)
  } else {
    res.status(404).json({ error: "File not found" })
  }
})

app.post("/api/diss_save/:uuid", checkPermissions(["edit_dissertation"]), async (req, res) => {
  try {
    const requestData = req.body
    const uuid = req.params.uuid

    // level and type are already correctly set from frontend
    // level = academic degree (from levels collection)
    // type = document type (dissertatisya/avtoreferat)

    // Store original uploaded filename before converting to UUID-based name
    let originalUploadedFilename = null
    if (requestData.filename) {
      originalUploadedFilename = requestData.filename
      requestData.filename = `${uuid}.pdf`
    }

    // Get the existing document before updating
    const existingDocument = await Documents.findOne({ uuid })

    const document = await Documents.findOneAndUpdate({ uuid }, requestData, { new: true, upsert: false })

    if (!document) {
      return res.status(404).json({ error: `Document with UUID ${uuid} not found` })
    }

    // Handle file operations when user uploaded a new file (edit: replace existing file)
    if (originalUploadedFilename) {
      const sourceFilePath = path.join(uploadFolder, path.basename(originalUploadedFilename))
      const destinationFilePath = path.join(folderplace, `${uuid}.pdf`)

      if (!fs.existsSync(sourceFilePath)) {
        console.error(`Uploaded file not found at: ${sourceFilePath}`)
        return res.status(400).json({
          error: "Yuklangan fayl topilmadi",
          details: "Faylni qayta yuklab, Saqlash ni bosing.",
        })
      }

      // Backup the old file if it exists
      const oldFilePath = path.join(folderplace, `${uuid}.pdf`)
      if (fs.existsSync(oldFilePath)) {
        try {
          if (!fs.existsSync(backupFolder)) {
            fs.mkdirSync(backupFolder, { recursive: true })
          }
          const timestamp = Date.now()
          const backupFilePath = path.join(backupFolder, `${uuid}_${timestamp}.pdf`)
          fs.copyFileSync(oldFilePath, backupFilePath)
          console.log(`Old file backed up to: ${backupFilePath}`)
        } catch (backupError) {
          console.error("Error backing up old file:", backupError)
        }
      }

      try {
        if (!fs.existsSync(folderplace)) {
          fs.mkdirSync(folderplace, { recursive: true })
        }
        fs.copyFileSync(sourceFilePath, destinationFilePath)
        console.log(`File copied to: ${destinationFilePath}`)
        if (!fs.existsSync(destinationFilePath)) {
          throw new Error(`File copy verification failed`)
        }
      } catch (error) {
        console.error("Error copying file to storage:", error)
        return res.status(500).json({ error: `Faylni saqlashda xatolik: ${error.message}` })
      }
    }

    res.json({
      ok: "Document updated successfully",
      uuid: uuid,
    })
  } catch (error) {
    console.error("Error during update operation:", error)
    res.status(500).json({ error: "Failed to update data: " + error.message })
  }
})

app.post("/api/diss_save", checkPermissions(["add_dissertation"]), async (req, res) => {
  try {
    const requestData = req.body
    const generatedUuid = uuidv4()
    const originalFilename = requestData.filename

    // level and type are already correctly set from frontend
    // level = academic degree (from levels collection)
    // type = document type (dissertatisya/avtoreferat)

    requestData.uuid = generatedUuid
    requestData.owner_id = 1

    // Only set filename if a file was actually uploaded
    if (originalFilename) {
      requestData.filename = `${generatedUuid}.pdf`
    }

    const document = new Documents(requestData)
    const saveStatus = await document.save()

    // Handle file operations if there's a filename (file uploading is optional)
    if (saveStatus && originalFilename) {
      const sourceFilePath = path.join(uploadFolder, originalFilename)
      const destinationFilePath = path.join(folderplace, `${generatedUuid}.pdf`)

      try {
        if (!fs.existsSync(folderplace)) {
          fs.mkdirSync(folderplace, { recursive: true })
        }

        fs.copyFileSync(sourceFilePath, destinationFilePath)
        console.log(`File copied successfully to: ${destinationFilePath}`)

        // Verify the file was actually copied
        if (fs.existsSync(destinationFilePath)) {
          console.log(`✅ File verified at destination: ${destinationFilePath}`)
        } else {
          console.error(`❌ File copy verification failed: ${destinationFilePath}`)
        }
      } catch (error) {
        console.error("Error copying file to storage:", error)
        // Fail the save operation if file copy fails
        throw new Error(`Failed to save file: ${error.message}`)
      }
    }

    res.json({
      ok: "Document saved successfully",
      uuid: generatedUuid,
    })
  } catch (error) {
    console.error("Error during save operation:", error)
    res.status(500).json({ error: "Failed to save data: " + error.message })
  }
})

const createTicketsRoutes = () => {
  const express = require("express")
  const QRCode = require("qrcode")
  const router = express.Router()

  function generateTicketId(ticketNumber) {
    return `IQ${ticketNumber.toString().padStart(10, "0")}`
  }

  async function getNextGlobalTicketNumber(branchId) {
    try {
      const lastUser = await LibraryUsers.findOne({ branchId }).sort({ globalTicketNumber: -1 })
      return lastUser ? lastUser.globalTicketNumber + 1 : 1
    } catch (error) {
      console.error("Error getting next global ticket number:", error)
      return 1
    }
  }

  function normalizeToCalendarDay(date = new Date()) {
    const normalized = new Date(date)
    normalized.setHours(0, 0, 0, 0)
    return normalized
  }

  function getTodayNormalized() {
    return normalizeToCalendarDay(new Date())
  }

  async function hasTicketForToday(passport, branchId) {
    try {
      const todayNormalized = getTodayNormalized()
      console.log(`🔍 Checking if ${passport} has ticket for calendar day: ${todayNormalized.toISOString()}`)

      const todaysTicket = await Tickets.findOne({
        branchId,
        passport: passport,
        date: todayNormalized,
      }).sort({ createdAt: -1 })

      if (todaysTicket) {
        console.log(`✅ FOUND TODAY'S TICKET: ${todaysTicket.ticketId} (date: ${todaysTicket.date.toISOString()})`)
        return todaysTicket
      }

      console.log(`❌ NO TICKET FOR TODAY (calendar day)`)
      return null
    } catch (error) {
      console.error("Error checking today's ticket:", error)
      return null
    }
  }

  async function getNextDailyOrderNumber(branchId) {
    try {
      const todayNormalized = getTodayNormalized()
      console.log(`📊 Getting daily order number for calendar day: ${todayNormalized.toISOString()}`)

      const todayTickets = await Tickets.find({
        branchId,
        date: todayNormalized,
      })

      console.log(`Found ${todayTickets.length} tickets for today (calendar day)`)

      if (todayTickets.length === 0) {
        console.log("No tickets for today, returning order number 1")
        return 1
      }

      const maxOrderNumber = Math.max(...todayTickets.map((t) => t.dailyOrderNumber || 0))
      const nextNumber = maxOrderNumber + 1

      console.log(`Max order number today: ${maxOrderNumber}, next will be: ${nextNumber}`)
      return nextNumber
    } catch (error) {
      console.error("Error getting next daily order number:", error)
      return 1
    }
  }

  Tickets.collection.createIndex({ date: 1, createdAt: -1 }, { name: "tickets_date_created" }).catch((error) => {
    const alreadyExists = error.code === 85 || error.code === 86 || /already exists/i.test(error.message || "")
    if (!alreadyExists) console.error("Ticket date index:", error.message)
  })

  const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

  const parseDayRange = (value) => {
    const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (!match) return null
    const start = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    if (Number.isNaN(start.getTime())) return null
    const end = new Date(start)
    end.setDate(end.getDate() + 1)
    return { $gte: start, $lt: end }
  }

  router.get("/", checkPermissions(["view_tickets"]), requireBranch, async (req, res) => {
    try {
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
      const limit = Math.min(300, Math.max(1, Number.parseInt(req.query.limit, 10) || 30))
      const skip = (page - 1) * limit
      const filter = { branchId: req.branchId }
      const day = parseDayRange(req.query.date)
      if (day) filter.date = day

      const search = String(req.query.search || "").trim().slice(0, 80)
      if (search) {
        const pattern = new RegExp(escapeRegex(search), "i")
        filter.$or = [{ ticketId: pattern }, { fullname: pattern }, { passport: pattern }]
      }

      const [tickets, total] = await Promise.all([
        Tickets.find(filter)
          .select("ticketId fullname passport dailyOrderNumber date createdAt isUpdate nameChanged")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Tickets.countDocuments(filter),
      ])

      res.json({
        tickets,
        total,
        page,
        totalPages: Math.ceil(total / limit),
      })
    } catch (error) {
      console.error("Error fetching tickets:", error)
      res.status(500).json({ error: error.message })
    }
  })

  router.get("/:id", checkPermissions(["view_tickets"]), requireBranch, async (req, res) => {
    try {
      const ticket = await Tickets.findOne({ branchId: req.branchId, ticketId: req.params.id }).sort({ createdAt: -1 })
      if (!ticket) {
        return res.status(404).json({ error: "Chipta topilmadi" })
      }
      res.json(ticket)
    } catch (error) {
      console.error("Error fetching ticket:", error)
      res.status(500).json({ error: error.message })
    }
  })

  router.get("/user/:passport", checkPermissions(["view_tickets"]), requireBranch, async (req, res) => {
    try {
      const user = await LibraryUsers.findOne({ branchId: req.branchId, passport: req.params.passport })
      if (!user) {
        return res.status(404).json({ error: "Foydalanuvchi topilmadi" })
      }
      res.json(user)
    } catch (error) {
      console.error("Error fetching user:", error)
      res.status(500).json({ error: error.message })
    }
  })

  router.post("/", checkPermissions(["create_tickets"]), requireBranch, async (req, res) => {
    try {
      const { fullname, passport } = req.body

      if (!fullname || !passport) {
        return res.status(400).json({ error: "Ism va pasport ma'lumotlari talab qilinadi" })
      }

      const passportRegex = /^[A-Z]{2}\d{7}$/
      if (!passportRegex.test(passport.replace(/\s/g, ""))) {
        return res.status(400).json({ error: "Pasport formati noto'g'ri" })
      }

      const cleanPassport = passport.trim()
      const cleanFullname = fullname.trim()

      console.log(`\n🎫 TICKET REQUEST for passport: ${cleanPassport}`)
      console.log(`📅 Current time: ${new Date().toISOString()}`)

      const todaysTicket = await hasTicketForToday(cleanPassport, req.branchId)
      if (todaysTicket) {
        console.log(`🚫 USER ALREADY HAS TICKET FOR TODAY (calendar day)`)
        return res.status(200).json({
          ticketId: todaysTicket.ticketId,
          message: "Bu foydalanuvchi bugun allaqachon chipta olgan. Bugungi chipta ko'rsatilmoqda.",
          isExisting: true,
          existingTicket: todaysTicket,
        })
      }

      let libraryUser = await LibraryUsers.findOne({ branchId: req.branchId, passport: cleanPassport })
      let isUpdate = false
      let nameChanged = false

      if (libraryUser) {
        console.log(`👤 EXISTING USER: ${libraryUser.ticketId} (ID remains same)`)
        isUpdate = true
        nameChanged = libraryUser.fullname !== cleanFullname

        if (nameChanged) {
          console.log(`📝 NAME CHANGED: "${libraryUser.fullname}" -> "${cleanFullname}"`)
          libraryUser.fullname = cleanFullname
          libraryUser.updatedAt = new Date()
          await libraryUser.save()
        }
      } else {
        console.log(`🆕 NEW USER - CREATING`)
        const globalTicketNumber = await getNextGlobalTicketNumber(req.branchId)
        const ticketId = generateTicketId(globalTicketNumber)

        libraryUser = new LibraryUsers({
          branchId: req.branchId,
          passport: cleanPassport,
          fullname: cleanFullname,
          ticketId: ticketId,
          globalTicketNumber: globalTicketNumber,
          ticketHistory: [],
        })

        await libraryUser.save()
        console.log(`✅ NEW USER CREATED: ${libraryUser.ticketId}`)
      }

      const dailyOrderNumber = await getNextDailyOrderNumber(req.branchId)
      const ticketDate = getTodayNormalized()

      console.log(`📅 TICKET DATE (normalized): ${ticketDate.toISOString()}`)
      console.log(`🔢 DAILY ORDER NUMBER: ${dailyOrderNumber}`)
      console.log(`🎫 TICKET ID (remains same): ${libraryUser.ticketId}`)

      libraryUser.ticketHistory.push({
        date: ticketDate,
        dailyOrderNumber: dailyOrderNumber,
        createdAt: new Date(),
      })
      await libraryUser.save()

      const newTicketEntry = new Tickets({
        branchId: req.branchId,
        ticketId: libraryUser.ticketId,
        passport: cleanPassport,
        fullname: cleanFullname,
        date: ticketDate,
        dailyOrderNumber: dailyOrderNumber,
        globalTicketNumber: libraryUser.globalTicketNumber,
        isUpdate: isUpdate,
        nameChanged: nameChanged,
      })

      await newTicketEntry.save()
      console.log(`✅ NEW TICKET ENTRY CREATED: ${newTicketEntry._id}`)
      console.log(`   - Ticket date (normalized): ${newTicketEntry.date.toISOString()}`)
      console.log(`   - Created at (actual): ${newTicketEntry.createdAt.toISOString()}`)

      const message = isUpdate
        ? nameChanged
          ? "Chipta yangilandi va ism o'zgartirildi"
          : "Mavjud foydalanuvchi uchun yangi chipta yaratildi"
        : "Yangi foydalanuvchi va chipta yaratildi"

      res.status(201).json({
        ticketId: libraryUser.ticketId,
        message: message,
        isUpdate: isUpdate,
        nameChanged: nameChanged,
      })
    } catch (error) {
      console.error("❌ Error creating ticket:", error)
      res.status(500).json({ error: error.message })
    }
  })

  router.get("/:id/qr", checkPermissions(["view_tickets"]), requireBranch, async (req, res) => {
    try {
      const ticket = await Tickets.findOne({ branchId: req.branchId, ticketId: req.params.id }).sort({ createdAt: -1 })
      if (!ticket) {
        return res.status(404).json({ error: "Chipta topilmadi" })
      }

      const qrData = ticket.ticketId
      const qrCode = await QRCode.toDataURL(qrData, {
        width: 400,
        margin: 1,
        color: {
          dark: "#000000",
          light: "#FFFFFF",
        },
      })

      res.json({ qrCode })
    } catch (error) {
      console.error("Error generating QR code:", error)
      res.status(500).json({ error: error.message })
    }
  })

  router.get("/count/:passport", checkPermissions(["view_tickets"]), requireBranch, async (req, res) => {
    try {
      const user = await LibraryUsers.findOne({ branchId: req.branchId, passport: req.params.passport })
      const count = user ? user.ticketHistory.length : 0
      res.json({ count })
    } catch (error) {
      console.error("Error getting ticket count:", error)
      res.status(500).json({ error: error.message })
    }
  })

  router.delete("/:id", checkPermissions(["create_tickets"]), requireBranch, async (req, res) => {
    try {
      const ticket = await Tickets.findOneAndDelete({ branchId: req.branchId, ticketId: req.params.id })
      if (!ticket) {
        return res.status(404).json({ error: "Chipta topilmadi" })
      }
      res.json({ message: "Chipta o'chirildi" })
    } catch (error) {
      console.error("Error deleting ticket:", error)
      res.status(500).json({ error: error.message })
    }
  })

  return router
}

const authRoutes = require("./routes/auth.routes")(vakolat, JWT_SECRET)
const branchesRoutes = require("./routes/branches.routes")(vakolat)
const expertRoutes = require("./routes/experts.routes")(vakolat, JWT_SECRET)
const staffDepartmentRoutes = require("./routes/staff-departments.routes")(vakolat)
const staffPositionRoutes = require("./routes/staff-positions.routes")(vakolat)
const memberCategoryRoutes = require("./routes/member-categories.routes")(vakolat)
const memberCompanyRoutes = require("./routes/member-companies.routes")(vakolat)
const contestantRoutes = require("./routes/contestants.routes")(vakolat)
const ratingRoutes = require("./routes/ratings.routes")(vakolat)
const adminRoutes = require("./routes/admin.routes")(vakolat, JWT_SECRET, PlausibleCache)
const surveyRoutes = require("./routes/survey.routes")(vakolat)
const permissionsRoutes = require("./routes/permissions.routes")(Permission, PermissionGroup, User, JWT_SECRET)
const auditRoutes = require("./routes/audit.routes")(vakolat)
const tvRoutes = require("./routes/tv.routes")(nazorat, vakolat)
const videoRoutes = require("./routes/videos.routes")()
const visitsRoutes = require("./routes/visits.routes")(nazorat)
const tashrifRoutes = require("./routes/tashrif.routes")(nazorat)
const membersRoutes = require("./routes/members.routes")(nazorat, vakolat)
const onlineRegistrantsRoutes = require("./routes/online-registrants.routes")(vakolat, nazorat)
const membersPaymentRoutes = require("./routes/members-payment.routes")(nazorat, vakolat)
const systemRoutes = require("./routes/system.routes")(vakolat)
const ipAccessRoutes = require("./routes/ip-access.routes")(yoqlama)
const dissStatisticsRoutes = require("./routes/diss-statistics.routes")(yoqlama, { Documents })
const searchStatsRoutes = require("./routes/search-stats.routes")()

app.use("/", authRoutes)
app.use("/api/branches", branchesRoutes)
app.use("/api/experts", expertRoutes)
app.use("/api/staff-departments", staffDepartmentRoutes)
app.use("/api/staff-positions", staffPositionRoutes)
app.use("/api/member-categories", memberCategoryRoutes)
app.use("/api/member-companies", memberCompanyRoutes)
app.use("/api/contestants", contestantRoutes)
app.use("/api/ratings", ratingRoutes)
app.use("/api/admin", adminRoutes)
app.use("/api/admin", permissionsRoutes)
app.use("/api/admin", auditRoutes)
app.use("/survey", surveyRoutes)
app.use("/api/tv", tvRoutes)
app.use("/api/videos", videoRoutes)
app.use("/api/tickets", createTicketsRoutes())
app.use("/api/visits", visitsRoutes)
app.use("/api/tashrif", tashrifRoutes)
app.use("/api/members", membersRoutes)
app.use("/api/online-registrants", onlineRegistrantsRoutes)
app.use("/api/members/payment", membersPaymentRoutes)
app.use("/api/system", systemRoutes)
app.use("/api/ip-access", ipAccessRoutes)
app.use("/api/diss/statistics", dissStatisticsRoutes)
app.use("/api/search-stats", searchStatsRoutes)

app.use(
  "/rolik",
  express.static(path.join(__dirname, "public/rolik"), {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith(".mp4")) {
        res.setHeader("Content-Type", "video/mp4")
      } else if (filePath.endsWith(".avi")) {
        res.setHeader("Content-Type", "video/x-msvideo")
      } else if (filePath.endsWith(".mov")) {
        res.setHeader("Content-Type", "video/quicktime")
      } else if (filePath.endsWith(".mkv")) {
        res.setHeader("Content-Type", "video/x-matroska")
      } else if (filePath.endsWith(".webm")) {
        res.setHeader("Content-Type", "video/webm")
      } else if (filePath.endsWith(".m4v")) {
        res.setHeader("Content-Type", "video/x-m4v")
      } else if (filePath.endsWith(".3gp")) {
        res.setHeader("Content-Type", "video/3gpp")
      } else if (filePath.endsWith(".flv")) {
        res.setHeader("Content-Type", "video/x-flv")
      }

      res.setHeader("Accept-Ranges", "bytes")
      res.setHeader("Cache-Control", "public, max-age=3600")
    },
  }),
)

app.post("/api/public/online-registrants", async (req, res) => {
  try {
    const secret = req.body?.secret || req.headers["x-api-key"]
    const expectedSecret = process.env.ONLINE_REGISTRATION_SECRET

    if (!expectedSecret || !secret || secret !== expectedSecret) {
      console.log(`🚫 UNAUTHORIZED ONLINE REGISTRANT ATTEMPT: ${req.ip}`)
      return res.status(401).json({
        error: "Ruxsat berilmagan",
        message: "Unauthorized access. Invalid or missing secret key.",
      })
    }

    const payload = { ...req.body }
    delete payload.secret

    const { member } = await onlineRegistrantsRoutes.createOnlineRegistrant(payload)
    res.status(201).json({ success: true, member })
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.error || error.message })
    }
    console.error("Error creating online registrant via public API:", error)
    res.status(500).json({ error: "Error creating online registrant", details: error.message })
  }
})

app.post("/api/public/check-ticket", async (req, res) => {
  try {
    const { ticketId, secret } = req.body

    if (!secret || secret !== "simsim") {
      console.log(`🚫 UNAUTHORIZED ACCESS ATTEMPT: ${req.ip} - Wrong or missing secret`)
      return res.status(401).json({
        error: "Ruxsat berilmagan",
        message: "Unauthorized access. Invalid or missing secret key.",
      })
    }

    if (!ticketId) {
      return res.status(400).json({
        error: "Chipta ID talab qilinadi",
        message: "Ticket ID is required in request body",
      })
    }

    const ticketIdRegex = /^IQ\d{10}$/
    if (!ticketIdRegex.test(ticketId)) {
      return res.status(400).json({
        error: "Chipta ID formati noto'g'ri",
        message: "Invalid ticket ID format. Expected format: IQ1234567890",
      })
    }

    console.log(`🔍 AUTHORIZED TICKET CHECK: ${ticketId} from ${req.ip}`)

    const ticket = await Tickets.findOne({ ticketId: ticketId }).sort({ createdAt: -1 })

    if (!ticket) {
      return res.status(404).json({
        error: "Chipta topilmadi",
        message: "Ticket not found",
        ticketId: ticketId,
      })
    }

    const response = {
      success: true,
      ticket: {
        ticketId: ticket.ticketId,
        fullname: ticket.fullname,
        date: ticket.date,
        dailyOrderNumber: ticket.dailyOrderNumber,
        isValid: true,
      },
      message: "Chipta topildi",
    }

    console.log(`✅ TICKET FOUND: ${ticket.ticketId} - ${ticket.fullname} (authorized access)`)
    res.json(response)
  } catch (error) {
    console.error("Error checking ticket:", error)
    res.status(500).json({
      error: "Server xatosi",
      message: "Internal server error while checking ticket",
    })
  }
})
const APP_ENV_ALIASES = {
  production: "prod",
  prod: "prod",
  preview: "preview",
  development: "dev",
  dev: "dev",
}
const appEnvRaw = String(process.env.APP_ENV || process.env.NODE_ENV || "dev").trim().toLowerCase()
const appEnv = APP_ENV_ALIASES[appEnvRaw] || "dev"
const serveBuiltClient = appEnv === "prod" || appEnv === "preview"

if (serveBuiltClient) {
  console.log(appEnv === "prod" ? "PROD" : "PREVIEW")
  const distPath = path.join(__dirname, "dist")
  app.use(express.static(distPath))

  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"))
  })
} else {
  console.log("DEV")
  const VITE_ORIGIN = "http://127.0.0.1:7005"
  const VITE_READY_TTL_MS = 5000
  let viteReadyUntil = 0

  const isBackendRoute = (p) => {
    if (p.startsWith("/api") || p.startsWith("/survey") || p.startsWith("/rolik")) return true
    // POST /auth is the login API. /auth/login, /auth/access, and /auth/error are Vue pages.
    return p === "/auth"
  }

  const isHtmlNavigation = (req) => {
    if (req.method !== "GET" && req.method !== "HEAD") return false
    const accept = String(req.headers.accept || "")
    return accept.includes("text/html")
  }

  const probeVite = () =>
    new Promise((resolve) => {
      const req = http.get(VITE_ORIGIN + "/", { timeout: 300 }, (res) => {
        res.resume()
        resolve(true)
      })
      req.on("timeout", () => {
        req.destroy()
        resolve(false)
      })
      req.on("error", () => resolve(false))
    })

  const ensureViteReady = async () => {
    if (Date.now() < viteReadyUntil) return true
    const ok = await probeVite()
    if (ok) viteReadyUntil = Date.now() + VITE_READY_TTL_MS
    else viteReadyUntil = 0
    return ok
  }

  const sendViteWaitPage = (res) => {
    res.status(503).set("Retry-After", "2").type("html").send(`<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta http-equiv="refresh" content="2" />
  <title>Profilaktika</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center;
      font-family: "Segoe UI", Tahoma, sans-serif;
      background: linear-gradient(160deg, #f3f6f9 0%, #e8eef4 55%, #f7f4ef 100%);
      color: #1f2a33;
    }
    .card { width: min(440px, 92vw); text-align: center; padding: 2rem 1.5rem; }
    h1 { font-size: 1.25rem; font-weight: 650; line-height: 1.45; margin: 0 0 0.75rem; }
    .status { margin: 0 0 1.5rem; color: #5a6b78; font-size: 0.95rem; min-height: 1.4em; }
    .bar {
      height: 10px; border-radius: 999px; background: #d7e0e8; overflow: hidden;
      box-shadow: inset 0 1px 2px rgba(0,0,0,.06);
    }
    .fill {
      height: 100%; width: 8%; border-radius: inherit;
      background: linear-gradient(90deg, #2f6fed, #4aa3ff);
      transition: width .35s ease;
    }
  </style>
</head>
<body>
  <main class="card">
    <h1>Profilaktika ishlari ketmoqda, birozdan keyin ishga tushadi.</h1>
    <p class="status" id="status">Tayyorlanmoqda…</p>
    <div class="bar" aria-hidden="true"><div class="fill" id="fill"></div></div>
  </main>
  <script>
    (function () {
      var statuses = ["Tayyorlanmoqda…", "Yuklanmoqda…", "Deyarli tayyor…"];
      var statusEl = document.getElementById("status");
      var fill = document.getElementById("fill");
      var pct = 8;
      var i = 0;
      setInterval(function () {
        i = (i + 1) % statuses.length;
        statusEl.textContent = statuses[i];
      }, 1400);
      setInterval(function () {
        if (pct < 90) {
          pct += Math.max(1, Math.round((90 - pct) * 0.08));
          fill.style.width = pct + "%";
        }
      }, 400);
      setTimeout(function () { location.reload(); }, 1500);
    })();
  </script>
</body>
</html>`)
  }

  const devProxy = createProxyMiddleware({
    target: VITE_ORIGIN,
    changeOrigin: true,
    ws: true,
    on: {
      error(err, req, res) {
        viteReadyUntil = 0
        if (res && !res.headersSent && typeof res.writeHead === "function") {
          if (isHtmlNavigation(req)) return sendViteWaitPage(res)
          res.writeHead(503, { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "2" })
          return res.end("Vaqtincha mavjud emas")
        }
      },
    },
  })

  app.use("/", async (req, res, next) => {
    const p = req.path || ""
    if (isBackendRoute(p)) return next()

    const ready = await ensureViteReady()
    if (ready) return devProxy(req, res, next)

    if (isHtmlNavigation(req)) return sendViteWaitPage(res)
    res.status(503).set("Retry-After", "2").type("text").send("Vaqtincha mavjud emas")
  })
}

const PORT = Number(process.env.PORT) || 7070

app.listen(PORT, "0.0.0.0", async () => {
  console.log(`Server is running on \x1b[34mhttp://localhost:${PORT}\x1b[0m`)
  try {
    await ensureDefaultBranch({
      Branch,
      User,
      nazorat,
      vakolat,
      StaffDepartment,
      StaffPosition,
      MemberCategory,
      MemberCompany,
      PaymentAccount,
      PaymentTransaction,
      PaymentService,
      PaymentDepartment,
      UserDepartment,
      PaymentServiceProvision,
      SystemSettings,
      AuditLog,
    })
    await ensureDefaultStaffDepartment({ StaffDepartment })
    await ensureStaffPositionsSeed({ StaffPosition })
    await migrateStaffPositionSortOrderToOneBased({ StaffPosition })
    await ensureMemberCategoriesSeed({ MemberCategory, Branch })
    await ensureMemberCompaniesSeed({ MemberCompany })
    await ensureBranchesHaveMainCategories({ Branch, MemberCategory })
  } catch (e) {
    console.error("DB seed (branch / staff / categories):", e)
  }
})

module.exports = {
  Documents,
  Categories,
  Levels,
  LibraryUsers,
  Tickets,
  WebsiteRating,
  AutoRating,
  UserRating,
  SurveyVote,
  PlausibleCache,
  User,
  Contestant,
  Permission,
  PermissionGroup,
}
