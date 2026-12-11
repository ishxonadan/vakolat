const express = require("express")
const mongoose = require("mongoose")
const { verifyToken, checkUserLevel } = require("../src/middleware/auth.middleware")
const { parsePrefixSequence } = require("../src/utils/branchContext")
const { copyMemberCategoriesFromMain } = require("../src/bootstrap/copy-main-branch-categories")

module.exports = function createBranchesRoutes(vakolat) {
  const router = express.Router()
  const Branch = vakolat.model("Branch")
  const MemberCategory = vakolat.model("MemberCategory")

  function normalizePrefix(raw) {
    return String(raw || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z]/g, "")
      .slice(0, 3)
  }

  function normalizeCode(raw) {
    return String(raw || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "")
      .slice(0, 32)
  }

  router.get("/", verifyToken, async (req, res) => {
    try {
      const isRais = req.user?.level === "rais"
      const filter = isRais ? {} : { isActive: true }
      // Non-rais list is still filtered by auth/branches for assignment UX;
      // rais admin page uses this full list.
      const rows = await Branch.find(filter).sort({ name: 1 }).lean()
      res.json(rows)
    } catch (error) {
      res.status(500).json({ error: error.message })
    }
  })

  router.get("/:id", checkUserLevel("rais"), async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ error: "Invalid id" })
      }
      const row = await Branch.findById(req.params.id).lean()
      if (!row) return res.status(404).json({ error: "Filial topilmadi" })
      res.json(row)
    } catch (error) {
      res.status(500).json({ error: error.message })
    }
  })

  router.post("/", checkUserLevel("rais"), async (req, res) => {
    try {
      const name = String(req.body?.name || "").trim()
      const code = normalizeCode(req.body?.code)
      const city = String(req.body?.city || "").trim()
      const memberIdPrefix = normalizePrefix(req.body?.memberIdPrefix)
      const startAt = Math.max(1, Number(req.body?.memberIdNext) || 1)

      if (!name || !code || memberIdPrefix.length !== 3) {
        return res.status(400).json({
          error: "name, code va 3 harfli memberIdPrefix majburiy",
        })
      }

      const created = await Branch.create({
        name,
        code,
        city,
        memberIdPrefix,
        memberIdNext: startAt,
        isActive: req.body?.isActive !== false,
      })

      // New branches inherit Toifa list from the main (NLU) branch
      await copyMemberCategoriesFromMain({
        Branch,
        MemberCategory,
        targetBranchId: created._id,
      })

      res.status(201).json(created)
    } catch (error) {
      if (error?.code === 11000) {
        return res.status(400).json({ error: "Code yoki ID prefiks allaqachon mavjud" })
      }
      res.status(400).json({ error: error.message })
    }
  })

  router.put("/:id", checkUserLevel("rais"), async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ error: "Invalid id" })
      }
      const branch = await Branch.findById(req.params.id)
      if (!branch) return res.status(404).json({ error: "Filial topilmadi" })

      if (req.body.name !== undefined) branch.name = String(req.body.name).trim()
      if (req.body.code !== undefined) branch.code = normalizeCode(req.body.code)
      if (req.body.city !== undefined) branch.city = String(req.body.city).trim()
      if (req.body.memberIdPrefix !== undefined) {
        const prefix = normalizePrefix(req.body.memberIdPrefix)
        if (prefix.length !== 3) {
          return res.status(400).json({ error: "memberIdPrefix 3 harf bo'lishi kerak" })
        }
        branch.memberIdPrefix = prefix
      }
      if (req.body.memberIdNext !== undefined) {
        const next = Number(req.body.memberIdNext)
        if (!Number.isFinite(next) || next < 1) {
          return res.status(400).json({ error: "memberIdNext noto'g'ri" })
        }
        branch.memberIdNext = Math.floor(next)
      }
      if (req.body.isActive !== undefined) branch.isActive = !!req.body.isActive

      await branch.save()
      res.json(branch)
    } catch (error) {
      if (error?.code === 11000) {
        return res.status(400).json({ error: "Code yoki ID prefiks allaqachon mavjud" })
      }
      res.status(400).json({ error: error.message })
    }
  })

  // Optional: bump next sequence from a sample USER_NO (rais only)
  router.post("/:id/sync-next-from-user-no", checkUserLevel("rais"), async (req, res) => {
    try {
      const branch = await Branch.findById(req.params.id)
      if (!branch) return res.status(404).json({ error: "Filial topilmadi" })
      const parsed = parsePrefixSequence(req.body?.USER_NO)
      if (!parsed || parsed.prefix !== branch.memberIdPrefix) {
        return res.status(400).json({ error: "USER_NO prefiksi filial prefiksiga mos emas" })
      }
      branch.memberIdNext = Math.max(branch.memberIdNext, parsed.sequence + 1)
      await branch.save()
      res.json(branch)
    } catch (error) {
      res.status(500).json({ error: error.message })
    }
  })

  return router
}
