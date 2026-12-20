(() => {
  "use strict";
  const community = "hive-194283";
  const user = window.MDEAuth?.getUsername();
  if (!user || document.querySelector("mde-square")) return;
  const api =
    (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)
      ? "http://localhost:10000"
      : "https://mydempire-backend-1.onrender.com") + "/square";
  async function request(path = "", body) {
    const response = await fetch(
      api + path,
      body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(18000),
          }
        : { signal: AbortSignal.timeout(18000) },
    );
    if (!response.ok)
      throw Error(
        (await response.json().catch(() => null))?.error ||
          "Square unavailable. Try again.",
      );
    return response.json();
  }
  const host = document.createElement("mde-square");
  const ui = host.attachShadow({ mode: "open" });
  ui.innerHTML = `<style>
  :host{all:initial;font:15px/1.5 system-ui,sans-serif;color:#f6f2e9;--gold:#f3c773;--edge:#364459}
  *{box-sizing:border-box} [hidden]{display:none!important}
  button,input,textarea{font:inherit;color:inherit}
  button,a{cursor:pointer;color:var(--gold);background:none;border:none;padding:5px;font-weight:600;font-size:13px}
  button:hover,a:hover{color:white;text-decoration:underline}button:disabled{opacity:.55;cursor:wait}
  #open,.primary{border-radius:10px;padding:9px 14px;background:var(--gold);color:#142032;font-weight:750}
  #open{position:fixed;bottom:calc(16px + env(safe-area-inset-bottom));right:16px;z-index:950;box-shadow:0 4px 18px #060e2066}
  #panel,dialog{background:#101b2b;color:#f8f5ed;border:1px solid var(--edge);border-radius:16px;
    width:min(430px,calc(100vw - 20px));box-shadow:0 14px 60px #0007;overflow-wrap:anywhere;color-scheme:dark}
  #panel{position:fixed;bottom:var(--bottom,10px);right:10px;z-index:9900;display:flex;flex-direction:column;
    height:min(745px,var(--available,calc(100dvh - 90px)));overflow:auto;overscroll-behavior:contain}
  #panel>header{position:sticky;top:0;background:#101b2b;z-index:1;flex:none;flex-wrap:nowrap;padding-block:4px}
  #panel>header b{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #panel> :is(nav,#pin,#status,footer){flex:none}
  #panel.compact #feed{flex:1 0 auto;overflow:visible}
  #panel.compact footer{padding-block:5px}
  #panel.compact textarea{height:44px}
  #panel.compact #pin button{padding-block:1px}
  dialog{padding:22px;max-height:88dvh}dialog::backdrop{background:#040c1ab8}
  header,nav,.row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  header,nav,#pin,footer{padding:9px 15px;border-bottom:1px solid var(--edge)}
  header b{font: bold 22px Georgia;color:var(--gold);flex:1}
  #close{font-size:26px;width:44px;height:44px;line-height:1;flex:none;border-radius:9px;background:#26374c}nav{padding-block:4px}nav button[aria-current=true]{border-bottom:2px solid var(--gold);color:white}
  #feed{overflow:auto;flex:1;padding:0 15px;overscroll-behavior:contain}
  #pin{background:#273244}#pin button{display:block;width:100%;text-align:left;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
  article{padding:13px 0;border-bottom:1px solid var(--edge)}p{white-space:pre-wrap;margin:6px 0}
  small,#status{display:block;color:#b5c4d8;font-size:12px}
  #status:not(:empty){padding:7px 14px;background:#23324a}
  h3{margin:6px 0;color:var(--gold)}input:not([type=checkbox]),textarea{background:#0a1422;width:100%;border:1px solid #516278;border-radius:9px;padding:9px;margin:5px 0;resize:vertical;font-size:16px}
  footer{border-top:1px solid var(--edge);padding-bottom:calc(9px + env(safe-area-inset-bottom))}
  .row{justify-content:space-between}#feed .row{justify-content:flex-start}
  #open{display:flex;align-items:center;gap:5px;max-width:calc(100vw - 24px);flex-wrap:wrap}
  #open:has(.badge){background:#152237;color:#ffdf9e;border:1px solid #526079}
  .badge{display:inline-block;min-width:20px;padding:2px 6px;text-align:center;border-radius:14px;font:bold 12px/17px system-ui;color:white;background:#c92d40}
  .direct{background:#067449}.official{background:#f3c773;color:#142032}
  article.direct-reply{border-left-color:#5ed7a1!important;background:#153b34;border-radius:6px}
  .for-you{color:#78efbc;font-size:12px;font-weight:700}
  @media(max-width:540px){#open{font-size:12px;padding:8px 10px;bottom:calc(10px + env(safe-area-inset-bottom))}}
  </style>
  <button id="open" hidden>💬 Empire Square</button>
  <section hidden id="panel" aria-label="Empire Square">
  <header><b>Empire Square</b><button id="close" aria-label="Close">×</button></header>
  <div id="pin" hidden></div>
  <nav><button id="chat">Chat</button><button id="updates">Updates</button><button id="archive">Archives</button><button id="manage" hidden>Manage</button></nav>
  <div id="status" role="status"></div><div id="feed"></div>
  <footer hidden><button id="reply" hidden></button>
  <small id="scope">Shared with players. Never share private information or keys.</small>
  <textarea id="message" aria-label="Message" rows="2" maxlength="500" placeholder="Write a message…"></textarea>
  <div class="row"><small id="identity"></small><button class="primary" id="send">Send</button></div></footer>
  </section>
  <dialog aria-label="Official update"><small>MYDEMPIRE · OFFICIAL UPDATE</small><h3></h3><small id="date"></small><p></p>
  <div class="row"><button id="more">All updates</button><button class="primary" id="got">Got it</button></div><small id="notice"></small></dialog>`;
  const $ = (s) => ui.querySelector(s);
  const feed = $("#feed"),
    panel = $("#panel"),
    popup = $("dialog"),
    open = $("#open"),
    input = $("#message");
  const status = (t) => ($("#status").textContent = t);
  function add(parent, tag, text, fn) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (fn) el.onclick = () => run(fn);
    parent.append(el);
    return el;
  }
  const run = async (fn) => {
    try {
      await fn();
    } catch (e) {
      status(e.message);
    }
  };
  function link(parent, p) {
    if (p.local_only || (p.local && !p.sent)) return;
    const a = add(parent, "a", "View on Hive ↗");
    a.href =
      "https://peakd.com/@" +
      encodeURIComponent(p.publisher || p.author) +
      "/" +
      encodeURIComponent(p.permlink);
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  const date = (p) =>
    new Date(p.published || p.created.replace(/Z$/, "") + "Z").toLocaleString();
  let state,
    tab,
    root,
    reply,
    version = 0,
    signature = "",
    sending = false,
    polling = false,
    activeNotice;
  const updates = () => state.posts.filter((p) => !p.monday);
  const room = () => state.posts.find((p) => p.monday);
  let counts = { count: 0, replies: 0 },
    pollTicket = 0,
    updateCount;
  const highlights = new Set();
  const unreadUpdates = () =>
    updates().filter((p) => !p.seen && p.author !== user).length;
  function renderCounts() {
    const n = updateCount ?? unreadUpdates();
    const label = (num, unit) =>
      num +
      " " +
      (unit === "reply to you" && num !== 1
        ? "replies to you"
        : unit + (num === 1 ? "" : "s"));
    function decorate(button, title, chat, news) {
      button.textContent = title;
      const parts = [title];
      function badge(value, symbol, style, unit) {
        if (!value) return;
        const text = label(value, unit);
        const b = add(button, "span", symbol + (value > 99 ? "99+" : value));
        b.className = "badge " + style;
        b.title = text;
        parts.push(text);
      }
      if (chat) {
        badge(counts.count, "", "unread", "unread chat message");
        badge(counts.replies, "↩ ", "direct", "reply to you");
      }
      if (news) badge(n, "📢 ", "official", "official update");
      button.title = parts.join(" · ");
      button.setAttribute("aria-label", button.title);
    }
    decorate(open, "💬 Empire Square", true, true);
    decorate($("#chat"), "Chat", true, false);
    decorate($("#updates"), "Updates", false, true);
  }
  async function checkCounts() {
    if (document.hidden || !state) return;
    const ticket = ++pollTicket;
    try {
      const result = await request("/unread");
      if (ticket !== pollTicket || !Number.isInteger(result.count)) return;
      const changed =
        result.room !== (room()?.id ?? null) ||
        result.latest !== Math.max(0, ...updates().map((p) => p.id)) ||
        result.updates !== unreadUpdates();
      if (changed) {
        await sync();
        if (ticket !== pollTicket) return;
        if (!panel.hidden && tab === "chat" && root?.id !== room()?.id)
          show("chat");
      }
      if (panel.hidden || tab !== "chat") counts = result;
      updateCount = result.updates;
      renderCounts();
    } catch {
      /* Retain the last successful counts during a connection failure. */
    }
  }
  async function acknowledge(id, keys) {
    if (
      !keys.length ||
      document.hidden ||
      panel.hidden ||
      tab !== "chat" ||
      root?.id !== id
    )
      return;
    ++pollTicket;
    try {
      for (let i = 0; i < keys.length; i += 150)
        await request("/chat-read", { id, keys: keys.slice(i, i + 150) });
      ++pollTicket;
      if (room()?.id === id) {
        counts = { count: 0, replies: 0 };
        renderCounts();
      }
      if (panel.hidden || tab !== "chat") void checkCounts();
    } catch {
      signature = "";
    } // retry on the next successful visible chat refresh
  }
  function badges() {
    updateCount = undefined;
    renderCounts();
    $("#manage").hidden = !state.admin;
    const pin = $("#pin"),
      latest = updates()[0];
    pin.hidden = !latest;
    pin.replaceChildren();
    if (latest)
      add(pin, "button", "📌 " + latest.title, () => show("updates", latest));
  }
  async function sync() {
    state = await request();
    open.hidden = !panel.hidden;
    badges();
  }
  async function seen(p) {
    if (!p || p.monday || p.seen) return;
    await request("/seen", { id: p.id });
    ++pollTicket;
    const current = updates().find((item) => item.id === p.id);
    if (current) current.seen = true;
    badges();
  }
  function notify() {
    const p = updates().find((p) => p.popup && !p.seen && p.author !== user);
    if (
      !p ||
      !panel.hidden ||
      popup.open ||
      document.hidden ||
      document.querySelector("dialog[open]")
    )
      return;
    activeNotice = p;
    $("dialog h3").textContent = p.title;
    $("#date").textContent = date(p);
    $("dialog p").textContent = p.body;
    $("#notice").textContent = "";
    popup.showModal();
  }
  async function dismiss(all) {
    try {
      await seen(activeNotice);
    } catch {
      $("#notice").textContent =
        "Could not save. Press Escape to close or try again.";
      return;
    }
    popup.close();
    if (all) show("updates");
    else notify();
  }
  popup.addEventListener("cancel", (event) => {
    if (!$("#notice").textContent) {
      event.preventDefault();
      dismiss(false);
    }
  });
  $("#got").onclick = () => dismiss(false);
  $("#more").onclick = () => dismiss(true);
  let publisher = null,
    lastAttempt,
    focusKey,
    limit = 30;
  const messageKey = (m) => m.author + "/" + m.permlink;
  function destination() {
    const relay = reply?.local && !reply.publisher ? null : publisher;
    $("#scope").textContent = relay
      ? "Public & permanent on Hive via @" + relay + " with your username."
      : "Visible to players · Saved in MydEmpire only";
    return relay;
  }
  function choose(p) {
    reply = p;
    destination();
    $("#reply").hidden = !p;
    $("#reply").textContent = p ? "Replying to @" + p.author + " ×" : "";
    if (p) input.focus();
  }
  $("#reply").onclick = () => choose(null);
  function summary(p) {
    const card = add(feed, "article", "");
    add(
      card,
      "small",
      (p.monday ? "WEEKLY CHAT" : "OFFICIAL UPDATE") + " · " + date(p),
    );
    add(card, "h3", p.title);
    if (!p.monday) add(card, "p", p.body);
    link(card, p);
    return card;
  }
  async function archive(before = 2147483647) {
    const v = version;
    const { posts } = await request("/archive/" + before);
    if (version !== v) return;
    $("#older")?.remove();
    if (!posts.length) add(feed, "small", "No more posts.");
    for (const p of posts)
      add(summary(p), "button", "Open discussion", () => show("archive", p));
    if (posts.length === 30)
      add(feed, "button", "Older posts", () => archive(posts.at(-1).id)).id =
        "older";
  }
  // Use the rendered navbar edge so wrapping, zoom and sticky positioning
  // cannot place the close button behind the site navigation.
  const navbar =
    document.querySelector("#mde-navbar .appbar") ||
    document.getElementById("mde-navbar");
  function fitPanel() {
    if (panel.hidden) return;
    const view = window.visualViewport;
    const top = view?.offsetTop || 0;
    const bottom = top + (view?.height || window.innerHeight);
    const bar = navbar?.getBoundingClientRect();
    const edge = bar && bar.top < bottom ? Math.max(top, bar.bottom) : top;
    const available = Math.max(54, Math.floor(bottom - edge - 20));
    panel.style.setProperty("--available", available + "px");
    panel.style.setProperty(
      "--bottom",
      Math.max(10, window.innerHeight - bottom + 10) + "px",
    );
    panel.classList.toggle("compact", available < 440);
  }
  if (navbar && window.ResizeObserver)
    new ResizeObserver(fitPanel).observe(navbar);
  for (const target of [window, window.visualViewport]) {
    target?.addEventListener("resize", fitPanel);
    target?.addEventListener("scroll", fitPanel, { passive: true });
  }
  function show(page, p) {
    const opening = panel.hidden;
    panel.hidden = false;
    fitPanel();
    panel.scrollTop = 0;
    if (opening) $("#close").focus({ preventScroll: true });
    open.hidden = true;
    highlights.clear();
    tab = page;
    limit = 30;
    focusKey = null;
    version++;
    signature = "";
    choose(null);
    const next = p || (page === "chat" ? room() : null);
    if (root?.id !== next?.id) input.value = "";
    root = next;
    status("");
    feed.replaceChildren();
    feed.scrollTop = 0;
    $("footer").hidden = true;
    ui.querySelectorAll("nav button").forEach((b) =>
      b.setAttribute("aria-current", String(b.id === page)),
    );
    if (root) {
      status("Loading discussion…");
      if (page !== "chat") run(() => seen(root));
      run(refresh);
    } else if (page === "updates") {
      if (!updates().length) add(feed, "p", "No updates yet.");
      for (const post of updates()) {
        const card = summary(post);
        add(card, "button", "Discussion", () => show("updates", post));
        if (!post.seen)
          add(card, "button", "Mark read", async () => {
            await seen(post);
            show("updates");
          });
        if (state.admin)
          add(card, "button", "Withdraw", async () => {
            if (
              !confirm(
                "Hide this update in MydEmpire? The Hive post will remain public.",
              )
            )
              return;
            await request("/withdraw", { id: post.id });
            await sync();
            show("updates");
          });
      }
    } else if (page === "archive") run(() => archive());
    else if (page === "manage") manage();
    else
      add(
        feed,
        "p",
        "This week’s room hasn’t opened yet. Browse Archives or check Updates.",
      );
  }
  async function moderate(target, hide = true) {
    if (
      hide &&
      !confirm("Hide " + target + " inside MydEmpire? Hive remains public.")
    )
      return;
    await request("/moderate", { target, hide });
    signature = "";
    await refresh();
  }
  async function refresh() {
    if (!root || panel.hidden || polling === version) return;
    const v = version;
    polling = v;
    try {
      const data = await request("/thread/" + root.id);
      if (v !== version || document.hidden) return;
      if (
        $("#status").textContent.startsWith("Loading") ||
        $("#status").textContent.includes("unavailable")
      )
        status("");
      $("footer").hidden =
        data.muted ||
        data.closed ||
        Boolean(root.monday && root.monday !== state.week);
      if (data.muted) status("Your chat access is muted.");
      if (data.closed) status("Archived discussion");
      if (input.value.trim() && publisher !== (data.publisher || null)) {
        status("Publishing changed. Review the destination before sending.");
        lastAttempt = null;
      }
      publisher = data.publisher || null;
      destination();
      if (data.offline) status("Hive unavailable. Showing in-game messages.");
      const unread =
        tab === "chat" && !data.closed
          ? data.items.filter((m) => m.unread && m.author !== user)
          : [];
      for (const m of unread)
        if (m.parent_key?.startsWith(user + "/")) highlights.add(messageKey(m));
      const key = JSON.stringify(data);
      if (key === signature) return;
      const scroll = feed.scrollTop;
      signature = key;
      feed.replaceChildren();
      const card = summary(root);
      if (data.filters?.length) {
        const details = add(card, "details", "");
        add(details, "summary", "Hidden in game");
        for (const t of data.filters)
          add(details, "button", "Restore " + t, () => moderate(t, false));
      }
      if (!data.items.length) add(feed, "p", "No replies yet.");
      // Link by exact author/permlink, even when a reply arrived before the parent.
      const nodes = new Map(
        data.items.map((m) => [
          messageKey(m),
          { m, children: [], time: Date.parse(m.created) },
        ]),
      );
      const threads = [];
      for (const node of nodes.values()) {
        const parent = nodes.get(node.m.parent_key);
        if (parent) parent.children.push(node);
        else threads.push(node);
      }
      function activity(n) {
        for (const child of n.children)
          n.time = Math.max(n.time, activity(child));
        return n.time;
      }
      for (const n of threads) activity(n);
      threads.sort((a, b) => b.time - a.time);
      let focus;
      function draw(node, container, depth) {
        const m = node.m;
        const el = add(container, "article", "");
        if (depth) {
          el.style.cssText =
            "border-left:2px solid #445970;padding:8px 0 2px 9px;margin-top:8px;border-bottom:0";
          if (depth > 3) el.style.cssText = "padding:8px 0 2px;border-bottom:0";
        }
        if (messageKey(m) === focusKey) focus = el;
        if (highlights.has(messageKey(m))) {
          el.className = "direct-reply";
          add(el, "div", "↩ Replied to you").className = "for-you";
        }
        add(el, "b", (m.author === "mydempire" ? "👑 " : "") + "@" + m.author);
        add(
          el,
          "small",
          (m.parent_key
            ? (depth ? "↳ @" + m.reply : "Original unavailable") + " · "
            : "") +
            date(m) +
            (m.local && m.publisher && !m.sent ? " · Waiting for Hive" : ""),
        );
        add(el, "p", m.body);
        if (!$("footer").hidden) add(el, "button", "Reply", () => choose(m));
        link(el, m);
        if (state.admin) {
          add(el, "button", "Hide", () => moderate(messageKey(m)));
          if (m.author !== user)
            add(el, "button", "Mute", () => moderate(m.author));
        }
        node.children.sort(
          (a, b) => Date.parse(a.m.created) - Date.parse(b.m.created),
        );
        for (const child of node.children) draw(child, el, depth + 1);
      }
      for (const node of threads.slice(0, limit)) draw(node, feed, 0);
      if (threads.length > limit)
        add(feed, "button", "Earlier conversations", () => {
          limit += 30;
          signature = "";
          return refresh();
        });
      if (focus) {
        focus.scrollIntoView({ block: "nearest" });
        focusKey = null;
      } else if (scroll > 30) feed.scrollTop = scroll;
      if (tab === "chat") {
        if (unread.length) await acknowledge(root.id, unread.map(messageKey));
        else if (!data.offline) {
          counts = { count: 0, replies: 0 };
          renderCounts();
        }
      }
    } finally {
      if (polling === v) polling = false;
    }
  }

  const unique = () => crypto.randomUUID();
  function sign(post) {
    return new Promise((resolve, reject) => {
      if (!window.hive_keychain?.requestBroadcast)
        return reject(Error("Open the game with Hive Keychain to post."));
      window.hive_keychain.requestBroadcast(
        post.author,
        [["comment", post]],
        "Posting",
        (result) => {
          if (result?.success) resolve();
          else
            reject(
              Error("Keychain did not confirm. Check Hive before retrying."),
            );
        },
      );
    });
  }
  $("#identity").textContent = "@" + user;
  // Remember explicit consent separately for each player and Hive publisher.
  const acceptedPublishers = new Set();
  function confirmRelay(relay) {
    const key = "mde:square:public-chat:v1:" + user + ":" + relay;
    if (acceptedPublishers.has(key)) return true;
    try {
      if (localStorage.getItem(key) === "yes") return true;
    } catch {
      // Storage can be unavailable in privacy-restricted browsers.
    }
    if (
      !confirm(
        "Messages in this chat will be public and permanent on Hive. @" +
          relay +
          " will publish your username and message. Continue?",
      )
    )
      return false;
    acceptedPublishers.add(key);
    try {
      localStorage.setItem(key, "yes");
    } catch {
      // The in-memory choice still covers this page.
    }
    return true;
  }
  $("#send").onclick = () =>
    run(async () => {
      const body = input.value.trim();
      if (sending || !body || !root || $("footer").hidden) return;
      const parent = reply ? messageKey(reply) : null;
      const v = version,
        relay = destination();
      if (relay && !confirmRelay(relay)) return;
      const fingerprint = JSON.stringify([root.id, parent, body, relay]);
      if (lastAttempt?.fingerprint !== fingerprint)
        lastAttempt = { fingerprint, token: unique() };
      sending = true;
      $("#send").disabled = true;
      input.disabled = true;
      try {
        const result = await request("/thread/" + root.id, {
          body,
          parent,
          relay,
          token: lastAttempt.token,
        });
        if (result.error) throw Error(result.error);
        lastAttempt = null;
        if (v === version) {
          status("");
          input.value = "";
          choose(null);
          focusKey = user + "/" + result.permlink;
          version++;
          signature = "";
          await refresh();
        }
      } finally {
        sending = false;
        $("#send").disabled = false;
        input.disabled = false;
      }
    });
  const pendingKey = "mde-square-pending-" + user;
  let publishing = false;
  async function register(meta) {
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        await request("/register", meta);
        break;
      } catch {
        if (attempt === 3)
          throw Error(
            "Hive has not indexed this yet. Use Manage → Retry sync without signing again.",
          );
        await new Promise((resolve) => setTimeout(resolve, 3500));
      }
    }
    localStorage.removeItem(pendingKey);
    await sync();
    if (!panel.hidden)
      show(meta.permlink.startsWith("empire-update-") ? "updates" : "chat");
  }
  async function publish(post, popupFlag) {
    if (state.community !== community || post.parent_permlink !== community)
      return status(
        "Community configuration mismatch. Refresh before publishing.",
      );
    if (publishing || localStorage.getItem(pendingKey)) return;
    if (
      !confirm(
        "Publish in MydEmpire (" +
          community +
          ") as @" +
          post.author +
          "?\n\n" +
          post.title +
          "\n\n" +
          post.body,
      )
    )
      return;
    publishing = true;
    try {
      await sign(post);
      const meta = { permlink: post.permlink, popup: popupFlag };
      localStorage.setItem(pendingKey, JSON.stringify(meta));
      if (tab === "manage") show("manage");
      status("Published. Waiting for Hive…");
      await register(meta);
    } finally {
      publishing = false;
    }
  }
  function manage() {
    const destination = add(feed, "a", "MydEmpire · " + community + " ↗");
    destination.href = "https://peakd.com/c/" + community + "/created";
    destination.target = "_blank";
    destination.rel = "noopener noreferrer";
    const pending = localStorage.getItem(pendingKey);
    if (pending) {
      const meta = JSON.parse(pending);
      add(feed, "p", "Waiting for Hive · " + meta.permlink);
      add(feed, "button", "Retry sync", () => register(meta));
      add(feed, "button", "Clear pending", () => {
        if (
          confirm(
            "Clear the local reminder? This does not delete the Hive post.",
          )
        ) {
          localStorage.removeItem(pendingKey);
          show("manage");
        }
      });
      return;
    }
    if (!room() || room().local_only) {
      add(feed, "h3", "Optional Hive post");
      add(
        feed,
        "small",
        "Chat is already open. Publishing this post does not copy earlier messages to Hive.",
      );
      add(feed, "small", state.draft.title);
      add(feed, "button", "Publish via @" + state.draft.author, () =>
        publish(state.draft, false),
      );
      add(feed, "button", "Sync existing room", () =>
        register({ permlink: state.draft.permlink }),
      );
    }
    add(feed, "h3", "Official update");
    add(
      feed,
      "small",
      "Newest update stays pinned until replaced or withdrawn. All posts are public on Hive.",
    );
    const title = add(feed, "input", ""),
      body = add(feed, "textarea", "");
    title.placeholder = "Headline";
    title.maxLength = 120;
    body.placeholder = "Update for players";
    body.rows = 6;
    body.maxLength = 4000;
    const label = add(feed, "label", ""),
      flag = add(label, "input", "");
    flag.type = "checkbox";
    label.append(" Show once per player");
    add(feed, "p", "");
    add(feed, "button", "Preview & publish via Keychain", () => {
      if (!title.value.trim() || !body.value.trim())
        return status("Enter a headline and message.");
      return publish(
        {
          author: user,
          parent_author: "",
          parent_permlink: community,
          permlink: "empire-update-" + unique(),
          title: title.value.trim(),
          body: body.value.trim(),
          json_metadata: JSON.stringify({
            app: "mydempire/1.0",
            tags: ["mydempire", "hivegaming"],
          }),
        },
        flag.checked,
      );
    }).className = "primary";
    add(feed, "button", "Sync an existing update", () => {
      const permlink = prompt(
        "Paste the empire-update-… permlink from @mydempire. The checkbox above controls its popup.",
      );
      if (permlink)
        return register({ permlink: permlink.trim(), popup: flag.checked });
    });
  }
  for (const page of ["chat", "updates", "archive", "manage"])
    $("#" + page).onclick = () => show(page);
  open.onclick = () =>
    run(async () => {
      show("chat");
      const v = version;
      await sync();
      if (v === version && root?.id !== room()?.id) show("chat");
    });
  function close() {
    panel.hidden = true;
    open.hidden = false;
    version++;
    open.focus();
    void checkCounts();
  }
  $("#close").onclick = close;
  panel.onkeydown = (e) => {
    if (e.key === "Escape") close();
  };
  let retries = 0;
  async function start() {
    try {
      await sync();
      document.body.append(host);
      void checkCounts();
      setInterval(checkCounts, 30000);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) return;
        void checkCounts();
        if (!panel.hidden && root) run(refresh);
      });
      if (location.pathname.endsWith("player-dashboard.html")) notify();
      setInterval(() => {
        if (!document.hidden && !panel.hidden && root) run(refresh);
      }, 6000);
      setInterval(() => {
        if (!document.hidden)
          run(async () => {
            const previous = state.week;
            await sync();
            if (
              !panel.hidden &&
              tab === "chat" &&
              (previous !== state.week || (!root && room()))
            )
              show("chat");
          });
      }, 120000);
    } catch {
      if (!host.isConnected && retries++ < 2) setTimeout(start, 30000);
    }
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
