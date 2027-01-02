"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const p = require("../js/daily-report-publishing.js");
const report = { username: "alice", report_date: "2027-01-01", marker: "MDE-DAILY-EMPIRE-REPORT:alice:2027-01-01", activities: [{ activity_type: "Goods", description: "Produced 4 goods" }] };
const draft = p.defaultDraft(report);
const snap = { author: "peak.snaps", permlink: "container" };
test("Snaps defaults, custom title/body, required verification footer and standard rewards", () => {
  const ops = p.buildOperations(report, { title: "My title", text: "Edited report" }, p.DEFAULTS, snap);
  const [comment, options] = ops.map((item) => item[1]);
  assert.equal(ops[0][0], "comment");
  assert.equal(ops[1][0], "comment_options");
  assert.equal(comment.parent_author, "peak.snaps");
  assert.equal(comment.parent_permlink, "container");
  assert.equal(comment.permlink, p.permlinkFor(report.report_date));
  assert.equal(comment.title, "My title");
  assert.equal(comment.body, p.composeBody(report, "Edited report"));
  assert.ok(comment.body.includes(report.marker));
  assert.ok(comment.body.includes(p.referralFor(report.username)));
  assert.equal(options.permlink, comment.permlink);
  assert.equal(options.percent_hbd, 10000);
  assert.equal(options.max_accepted_payout, "1000000.000 HBD");
  assert.deepEqual(options.extensions, []);
});
test("root blog and community operations with HP and beneficiary", () => {
  const blog = p.buildOperations(report, draft, { destination: "blog", payout: "power" });
  assert.equal(blog[0][1].parent_author, "");
  assert.equal(blog[0][1].parent_permlink, "mydempire");
  assert.equal(blog[1][1].percent_hbd, 0);
  const community = p.buildOperations(report, draft, { destination: "community", community: "HIVE-123456", beneficiary: true, account: "@mydempire-reward", percent: 25 });
  assert.equal(community[0][1].parent_author, "");
  assert.equal(community[0][1].parent_permlink, "hive-123456");
  assert.equal(JSON.parse(community[0][1].json_metadata).tags[0], "hive-123456");
  assert.deepEqual(community[1][1].extensions, [[0, { beneficiaries: [{ account: "mydempire-reward", weight: 2500 }] }]]);
});
test("decline disables a beneficiary and 100% allocation is supported", () => {
  const declined = p.buildOperations(report, draft, { destination: "blog", payout: "decline", beneficiary: true, account: "bob", percent: 50 });
  assert.equal(declined[1][1].max_accepted_payout, "0.000 HBD");
  assert.equal(declined[1][1].percent_hbd, 0);
  assert.deepEqual(declined[1][1].extensions, []);
  const all = p.buildOperations(report, draft, { destination: "blog", beneficiary: true, account: "bob", percent: 100 });
  assert.equal(all[1][1].extensions[0][1].beneficiaries[0].weight, 10000);
});
test("invalid inputs cannot produce publishing operations", () => {
  for (const prefs of [
    { destination: "community", community: "wrong" },
    { beneficiary: true, account: "a", percent: 10 },
    { beneficiary: true, account: "alice", percent: 5 },
    { beneficiary: true, account: "bob", percent: 101 },
    { beneficiary: true, account: "bob", percent: 0 },
    { beneficiary: true, account: "bob", percent: 2.5 },
  ]) assert.throws(() => p.buildOperations(report, draft, prefs, snap));
  assert.throws(() => p.buildOperations(report, { ...draft, text: "" }, p.DEFAULTS, snap));
  assert.throws(() => p.buildOperations(report, draft, p.DEFAULTS, { author: "fake", permlink: "post" }));
});
test("saved settings are isolated by player and can be removed", () => {
  const map = new Map();
  const storage = { getItem: (key) => map.get(key), setItem: (key, value) => map.set(key, value), removeItem: (key) => map.delete(key) };
  assert.equal(p.loadPreferences(storage, "alice"), null);
  assert.equal(p.savePreferences(storage, "@Alice", { destination: "blog", payout: "power" }, true), true);
  assert.equal(p.loadPreferences(storage, "alice").destination, "blog");
  assert.equal(p.loadPreferences(storage, "bob"), null);
  p.savePreferences(storage, "alice", p.DEFAULTS, false);
  assert.equal(p.loadPreferences(storage, "alice"), null);
});
test("deterministic publication identity and correct links", () => {
  const [op] = p.buildOperations(report, draft, { destination: "community", community: "hive-123456" });
  const post = op[1];
  assert.equal(p.matchesPublication(post, report, post.permlink), true);
  assert.equal(p.matchesPublication({ ...post, author: "bob" }, report, post.permlink), false);
  assert.equal(p.postUrl("alice", post.permlink, post), "https://peakd.com/hive-123456/@alice/" + post.permlink);
  assert.equal(p.postUrl("alice", "daily-empire-report-legacy"), "https://peakd.com/hive-124838/@alice/daily-empire-report-legacy");
});
