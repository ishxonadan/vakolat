// A container's 127.0.0.1 is itself. Local Mongo URLs mean the Dokploy host.
const mongoKeys = ["DB_CURRENT", "DB_DISS", "DB_NAZORAT"]

for (const key of mongoKeys) {
  const value = process.env[key]
  if (!value) continue
  const next = value.replace(
    /^(mongodb(?:\+srv)?:\/\/)(?:127\.0\.0\.1|localhost)(?=[:/])/,
    "$1host.docker.internal",
  )
  if (next !== value) {
    process.env[key] = next
    console.log(`${key}: localhost rewritten to host.docker.internal`)
  }
}

require("./server.js")
