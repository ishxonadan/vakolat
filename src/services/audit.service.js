const jwt = require("jsonwebtoken")

const { getRequestBranchId, toObjectId } = require("../utils/branchContext")

const JWT_SECRET = process.env.JWT_SECRET || "secret_key"

/** Active branch for audit rows: req.branchId, JWT/user activeBranchId, or X-Branch-Id header. */
const resolveAuditBranchId = (req, actor) => {
  return (
    toObjectId(req?.branchId) ||
    toObjectId(actor?.activeBranchId) ||
    toObjectId(req?.user?.activeBranchId) ||
    getRequestBranchId(req) ||
    null
  )
}

const getAuditModel = (req) => {
  return req.app.locals.AuditLog
}

const shouldSkipUser = (user) => {
  if (!user) return true
  if (user.level === "rais") return true
  return false
}

/**
 * rais: katta hajmdagi API shovqinini auditdan chiqaramiz; muhim amallar istisno.
 * (Pullik, bir martalik chipta, xodim registratsiyasi — statistika / loglar uchun.)
 */
const shouldSkipApiAudit = (user, req) => {
  if (!user) return true
  if (user.level === "rais") {
    const path = req.path || ""
    if (path.startsWith("/api/members/payment")) return false
    if (path.startsWith("/api/tickets")) return false
    if (path.startsWith("/api/admin/register")) return false
    return true
  }
  return false
}

/**
 * Attach a post-response audit hook for authenticated API requests (rais ham istisno yo'llarda).
 * Called once per request; logs after the response has been sent (res.on('finish')).
 */
const attachApiAudit = (req, res, next) => {
  const AuditLog = getAuditModel(req)
  if (!AuditLog) return next()

  const startedAt = Date.now()

  res.on("finish", () => {
    try {
      // Skip if response is not from API handler (defensive) or is auth login/logout (handled explicitly)
      if (!req.path.startsWith("/api/") || req.path.startsWith("/api/auth")) {
        return
      }

      // Skip noisy technical endpoints that are not useful in xodimlar logs
      const noisyPaths = new Set([
        "/api/me",
        "/api/admin/audit-logs",
        "/api/admin/audit-stats",
      ])
      if (noisyPaths.has(req.path)) {
        return
      }

      let actor = req.user || null

      // If route didn't populate req.user (e.g. uses only verifyToken inside middleware),
      // try to decode JWT directly from Authorization header.
      if (!actor) {
        const authHeader = req.headers.authorization
        if (authHeader && authHeader.startsWith("Bearer ")) {
          const token = authHeader.split(" ")[1]
          try {
            actor = jwt.verify(token, JWT_SECRET)
          } catch {
            actor = null
          }
        }
      }

      if (shouldSkipApiAudit(actor, req)) {
        return
      }

      const safeBody = { ...(req.body || {}) }
      if (Object.prototype.hasOwnProperty.call(safeBody, "password")) {
        safeBody.password = "***"
      }
      if (Object.prototype.hasOwnProperty.call(safeBody, "newPassword")) {
        safeBody.newPassword = "***"
      }

      // Default generic action + entity
      let action = `${req.method} ${req.path}`
      let entityType = "api"
      let entityId = null

      // Semantic mapping for important dissertation actions
      if (req.path.startsWith("/api/diss_save")) {
        entityType = "dissertation"
        const pathParts = req.path.split("/")
        const pathUuid = pathParts.length > 3 ? pathParts[3] : null
        const bodyUuid = safeBody.uuid
        entityId = pathUuid || bodyUuid || null

        if (req.method === "POST") {
          if (pathUuid) {
            // Edit existing dissertation; check is_deleted toggle
            if (typeof safeBody.is_deleted !== "undefined") {
              action = safeBody.is_deleted ? "disable_dissertation" : "enable_dissertation"
            } else {
              action = "edit_dissertation"
            }
          } else {
            // New dissertation
            action = "add_dissertation"
          }
        }
      } else if (req.path.startsWith("/api/diss_list")) {
        entityType = "dissertation"
        action = "view_dissertation_list"
      } else if (req.path.startsWith("/api/diss_info")) {
        entityType = "dissertation"
        const parts = req.path.split("/")
        const uuid = parts.length > 3 ? parts[3] : null
        entityId = uuid || null
        action = "view_dissertation_detail"
      } else if (req.path.startsWith("/api/admin/register") && req.method === "POST") {
        // Foydalanuvchilar (registratsiya)
        entityType = "user"
        action = "register_user"
      } else if (req.path.startsWith("/api/experts") && req.method === "PUT") {
        // Xodimlarni tahrirlash
        entityType = "user"
        const parts = req.path.split("/")
        const expertId = parts.length > 3 ? parts[3] : null
        entityId = expertId || null
        action = "edit_expert"
      } else if (req.path.startsWith("/api/tickets")) {
        // Bir martalik chiptalar
        entityType = "ticket"
        if (req.method === "POST" && req.path === "/api/tickets") {
          action = "add_ticket"
        } else if (req.method === "GET") {
          action = "view_tickets"
        }
      } else if (req.path.startsWith("/api/members/payment")) {
        entityType = "payment"
        if (req.method === "POST" && req.path === "/api/members/payment/topup") {
          action = "payment_topup"
        } else if (req.method === "POST" && req.path === "/api/members/payment/spend") {
          action = "payment_spend"
        } else if (req.method === "POST" && req.path === "/api/members/payment/services") {
          action = "payment_service_create"
        } else if (req.method === "PUT" && req.path.startsWith("/api/members/payment/services/")) {
          action = "payment_service_update"
        } else if (req.method === "DELETE" && req.path.startsWith("/api/members/payment/services/")) {
          action = "payment_service_delete"
        } else if (req.method === "POST" && req.path === "/api/members/payment/departments") {
          action = "payment_department_create"
        } else if (req.method === "PUT" && req.path.startsWith("/api/members/payment/departments/")) {
          action = "payment_department_update"
        } else if (req.method === "DELETE" && req.path.startsWith("/api/members/payment/departments/")) {
          action = "payment_department_delete"
        } else if (req.method === "POST" && req.path === "/api/members/payment/user-departments") {
          action = "payment_user_department_add"
        } else if (req.method === "DELETE" && req.path === "/api/members/payment/user-departments") {
          action = "payment_user_department_remove"
        } else if (req.method === "POST" && req.path === "/api/members/payment/service-provisions") {
          action = "payment_service_provide"
        } else if (
          req.method === "POST" &&
          /^\/api\/members\/payment\/service-provisions\/[^/]+\/cancel$/.test(req.path)
        ) {
          action = "payment_service_cancel"
        } else if (req.method === "GET" && req.path === "/api/members/payment/transactions") {
          action = "payment_view_transactions"
        } else if (req.method === "GET" && req.path === "/api/members/payment/accounts") {
          action = "payment_view_balances"
        } else if (req.method === "GET" && req.path === "/api/members/payment/accounts/overview") {
          action = "payment_view_overview_stats"
        } else if (req.method === "GET" && /^\/api\/members\/payment\/accounts\//.test(req.path)) {
          action = "payment_read_account"
        } else if (req.method === "GET" && req.path === "/api/members/payment/service-provisions") {
          action = "payment_view_service_provisions"
        }
      }

      const auditBranchId = resolveAuditBranchId(req, actor)
      const payload = {
        ...(auditBranchId ? { branchId: auditBranchId } : {}),
        user: actor.id || actor._id,
        level: actor.level,
        action,
        entityType,
        entityId,
        meta: {
          method: req.method,
          path: req.originalUrl,
          query: req.query,
          body: safeBody,
          statusCode: res.statusCode,
          durationMs: Date.now() - startedAt,
        },
        ip: req.ip,
        userAgent: req.headers["user-agent"],
      }

      AuditLog.create(payload).catch((err) => console.error("Error writing audit log:", err))
    } catch (error) {
      console.error("Error writing API audit log:", error)
    }
  })

  next()
}

/**
 * Explicit audit helper for semantic events like login/logout.
 * Can optionally receive a user object (e.g. from auth) instead of req.user.
 */
const logExplicitAction = async (req, userOverride, { action, entityType, entityId, meta }) => {
  try {
    const actor = userOverride || req.user
    if (shouldSkipUser(actor)) return

    const AuditLog = getAuditModel(req)
    if (!AuditLog) return

    const auditBranchId = resolveAuditBranchId(req, actor)
    await AuditLog.create({
      ...(auditBranchId ? { branchId: auditBranchId } : {}),
      user: actor.id || actor._id,
      level: actor.level,
      action,
      entityType,
      entityId: entityId ? String(entityId) : undefined,
      meta: meta || {},
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    })
  } catch (error) {
    console.error("Error writing explicit audit log:", error)
  }
}

module.exports = {
  attachApiAudit,
  logExplicitAction,
}

