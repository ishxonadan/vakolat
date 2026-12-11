const express = require("express")
const { verifyToken, checkPermissions, requireBranch } = require("../src/middleware/auth.middleware")

module.exports = (vakolat) => {
  const router = express.Router()
  const SystemSettings = vakolat.model("SystemSettings")

  const getOrCreateSettings = async (branchId) => {
    let doc = await SystemSettings.findOne({ branchId })
    if (!doc) {
      try {
        doc = await SystemSettings.create({ branchId, paymentRequireZalForServiceProvision: false })
      } catch (error) {
        if (error?.code !== 11000) throw error
        doc = await SystemSettings.findOne({ branchId })
      }
    }
    return doc
  }

  /** Har qanday tizim foydalanuvchisi (masalan xizmat ko'rsatish sahifasi uchun) */
  router.get("/settings", verifyToken, requireBranch, async (req, res) => {
    try {
      const doc = await getOrCreateSettings(req.branchId)
      res.json({
        paymentRequireZalForServiceProvision: !!doc.paymentRequireZalForServiceProvision,
      })
    } catch (error) {
      console.error("GET /api/system/settings:", error)
      res.status(500).json({ error: "Sozlamalarni olishda xatolik" })
    }
  })

  /** Faqat system_manage (rais middleware orqali ham kiradi) */
  router.put("/settings", checkPermissions(["system_manage"]), requireBranch, async (req, res) => {
    try {
      if (typeof req.body.paymentRequireZalForServiceProvision !== "boolean") {
        return res.status(400).json({
          error: "paymentRequireZalForServiceProvision (boolean) yuborilishi kerak",
        })
      }
      const doc = await getOrCreateSettings(req.branchId)
      doc.paymentRequireZalForServiceProvision = req.body.paymentRequireZalForServiceProvision
      await doc.save()
      res.json({
        paymentRequireZalForServiceProvision: doc.paymentRequireZalForServiceProvision,
      })
    } catch (error) {
      console.error("PUT /api/system/settings:", error)
      res.status(500).json({ error: "Sozlamalarni saqlashda xatolik" })
    }
  })

  return router
}
