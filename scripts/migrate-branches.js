require("dotenv").config()

const { createDbConnections } = require("../src/bootstrap/db-connections")
const { registerModels } = require("../src/models")
const { ensureDefaultBranch } = require("../src/bootstrap/ensure-default-branch")

async function main() {
  const { vakolat, yoqlama, nazorat } = createDbConnections()
  const models = registerModels({ vakolat, yoqlama, nazorat })

  const branch = await ensureDefaultBranch({
    Branch: models.Branch,
    User: models.User,
    nazorat,
    vakolat,
    StaffDepartment: models.StaffDepartment,
    StaffPosition: models.StaffPosition,
    MemberCategory: models.MemberCategory,
    MemberCompany: models.MemberCompany,
    PaymentAccount: models.PaymentAccount,
    PaymentTransaction: models.PaymentTransaction,
    PaymentService: models.PaymentService,
    PaymentDepartment: models.PaymentDepartment,
    UserDepartment: models.UserDepartment,
    PaymentServiceProvision: models.PaymentServiceProvision,
    SystemSettings: models.SystemSettings,
    AuditLog: models.AuditLog,
  })

  console.log("Migration done. Default branch:", {
    id: String(branch._id),
    code: branch.code,
    prefix: branch.memberIdPrefix,
    next: branch.memberIdNext,
  })

  await Promise.all([vakolat.close(), yoqlama.close(), nazorat.close()])
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
