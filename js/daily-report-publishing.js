(function (root, factory) {
  const publishing = factory();
  if (typeof module === "object" && module.exports) module.exports = publishing;
  else root.MDEReportPublishing = publishing;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const DEFAULTS = Object.freeze({
    destination: "snap", community: "", payout: "standard",
    beneficiary: false, account: "", percent: 10,
  });
  const normalizeAccount = (value) => String(value || "").trim().toLowerCase().replace(/^@/, "");
  const accountPattern = /^[a-z][a-z0-9-]*[a-z0-9](?:\.[a-z][a-z0-9-]*[a-z0-9])*$/;
  const communityPattern = /^hive-\d+$/;
  const permlinkFor = (reportDate) => "mydempire-daily-report-" + reportDate;
  const referralFor = (username) => "https://mydempire.com/shop.html?ref=" + encodeURIComponent(username);

  function normalizePreferences(raw) {
    const prefs = { ...DEFAULTS, ...(raw || {}) };
    return {
      destination: ["snap", "blog", "community"].includes(prefs.destination) ? prefs.destination : "snap",
      community: normalizeAccount(prefs.community),
      payout: ["standard", "power", "decline"].includes(prefs.payout) ? prefs.payout : "standard",
      beneficiary: prefs.beneficiary === true && prefs.payout !== "decline",
      account: normalizeAccount(prefs.account),
      percent: Number(prefs.percent),
    };
  }

  function validatePreferences(raw, username) {
    const prefs = normalizePreferences(raw);
    if (prefs.destination === "community" && !communityPattern.test(prefs.community)) {
      throw new Error("Enter a Hive community ID such as hive-123456.");
    }
    if (prefs.beneficiary) {
      if (prefs.account.length < 3 || prefs.account.length > 16 ||
          !accountPattern.test(prefs.account) ||
          prefs.account.split(".").some((part) => part.length < 3)) {
        throw new Error("Enter a valid beneficiary Hive account.");
      }
      if (prefs.account === normalizeAccount(username)) {
        throw new Error("Choose a beneficiary account other than your own.");
      }
      if (!Number.isInteger(prefs.percent) || prefs.percent < 1 || prefs.percent > 100) {
        throw new Error("Beneficiary share must be a whole percentage from 1 to 100.");
      }
    }
    return prefs;
  }

  function defaultDraft(report) {
    return {
      title: "Daily Empire Report — " + report.report_date,
      text: [
        "## MydEmpire Daily Empire Report",
        "**UTC date:** " + report.report_date,
        (report.activities || []).map((item) => "- " + item.activity_type + ": " + item.description).join("\n"),
      ].join("\n\n"),
    };
  }

  function composeBody(report, text) {
    return [
      String(text || "").trim(),
      "🎮 Join my empire: " + referralFor(report.username),
      "#mydempire #hivegame #web3game #hive",
      report.marker,
    ].join("\n\n");
  }

  function buildOperations(report, draft, rawPreferences, snapsParent) {
    const prefs = validatePreferences(rawPreferences, report.username);
    const title = String(draft.title || "").trim();
    const text = String(draft.text || "").trim();
    if (!title || Array.from(title).length > 200 || new TextEncoder().encode(title).length > 255) throw new Error("Enter a report title (up to 200 characters and 255 UTF-8 bytes).");
    if (!text || text.length > 6000) throw new Error("Enter report text (up to 6,000 characters).");

    let parentAuthor = "", parentPermlink = "mydempire";
    if (prefs.destination === "snap") {
      parentAuthor = normalizeAccount(snapsParent?.author);
      parentPermlink = String(snapsParent?.permlink || "").trim();
      if (parentAuthor !== "peak.snaps" || !parentPermlink) throw new Error("No verified Snaps container was found.");
    } else if (prefs.destination === "community") {
      parentPermlink = prefs.community;
    }
    const permlink = permlinkFor(report.report_date);
    const tags = [...new Set([...(prefs.destination === "community" ? [parentPermlink] : []), "mydempire", "dailyreport", "hivegame"])];
    const metadata = { app: "mydempire/1.0", format: "markdown", tags };
    const extensions = prefs.beneficiary ? [[0, { beneficiaries: [{ account: prefs.account, weight: prefs.percent * 100 }] }]] : [];
    return [
      ["comment", {
        parent_author: parentAuthor, parent_permlink: parentPermlink,
        author: report.username, permlink, title,
        body: composeBody(report, text), json_metadata: JSON.stringify(metadata),
      }],
      ["comment_options", {
        author: report.username, permlink,
        max_accepted_payout: prefs.payout === "decline" ? "0.000 HBD" : "1000000.000 HBD",
        percent_hbd: prefs.payout === "standard" ? 10000 : 0,
        allow_votes: true,
        allow_curation_rewards: prefs.payout !== "decline",
        extensions,
      }],
    ];
  }

  function matchesPublication(comment, report, permlink) {
    if (!comment || normalizeAccount(comment.author) !== normalizeAccount(report.username) ||
        comment.permlink !== permlink || !String(comment.body || "").includes(report.marker)) return false;
    return (comment.parent_author === "peak.snaps" && !!comment.parent_permlink) ||
      (comment.parent_author === "" &&
        (comment.parent_permlink === "mydempire" || communityPattern.test(comment.parent_permlink)));
  }

  function postUrl(author, permlink, comment) {
    if (!author || !permlink) return "";
    const target = "@" + encodeURIComponent(author) + "/" + encodeURIComponent(permlink);
    if (comment?.parent_author === "peak.snaps" || !String(permlink).startsWith("mydempire-daily-report-")) {
      return "https://peakd.com/hive-124838/" + target;
    }
    if (comment?.parent_author === "" && comment.parent_permlink) {
      return "https://peakd.com/" + encodeURIComponent(comment.parent_permlink) + "/" + target;
    }
    return "https://peakd.com/" + target;
  }

  function preferencesKey(username) {
    return "mydempire:daily-report:publishing:v1:" + normalizeAccount(username);
  }

  function loadPreferences(storage, username) {
    try {
      const raw = storage.getItem(preferencesKey(username));
      if (!raw) return null;
      return normalizePreferences(JSON.parse(raw));
    } catch (_) { return null; }
  }

  function savePreferences(storage, username, prefs, remember) {
    try {
      if (remember) storage.setItem(preferencesKey(username), JSON.stringify(normalizePreferences(prefs)));
      else storage.removeItem(preferencesKey(username));
      return true;
    } catch (_) { return false; }
  }

  return { DEFAULTS, normalizePreferences, validatePreferences, permlinkFor, referralFor,
    defaultDraft, composeBody, buildOperations, matchesPublication, postUrl,
    preferencesKey, loadPreferences, savePreferences };
});
