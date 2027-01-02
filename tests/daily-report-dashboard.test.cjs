"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");
const publishing = require("../js/daily-report-publishing.js");

function harness() {
  const html = fs.readFileSync(path.join(__dirname, "../player-dashboard.html"), "utf8");
  const controller = html.slice(html.indexOf("      const dailyEmpireReportState ="), html.indexOf("      async function loadDashboardActivityWheelStrip()"));
  const section = html.match(/<section id="daily-empire-report"[\s\S]*?<\/section>/)[0];
  const nodes = new Map();
  const element = () => ({
    value: "", checked: false, disabled: false, hidden: false, textContent: "", children: [],
    replaceChildren() { this.children = []; },
    appendChild(child) { this.children.push(child); },
    addEventListener(event, handler) { this[event] = handler; },
  });
  for (const match of section.matchAll(/\bid="([^"]+)"/g)) nodes.set(match[1], element());
  const badge = element();
  const storage = new Map();
  const localStorage = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  const report = { username: "alice", report_date: "2027-01-01", apReward: 1,
    marker: "MDE-DAILY-EMPIRE-REPORT:alice:2027-01-01",
    activities: [{ activity_type: "Industry", description: "Produced goods" }] };
  const mock = { publication: null, broadcasts: 0, claims: 0, operations: null, failClaim: true, cancel: false, invalidCommunity: false };
  const context = vm.createContext({
    MDEReportPublishing: publishing, console, setTimeout, PLAYER_USERNAME: "alice", IS_VISITOR_MODE: false,
    document: { getElementById: id => nodes.get(id), querySelector: () => badge, createElement: element },
    window: { localStorage, hive_keychain: { requestBroadcast(user, operations, key, cb) {
      assert.equal(key, "Posting");
      mock.broadcasts++;
      if (mock.cancel) return cb({ success: false, message: "Cancelled" });
      mock.operations = operations;
      mock.publication = operations[0][1];
      cb({ success: true, result: { id: "tx" } });
    }}},
    apiUrl: url => url, getActorHeaders: () => ({ "Content-Type": "application/json" }),
    loadDashboardSummary: async () => {}, loadDashboardActivityWheelStrip: async () => {},
    async fetch(url, opts) {
      if (url.includes("api.hive.blog")) {
        const req = JSON.parse(opts.body);
        let result;
        if (req.method === "database_api.find_comments") result = { comments: mock.publication ? [mock.publication] : [] };
        else if (req.method === "bridge.list_all_subscriptions") result = [["hive-123456", "Test community"]];
        else if (req.method === "bridge.get_community") result = mock.invalidCommunity ? null : { name: req.params.name };
        else if (req.method === "condenser_api.get_accounts") result = [{ name: req.params[0][0] }];
        else if (req.method === "condenser_api.get_discussions_by_blog") result = [{ author: "peak.snaps", permlink: "snap-container", title: "Snaps Container" }];
        else throw Error(req.method);
        return new Response(JSON.stringify({ result }));
      }
      if (url.endsWith("/claim")) {
        mock.claims++;
        if (mock.failClaim) {
          mock.failClaim = false;
          return new Response(JSON.stringify({ error: "Temporary verification failure" }), { status: 500 });
        }
        return new Response(JSON.stringify({ success: true, amount: 3, apAmount: 1 }));
      }
      return new Response(JSON.stringify({ success: true, report }));
    },
  });
  vm.runInContext(controller, context);
  return { nodes, badge, mock, report, localStorage, run: code => vm.runInContext(code, context) };
}
test("dashboard preview, community publication, one-broadcast retry, links and saved preferences", async () => {
  const h = harness();
  const f = id => h.nodes.get("daily-report-" + id);
  await h.run("loadDailyEmpireReport()");
  f("destination").value = "community";
  f("community").value = "hive-123456";
  f("payout").value = "power";
  f("beneficiary").checked = true;
  f("beneficiary-account").value = "mydempire-reward";
  f("beneficiary-percent").value = "25";
  f("remember").checked = true;
  f("title").value = "My custom report";
  f("note").value = "My personal commentary";
  h.run("updateReportPreview()");
  assert.match(f("preview-text").textContent, /My personal commentary/);
  assert.match(f("preview-text").textContent, /MDE-DAILY-EMPIRE-REPORT:alice/);
  assert.match(f("preview-destination").textContent, /hive-123456.*100% Hive Power.*25%/);
  await h.run("publishDailyEmpireReport()");
  assert.equal(h.mock.broadcasts, 1);
  assert.equal(h.mock.claims, 1);
  assert.equal(h.nodes.get("daily-empire-report-publish").textContent, "Retry reward verification");
  assert.equal(h.mock.operations[0][1].title, "My custom report");
  assert.equal(h.mock.operations[1][1].extensions[0][1].beneficiaries[0].weight, 2500);
  await h.run("publishDailyEmpireReport()");
  assert.equal(h.mock.broadcasts, 1);
  assert.equal(h.mock.claims, 2);
  assert.equal(h.nodes.get("daily-empire-report-publish").textContent, "Reward claimed");
  assert.match(h.nodes.get("daily-empire-report-hive-link").href, /hive-123456\/@alice\/mydempire-daily-report/);
  assert.equal(publishing.loadPreferences(h.localStorage, "alice").destination, "community");
  assert.equal(publishing.loadPreferences(h.localStorage, "alice").percent, 25);
  assert.equal(publishing.loadPreferences(h.localStorage, "bob"), null);
});
test("invalid community and cancelled Keychain never credit a reward", async () => {
  const h = harness();
  await h.run("loadDailyEmpireReport()");
  h.nodes.get("daily-report-destination").value = "community";
  h.nodes.get("daily-report-community").value = "hive-123456";
  h.mock.invalidCommunity = true;
  await h.run("publishDailyEmpireReport()");
  assert.equal(h.mock.broadcasts, 0);
  assert.equal(h.mock.claims, 0);
  h.mock.invalidCommunity = false;
  h.mock.cancel = true;
  await h.run("publishDailyEmpireReport()");
  assert.equal(h.mock.broadcasts, 1);
  assert.equal(h.mock.claims, 0);
  assert.equal(h.nodes.get("daily-empire-report-publish").disabled, false);
});
test("existing stable-permlink publication is claimed without a new broadcast", async () => {
  const h = harness();
  await h.run("loadDailyEmpireReport()");
  h.mock.failClaim = false;
  h.mock.publication = publishing.buildOperations(h.report, publishing.defaultDraft(h.report), { destination: "blog" })[0][1];
  await h.run("publishDailyEmpireReport()");
  assert.equal(h.mock.broadcasts, 0);
  assert.equal(h.mock.claims, 1);
  assert.equal(h.nodes.get("daily-empire-report-publish").textContent, "Reward claimed");
});
