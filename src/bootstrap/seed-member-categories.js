const { DEFAULT_MEMBER_CATEGORIES } = require("../data/member-categories.defaults")

async function resolveMainBranchId(Branch) {
  if (!Branch) return null
  const main =
    (await Branch.findOne({ code: "NLU" }).select("_id").lean()) ||
    (await Branch.findOne({ memberIdPrefix: "AAA" }).select("_id").lean()) ||
    (await Branch.findOne().sort({ createdAt: 1 }).select("_id").lean())
  return main?._id || null
}

async function ensureMemberCategoriesSeed({ MemberCategory, Branch = null }) {
  if (!MemberCategory) return

  const mainBranchId = await resolveMainBranchId(Branch)

  const ops = DEFAULT_MEMBER_CATEGORIES.map((row, index) => ({
    updateOne: {
      filter: mainBranchId
        ? { branchId: mainBranchId, code: row.code }
        : { code: row.code, $or: [{ branchId: null }, { branchId: { $exists: false } }] },
      update: {
        $setOnInsert: {
          code: row.code,
          name: row.name,
          isActive: true,
          sortOrder: index + 1,
          kafedra: row.kafedra ?? 3,
          ...(mainBranchId ? { branchId: mainBranchId } : {}),
        },
      },
      upsert: true,
    },
  }))
  if (!ops.length) return
  const result = await MemberCategory.bulkWrite(ops)
  const upserted = result.upsertedCount || 0
  if (upserted) {
    console.log("[seed] MemberCategory: inserted", upserted, "defaults for main branch")
  }

  const backfillFilter = mainBranchId
    ? {
        branchId: mainBranchId,
        code: { $in: DEFAULT_MEMBER_CATEGORIES.map((r) => r.code) },
        $or: [{ kafedra: { $exists: false } }, { kafedra: null }],
      }
    : {
        code: { $in: DEFAULT_MEMBER_CATEGORIES.map((r) => r.code) },
        $or: [{ kafedra: { $exists: false } }, { kafedra: null }],
      }

  const backfillOps = DEFAULT_MEMBER_CATEGORIES.map((row) => ({
    updateOne: {
      filter: {
        ...backfillFilter,
        code: row.code,
      },
      update: { $set: { kafedra: row.kafedra ?? 3 } },
    },
  }))
  const backfill = await MemberCategory.bulkWrite(backfillOps)
  const backfilled = backfill.modifiedCount || 0
  if (backfilled) {
    console.log("[seed] MemberCategory: backfilled kafedra on", backfilled, "rows")
  }

  const otherMissing = await MemberCategory.updateMany(
    { $or: [{ kafedra: { $exists: false } }, { kafedra: null }] },
    { $set: { kafedra: 3 } },
  )
  if (otherMissing.modifiedCount) {
    console.log("[seed] MemberCategory: set default kafedra on", otherMissing.modifiedCount, "custom rows")
  }
}

module.exports = { ensureMemberCategoriesSeed }
