const mongoose = require("mongoose")

function toObjectId(value) {
  if (!value) return null
  if (value instanceof mongoose.Types.ObjectId) return value
  const s = String(value).trim()
  if (!mongoose.Types.ObjectId.isValid(s)) return null
  return new mongoose.Types.ObjectId(s)
}

function formatMemberId(prefix, sequence) {
  const letters = String(prefix || "AAA")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 3)
    .padEnd(3, "A")
  const n = Math.max(1, Number(sequence) || 1)
  return `${letters}${String(n).padStart(7, "0")}`
}

function branchIdsFromUserDoc(user) {
  if (!user) return []
  const raw = Array.isArray(user.branchIds) ? user.branchIds : []
  return raw.map(toObjectId).filter(Boolean)
}

function userCanAccessBranch(user, branchId) {
  if (!user) return false
  if (user.level === "rais") return true
  const target = toObjectId(branchId)
  if (!target) return false
  return branchIdsFromUserDoc(user).some((id) => String(id) === String(target))
}

function getRequestBranchId(req) {
  const fromJwt = req?.user?.activeBranchId
  const fromHeader = req?.headers?.["x-branch-id"]
  return toObjectId(fromJwt || fromHeader || null)
}

async function allocateNextMemberId(Branch, branchId) {
  const id = toObjectId(branchId)
  if (!id) throw new Error("branchId required")
  const updated = await Branch.findOneAndUpdate(
    { _id: id, isActive: true },
    { $inc: { memberIdNext: 1 } },
    { new: true },
  )
  if (!updated) throw new Error("Branch not found or inactive")
  const seq = Math.max(1, Number(updated.memberIdNext) - 1)
  return {
    USER_NO: formatMemberId(updated.memberIdPrefix, seq),
    branch: updated,
    sequence: seq,
  }
}

function parsePrefixSequence(userNo) {
  const value = String(userNo || "")
    .trim()
    .toUpperCase()
  const m = value.match(/^([A-Z]{3})(\d{1,10})$/)
  if (!m) return null
  return { prefix: m[1], sequence: Number(m[2]) }
}

module.exports = {
  toObjectId,
  formatMemberId,
  branchIdsFromUserDoc,
  userCanAccessBranch,
  getRequestBranchId,
  allocateNextMemberId,
  parsePrefixSequence,
}
