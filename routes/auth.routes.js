const express = require("express")
const mongoose = require("mongoose")
const router = express.Router()
const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")
const { verifyToken, checkUserLevel } = require("../src/middleware/auth.middleware")
const {
  collectPermissionNamesFromPopulatedUser,
  normalizePermissionGroupIds,
} = require("../src/utils/userPermissionNames")
const {
  toObjectId,
  userCanAccessBranch,
  branchIdsFromUserDoc,
} = require("../src/utils/branchContext")

// Export a function that takes the vakolat db connection and JWT_SECRET
module.exports = function(vakolat, JWT_SECRET) {
  const User = vakolat.model("User")
  const Branch = vakolat.model("Branch")

  function summarizeBranch(doc) {
    if (!doc) return null
    return {
      id: String(doc._id),
      name: doc.name,
      code: doc.code,
      city: doc.city || "",
      memberIdPrefix: doc.memberIdPrefix,
      isActive: doc.isActive !== false,
    }
  }

  async function loadBranchesForUser(user) {
    if (!user) return []
    if (user.level === "rais") {
      const rows = await Branch.find({ isActive: true }).sort({ name: 1 }).lean()
      return rows.map(summarizeBranch)
    }
    const ids = branchIdsFromUserDoc(user)
    if (!ids.length) return []
    const rows = await Branch.find({ _id: { $in: ids }, isActive: true }).sort({ name: 1 }).lean()
    return rows.map(summarizeBranch)
  }

  async function resolveLoginBranch(user, requestedBranchId) {
    const branches = await loadBranchesForUser(user)
    if (!branches.length) {
      return { error: "Filial biriktirilmagan", branches }
    }

    const requested = toObjectId(requestedBranchId)
    if (requested) {
      const allowed = branches.find((b) => b.id === String(requested))
      if (!allowed) {
        return { error: "Bu filialga ruxsat yo'q", branches }
      }
      return { branch: allowed, branches, needsPicker: false }
    }

    if (branches.length === 1) {
      return { branch: branches[0], branches, needsPicker: false }
    }

    if (user.skipBranchPrompt && user.preferredBranchId) {
      const preferred = branches.find((b) => b.id === String(user.preferredBranchId))
      if (preferred) {
        return { branch: preferred, branches, needsPicker: false }
      }
    }

    return { branch: null, branches, needsPicker: true }
  }
  
  class Auth {
    constructor(db) {
      this.UserModel = db.model("User")
    }
  
    authenticate = async (nickname, pass) => {
      if (!nickname || typeof nickname !== "string") return false
      // Case-insensitive lookup so "Xodim1" and "xodim1" both work
      const escaped = String(nickname).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      const user = await this.UserModel.findOne({
        nickname: new RegExp("^" + escaped + "$", "i"),
      })
      if (user) {
        if (user.isActive === false) return false
        const match = await bcrypt.compare(pass, user.password)
        return match ? user : false
      }
      return false
    }
  
    generateAccessToken = (user, rememberMe = false, activeBranchId = null) => {
      const payload = {
        id: user._id,
        nickname: user.nickname,
        level: user.level,
        firstname: user.firstname,
        lastname: user.lastname,
      }
      if (activeBranchId) {
        payload.activeBranchId = String(activeBranchId)
      }
      return jwt.sign(payload, JWT_SECRET, { expiresIn: rememberMe ? "12h" : "1h" })
    }
  }
  
  const auth = new Auth(vakolat)
  const { logExplicitAction } = require("../src/services/audit.service")

  async function buildPermissions(userId) {
    try {
      const fullUser = await User.findById(userId)
        .populate({
          path: "permissionGroups",
          populate: { path: "permissions", select: "name isActive" },
        })
        .populate({
          path: "permissionGroup",
          populate: { path: "permissions", select: "name isActive" },
        })
        .lean()
      return collectPermissionNamesFromPopulatedUser(fullUser)
    } catch (_) {
      return []
    }
  }
  
  // Authentication endpoint
  router.post(["/auth", "/api/auth"], async (req, res) => {
    const { nickname, password, rememberMe, branchId } = req.body
    if (!nickname || !password) {
      res.status(401).send("Login yoki parol ko'rsatilmadi")
      return
    }
  
    const user = await auth.authenticate(nickname, password)
    if (user) {
      // Accept boolean true, string "true" (some clients), or 1
      const wantsRemember =
        rememberMe === true || rememberMe === "true" || rememberMe === 1 || rememberMe === "1"

      const resolved = await resolveLoginBranch(user, branchId)
      if (resolved.error && !resolved.needsPicker) {
        return res.status(403).send({
          status: resolved.error,
          error: resolved.error,
          branches: resolved.branches || [],
        })
      }

      const permissions = await buildPermissions(user._id)
      const activeBranch = resolved.branch
      const token = activeBranch
        ? auth.generateAccessToken(user, wantsRemember, activeBranch.id)
        : null

      logExplicitAction(req, user, {
        action: "login",
        entityType: "auth",
        entityId: user._id,
        meta: {
          nickname: user.nickname,
          level: user.level,
          branchId: activeBranch?.id || null,
          needsBranchPicker: !!resolved.needsPicker,
        },
      }).catch(() => {})

      res.status(200).send({
        token,
        user: {
          id: user._id,
          nickname: user.nickname,
          firstname: user.firstname,
          lastname: user.lastname,
          level: user.level,
          preferredBranchId: user.preferredBranchId ? String(user.preferredBranchId) : null,
          skipBranchPrompt: !!user.skipBranchPrompt,
          activeBranchId: activeBranch?.id || null,
        },
        branches: resolved.branches,
        needsBranchPicker: !!resolved.needsPicker,
        activeBranch: activeBranch || null,
        permissions,
        rememberMe: wantsRemember,
        status: "ok",
      })
    } else {
      res.status(403).send({
        status: "Noto'g'ri login yoki parol",
        error: "Noto'g'ri login yoki parol",
      })
    }
  })

  // Complete branch selection after multi-branch login (or switch)
  router.post("/api/auth/select-branch", async (req, res) => {
    try {
      const { nickname, password, rememberMe, branchId, skipBranchPrompt } = req.body
      let user = null
      let wantsRemember = false

      if (req.headers.authorization?.startsWith("Bearer ")) {
        try {
          const decoded = jwt.verify(req.headers.authorization.split(" ")[1], JWT_SECRET)
          user = await User.findById(decoded.id)
          wantsRemember = false
        } catch (_) {
          user = null
        }
      }

      if (!user) {
        if (!nickname || !password) {
          return res.status(401).json({ error: "Login yoki parol ko'rsatilmadi" })
        }
        user = await auth.authenticate(nickname, password)
        if (!user) {
          return res.status(403).json({ error: "Noto'g'ri login yoki parol" })
        }
        wantsRemember =
          rememberMe === true || rememberMe === "true" || rememberMe === 1 || rememberMe === "1"
      }

      const targetId = toObjectId(branchId)
      if (!targetId) {
        return res.status(400).json({ error: "Filial tanlang" })
      }

      const branches = await loadBranchesForUser(user)
      const selected = branches.find((b) => b.id === String(targetId))
      if (!selected) {
        return res.status(403).json({ error: "Bu filialga ruxsat yo'q", branches })
      }

      if (skipBranchPrompt === true || skipBranchPrompt === "true") {
        user.skipBranchPrompt = true
        user.preferredBranchId = targetId
        await user.save()
      }

      const permissions = await buildPermissions(user._id)
      const token = auth.generateAccessToken(user, wantsRemember, selected.id)

      res.json({
        token,
        user: {
          id: user._id,
          nickname: user.nickname,
          firstname: user.firstname,
          lastname: user.lastname,
          level: user.level,
          preferredBranchId: user.preferredBranchId ? String(user.preferredBranchId) : null,
          skipBranchPrompt: !!user.skipBranchPrompt,
          activeBranchId: selected.id,
        },
        branches,
        activeBranch: selected,
        needsBranchPicker: false,
        permissions,
        status: "ok",
      })
    } catch (error) {
      console.error("select-branch error:", error)
      res.status(500).json({ error: "Filialni tanlashda xatolik" })
    }
  })

  router.post("/api/auth/switch-branch", verifyToken, async (req, res) => {
    try {
      const targetId = toObjectId(req.body?.branchId)
      if (!targetId) {
        return res.status(400).json({ error: "Filial tanlang" })
      }

      const user = await User.findById(req.user.id)
      if (!user) {
        return res.status(404).json({ error: "User not found" })
      }

      const branches = await loadBranchesForUser(user)
      const selected = branches.find((b) => b.id === String(targetId))
      if (!selected) {
        return res.status(403).json({ error: "Bu filialga ruxsat yo'q", branches })
      }

      const permissions = await buildPermissions(user._id)
      const token = auth.generateAccessToken(user, false, selected.id)

      res.json({
        token,
        user: {
          id: user._id,
          nickname: user.nickname,
          firstname: user.firstname,
          lastname: user.lastname,
          level: user.level,
          preferredBranchId: user.preferredBranchId ? String(user.preferredBranchId) : null,
          skipBranchPrompt: !!user.skipBranchPrompt,
          activeBranchId: selected.id,
        },
        branches,
        activeBranch: selected,
        permissions,
        status: "ok",
      })
    } catch (error) {
      console.error("switch-branch error:", error)
      res.status(500).json({ error: "Filialni almashtirishda xatolik" })
    }
  })

  router.post("/api/auth/branch-preference", verifyToken, async (req, res) => {
    try {
      const user = await User.findById(req.user.id)
      if (!user) return res.status(404).json({ error: "User not found" })

      if (req.body.skipBranchPrompt !== undefined) {
        user.skipBranchPrompt = !!req.body.skipBranchPrompt
      }
      if (req.body.preferredBranchId !== undefined) {
        const preferred = toObjectId(req.body.preferredBranchId)
        if (preferred && !userCanAccessBranch(user, preferred) && user.level !== "rais") {
          return res.status(403).json({ error: "Bu filialga ruxsat yo'q" })
        }
        user.preferredBranchId = preferred
      }
      await user.save()
      res.json({
        skipBranchPrompt: !!user.skipBranchPrompt,
        preferredBranchId: user.preferredBranchId ? String(user.preferredBranchId) : null,
      })
    } catch (error) {
      res.status(500).json({ error: error.message })
    }
  })

  router.get("/api/auth/branches", verifyToken, async (req, res) => {
    try {
      const user = await User.findById(req.user.id).lean()
      if (!user) return res.status(404).json({ error: "User not found" })
      const branches = await loadBranchesForUser(user)
      res.json({
        branches,
        activeBranchId: req.user.activeBranchId || null,
        preferredBranchId: user.preferredBranchId ? String(user.preferredBranchId) : null,
        skipBranchPrompt: !!user.skipBranchPrompt,
      })
    } catch (error) {
      res.status(500).json({ error: error.message })
    }
  })

  // Logout endpoint – logs xodim logout (token still valid, just clearing client)
  router.post("/api/auth/logout", verifyToken, async (req, res) => {
    try {
      await logExplicitAction(req, req.user, {
        action: "logout",
        entityType: "auth",
        entityId: req.user.id,
        meta: {},
      })
    } catch (_) {
      // ignore audit errors for logout
    }
    res.json({ status: "ok" })
  })

  // Change password for current user
  router.post("/api/auth/change-password", verifyToken, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: "Joriy va yangi parol kiriting" })
      }

      if (String(newPassword).length < 6) {
        return res.status(400).json({ error: "Yangi parol kamida 6 ta belgidan iborat bo'lishi kerak" })
      }

      const user = await User.findById(req.user.id)
      if (!user) {
        return res.status(404).json({ error: "Foydalanuvchi topilmadi" })
      }

      const match = await bcrypt.compare(currentPassword, user.password)
      if (!match) {
        return res.status(400).json({ error: "Joriy parol noto'g'ri" })
      }

      user.password = await bcrypt.hash(newPassword, 10)
      await user.save()

      res.json({ message: "Parol muvaffaqiyatli o'zgartirildi" })
    } catch (error) {
      console.error("Error changing password:", error)
      res.status(500).json({ error: "Parolni o'zgartirishda xatolik" })
    }
  })

  // Protected route to get current user info
  router.get("/api/me", verifyToken, async (req, res) => {
    try {
      const user = await User.findById(req.user.id, "-password")
        .populate("staffPosition", "name _id isActive")
        .lean()
      if (!user) {
        return res.status(404).json({ error: "User not found" })
      }
      res.json(user)
    } catch (error) {
      res.status(500).json({ error: error.message })
    }
  })
  
  // Register a new user (admin only)
  router.post("/api/admin/register", checkUserLevel("admin"), async (req, res) => {
    try {
      const {
        nickname,
        password,
        firstname,
        lastname,
        position,
        level,
        language,
        permissionGroup,
        permissionGroups,
        staffDepartment,
        staffPosition,
        branchIds,
        isActive,
      } = req.body
  
      // Validate required fields
      if (!firstname || !lastname || !password) {
        return res.status(400).json({ error: "All fields are required" })
      }
  
      const hashedPassword = await bcrypt.hash(password, 10)

      const staffPositionId = (() => {
        const s = staffPosition ? String(staffPosition).trim() : ""
        return s && mongoose.Types.ObjectId.isValid(s) ? s : null
      })()

      let positionStr = position != null ? String(position).trim() : ""
      if (staffPositionId) {
        const sp = await vakolat.model("StaffPosition").findById(staffPositionId).select("name").lean()
        if (sp?.name) {
          positionStr = sp.name
        }
      }
  
      const pgIds = normalizePermissionGroupIds(
        permissionGroups !== undefined ? permissionGroups : permissionGroup,
      )

      const normalizedBranchIds = (Array.isArray(branchIds) ? branchIds : [])
        .map((id) => toObjectId(id))
        .filter(Boolean)

      const user = new User({
        nickname,
        password: hashedPassword,
        firstname,
        lastname,
        position: positionStr || undefined,
        level: level || "expert",
        language: language || "uz",
        permissionGroups: pgIds,
        permissionGroup: pgIds.length ? pgIds[0] : null,
        staffDepartment: (() => {
          const s = staffDepartment ? String(staffDepartment).trim() : ""
          return s && mongoose.Types.ObjectId.isValid(s) ? s : null
        })(),
        staffPosition: staffPositionId,
        branchIds: normalizedBranchIds,
        isActive: isActive !== false,
      })
  
      await user.save()
      res.status(201).json({ message: "User registered successfully" })
    } catch (err) {
      res.status(400).json({ error: err.message })
    }
  })
  
  // Get users - protected with admin level check
  router.get("/api/users", checkUserLevel("admin"), async (req, res) => {
    try {
      // Fetch all users from the database (excluding passwords)
      const userList = await User.find({}, "-password")
      res.json(userList)
    } catch (error) {
      res.status(500).json({ error: "Failed to retrieve users." })
    }
  })
  
  return router
}