const express = require("express")
const axios = require("axios")
const https = require("https")
const cheerio = require("cheerio")
const ExcelJS = require("exceljs")
const { verifyToken, requireBranch } = require("../src/middleware/auth.middleware")
const { positionName } = require("../src/data/member-categories.defaults")

const httpsAgent = new https.Agent({ rejectUnauthorized: false })
const CODES = new Set(["AAA", "AAB", "AAC", "AAD"])
const UZNEL_URL = "https://uznel.natlib.uz:444/FN/Manager/action.do"

function genderFromName(name) {
  const parts = String(name || "").trim().split(/\s+/)
  const surname = (parts[parts.length - 1] || "").toUpperCase()
  if (surname.includes("VICH") || surname.includes("O'G'LI")) return "Erkak"
  if (surname.includes("VNA") || surname.includes("QIZI")) return "Ayol"
  return "___"
}

function colText($, dataset, index) {
  if (!dataset) return ""
  const col = $(dataset).find("Row").first().find("Col").get(index)
  if (!col) return ""
  return $(col).text().trim()
}

const RU_CATEGORY = {
  студент: "Talaba",
  ученик: "O'quvchi",
  школьник: "O'quvchi",
  абитуриент: "Abituriyent",
  магистр: "Magistr",
  магистрант: "Magistr",
  "научный сотрудник": "Ilmiy xodim",
  "научный работник": "Ilmiy xodim",
  аспирант: "Ilmiy xodim",
  докторант: "Ilmiy xodim",
  соискатель: "Ilmiy xodim",
  исследователь: "Ilmiy xodim",
  доцент: "Dotsent",
  профессор: "Professor",
  служащий: "Xizmatchi",
  рабочий: "Ishchi",
  безработный: "Ishsiz",
  пенсионер: "Pensioner",
  иностранец: "Chet el",
  академик: "Akademik",
  преподаватель: "O'qituvchi",
  учитель: "O'qituvchi",
  врач: "Shifokor",
  предприниматель: "Tadbirkor",
  другое: "Boshqa",
}

function uzbekCategoryName(code, name) {
  const coded = String(code || "").trim()
  if (/^\d+$/.test(coded)) {
    const named = positionName(coded)
    if (named && named !== coded) return named
  }
  const raw = String(name || "").trim().replace(/\s+/g, " ")
  if (!raw) return "noaniq"
  const key = raw.toLowerCase().replace(/ё/g, "е")
  return RU_CATEGORY[key] || raw
}

function parseVisitor(xml) {
  const $ = cheerio.load(String(xml || ""), { xml: true }, false)
  const datasets = $("Dataset").toArray()
  const creds = colText($, datasets[0], 3) || "noaniq"
  const level = uzbekCategoryName(colText($, datasets[0], 10), colText($, datasets[0], 11))
  const muassasa = colText($, datasets[0], 21) || ""
  const avatar = colText($, datasets[1], 1) || ""
  const jinsi = creds === "noaniq" ? "noaniq" : genderFromName(creds)
  return { creds, level, muassasa, jinsi, avatar }
}

function lookupXml(userID) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n\n<Root xmlns="http://www.nexacroplatform.com/platform/dataset">\n\n\t<Parameters>\n\n\t\t<Parameter id="USERID">R.ABDUVAHID</Parameter>\n\n\t\t<Parameter id="className">action.lon.loan.user.LonUserLoanInfoQrySp1</Parameter>\n\n\t\t<Parameter id="vLocation">R0000000</Parameter>\n\n\t\t<Parameter id="vText">' +
    userID +
    '</Parameter>\n\n\t\t<Parameter id="OPT" />\n\n\t\t<Parameter id="vOrgText">' +
    userID +
    '</Parameter>\n\n\t\t<Parameter id="HistAdminIp">195.158.18.173</Parameter>\n\n\t\t<Parameter id="HistDispId">lon.formLoanM_SP1</Parameter>\n\n\t</Parameters>\n\n</Root>'
  )
}

function emptyVisitor(title) {
  return {
    title,
    creds: "noaniq",
    level: "noaniq",
    muassasa: "",
    jinsi: "noaniq",
    avatar: "",
  }
}

function cellText(value) {
  return String(value ?? "").slice(0, 500)
}

function dateStamp(date) {
  return date.toISOString().split("T")[0]
}

function timeStamp(date) {
  return date.toTimeString().split(" ")[0]
}

async function logVisitor(db, id, branchId) {
  const currentDate = new Date()
  const date = dateStamp(currentDate)
  const currentTime = timeStamp(currentDate)
  const tashrif = db.collection("tashrif")
  const existingLog = await tashrif.findOne({ branchId, id, date })
  if (!existingLog) {
    await tashrif.insertOne({ branchId, id, date, keldi: currentTime, ketdi: null, count: 1 })
    return "ok"
  }

  const keldiTime = existingLog.keldi ? new Date(`${date}T${existingLog.keldi}`) : null
  const ketdiTime = existingLog.ketdi ? new Date(`${date}T${existingLog.ketdi}`) : null
  const latestTime = ketdiTime && (!keldiTime || ketdiTime > keldiTime) ? ketdiTime : keldiTime
  if (latestTime && currentDate - latestTime < 60000) return "flood"

  await tashrif.updateOne(
    { _id: existingLog._id },
    { $set: { ketdi: currentTime }, $inc: { count: 1 } },
  )
  return "ok"
}

async function statVisitor(db, id, user, branchId) {
  const currentDate = new Date()
  const date = dateStamp(currentDate)
  const currentTime = timeStamp(currentDate)
  const stat = db.collection("stat")
  const existingLog = await stat.findOne({ branchId, id, date, xodim: user })
  if (existingLog?.soat) {
    const lastVisit = new Date(`${date}T${existingLog.soat}`)
    if (currentDate - lastVisit <= 3600000) return
  } else if (existingLog) {
    return
  }
  await stat.insertOne({ branchId, id, date, soat: currentTime, xodim: user })
}

module.exports = (nazoratConnection) => {
  const router = express.Router()

  const recordVisit = async (place, id, user, branchId) => {
    const db = nazoratConnection?.db
    if (!db) return "ok"
    if (place === "darvoza") return logVisitor(db, id, branchId)
    await statVisitor(db, id, user, branchId)
    return "ok"
  }

  router.post("/lookup", verifyToken, requireBranch, async (req, res) => {
    const code = String(req.body?.code || "").trim().toUpperCase()
    const id = String(req.body?.id ?? "").trim()
    if (!CODES.has(code) || !/^\d{1,10}$/.test(id)) {
      return res.status(400).json({ error: "ID noto'g'ri terildi" })
    }

    const title = code + id
    const place = req.body?.place === "darvoza" ? "darvoza" : "oddiy"
    let visitStatus = "ok"
    try {
      visitStatus = await recordVisit(place, title, String(req.user?.nickname || ""), req.branchId)
    } catch (error) {
      console.error("Tashrif visit log failed:", error.message)
    }

    try {
      const response = await axios.request({
        method: "post",
        url: UZNEL_URL,
        httpsAgent,
        timeout: 20000,
        maxBodyLength: Infinity,
        headers: {
          Accept: "application/xml, text/xml, */*",
          "Accept-Language": "ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7,uz;q=0.6,ko;q=0.5",
          "Cache-Control": "no-cache, no-store",
          Connection: "keep-alive",
          "Content-Type": "text/xml",
          Expires: "-1",
          "If-Modified-Since": "Thu, 01 Jun 1970 00:00:00 GMT",
          Origin: "https://uznel.natlib.uz:444",
          Pragma: "no-cache",
          Referer: "https://uznel.natlib.uz:444/FN/app/index.html",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36",
          "X-Requested-With": "XMLHttpRequest",
        },
        data: lookupXml(title),
      })
      const visitor = parseVisitor(response.data)
      return res.json({ title, ...visitor, place, visitStatus })
    } catch (error) {
      console.error("Tashrif lookup failed:", error.message)
      return res.json({ ...emptyVisitor(title), place, visitStatus })
    }
  })

  router.post("/excel", verifyToken, requireBranch, async (req, res) => {
    const rows = Array.isArray(req.body?.data) ? req.body.data.slice(0, 500) : null
    if (!rows) {
      return res.status(400).json({ error: "Ro'yxat topilmadi" })
    }

    try {
      const workbook = new ExcelJS.Workbook()
      workbook.creator = "Vakolat"
      workbook.created = new Date()
      const sheet = workbook.addWorksheet("Nazorat")
      sheet.columns = [
        { header: "ID raqami", key: "title", width: 15 },
        { header: "Familiya, Ismi, Sharifi", key: "creds", width: 20 },
        { header: "Toifasi", key: "level", width: 15 },
        { header: "Jinsi", key: "jinsi", width: 20 },
        { header: "O'quv yurti/ yoki muassasa", key: "muassasa", width: 25 },
        { header: "Kelgan vaqti", key: "enter", width: 20 },
      ]
      for (const row of rows) {
        sheet.addRow({
          title: cellText(row?.title),
          creds: cellText(row?.creds),
          level: cellText(row?.level),
          jinsi: cellText(row?.jinsi),
          muassasa: cellText(row?.muassasa),
          enter: cellText(row?.enter),
        })
      }
      sheet.eachRow((row, rowNumber) => {
        row.font = { name: "Arial", size: 14, bold: rowNumber === 1 }
      })

      const date = new Date().toLocaleDateString("uz-UZ").replace(/[^\w.-]+/g, "-")
      const filename = `Nazorat-hisobot-${date}.xlsx`
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      )
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`)
      await workbook.xlsx.write(res)
      res.end()
    } catch (error) {
      console.error("Tashrif excel failed:", error)
      if (!res.headersSent) {
        res.status(500).json({ error: "Excel yuklanmadi" })
      }
    }
  })

  return router
}
