const mongoose = require("mongoose")

const REQUIRED_DB_ENV = ["DB_CURRENT", "DB_DISS", "DB_NAZORAT"]

function assertDbEnv() {
  const missing = REQUIRED_DB_ENV.filter((key) => !process.env[key])
  if (missing.length === 0) return

  throw new Error(
    `Missing MongoDB connection env vars: ${missing.join(", ")}. ` +
      `Add them to .env (see .env.example), then restart.`,
  )
}

function createDbConnections() {
  assertDbEnv()

  const vakolat = mongoose.createConnection(process.env.DB_CURRENT, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  vakolat.on("connected", () => console.log("Connected to vakolat"))

  const yoqlama = mongoose.createConnection(process.env.DB_DISS, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  yoqlama.on("connected", () => console.log("Connected to dissertation"))

  const nazorat = mongoose.createConnection(process.env.DB_NAZORAT, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  nazorat.on("connected", () => console.log("Connected to nazorat"))

  return { vakolat, yoqlama, nazorat }
}

module.exports = {
  createDbConnections,
}
