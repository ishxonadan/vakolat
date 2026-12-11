module.exports = (vakolat, nazorat) => {
  const express = require("express")
  const router = express.Router()
  const mongoose = require("mongoose")
  const {
    checkPermissions,
    checkAnyPermissions,
    requireBranch,
  } = require("../src/middleware/auth.middleware")
  const { toObjectId } = require("../src/utils/branchContext")
  const {
    buildMemberSearchFilter,
    parseLimit,
    parsePage,
    parseSort,
    userNoSortKey,
  } = require("../src/utils/memberSearchFilter")
  const { positionName, readMemberCategories } = require("../src/data/member-categories.defaults")

  const listSelect = ({ includePhoto = false } = {}) => {
    const select = { PASSWORD: 0 }
    if (!includePhoto) select.PHOTO = 0
    return select
  }

  const memberFields = {
    branchId: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", default: null, index: true },
    USER_NO: String,
    ADDRS: String,
    BIRTHDAY: String,
    CARD_NO: String,
    CARD_STATUS: String,
    CARD_TYPE: String,
    CLASS_CODE: String,
    CMPNY_CODE: String,
    FILE_SIZE: String,
    FULL_CODE: String,
    GRADE_CODE: String,
    INDEM_AMT_SUM: String,
    INDEM_CNT: String,
    INSERT_DATE: String,
    LIB_USE_LDATE: String,
    LOAN_CHECK: String,
    LOAN_CNT: String,
    LOCA: String,
    LOCATION: String,
    MAIL_CHECK: String,
    OVERDUE_AMT_SUM: String,
    OVERDUE_CNT: String,
    PASSWORD: String,
    PHOTO: String,
    PROCESS_DATE: String,
    PROCESS_USER_ID: String,
    RESERVE_CNT: String,
    RN: String,
    SEQUENCE_NO: String,
    SEX: String,
    SMS_CHECK: String,
    STATUS_CODE: String,
    STATUS_NAME: String,
    TEL_NO: String,
    TEMPLATE_CODE: String,
    TEMPLATE_NAME: String,
    TYPE_NAME: String,
    UN_AGREE_FLAG: String,
    UPDATE_DATE: String,
    USER_ID: String,
    USER_NAME: String,
    USER_POSITION: String,
    USER_SEQ_NO: String,
    ZIP_CODE: String,
    cache: Boolean,
    muddat: Number,
    status: Number,
    EMAIL: String,
    PASSPORT_SERIES: String,
    PASSPORT_NUMBER: String,
    PINFL: String,
    NATIONALITY: String,
    UZNEL_SYNCED: Boolean,
    UZNEL_SYNCED_AT: String,
    UZNEL_ORG_ROW: mongoose.Schema.Types.Mixed,
  }

  const OnlineRegistrant = vakolat.model(
    "OnlineRegistrant",
    new mongoose.Schema(memberFields, { collection: "online_registrants" }),
  )

  const CacheUser =
    nazorat.models.CacheUser ||
    nazorat.model("CacheUser", new mongoose.Schema(memberFields, { collection: "cache" }))

  const canViewMembers = [checkAnyPermissions(["view_members", "manage_members"]), requireBranch]
  const canManageMembers = [checkPermissions(["manage_members"]), requireBranch]

  /**
   * Public (secret-protected) registration has no user session: branch comes from
   * payload.branchId / payload.branchCode, ONLINE_REGISTRATION_BRANCH_ID, or the default NLU branch.
   */
  async function resolvePublicBranchId(raw = {}) {
    const Branch = vakolat.model("Branch")
    const explicit = toObjectId(raw.branchId || process.env.ONLINE_REGISTRATION_BRANCH_ID)
    if (explicit) {
      const branch = await Branch.findOne({ _id: explicit, isActive: { $ne: false } }).select("_id").lean()
      if (branch) return branch._id
    }
    const code = String(raw.branchCode || process.env.ONLINE_REGISTRATION_BRANCH_CODE || "NLU")
      .trim()
      .toUpperCase()
    const byCode = await Branch.findOne({ code, isActive: { $ne: false } }).select("_id").lean()
    return byCode ? byCode._id : null
  }

  const USER_NO_PREFIX = "RRR"
  const USER_NO_DIGITS = 6
  const USER_NO_REGEX = /^RRR\d{6}$/

  function formatUserNo(n) {
    return `${USER_NO_PREFIX}${String(n).padStart(USER_NO_DIGITS, "0")}`
  }

  function parseUserNo(userNo) {
    if (!userNo || !USER_NO_REGEX.test(userNo)) return 0
    return Number.parseInt(userNo.slice(USER_NO_PREFIX.length), 10) || 0
  }

  async function generateNextUserNo() {
    const [latestOnline, latestCache] = await Promise.all([
      OnlineRegistrant.findOne({ USER_NO: { $regex: USER_NO_REGEX } })
        .sort({ USER_NO: -1 })
        .select("USER_NO")
        .lean(),
      CacheUser.findOne({ USER_NO: { $regex: USER_NO_REGEX } })
        .sort({ USER_NO: -1 })
        .select("USER_NO")
        .lean(),
    ])

    const next =
      Math.max(parseUserNo(latestOnline?.USER_NO), parseUserNo(latestCache?.USER_NO)) + 1

    return formatUserNo(next)
  }

  function sanitizePayload(raw = {}) {
    const data = { ...raw }
    delete data._id
    delete data.__v
    delete data.secret
    delete data.branchId
    delete data.branchCode
    // USER_NO is always server-assigned (RRR000001, …)
    delete data.USER_NO
    return data
  }

  async function applyCreateDefaults(data) {
    data.USER_NO = await generateNextUserNo()
    if (!data.INSERT_DATE) {
      const now = new Date()
      const p = (n) => String(n).padStart(2, "0")
      data.INSERT_DATE = (
        `${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}`
        + `${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}`
      )
    }
    if (!data.STATUS_CODE) {
      data.STATUS_CODE = "0001"
    }
    return data
  }

  async function syncToCache(data, branchId) {
    const cachePayload = sanitizePayload(data)
    cachePayload.branchId = branchId
    // restore USER_NO after sanitize (create/update always have it)
    cachePayload.USER_NO = data.USER_NO
    cachePayload.ID_NUM = userNoSortKey(data.USER_NO)
    if (cachePayload.USER_POSITION != null) {
      let rows
      try {
        rows = (await readMemberCategories(vakolat.model("MemberCategory"), branchId)).rows
      } catch (error) {
        console.error("Member categories:", error.message)
      }
      cachePayload.USER_POSITION = positionName(cachePayload.USER_POSITION, rows)
    }
    delete cachePayload._id
    await CacheUser.findOneAndUpdate(
      { branchId, USER_NO: cachePayload.USER_NO },
      { $set: cachePayload },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
  }

  /**
   * Create online registrant and upsert into nazorat.cache.
   * Always assigns USER_NO as RRR###### and returns it on member.
   * @param {object} rawData
   * @param {{ branchId?: any }} [options] branchId from req.branchId; omitted for public API (resolved from payload/env/default)
   * @returns {{ member: object }}
   * @throws {{ status: number, error: string }}
   */
  async function createOnlineRegistrant(rawData, options = {}) {
    const payload = sanitizePayload(rawData)
    const branchId = toObjectId(options.branchId) || (await resolvePublicBranchId(rawData))
    if (!branchId) {
      const err = new Error("Branch not found")
      err.status = 400
      err.error = "Filial topilmadi"
      throw err
    }

    if (!payload.USER_NAME || !String(payload.USER_NAME).trim()) {
      const err = new Error("USER_NAME is required")
      err.status = 400
      err.error = "USER_NAME is required"
      throw err
    }

    const maxAttempts = 5
    let lastError = null

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const data = await applyCreateDefaults({ ...payload })
        data.branchId = branchId

        const existingOnline = await OnlineRegistrant.findOne({ branchId, USER_NO: data.USER_NO }).lean()
        if (existingOnline) {
          continue
        }

        const savedMember = await new OnlineRegistrant(data).save()
        await syncToCache(savedMember.toObject ? savedMember.toObject() : savedMember, branchId)

        return { member: savedMember }
      } catch (error) {
        lastError = error
        if (error.code === 11000) {
          continue
        }
        throw error
      }
    }

    const err = new Error(lastError?.message || "Could not allocate USER_NO")
    err.status = 409
    err.error = "Could not allocate unique USER_NO"
    throw err
  }

  router.createOnlineRegistrant = createOnlineRegistrant
  router.resolvePublicBranchId = resolvePublicBranchId

  router.post("/search", ...canViewMembers, async (req, res) => {
    try {
      const page = parsePage(req.body)
      const limit = parseLimit(req.body, { max: req.body.export ? 5000 : 500 })
      const skip = (page - 1) * limit
      let rows
      try {
        rows = (await readMemberCategories(vakolat.model("MemberCategory"), req.branchId)).rows
      } catch (error) {
        console.error("Member categories:", error.message)
      }
      const filter = { ...buildMemberSearchFilter(req.body, undefined, rows), branchId: req.branchId }
      const sort = parseSort(req.body)
      const includePhoto = req.body?.includePhoto === true || req.body?.includePhoto === "true"

      const [members, total] = await Promise.all([
        OnlineRegistrant.find(filter).select(listSelect({ includePhoto })).sort(sort).skip(skip).limit(limit).lean(),
        OnlineRegistrant.countDocuments(filter),
      ])

      res.json({
        members,
        total,
        page,
        totalPages: Math.ceil(total / limit),
      })
    } catch (error) {
      console.error("Error searching online registrants:", error)
      res.status(500).json({ error: "Error searching online registrants", details: error.message })
    }
  })

  router.get("/by-user-no/:userNo", ...canViewMembers, async (req, res) => {
    try {
      const member = await OnlineRegistrant.findOne({ branchId: req.branchId, USER_NO: req.params.userNo })
      if (!member) {
        return res.status(404).json({ error: "Online registrant not found" })
      }
      res.json(member)
    } catch (error) {
      console.error("Error fetching online registrant:", error)
      res.status(500).json({ error: "Error fetching online registrant", details: error.message })
    }
  })

  router.get("/:id", ...canViewMembers, async (req, res) => {
    try {
      const member = await OnlineRegistrant.findOne({ _id: req.params.id, branchId: req.branchId })
      if (!member) {
        return res.status(404).json({ error: "Online registrant not found" })
      }
      res.json(member)
    } catch (error) {
      console.error("Error fetching online registrant:", error)
      res.status(500).json({ error: "Error fetching online registrant", details: error.message })
    }
  })

  router.post("/", ...canManageMembers, async (req, res) => {
    try {
      const { member } = await createOnlineRegistrant(req.body, { branchId: req.branchId })
      res.status(201).json({ success: true, member })
    } catch (error) {
      if (error.status) {
        return res.status(error.status).json({ error: error.error || error.message })
      }
      console.error("Error creating online registrant:", error)
      res.status(500).json({ error: "Error creating online registrant", details: error.message })
    }
  })

  router.put("/:userNo", ...canManageMembers, async (req, res) => {
    try {
      const { userNo } = req.params
      const updateData = sanitizePayload(req.body)

      const result = await OnlineRegistrant.findOneAndUpdate(
        { branchId: req.branchId, USER_NO: userNo },
        { $set: updateData },
        { new: true, runValidators: true },
      )

      if (!result) {
        return res.status(404).json({ error: "Online registrant not found" })
      }

      await syncToCache({ ...result.toObject(), USER_NO: userNo }, req.branchId)

      res.json({ success: true, member: result })
    } catch (error) {
      console.error("Error updating online registrant:", error)
      res.status(500).json({ error: "Error updating online registrant", details: error.message })
    }
  })

  return router
}
