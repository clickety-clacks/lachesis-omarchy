"use strict"

const assert = require("node:assert/strict")
const http = require("node:http")
const { execFile } = require("node:child_process")
const { once } = require("node:events")
const { promisify } = require("node:util")
const forecast = require("./forecast.js")

const usage = "/api/v1/usage?refresh=background"
const prediction = "/api/v1/usage/forecast"
const metadata = "/api/v1/accounts"
const account = "fixture-account"
const now = Date.now()
const generatedAt = new Date(now).toISOString()
const responses = new Map([
  [usage, { results: [{ account_id: account, sample: {
    provider: "claude", windows: [{ id: "session", name: "Session", used_percent: 37 }]
  } }] }],
  [prediction, { status: "ready", generated_at: generatedAt, accounts: [{
    account_id: account, account_status: "ready", status: "estimated",
    exhaustion_at: new Date(now + 90 * 60_000).toISOString()
  }] }],
  [metadata, { accounts: [{ id: account, label: "Fixture plan", provider_account_uuid: "fixture-uuid" }] }]
])

async function main() {
  const requests = []
  const server = http.createServer((req, res) => {
    requests.push([req.method, req.url])
    res.writeHead(responses.has(req.url) ? 200 : 503, { "Content-Type": "application/json" })
    res.end(JSON.stringify(responses.get(req.url) ?? {}))
  })
  server.listen(7843, "127.0.0.1")
  await once(server, "listening")
  try {
    async function refresh(expectedUsage, expectedRunway) {
      requests.length = 0
      const { stdout } = await promisify(execFile)("./fetch.sh", ["localhost"])
      assert.deepEqual(requests, [usage, prediction, metadata].map(path => ["GET", path]))
      const payload = JSON.parse(stdout)
      const active = forecast.activeAccount(payload.accounts, "claude", payload.active_claude_uuid)
      assert.equal(active.id, account)
      assert.equal(active.label, "Fixture plan")
      assert.equal(active.windows[0].name, "Session")
      assert.equal(active.windows[0].used_percent, expectedUsage)
      assert.equal(forecast.runway(active.forecast, now, active.usage_status).label, expectedRunway)
      return payload
    }
    const healthy = await refresh(37, "~1h 30m left")
    assert.equal(healthy.forecast_generated_at, generatedAt)
    assert.equal(healthy.forecast_fetch_error, false)
    assert.equal(healthy.accounts[0].forecast.status, "estimated")
    responses.delete(prediction)
    responses.get(usage).results[0].sample.windows[0].used_percent = 42
    const degraded = await refresh(42, "No forecast")
    assert.equal(degraded.forecast_fetch_error, true)
    assert.equal(degraded.forecast, null)
    console.log("Widget refresh passed with available and unavailable forecasts")
  } finally {
    server.close()
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
