const { parsePrefixSequence } = require("../utils/branchContext")

const DEFAULT_BRANCH = {
  name: "O'zbekiston Milliy kutubxonasi",
  code: "NLU",
  city: "Toshkent",
  memberIdPrefix: "AAA",
  memberIdNext: 1,
  isActive: true,
}

async function dropIndexSafe(collection, nameOrSpec) {
  try {
    if (typeof nameOrSpec === "string") {
      await collection.dropIndex(nameOrSpec)
    } else {
      await collection.dropIndex(nameOrSpec)
    }
  } catch (_) {
    // index may not exist
  }
}

async function ensureDefaultBranch({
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
}) {
  if (!Branch) throw new Error("Branch model required")

  let branch = await Branch.findOne({ code: DEFAULT_BRANCH.code })
  if (!branch) {
    branch = await Branch.findOne({ memberIdPrefix: DEFAULT_BRANCH.memberIdPrefix })
  }
  if (!branch) {
    branch = await Branch.create(DEFAULT_BRANCH)
    console.log(`[branch] created default branch ${branch.code} (${branch._id})`)
  }

  const branchId = branch._id

  // Sync next sequence from existing AAA* cache members
  try {
    const cache = nazorat?.collection("cache")
    if (cache) {
      const cursor = cache.find(
        { USER_NO: { $regex: `^${branch.memberIdPrefix}\\d+$`, $options: "i" } },
        { projection: { USER_NO: 1 } },
      )
      let maxSeq = Math.max(0, Number(branch.memberIdNext) - 1)
      for await (const doc of cursor) {
        const parsed = parsePrefixSequence(doc.USER_NO)
        if (parsed && parsed.prefix === branch.memberIdPrefix) {
          maxSeq = Math.max(maxSeq, parsed.sequence)
        }
      }
      const next = maxSeq + 1
      if (next > branch.memberIdNext) {
        branch.memberIdNext = next
        await branch.save()
      }
    }
  } catch (error) {
    console.warn("[branch] could not sync memberIdNext from cache:", error.message)
  }

  // Backfill staff users without branchIds
  if (User) {
    await User.updateMany(
      { $or: [{ branchIds: { $exists: false } }, { branchIds: { $size: 0 } }, { branchIds: null }] },
      { $set: { branchIds: [branchId] } },
    )
  }

  const setIfMissing = async (model, extraFilter = {}) => {
    if (!model) return
    await model.updateMany(
      { $and: [{ $or: [{ branchId: { $exists: false } }, { branchId: null }] }, extraFilter] },
      { $set: { branchId } },
    )
  }

  await setIfMissing(StaffDepartment)
  await setIfMissing(StaffPosition)
  await setIfMissing(MemberCategory)
  await setIfMissing(MemberCompany)
  await setIfMissing(PaymentAccount)
  await setIfMissing(PaymentTransaction)
  await setIfMissing(PaymentService)
  await setIfMissing(PaymentDepartment)
  await setIfMissing(UserDepartment)
  await setIfMissing(PaymentServiceProvision)
  await setIfMissing(SystemSettings)
  await setIfMissing(AuditLog)

  // Nazorat collections (raw)
  if (nazorat) {
    for (const name of ["cache", "tickets", "libraryusers", "tashrif"]) {
      try {
        await nazorat.collection(name).updateMany(
          { $or: [{ branchId: { $exists: false } }, { branchId: null }] },
          { $set: { branchId } },
        )
      } catch (error) {
        console.warn(`[branch] backfill ${name}:`, error.message)
      }
    }

    // Drop legacy unique indexes that conflict with per-branch uniqueness
    try {
      const tickets = nazorat.collection("tickets")
      await dropIndexSafe(tickets, "ticketId_1")
      await dropIndexSafe(tickets, { ticketId: 1 })
    } catch (_) {}

    try {
      const libraryusers = nazorat.collection("libraryusers")
      await dropIndexSafe(libraryusers, "passport_1")
      await dropIndexSafe(libraryusers, "ticketId_1")
      await dropIndexSafe(libraryusers, "globalTicketNumber_1")
    } catch (_) {}
  }

  if (vakolat) {
    try {
      await vakolat.collection("online_registrants").updateMany(
        { $or: [{ branchId: { $exists: false } }, { branchId: null }] },
        { $set: { branchId } },
      )
    } catch (error) {
      console.warn("[branch] backfill online_registrants:", error.message)
    }

    try {
      const accounts = vakolat.collection("paymentaccounts")
      await dropIndexSafe(accounts, "userNo_1")
    } catch (_) {}

    for (const [coll, indexes] of [
      ["staffdepartments", ["name_1"]],
      ["staffpositions", ["name_1"]],
      ["membercategories", ["code_1", "name_1"]],
      ["membercompanies", ["code_1"]],
    ]) {
      try {
        const c = vakolat.collection(coll)
        for (const idx of indexes) await dropIndexSafe(c, idx)
      } catch (_) {}
    }
  }

  return branch
}

module.exports = {
  DEFAULT_BRANCH,
  ensureDefaultBranch,
}
