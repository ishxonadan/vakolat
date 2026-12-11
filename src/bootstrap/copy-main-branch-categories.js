const { DEFAULT_MEMBER_CATEGORIES } = require("../data/member-categories.defaults")

const MAIN_BRANCH_CODE = "NLU"
const MAIN_BRANCH_PREFIX = "AAA"

async function findMainBranch(Branch) {
  if (!Branch) return null
  return (
    (await Branch.findOne({ code: MAIN_BRANCH_CODE }).lean()) ||
    (await Branch.findOne({ memberIdPrefix: MAIN_BRANCH_PREFIX }).lean()) ||
    (await Branch.findOne().sort({ createdAt: 1 }).lean())
  )
}

/**
 * Copy Toifa (MemberCategory) rows from the main branch into targetBranchId.
 * Skips if the target already has any categories.
 * If main has none, seeds from DEFAULT_MEMBER_CATEGORIES into the target.
 */
async function copyMemberCategoriesFromMain({ Branch, MemberCategory, targetBranchId }) {
  if (!MemberCategory || !targetBranchId) return { copied: 0, skipped: true }

  const existing = await MemberCategory.countDocuments({ branchId: targetBranchId })
  if (existing > 0) return { copied: 0, skipped: true }

  const main = await findMainBranch(Branch)
  let source = []
  if (main && String(main._id) !== String(targetBranchId)) {
    source = await MemberCategory.find({ branchId: main._id }).lean()
  }

  if (!source.length) {
    source = DEFAULT_MEMBER_CATEGORIES.map((row, index) => ({
      code: row.code,
      name: row.name,
      kafedra: row.kafedra ?? 3,
      isActive: true,
      sortOrder: index + 1,
    }))
  }

  const docs = source.map((row, index) => ({
    code: row.code,
    name: row.name,
    kafedra: row.kafedra ?? 3,
    isActive: row.isActive !== false,
    sortOrder: row.sortOrder != null ? row.sortOrder : index + 1,
    branchId: targetBranchId,
  }))

  if (!docs.length) return { copied: 0, skipped: false }

  try {
    await MemberCategory.insertMany(docs, { ordered: false })
  } catch (error) {
    // Ignore duplicate-key races; count what landed.
    if (error?.code !== 11000 && !error?.writeErrors) throw error
  }

  const copied = await MemberCategory.countDocuments({ branchId: targetBranchId })
  return { copied, skipped: false }
}

/** For every non-main branch with zero categories, copy from main. */
async function ensureBranchesHaveMainCategories({ Branch, MemberCategory }) {
  if (!Branch || !MemberCategory) return
  const main = await findMainBranch(Branch)
  if (!main) return

  const others = await Branch.find({ _id: { $ne: main._id } }).select("_id code").lean()
  for (const branch of others) {
    const result = await copyMemberCategoriesFromMain({
      Branch,
      MemberCategory,
      targetBranchId: branch._id,
    })
    if (result.copied) {
      console.log(
        `[branch] copied ${result.copied} categories from main → ${branch.code || branch._id}`,
      )
    }
  }
}

module.exports = {
  findMainBranch,
  copyMemberCategoriesFromMain,
  ensureBranchesHaveMainCategories,
}
