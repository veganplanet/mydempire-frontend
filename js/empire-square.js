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
  :host{all:initial;font:15px/1.5 system-ui,sans-serif;color:#22372f;--green:#106348;--edge:#dfe5db;--muted:#5b7067}
  *{box-sizing:border-box} [hidden]{display:none!important}
  button,input,textarea{font:inherit;color:inherit}
  button,a{cursor:pointer;color:var(--green);background:none;border:none;padding:6px;font-weight:600;font-size:13px}
  button:hover,a:hover{background:#e8f2eb;border-radius:7px}
  :focus-visible{outline:2px solid #15825c;outline-offset:-2px}
  button:disabled{opacity:.55;cursor:wait}
  #open,.primary{border-radius:10px;padding:9px 14px;background:#f3c773;color:#142032;font-weight:750}
  #launcher{position:fixed;bottom:calc(16px + env(safe-area-inset-bottom));right:16px;z-index:950;width:max-content;max-width:calc(100vw - 24px)}
  #open{position:relative;box-shadow:0 4px 18px #060e2066}
  /* Three reserved positions: Academy left, Hunt middle when Gift occupies right. */
  #launcher:has(#open .gift):has(#treasure-key:not([hidden])) #open{min-width:150px}
  #panel,dialog{background:#fffefa;color:#22372f;border:1px solid #d6ded3;border-radius:18px;
    width:min(430px,calc(100vw - 20px));box-shadow:0 14px 60px #00191140;overflow-wrap:anywhere;color-scheme:light}
  #panel{position:fixed;inset:auto;top:var(--viewport-top,0px);left:var(--viewport-left,0px);margin:0;
    width:var(--viewport-width,100vw);height:var(--viewport-height,100dvh);max-width:none;max-height:none;
    padding:0;border:0;border-radius:0;box-shadow:none;
    display:flex;flex-direction:column;overflow:hidden;overscroll-behavior:contain}
  #panel:not([open]){display:none}
  :host([data-embedded]){display:block;width:100%;min-width:0}
  #panel[data-inline]{position:relative;inset:auto;width:100%;height:clamp(880px,120dvh,1400px);margin:0;
    border:1px solid #d6ded3;border-radius:14px;box-shadow:0 2px 12px #00191112}
  #panel[data-inline] #close,#panel:not([data-inline]) #expand{display:none}
  #expand{margin-left:auto;white-space:nowrap;border:1px solid var(--edge);border-radius:8px;padding:8px 12px}
  @media(max-width:740px){#panel[data-inline]{height:clamp(780px,115dvh,1100px)}
    #expand{padding:6px 8px;font-size:12px}}

  #panel::backdrop{background:#fffefa}
  #panel header{padding-top:calc(12px + env(safe-area-inset-top));min-height:64px}
  #panel[data-topic-view] main{background:#fff}
  #panel:not([data-topic-view]) #feed{width:100%;max-width:1050px;align-self:center}
  @media(min-width:741px){#panel aside{flex-basis:clamp(300px,29%,420px)}
    #panel .folded aside{flex-basis:72px}
    #feed{padding-inline:clamp(22px,3vw,56px)}
    #threadbar{padding-inline:clamp(22px,3vw,56px)}
    #panel footer{padding-inline:clamp(18px,3vw,56px)}
    #feed article{max-width:1100px;margin-inline:auto}
  }
  dialog{padding:22px;max-height:88dvh}dialog::backdrop{background:#040c1ab8}
  header,nav,.row,#topic-tools,#composer,.byline,.actions,#threadbar{display:flex;align-items:center;gap:8px}
  header{flex:none;gap:22px;padding:8px 16px 8px 22px;border-bottom:1px solid var(--edge);background:#fafbf6}
  header b{color:#124f3d;font:700 24px/1.25 Georgia,serif;letter-spacing:-.5px;white-space:nowrap}
  nav{gap:3px;flex-wrap:wrap}
  nav button{padding:8px 11px;color:#51685e}
  nav button[aria-current=true]{background:#dcefe3;color:#10523c;border-radius:9px}
  #weekbar{display:flex;align-items:center;flex:none;gap:6px;padding:3px 16px;background:#f0f5ee;border-bottom:1px solid var(--edge);font-size:12px}
  #week-label{flex:1;font-weight:650;color:#385a48;min-width:0}
  #weekbar button{padding:4px 8px;border:1px solid #c4d8ca;border-radius:6px;white-space:nowrap;background:#fff}
  #weekbar button:hover{background:#e4f1e8}
  @media(max-width:740px){#weekbar{padding:3px 8px;gap:4px}#weekbar button{padding:3px 5px;font-size:11px}}
  #close{margin-left:auto;line-height:1;font-size:27px;width:42px;height:42px;flex:none}
  #gift{display:flex;align-items:center;justify-content:space-between;gap:6px;flex:none;padding:8px 16px;background:linear-gradient(108deg,#103f33,#16664c);color:#fff4cf;font-size:14px}
  #gift-detail{display:block;color:#e0f2e4}
  #claim-gift{border-radius:20px;padding:9px 14px;color:#452706;background:#ffda81;white-space:nowrap;font-variant-numeric:tabular-nums}
  #panel button.chat-gift-claim{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;margin:8px 0 4px;padding:9px 16px;border:1px solid #9f1239;border-radius:9px;background:#b91c1c;color:white;font-size:14px;font-weight:750;box-shadow:0 2px 5px #991b1b35;font-variant-numeric:tabular-nums}
  #panel button.chat-gift-claim:hover{background:#991b1b;color:white}
  .chat-gift-result{display:block;color:#106348;font-weight:650;margin:4px 0}
  .gift-topic-marker{display:block;color:#b91c1c;font-weight:750;font-size:12px}
  @media(prefers-reduced-motion:no-preference){
    #panel button.chat-gift-claim:not(:disabled){animation:claim-pulse 1.5s ease-in-out infinite}
    @keyframes claim-pulse{50%{background:#e11d48;box-shadow:0 0 0 4px #e11d4825}}
  }
  #gift.golden-gift{background:linear-gradient(110deg,#664509,#a66f0d);color:#fff8d5}
  #gift.golden-gift #gift-detail{color:#fff3ca}
  #gift.golden-gift #claim-gift,#panel button.chat-gift-claim.golden-gift{background:linear-gradient(110deg,#ffda65,#ffb62c);color:#4b2b04;border-color:#d68c10}
  #open .gift.golden-gift{background:linear-gradient(#fffad0,#e6a519);border-color:#f9d46e;box-shadow:0 0 12px #d8a315}
  .gift-topic-marker.golden-gift{color:#8b5900}
  @media(prefers-reduced-motion:no-preference){
    #panel button.chat-gift-claim.golden-gift:not(:disabled){animation:golden-claim 1.5s ease-in-out infinite}
    @keyframes golden-claim{50%{box-shadow:0 0 0 5px #ffc52565;filter:brightness(1.12)}}
  }
  #open .academy-hat{position:absolute;left:-5px;top:-23px;width:40px;height:40px;display:grid;place-items:center;border-radius:50%;font-size:24px;line-height:1;background:linear-gradient(#fff7cd,#e9ac2f);border:2px solid #fff7de;box-shadow:0 3px 9px #49240055;padding:0}
  @media(prefers-reduced-motion:no-preference){#open .academy-hat{animation:academy-pulse 2s ease-in-out infinite}@keyframes academy-pulse{50%{box-shadow:0 0 0 4px #ffd05b65}}}
  #treasure-key{position:absolute;right:-5px;top:-23px;z-index:1;width:40px;height:40px;display:grid;place-items:center;padding:0;border-radius:50%;font-size:23px;line-height:1;background:linear-gradient(#fff9d9,#e9ac2f);border:2px solid #fff2bf;box-shadow:0 3px 9px #70460066;color:#613b0a}
  #treasure-key:hover{background:linear-gradient(#fffbe7,#ffc84b)}
  #open[hidden]+#treasure-key{display:none!important}
  #open:has(.gift)+#treasure-key{right:calc(50% - 20px)}
  @media(prefers-reduced-motion:no-preference){#treasure-key{animation:treasure-key-glow 2s ease-in-out infinite}@keyframes treasure-key-glow{50%{box-shadow:0 0 0 4px #ffd05b65,0 3px 11px #d68c10}}}
  #academy-live{flex:none;display:flex;flex-direction:column;min-height:0;padding:7px 16px;background:#eaf2ff;border-bottom:1px solid #91b6ec;color:#14386d;max-height:40vh;overflow:hidden}
  #academy-summary{display:flex;align-items:center;gap:8px;justify-content:space-between;flex:none}
  #academy-live h3{font-size:14px;margin:0;line-height:1.3}
  #academy-toggle{flex:none;border:1px solid #91b6ec;border-radius:8px;background:#fff;color:#174879;padding:5px 10px;white-space:nowrap}
  #academy-toggle:hover{background:#d4e6ff}
  #academy-time{flex:none;font-size:12px;line-height:1.35}
  #academy-question,#academy-full-question{font-size:14px;margin:2px 0;overflow-wrap:anywhere}
  #academy-live[data-collapsed] #academy-question{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:none}
  #academy-content{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}
  #panel:not([data-inline]) #academy-live{max-height:calc(var(--viewport-height,100dvh)*.38)}
  #panel:not([data-inline]) #academy-live[data-collapsed]{max-height:none;padding-block:4px}
  #panel.compact #academy-live:not([data-collapsed]){max-height:calc(var(--viewport-height,100dvh)*.32)}
  #panel.compact #academy-live[data-collapsed] #academy-question{display:none}
  #panel.compact #academy-live[data-collapsed] #academy-time{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #academy-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:5px 0}
  #academy-options button{border:1px solid #9db7da;background:white;color:#173a6b;text-align:left;padding:6px 9px;border-radius:7px}
  #academy-options button:hover:not(:disabled){background:#d4e6ff}
  #academy-options button[aria-pressed=true]{background:#cfe3ff;border-color:#225aaa;opacity:1}
  #academy-live small{display:block}
  #academy-submitters{margin-top:5px;overflow-wrap:anywhere;font-weight:600}
  @media(max-width:480px){#academy-options{grid-template-columns:1fr}#academy-live{padding:6px 8px}}
  #gift-dismiss{color:white;font-size:18px}
  #gift-admin{padding:14px;margin:15px 0;border-radius:12px;background:#f1f6ee}
  #gift-admin p{margin:6px 0;font-size:13px}
  #open:has(.gift){outline:2px solid #f6bc43;box-shadow:0 0 0 5px #ffcf6440,0 5px 20px #060e2066}
  #open .gift{position:absolute;right:-5px;top:-23px;width:40px;height:40px;display:grid;place-items:center;border-radius:50%;font-size:26px;line-height:1;background:linear-gradient(#fff6c3,#ffbc40);border:2px solid #fff7de;box-shadow:0 3px 9px #49240055;padding:0}
  @media(prefers-reduced-motion:no-preference){
    #open.gift-arrived .gift{animation:gift-arrival .58s ease-in-out 3}
    @keyframes gift-arrival{50%{transform:translateY(-5px) rotate(-10deg)}}
  }
  @media(max-width:480px){#gift{padding:6px 8px;font-size:12px}#gift-detail{font-size:10px}#claim-gift{padding:8px;font-size:12px}}
  #panel.compact #gift-detail{display:none}
  #panel.compact #gift{padding:2px 8px}
  #pin{flex:none;background:#fff4d7;border-bottom:1px solid #eddfb9}
  #pin button{display:block;width:100%;text-align:left;color:#6a4711;padding:8px 22px;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
  #board,main,aside{display:flex;flex:1;min-height:0;min-width:0}
  aside,main{flex-direction:column}
  aside{flex:0 0 clamp(285px,32%,360px);background:#f3f5ee;border-right:1px solid var(--edge)}
  #topic-tools,#threadbar{justify-content:space-between;min-height:58px;padding:10px 16px;flex:none}
  #topic-tools b{font-size:14px}
  #topic-filters{display:flex;flex-wrap:wrap;gap:4px;flex:none;padding:0 10px 8px}
  #topic-filters button{border:1px solid #d4e0d6;border-radius:7px;background:#fff;padding:4px 8px;font-size:11px;line-height:1.4;white-space:nowrap}
  #topic-filters button:hover{background:#e5f1e8}
  #topic-filters button[aria-pressed=true]{background:#126b4d;border-color:#126b4d;color:white}
  #panel[data-empty-filter] footer{display:none}
  @media(min-width:741px){.folded #topic-filters{display:none}}
  @media(max-width:740px){#topic-filters button{min-height:30px;font-size:12px}}
  #mark-chat-read{white-space:nowrap;font-size:11px;border:1px solid var(--edge);border-radius:7px;padding:5px 7px}
  #mark-chat-read:hover{background:#e4f2e8}
  #threadbar{border-bottom:1px solid var(--edge);padding-inline:22px;color:var(--muted);font-size:13px}
  #threadbar a{margin-left:auto}
  #vote-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:3px 12px;background:#f5f8f3;border-bottom:1px solid var(--edge)}
  #vote-bar button,.actions .hive-vote{font-size:12px;color:#106348;min-height:30px}
  #vote-bar .hive-vote,.actions .hive-vote{background:transparent;border-radius:7px;padding:4px 8px;display:inline-flex;align-items:center;gap:4px;font-variant-numeric:tabular-nums}
  #panel .hive-vote[aria-pressed=true]{color:#c12850;opacity:1}
  #panel .hive-vote[aria-pressed=true] svg{fill:currentColor}
  #panel button.hive-vote:not(:disabled):hover{background:#fff0f2;color:#c12850}
  #vote-dialog,#edit-dialog{width:min(405px,94vw)}
  #edit-body{width:100%;min-height:110px;resize:vertical;border:1px solid var(--edge);border-radius:8px;padding:10px}
  #edit-result{display:block;min-height:1.5em;color:var(--muted);margin:6px 0}
  a.hive-link{display:inline-flex;align-items:center;justify-content:center;min-width:24px;min-height:24px;text-decoration:none}
  #vote-heading{margin:0}
  #vote-description{font-size:14px}
  #vote-percent{width:100%;accent-color:#106348}
  #vote-value{display:block;text-align:center;font-size:24px;color:#106348;font-weight:700}
  #presets{display:flex;flex-wrap:wrap;justify-content:space-between;margin:6px 0 18px}
  #panel.compact #vote-bar{padding:0 6px}
  #panel.compact #vote-bar button{font-size:11px;min-height:24px;padding:3px}
  #topics,#feed{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#bfd0c5 transparent}
  #topics{padding:0 10px 14px}
  .topic{display:flex;align-items:flex-start;gap:10px;background:white;border:1px solid #dce4da;border-radius:11px;
    width:100%;text-align:left;margin:0 0 8px;padding:13px 11px;color:#263c33;font-weight:400}
  .topic:hover{border-color:#89bca5;background:#fff}
  .topic[aria-pressed=true]{background:#fff;border-color:#80b99f;box-shadow:inset 3px 0 #168257}
  .topic-copy,.content{min-width:0;flex:1}
  .preview{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.45;margin:4px 0 7px;overflow-wrap:anywhere}
  .byline{flex-wrap:wrap;gap:3px 8px}
  .byline b{color:#0d6949;font-size:14px;overflow-wrap:anywhere}
  .topic .byline b{font-size:13px}
  time,.meta,small,#status{font-size:12px;color:var(--muted)}
  .meta{display:flex;gap:5px;align-items:center}
  .avatar{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#e0ece4;color:#165b45;
    font-weight:750;font-size:13px;position:relative;overflow:hidden}
  .avatar img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .topic .avatar{width:31px;height:31px}
  #feed{padding:0 22px}
  #topics:empty{padding:18px}
  article{padding:16px 0;border-bottom:1px solid var(--edge)}
  .entry{display:flex;gap:12px}
  .message-link{color:#075f9f;text-decoration:underline;overflow-wrap:anywhere;word-break:break-word;padding:0;font:inherit;display:inline}
  .message-link:hover{color:#064b7d;background:#e5f1ff}
  .entry p{line-height:1.55;margin:4px 0 6px}
  .entry .mention{color:#1666a3;font-weight:650}
  .quote{background:#eff4ed;border-left:3px solid #91b69c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:5px 9px;
    border-radius:3px;font-size:12px;margin-bottom:8px;color:#446457}
  .actions .heart,.meta .heart{display:inline-flex;align-items:center;gap:4px;font-weight:600;color:#536f61;font-variant-numeric:tabular-nums}
  .actions .heart{min-height:32px;padding:4px 8px}
  .actions .heart:not(:disabled):hover{background:#fff0f2;color:#b2284a}
  .actions .heart[aria-pressed=true],.meta .heart[aria-pressed=true]{color:#c12850}
  .heart[aria-pressed=true] svg{fill:currentColor}
  .actions .heart:disabled{cursor:default;opacity:1}
  .actions{gap:6px;flex-wrap:wrap}
  .actions>*{font-size:12px;padding:3px 5px;color:#547066}
  .actions>button:first-child{color:#0d6949}
  .actions a{text-decoration:none}
  .actions details{margin-left:auto}
  p{white-space:pre-wrap;margin:6px 0}
  small{display:block}
  #status:not(:empty){padding:6px 16px;background:#eef5ef}
  h3{margin:8px 0;color:#12513e}
  #feed>h3{margin-top:22px}
  input:not([type=checkbox]),textarea{width:100%;border:1px solid #b7c9bf;background:white;border-radius:9px;padding:9px;margin:5px 0;resize:vertical;font-size:16px}
  footer{padding:9px 18px calc(10px + env(safe-area-inset-bottom));border-top:1px solid var(--edge);background:#fafbf7}
  footer{position:relative}
  #mention-list{position:absolute;z-index:6;bottom:100%;left:12px;right:12px;max-width:390px;max-height:min(190px,calc(var(--viewport-height,100dvh)*.34));overflow:auto;overscroll-behavior:contain;background:white;border:1px solid #bdcec4;border-radius:10px;box-shadow:0 6px 20px #193c292e;padding:4px}
  #mention-list button{display:flex;align-items:center;gap:8px;width:100%;min-height:32px;text-align:left;padding:6px 10px;border-radius:7px;color:#174c38}
  #mention-list button[aria-selected=true],#mention-list button:hover{background:#e2f3e8}
  #mention-list .mention-initial{width:25px;height:25px;flex:none;display:grid;place-items:center;border-radius:50%;background:#d8eae0;color:#165b45;font-size:11px;text-transform:uppercase}
  #composer{background:white;border:1px solid #bdcec4;border-radius:25px;padding:5px 6px 5px 12px}
  #composer:focus-within{border-color:#21835f;box-shadow:0 0 0 2px #22865f19}
  #message{padding:6px 3px;border:0;outline:0;resize:none;margin:0;max-height:94px;min-width:0;line-height:1.4}
  #emoji{font-size:23px;line-height:1}
  #faces{padding:3px}#faces button{font-size:18px}
  #reply{padding:2px 8px 5px}
  .primary,#panel .primary{background:#126b4d;color:white;border-radius:9px;padding:9px 14px}
  #panel .primary:hover{background:#0e533e}
  #panel #send{border-radius:50%;width:38px;height:38px;flex:none;display:grid;place-items:center;padding:0}
  .row{justify-content:space-between;flex-wrap:wrap}
  footer .row{margin:5px 7px 0}
  #scope,#identity{font-size:11px}
  .direct-reply{background:#f0f9f3}
  .for-you{color:#126947;font-size:12px;font-weight:700}
  #fold{font:26px/1 system-ui;padding:3px 9px;border-radius:8px;border:1px solid var(--edge)}
  #pick{display:grid;place-items:center;padding:5px}
  #attachment{display:flex;align-items:center;gap:8px;padding:2px 6px 6px}
  #thumb{width:60px;height:48px;object-fit:contain;border-radius:6px}
  .photo{display:block;padding:0;max-width:100%;margin:6px 0;cursor:zoom-in}
  .photo img{display:block;max-width:min(100%,420px);max-height:32vh;border-radius:10px;object-fit:contain}
  #lightbox{padding:8px;max-width:94vw;overflow:auto;cursor:zoom-out}
  #large{display:block;max-width:88vw;max-height:73dvh}
  @media(min-width:741px){
    .folded aside{flex-basis:72px}
    .folded #topic-tools{flex-direction:column;padding:10px 0}
    .folded #topic-count,.folded .topic-copy,.folded #new-topic span,.folded #mark-chat-read span,.folded #topics>p,.folded #earlier span{display:none}
    .folded #topics{padding:0 6px 10px}
    .folded .topic{padding:8px 0;justify-content:center}
    .folded #earlier{width:100%}
    .folded #earlier:before{content:"…"}
  }
  #back,#mobile-new{display:none}
  #feed>.empty{text-align:center;color:var(--muted);margin:12% auto;max-width:340px;padding:20px}
  @media(max-width:740px){
    #panel header{min-height:auto;padding:calc(5px + env(safe-area-inset-top)) 8px 5px 12px}
    header{flex-wrap:wrap;gap:0;padding:1px 8px 5px 12px}
    header b{font-size:21px}
    nav{order:3;width:100%;gap:1px}
    nav button{padding:6px;font-size:12px}
    #pin button{padding:6px 12px}
    #board:not(.listing) aside,#board.listing main{display:none}
    #board.listing aside{flex:1;border:none}
    #fold{display:none}
    #back,#mobile-new{display:inline-block}
    #threadbar{padding:4px 9px;min-height:40px}
    #threadbar span{display:none}
    #feed{padding:0 12px}
    .entry{gap:8px}
    .avatar{width:30px;height:30px}
    footer{padding:6px 8px calc(5px + env(safe-area-inset-bottom))}
    #identity{display:none}
    #scope{font-size:10px}
  }
  #panel.compact header{padding:0 8px;min-height:36px;flex-wrap:nowrap;gap:4px}
  #panel.compact header b,#panel.compact #pin,#panel.compact #identity{display:none}
  #panel.compact #close{order:5;height:36px}
  #panel.compact nav{flex-wrap:nowrap;overflow:auto}
  #panel.compact nav button{padding:5px}
  #panel.compact #threadbar{min-height:30px;padding-block:0}
  #panel.compact footer{padding:3px 8px}
  #panel.compact #message{max-height:42px}
  #open{display:flex;align-items:center;gap:5px;max-width:calc(100vw - 24px);flex-wrap:wrap}
  #open:has(.badge){background:#152237;color:#ffdf9e;border:1px solid #526079}
  .badge{display:inline-block;min-width:20px;padding:2px 6px;text-align:center;border-radius:14px;font:bold 12px/17px system-ui;color:white;background:#c92d40}
  .badge.unread{display:inline-block;width:10px;height:10px;min-width:10px;padding:0;vertical-align:middle;border-radius:50%;background:#e34454;box-shadow:0 0 0 2px #e3445433}
  .badge.mention-alert{background:#814ac8;color:#fff;font-size:15px;line-height:18px;font-weight:800;min-width:22px;padding:1px 5px;vertical-align:middle}
  @media(prefers-reduced-motion:no-preference){.badge.unread,.badge.mention-alert{animation:square-notice-pulse 1.5s ease-in-out infinite}@keyframes square-notice-pulse{50%{opacity:.45}}}
  .direct{background:#067449}.official{background:#f3c773;color:#142032}
  @media(max-width:540px){#launcher{bottom:calc(10px + env(safe-area-inset-bottom))}#open{font-size:12px;padding:8px 10px}}
  /* Keep the reading area dense without reducing the message type size. */
  #panel header{min-height:50px;padding:calc(5px + env(safe-area-inset-top)) 14px 5px 18px;gap:16px}
  #panel header b{font-size:22px}
  #panel nav button{padding:6px 9px}
  #panel #close{width:36px;height:36px}
  #panel #expand{padding:6px 10px}
  #panel #pin button{padding:5px 18px}
  #panel #gift{padding-block:5px}
  #panel #topic-tools,#panel #threadbar{min-height:43px;padding-block:5px}
  #panel #topics{padding-bottom:8px}
  #panel .topic{gap:8px;margin-bottom:5px;padding:8px 9px;border-radius:8px}
  #panel .preview{line-height:1.4;margin:2px 0 4px}
  #panel #feed article{padding:9px 0}
  #panel .entry{gap:9px}
  #panel .entry p{line-height:1.45;margin:2px 0 3px}
  #panel .entry .avatar{width:32px;height:32px}
  #panel .topic .avatar{width:28px;height:28px}
  #panel .quote{padding:3px 7px;margin-bottom:4px}
  #panel .actions{gap:4px}
  #panel .actions .heart,#panel .actions .hive-vote{min-height:26px;padding-block:3px}
  #panel footer{padding-block:5px calc(5px + env(safe-area-inset-bottom))}
  #panel #composer{padding-block:3px}
  #panel footer .row{margin-top:3px}
  #panel .folded .topic{padding:6px 0}
  #panel .folded #topic-tools{padding-block:6px}
  @media(max-width:740px){
    #panel header{min-height:auto;padding:calc(3px + env(safe-area-inset-top)) 8px 4px 10px;gap:0}
    #panel header b{font-size:20px}
    #panel nav button{padding:6px}
    #panel #pin button{padding:5px 10px}
    #panel #topic-tools,#panel #threadbar{min-height:40px;padding-block:4px}
    #panel .actions .heart,#panel .actions .hive-vote{min-height:32px}
    #panel .entry .avatar{width:30px;height:30px}
  }
  #panel.compact header{min-height:36px;padding:0 8px;gap:4px}
  #panel.compact #threadbar{min-height:30px;padding-block:0}
  #panel.compact footer{padding-block:3px}
  #panel [data-event="gift"]{--tint:#e4f7ed;--accent:#08764e;--ink:#075339}
  #panel [data-event="gold"]{--tint:#fff1c9;--accent:#b67505;--ink:#744300}
  #panel [data-event="treasure"]{--tint:#f7e8df;--accent:#a14d37;--ink:#713321}
  #panel [data-event="voice"]{--tint:#f0e9fb;--accent:#8254b6;--ink:#573183}
  #panel [data-event="quiz"]{--tint:#eaf2ff;--accent:#3167bb;--ink:#164483}
  #panel .topic[data-event],#panel #feed article[data-event]{
    background:var(--tint);border-inline-start:4px solid var(--accent);border-radius:8px}
  #panel #feed article[data-event]{padding:10px;margin-block:5px}
  #panel .topic[data-event]:hover,#panel .topic[data-event][aria-pressed=true]{
    box-shadow:inset 0 0 0 1px var(--accent);border-color:var(--accent)}
  #panel .topic.has-unread,#panel .topic.has-unread[data-event]{
    border-color:#c04c2d;box-shadow:inset 0 0 0 2px #c04c2d}
  #panel .topic.has-unread .preview{font-weight:700}
  #voice{color:#68419b;white-space:nowrap}
  #voice[aria-current=true]{background:#eee3fa;color:#553282}
  #voice .voice-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#cf263f;margin-left:5px;vertical-align:middle}
  #open .voice-alert{background:#7044a9;color:white;cursor:pointer}
  @media(prefers-reduced-motion:no-preference){.voice-dot{animation:square-notice-pulse 1.5s ease-in-out infinite}}
  .voice-card{border:1px solid #d8c6ed;background:#faf6ff;border-radius:12px;margin:12px 0;padding:16px;max-width:850px}
  .voice-card h3{margin:0 0 8px;color:#553282;font-size:19px}
  .voice-card .voice-meta{display:block;color:#665b77;margin:6px 0 12px}
  .voice-option{display:block;margin:8px 0;padding:8px 10px;border:1px solid #d9c9ec;border-radius:8px;background:#fff}
  .voice-option label{display:flex;gap:8px;align-items:center;cursor:pointer}
  .voice-option input{accent-color:#7044a9}
  .voice-bar{height:7px;border-radius:8px;background:#e7dcef;margin-top:5px;overflow:hidden}
  .voice-bar span{display:block;height:100%;background:#8254b6;border-radius:8px}
  .voice-card button.primary{background:#7044a9;color:white;margin-top:8px}
  .voice-card small{display:block;overflow-wrap:anywhere}
  .event-kind{display:block;color:var(--ink);font-weight:750;font-size:12px;line-height:1.4}
  </style>
  <div id="launcher"><button id="open" aria-haspopup="dialog" aria-expanded="false" hidden>💬 Empire Square</button>
  <button id="treasure-key" type="button" hidden aria-label="Imperial Treasure Hunt active — view clue" title="Imperial Treasure Hunt active — view clue">🗝️</button></div>
  <dialog hidden id="panel" aria-label="Empire Square">
  <header><b>Empire Square</b>
  <nav><button id="chat">Chat</button><button id="voice" type="button">🗳️ Imperial Voice</button><button id="updates">Updates</button><button id="archive">Archives</button><button id="manage" hidden>Manage</button></nav>
  <button id="expand" type="button" aria-label="Open full screen">⛶ Full screen</button><button id="close" aria-label="Close Empire Square" title="Return to game" autofocus>×</button></header>
  <div id="weekbar" hidden><span id="week-label"></span><button id="week-previous" type="button">‹ Previous weeks</button><button id="week-current" type="button">Current week</button><button id="week-mode" type="button">All posts</button></div>
  <div id="pin" hidden></div>
  <div id="gift" hidden><div><b id="gift-title" role="status"></b><small id="gift-detail"></small></div><button id="claim-gift"></button><button id="gift-dismiss" aria-label="Dismiss gift result">×</button></div>
  <section id="academy-live" hidden aria-label="Empire Academy quiz"><div id="academy-summary"><h3>🎓 Empire Academy</h3><button type="button" id="academy-toggle" aria-expanded="false" aria-controls="academy-content">Show quiz ▾</button></div><small id="academy-time"></small><div id="academy-question" hidden></div><div id="academy-content" hidden><div id="academy-full-question"></div><div id="academy-options"></div><small id="academy-feedback" role="status"></small><small id="academy-submitters"></small></div></section>
  <div id="board">
  <aside hidden><div id="topic-tools"><button id="fold" aria-controls="topics"></button><b id="topic-count">Topics</b><button id="mark-chat-read" type="button" hidden title="Mark all chat messages read" aria-label="Mark all chat messages read">✓<span> All read</span></button><button id="new-topic" class="primary" title="New topic" aria-label="New topic">+<span> New topic</span></button></div><div id="topic-filters" role="group" aria-label="Filter conversations"></div><div id="topics"></div></aside>
  <main><div id="threadbar" hidden><button id="back">‹ Topics</button><button id="mobile-new">+ New topic</button><span id="thread-label"></span></div>
  <div id="vote-bar" hidden><button id="vote-settings"></button></div>
  <div id="status" role="status"></div><div id="feed"></div>
  <footer hidden><button id="reply" hidden></button>
  <div id="faces" hidden></div>
  <div id="attachment" hidden><img id="thumb" alt="Image preview"><button id="remove-photo">Remove image ×</button></div>
  <input id="photo-file" type="file" hidden accept="image/png,image/jpeg,image/webp">
  <div id="mention-list" role="listbox" aria-label="Mention a player" hidden></div>
  <div id="composer"><button id="pick" hidden title="Insert image" aria-label="Insert image"><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8"><rect x="2" y="3" width="20" height="18" rx="4"/><circle cx="8" cy="9" r="2"/><path d="m3 18 5-5 4 4 5-6 5 6"/></svg></button><button id="emoji" aria-label="Choose emoji">☺</button>
  <textarea id="message" aria-label="Message" aria-autocomplete="list" aria-controls="mention-list" rows="1" maxlength="500" placeholder="Write a message…"></textarea>
  <button class="primary" id="send" aria-label="Send" title="Send"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M21 3 3 10l8 3 3 8zM11 13 21 3"/></svg></button></div>
  <div class="row"><small id="scope"></small><small id="identity"></small></div></footer>
  </main></div>
  </dialog>
  <dialog id="official-notice" aria-label="Official update"><small>MYDEMPIRE · OFFICIAL UPDATE</small><h3></h3><small id="date"></small><p></p>
  <div class="row"><button id="more">All updates</button><button class="primary" id="got">Got it</button></div><small id="notice"></small></dialog><dialog id="lightbox" aria-label="Shared image"><button>Close ×</button><img id="large" alt="Chat image"></dialog>
  <dialog id="vote-dialog" aria-labelledby="vote-heading">
    <h3 id="vote-heading"></h3><p id="vote-description"></p>
    <output id="vote-value" for="vote-percent"></output>
    <input type="range" min="1" max="100" step="1" id="vote-percent" aria-label="Hive vote percentage">
    <div id="presets"></div><div class="row"><button id="vote-cancel">Cancel</button><button id="vote-submit" class="primary"></button></div>
  </dialog>
  <dialog id="edit-dialog" aria-labelledby="edit-heading">
    <h3 id="edit-heading">Edit message</h3>
    <textarea id="edit-body" maxlength="500" aria-label="Edit message text"></textarea>
    <small id="edit-result" role="status"></small>
    <div class="row"><button id="edit-cancel">Cancel</button><button id="edit-save" class="primary">Save changes</button></div>
  </dialog>`;
  const $ = (s) => ui.querySelector(s);
  const feed = $("#feed"),
    panel = $("#panel"),
    popup = $("#official-notice"),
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
    const a = add(parent, "a", "");
    a.className = "hive-link";
    a.title = "View on Hive";
    a.setAttribute("aria-label", a.title);
    a.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7 .5l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7-.5l-4 4a5 5 0 0 0 7 7l2-2"/></svg>';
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
  const topicView = () => tab === "chat" || (tab === "archive" && Boolean(root?.monday));
  const archivedWeek = () => tab === "archive" && Boolean(root?.monday);
  let counts = { count: 0, replies: 0, mentions: 0 },
    pollTicket = 0,
    updateCount;
  const highlights = new Set();
  const unreadUpdates = () =>
    updates().filter((p) => !p.seen && p.author !== user).length;
  let gift,
    giftUntil = 0,
    giftRevision = 0,
    giftTimer,
    giftNotice = "",
    claiming = false;
  function giftAvailable() {
    return (
      gift?.enabled &&
      ((gift.live && Date.now() < giftUntil) ||
        (state?.admin && gift.activeSlot))
    );
  }
  const giftPrize = (win, fallback=2) => win?.reward?.label || fallback + " AP";
  // Match only official opening messages, never a result or a player's
  // copied announcement. Eligibility and payment remain server-authoritative.
  function giftMessage(m) {
    if (m.author !== "mydempire-admin" && (!publisher || m.author !== publisher)) return null;
    const match = /^imperial-gift-(\d{4}-\d{2}-\d{2})-(\d{1,2})$/.exec(m.permlink);
    return match ? {day:match[1],slot:Number(match[2])} : null;
  }
  function eventInfo(message) {
    const result = message.permlink?.endsWith("-result");
    const original = result ? message.permlink.slice(0,-7) : message.permlink;
    let kind, label;
    const event=giftMessage({...message, permlink: original});
    if (event) {
      const parent=result ? currentData?.items?.find(m=>m.permlink===original && m.author===message.author) : null;
      const gold=event.slot===11 || [message.body,parent?.body].some(body=>body?.startsWith("🌟 Golden Mystery Gift")||body?.startsWith("🌟 Golden Gift"));
      kind = gold ? "gold" : "gift";
      label = result ? (gold ? "Golden gift result" : "Gift result") : gold ? "Golden gift" : "Gift drop";
    } else if (message.local && message.author === root?.author &&
               /^academy-\d+-(open|result)$/.test(message.permlink)) {
      kind = "quiz";
      label = result ? "Quiz result" : "Academy quiz";
    } else if ((message.author === "mydempire-admin" || message.author === publisher || (message.local && message.author === root?.author)) &&
               /^imperial-treasure-\d+-(open|result)$/.test(message.permlink)) {
      kind = "treasure";
      label = result ? "Treasure hunt result" : "Treasure hunt";
    } else if ((message.author === "mydempire-admin" || message.author === publisher || (message.local && message.author === root?.author)) && /^imperial-voice-\d+-(open|result)$/.test(message.permlink)) {
      kind = "voice";
      label = result ? "Imperial Voice results" : "Imperial Voice poll";
    } else return null;
    return {kind,label};
  }
  function markEvent(container, copy, message) {
    const info=eventInfo(message);
    if (!info) return;
    container.dataset.event=info.kind;
    add(copy, "span", info.label).className = "event-kind";
  }
  function canClaimGift(day, slot) {
    return !!(tab === "chat" && gift?.enabled && gift.live && gift.day === day &&
      gift.live.slot === Number(slot) && (gift.live.golden || gift.wins < 2) && Date.now() < giftUntil && !state?.admin);
  }
  const activeGolden = () => !!(gift?.live?.golden || (state?.admin && gift?.activeGolden));
  function syncChatGiftControls() {
    const remaining = Math.max(0, Math.ceil((giftUntil-Date.now())/1000));
    const countdown = Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0");
    for (const btn of feed.querySelectorAll(".chat-gift-claim")) {
      const available = canClaimGift(btn.dataset.day, btn.dataset.slot);
      btn.hidden = !available;
      btn.disabled = claiming || !available;
      const golden = available && activeGolden();
      btn.classList.toggle("golden-gift",golden);
      const label = claiming ? "Claiming…" : (golden ? "🌟 Claim golden gift · " : "🎁 Claim gift · ")+countdown;
      if (btn.textContent !== label) btn.textContent = label;
    }
    for (const marker of topics.querySelectorAll(".gift-topic-marker")) {
      marker.hidden = !canClaimGift(marker.dataset.day, marker.dataset.slot);
      const golden = !marker.hidden && activeGolden();
      marker.classList.toggle("golden-gift",golden);
      marker.textContent = golden ? "🌟 Golden gift available" : "🎁 Gift available";
    }
    for (const result of feed.querySelectorAll(".chat-gift-result")) {
      const win = gift?.day === result.dataset.day && gift.winners.find(w=>w.slot===Number(result.dataset.slot) && w.winner===user);
      result.hidden = !win;
      if (win) result.textContent = "🎉 You won "+giftPrize(win,gift.reward)+"!";
    }
  }
  function drawGift() {
    const banner = $("#gift"),
      button = $("#claim-gift");
    const seconds = Math.max(0, Math.ceil((giftUntil - Date.now()) / 1000));
    const active = gift?.live && seconds > 0;
    const observing = state?.admin && giftAvailable() && !active;
    banner.hidden = tab !== "chat" || (!active && !observing && !giftNotice);
    button.hidden = !active;
    button.disabled = claiming;
    banner.classList.toggle("golden-gift",!!((active||observing)&&activeGolden()));
    $("#gift-dismiss").hidden = !!(active || observing);
    if (observing) {
      $("#gift-title").textContent =
        activeGolden() ? "🌟 Golden Gift #1" : (gift.mystery ? "🎁 Imperial Mystery Gift #" : "🎁 Imperial Gift Drop #") + gift.activeSlot;
      $("#gift-detail").textContent = "Open for players · Admin view";
    } else if (active) {
      $("#gift-title").textContent = activeGolden() ? "🌟 Golden Gift" : gift.mystery ? "🎁 Imperial Mystery Gift" : "🎁 Imperial Gift Drop";
      $("#gift-detail").textContent =
        (activeGolden() ? "May contain AP, EMP, SMP, Fragment or a Genesis Pack! · " : gift.mystery ? "May contain AP, EMP, SMP or a Fragment! · " : "") +
        "First claim wins · " + gift.wins + "/2 regular wins today · Golden Gift is extra";
      button.textContent = claiming
        ? "Claiming…"
        : (activeGolden() ? "Open golden gift · " : gift.mystery ? "Open gift · " : "Claim " + gift.reward + " AP · ") +
          Math.floor(seconds / 60) +
          ":" +
          String(seconds % 60).padStart(2, "0");
    } else {
      $("#gift-title").textContent = giftNotice;
      $("#gift-detail").textContent = "";
    }
    syncChatGiftControls();
    const box = $("#gift-admin");
    if (box && gift) {
      box.replaceChildren();
      add(box, "b", gift.mystery ? "🎁 Imperial Mystery Gift" : "🎁 Imperial Gift Drop");
      add(
        box,
        "p",
        (gift.regularDrops ?? gift.dailyDrops ?? 5) + " automated drops per UTC day · " +
          (gift.mystery ? "May contain AP, EMP, SMP or a Fragment" : gift.reward + " AP per drop") +
          " · " + (gift.windowMinutes ?? 10) + " minutes per regular gift · 2 regular wins per UTC day + optional 30-minute Golden Gift",
      );
      const toggle = add(
        box,
        "button",
        gift.enabled ? "Pause gifts" : "Resume gifts",
        async () => {
          toggle.disabled = true;
          const enabled = !gift.enabled;
          ++giftRevision;
          try {
            applyGift(await request("/gifts/control", { enabled }));
          } finally {
            toggle.disabled = false;
          }
        },
      );
      toggle.className = "primary";
      if (gift.activeSlot)
        add(box, "p", (activeGolden() ? "Golden Gift #1" : "Drop #" + gift.activeSlot) + " is open for players now.");
      add(
        box,
        "p",
        gift.day +
          " UTC · " +
          gift.winners.length +
          "/" + (gift.dailyDrops ?? 5) + " claimed",
      );
      for (const win of gift.winners)
        add(
          box,
          "div",
          (win.golden ? "🌟 Golden Gift #1" : "#" + win.slot) + "   @" + win.winner + " · " + giftPrize(win, gift.reward) + " · " + win.claimed + " UTC",
        );
    }
  }
  function applyGift(data) {
    if (!data || !Array.isArray(data.winners)) return;
    ++giftRevision;
    clearInterval(giftTimer);
    const previous = gift;
    const wasAvailable = giftAvailable();
    gift = data.wins >= 2 && !data.live?.golden ? { ...data, live: null } : data;
    if (gift.live || gift.day !== previous?.day) giftNotice = "";
    else if (previous?.live && !claiming) {
      const winner = gift.winners.find((w) => w.slot === previous.live.slot);
      giftNotice = winner ? "🎁 Claimed by @" + winner.winner + " · " + giftPrize(winner, gift.reward) : "";
    }
    giftUntil = Date.now() + (gift.live?.seconds || 0) * 1000;
    if (!wasAvailable && giftAvailable()) {
      open.classList.add("gift-arrived");
      setTimeout(() => open.classList.remove("gift-arrived"), 2000);
    }
    if (gift.live)
      giftTimer = setInterval(() => {
        if (Date.now() >= giftUntil) {
          clearInterval(giftTimer);
          gift.live = null;
          renderCounts();
        }
        drawGift();
      }, 1000);
    drawGift();
    renderCounts();
  }
  async function loadGift() {
    if (claiming || document.hidden) return;
    const revision = ++giftRevision;
    try {
      const data = await request("/gifts");
      if (revision === giftRevision) applyGift(data);
    } catch {
      /* A chat connection failure must never imply a payout. */
    }
  }
  $("#gift-dismiss").onclick = () => {
    giftNotice = "";
    drawGift();
  };
  $("#claim-gift").onclick = () => claimGift(gift?.day, gift?.live?.slot);
  async function claimGift(day, slot) {
    if (claiming || !canClaimGift(day, slot)) return;
    claiming = true;
    ++giftRevision;
    drawGift();
    try {
      const { paid, reward: prize, gift: result } = await request("/gifts/claim", {
        day,
        slot,
      });
      applyGift(result);
      const winner = result.winners.find((w) => w.slot === slot);
      giftNotice = paid
        ? "🎉 You won " +
          (prize?.label || paid + " AP") +
          "! " +
          (winner?.golden
            ? "Golden Gift · Your regular win count is unchanged."
            : result.wins >= 2
            ? "Regular gift limit reached · 2/2"
            : "Credited to your balance.")
        : result.wins >= 2 && !winner?.golden
          ? "Regular gift limit reached · 2/2"
          : winner
            ? "🎁 Claimed by @" + winner.winner + " · " + giftPrize(winner, result.reward)
            : "This drop is no longer available.";
      if (paid && result.mystery) {
        const title = $("#gift-title");
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
          title.animate([{opacity:0,transform:"scale(.85)"},{opacity:1,transform:"scale(1.04)"},{transform:"scale(1)"}],{duration:450});
      }
    } catch {
      giftNotice = "Claim unconfirmed. Check your rewards and Square history.";
      status(giftNotice);
    } finally {
      claiming = false;
      drawGift();
    }
  }
  let academyQuiz=null, academyUntil=0, academyRevision=0, academyPending=false, academyExpiry;
  const academyAvailable=()=>academyQuiz && Date.now()<academyUntil;
  const academyIconAvailable=()=>academyAvailable()&&academyQuiz.selected==null&&(academyQuiz.canAnswer||user==="mydempire");
  // Keep preferences separate when switching between the tall dashboard and
  // the viewport-limited floating view. Refreshes must not reopen a hidden quiz.
  const academyExpanded={inline:true,modal:false};
  function fitAcademy(){
    const expanded=academyExpanded[inline?"inline":"modal"];
    $("#academy-live").toggleAttribute("data-collapsed",!expanded);
    $("#academy-content").hidden=!expanded;
    $("#academy-question").hidden=expanded;
    $("#academy-toggle").setAttribute("aria-expanded",String(expanded));
    $("#academy-toggle").textContent=expanded?"Hide quiz ▴":"Show quiz ▾";
  }
  $("#academy-toggle").onclick=()=>{
    const mode=inline?"inline":"modal";
    academyExpanded[mode]=!academyExpanded[mode];
    fitAcademy();
  };
  function renderAcademy() {
    const section=$("#academy-live");
    const showQuiz=academyAvailable()&&(tab==="chat"||(tab==="archive"&&root&&academyQuiz.room?.id===root.id));
    section.hidden=!showQuiz;
    if(!showQuiz)return;
    const quiz=academyQuiz;
    $("#academy-question").textContent=quiz.prompt;
    $("#academy-full-question").textContent=quiz.prompt;
    fitAcademy();
    const names=quiz.submitters;
    $("#academy-submitters").textContent=!names?"":names.length
      ?"Answered ("+names.length+") · "+names.map(name=>"@"+name).join(", "):"No answers yet.";
    const remaining=Math.max(0,Math.ceil((academyUntil-Date.now())/60000));
    $("#academy-time").textContent=quiz.category+" · "+Math.floor(remaining/60)+"h "+remaining%60+"m remaining · "+quiz.ap+" AP / "+quiz.emp+" EMP lucky winner";
    const options=$("#academy-options");
    options.replaceChildren();
    quiz.options.forEach((value,choice)=>{
      const button=add(options,"button",value,async()=>{
        if(academyPending||!academyAvailable()||academyQuiz.selected!=null)return;
        if(!window.confirm("Submit this answer? You cannot change it later."))return;
        academyPending=true; ++academyRevision;renderAcademy();
        try {
          applyAcademy(await request("/academy/answer",{id:quiz.id,choice}));
        }catch(e){$("#academy-feedback").textContent="Submission unconfirmed. Refreshing quiz status…";}
        finally{academyPending=false;await loadAcademy();renderAcademy();}
      });
      button.disabled=academyPending||quiz.selected!=null||!quiz.canAnswer;
      button.setAttribute("aria-pressed",String(quiz.selected===choice));
    });
    $("#academy-feedback").textContent=!quiz.canAnswer?"Admin preview · participation disabled.":quiz.selected!=null?"Answer recorded. Results will be revealed when the quiz closes.":academyPending?"Submitting…":"Other players will see your username. Your choice is private and final.";
  }
  function applyAcademy(result){
    clearTimeout(academyExpiry);
    academyQuiz=result.quiz?{...result.quiz,canAnswer:result.canAnswer!==false}:null;
    academyUntil=academyQuiz?Date.now()+Math.max(0,academyQuiz.seconds)*1000:0;
    renderAcademy();renderCounts();
    if(academyQuiz)academyExpiry=setTimeout(()=>{academyQuiz=null;renderAcademy();renderCounts();void loadAcademy();},Math.max(0,academyUntil-Date.now()));
  }
  async function loadAcademy(){
    if(academyPending||document.hidden)return;
    const ticket=++academyRevision;
    try{const r=await request("/academy");if(ticket===academyRevision&&!academyPending)applyAcademy(r);}catch{/* independent of Square and gift availability */}
  }
  let treasureLive=null,treasureUntil=0,treasureTimer,treasureRevision=0;
  const treasureAvailable=()=>Boolean(treasureLive && Date.now()<treasureUntil);
  function renderTreasure(){
    $("#treasure-key").hidden=!treasureAvailable();
  }
  async function loadTreasure(){
    if(document.hidden)return;
    const ticket=++treasureRevision;
    try{
      const result=await request("/treasure/live");
      if(ticket!==treasureRevision)return;
      const h=result.hunt;
      treasureLive=h&&Number.isInteger(h.id)&&Number.isFinite(h.seconds)&&h.seconds>0&&h.room&&typeof h.topic==="string"?h:null;
      treasureUntil=treasureLive?Date.now()+treasureLive.seconds*1000:0;
      clearTimeout(treasureTimer);
      renderTreasure();
      if(treasureLive)treasureTimer=setTimeout(()=>{treasureLive=null;renderTreasure();void loadTreasure();},Math.max(0,treasureUntil-Date.now()));
    }catch{/* Preserve the last verified hunt only until its expiry. */}
  }
  $("#treasure-key").onclick=()=>run(async()=>{
    const hunt=treasureAvailable()?treasureLive:null;
    if(!hunt)return;
    await sync();
    if(!treasureAvailable()||treasureLive.id!==hunt.id)return;
    const current=room();
    returnFocus=open;
    show(current?.id===hunt.room.id?"chat":"archive",current?.id===hunt.room.id?current:hunt.room,false,false,hunt.topic);
  });
  window.addEventListener("mde:treasure-claimed",()=>{
    ++treasureRevision;treasureLive=null;clearTimeout(treasureTimer);renderTreasure();void loadTreasure();
  });
  let voicePolls=[],voiceOlder=[],voiceMore=false,voicePage=1,voiceRevision=0,voiceBusy=false,voiceLoaded=false,voiceExpiry;
  const voiceDraft=new Map();
  const activeVoice=()=>voicePolls.find(p=>!p.closed&&Date.parse(p.closes)>Date.now());
  const voiceNotice=()=>{const p=activeVoice();return !!(p&&p.notify&&p.canVote&&p.selected==null);};
  function voiceBadges(){
    const b=$("#voice");b.textContent="🗳️ Imperial Voice";
    if(voiceNotice()){const dot=add(b,"span","");dot.className="voice-dot";dot.setAttribute("aria-hidden","true");}
    b.setAttribute("aria-label","Imperial Voice"+(voiceNotice()?" · Unanswered poll":""));
  }
  async function loadVoice(){
    if(document.hidden||voiceBusy)return;
    const ticket=++voiceRevision;
    try {
      const data=await request("/voice");
      if(ticket!==voiceRevision||!Array.isArray(data.polls))return;
      const changed=JSON.stringify(voicePolls)!==JSON.stringify(data.polls)||!voiceLoaded||(voicePage===1&&voiceMore!==!!data.more);
      voicePolls=data.polls;voiceLoaded=true;if(voicePage===1)voiceMore=!!data.more;
      clearTimeout(voiceExpiry);
      const p=activeVoice();if(p)voiceExpiry=setTimeout(()=>{renderCounts();if(tab==="voice")renderVoice();void loadVoice();},Math.max(0,Date.parse(p.closes)-Date.now()+100));
      renderCounts();if(tab==="voice"&&changed)renderVoice();
    }catch{if(tab==="voice"&&!voiceLoaded){feed.replaceChildren();add(feed,"p","Polls unavailable. Try again shortly.");}}
  }
  function renderVoice(){
    if(tab!=="voice")return;
    feed.replaceChildren();
    if(!voiceLoaded){add(feed,"p","Loading Imperial Voice…");return;}
    const active=activeVoice();
    if(!active)add(feed,"p","No active poll right now.");
    const all=[...voicePolls,...voiceOlder.filter(p=>!voicePolls.some(x=>x.id===p.id))];
    for(const p of all){
      const closed=p.closed||Date.parse(p.closes)<=Date.now();
      const card=add(feed,"section","");card.className="voice-card";
      add(card,"h3",p.question);
      const privacy=p.privacy==="anonymous"?"Anonymous to players":p.privacy==="participants"?"Participant IDs visible · choices private":"Player IDs and choices visible when results are shown";
      add(card,"small",(closed?"Closed":"Closes "+new Date(p.closes).toISOString().slice(0,16).replace("T"," ")+" UTC")+" · "+p.total+" vote"+(p.total===1?"":"s")+" · "+privacy).className="voice-meta";
      const allow=!closed&&p.canVote&&!voiceBusy;
      const selected=voiceDraft.has(p.id)?voiceDraft.get(p.id):p.selected;
      let submit;
      p.options.forEach((option,i)=>{
        const optionBox=add(card,"div","");optionBox.className="voice-option";
        const label=add(optionBox,"label","");
        if(!closed&&p.canVote){
          const radio=document.createElement("input");radio.type="radio";radio.name="voice-"+p.id;radio.checked=selected===i;radio.disabled=!allow;
          radio.onchange=()=>{voiceDraft.set(p.id,i);if(submit)submit.disabled=false;};label.append(radio);
        }
        add(label,"span",option+(p.selected===i?" · Your vote":""));
        if(p.resultsVisible&&Array.isArray(p.counts)){
          const count=p.counts[i]||0,percent=p.total?Math.round(1000*count/p.total)/10:0;
          add(optionBox,"small",count+" vote"+(count===1?"":"s")+" · "+percent+"%");
          const bar=add(optionBox,"div","");bar.className="voice-bar";const fill=add(bar,"span","");fill.style.width=percent+"%";
          if(p.voters?.[i]?.length)add(optionBox,"small",p.voters[i].map(x=>"@"+x).join(", "));
        }
      });
      if(p.participants?.length)add(card,"small","Participants: "+p.participants.map(x=>"@"+x).join(", "));
      if(!p.resultsVisible)add(card,"small",p.visibility==="closed"?"Results visible after the poll closes.":"Results visible after you vote.");
      if(!closed&&p.canVote){
        submit=add(card,"button",p.selected==null?"Submit vote":"Change vote",async()=>{
          const choice=voiceDraft.get(p.id)??p.selected;if(!Number.isInteger(choice)||voiceBusy)return;
          voiceBusy=true;++voiceRevision;renderVoice();
          try{const result=await request("/voice/vote",{id:p.id,choice});if(result.error)throw Error(result.error);voiceDraft.delete(p.id);status("Vote recorded.");}
          catch(e){status(e.message);}
          finally{voiceBusy=false;await loadVoice();if(tab==="voice")renderVoice();}
        });submit.className="primary";submit.disabled=!allow||!Number.isInteger(selected);
      }else if(!closed&&p.selected!=null)add(card,"small","Your vote is recorded.");
    }
    if(voiceMore)add(feed,"button","Load older polls",()=>run(async()=>{
      const next=voicePage+1;const data=await request("/voice/history/"+next);
      if(tab!=="voice"||!Array.isArray(data.polls))return;
      voiceOlder.push(...data.polls.filter(p=>!voiceOlder.some(x=>x.id===p.id)));voicePage=next;voiceMore=!!data.more;renderVoice();
    }));
  }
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
        const b = add(button, "span", symbol);
        b.setAttribute("aria-hidden","true");
        b.className = "badge " + style;
        b.title = text;
        parts.push(text);
      }
      if(button===open && academyIconAvailable()){
        const hat=add(button,"span","🎓");
        hat.className="academy-hat";hat.title="Open active Empire Academy discussion";
        parts.push("Empire Academy quiz available");
      }
      if (button === open && giftAvailable()) {
        add(button, "span", activeGolden() ? "🌟" : "🎁").className = "badge gift" + (activeGolden() ? " golden-gift" : "");
        parts.push(
          activeGolden() ? "Golden Gift available · special hidden reward" : state.admin
            ? "Imperial Gift Drop open for players"
            : gift?.mystery ? "Imperial Mystery Gift available · AP, EMP, SMP or Fragment" : "Imperial Gift Drop available",
        );
      }
      if(button===open&&voiceNotice()){
        const mark=add(button,"span","🗳️");mark.className="badge voice-alert";mark.title="Imperial Voice poll available";
        parts.push("Imperial Voice poll available");
      }
      if (chat) {
        if(counts.mentions){
          if(counts.count)parts.push(label(counts.count,"unread chat message"));
          badge(counts.mentions,"@","mention-alert","mention");
        }else badge(counts.count, "", "unread", "unread chat message");
        badge(counts.replies, "↩", "direct", "reply to you");
      }
      if (news) badge(n, "📢", "official", "official update");
      button.title = parts.join(" · ");
      button.setAttribute("aria-label", button.title);
    }
    decorate(open, "💬 Empire Square", true, true);
    decorate($("#chat"), "Chat", true, false);
    decorate($("#updates"), "Updates", false, true);
    voiceBadges();
  }
  async function checkCounts() {
    if (document.hidden || !state) return;
    const revision = giftRevision;
    const ticket = ++pollTicket;
    try {
      const result = await request("/unread");
      if (revision === giftRevision && !claiming) applyGift(result.gift);
      if (ticket !== pollTicket || !Number.isInteger(result.count)) return;
      const changed =
        result.room !== (room()?.id ?? null) ||
        result.latest !== Math.max(0, ...updates().map((p) => p.id)) ||
        result.updates !== unreadUpdates();
      if (changed) {
        await sync();
        if (ticket !== pollTicket) return;
        if (
          !panel.hidden &&
          tab === "chat" &&
          (root?.id !== room()?.id || root?.local_only !== room()?.local_only)
        )
          show("chat");
      }
      counts = result;
      updateCount = unreadUpdates();
      renderCounts();
    } catch {
      /* Retain the last successful counts during a connection failure. */
    }
  }
  // Only acknowledge the conversation actually visible to the player.
  // Other conversations retain their unread state across polling and sessions.
  const readingTopics = new Set(), confirmedReads=new Map(), confirmedUpdates=new Set();
  let markingAll=false,currentDataRoot=null;
  const readSet=id=>{if(!confirmedReads.has(id))confirmedReads.set(id,new Set());return confirmedReads.get(id);};
  function paintReadMessages(id,keys){
    const known=readSet(id);for(const key of keys)known.add(key);
    if(currentDataRoot===id&&currentData)for(const m of currentData.items)if(known.has(messageKey(m)))m.unread=false;
  }
  async function acknowledgeKeys(id,keys){
    const pending=[...new Set(keys)].filter(k=>!readSet(id).has(k));
    ++pollTicket;
    for(let i=0;i<pending.length;i+=150){
      const batch=pending.slice(i,i+150), result=await request("/chat-read",{id,keys:batch});
      if(!result.ok)throw Error("Read receipt unavailable");
      paintReadMessages(id,batch);
    }
    ++pollTicket;
  }
  $("#mark-chat-read").onclick=()=>run(async()=>{
    if(markingAll||tab!=="chat"||!root||currentDataRoot!==root.id||!currentData||currentData.closed)return;
    const id=root.id,keys=currentData.items.filter(m=>m.unread&&m.author!==user).map(messageKey);
    if(!keys.length)return;
    markingAll=true;$("#mark-chat-read").disabled=true;
    try{await acknowledgeKeys(id,keys);}
    finally{markingAll=false;if(tab==="chat"&&root?.id===id)drawList();void checkCounts();}
  });
  async function acknowledgeVisible() {
    if (document.hidden || panel.hidden || tab !== "chat" ||
        !root || currentDataRoot!==root.id || !currentData || !feed.getClientRects().length) return;
    const id = root.id, v = version;
    const active = threads.find(t => t.id === selected);
    if (!active || currentData.closed) return;
    const lock = id + ":" + active.id;
    if (readingTopics.has(lock)) return;
    const keys = active.rows.filter(n => n.m.unread && n.m.author !== user).map(n => n.id);
    if (!keys.length) return;
    readingTopics.add(lock);
    try {
      await acknowledgeKeys(id,keys);
      if(version===v&&root?.id===id&&currentDataRoot===id)drawList();
      void checkCounts();
    } catch {
      signature = ""; // Retry while the conversation remains visible.
    } finally {
      readingTopics.delete(lock);
    }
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
      add(pin, "button", "📌 " + plainBold(latest.title), () => show("updates", latest));
  }
  async function sync() {
    state = await request();
    for(const p of state.posts)if(confirmedUpdates.has(p.id))p.seen=true;
    open.hidden = !panel.hidden && !inline;
    badges();
  }
  function applySeen(ids){
    for(const id of ids)confirmedUpdates.add(id);
    for(const p of state.posts)if(confirmedUpdates.has(p.id))p.seen=true;
    ++pollTicket;
    badges();
    if(tab==="updates")for(const btn of feed.querySelectorAll("[data-update-read]"))
      if(confirmedUpdates.has(Number(btn.dataset.updateRead)))btn.remove();
  }
  async function seen(p) {
    if (!p || p.monday || p.seen) return;
    const result=await request("/seen",{id:p.id});
    if(result.ok===false)throw Error("Read receipt unavailable");
    applySeen([p.id]);
  }
  async function seenUpdates(posts){
    const ids=posts.filter(p=>!p.seen&&p.author!==user).map(p=>p.id);
    if(!ids.length||document.hidden)return;
    try{const r=await request("/seen-many",{ids});if(!r.ok)throw Error("Read receipt unavailable");applySeen(ids);}
    catch{ /* Keep individual Mark read controls as a retry path. */ }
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
    popup.querySelector("h3").textContent = plainBold(p.title);
    $("#date").textContent = date(p);
    renderBody(popup.querySelector("p"), p.body);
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
    const target = reply || topic;
    input.placeholder = reply
      ? "Reply to @" + reply.author + "…"
      : topic
        ? "Reply to this topic…"
        : tab === "chat"
          ? "Write a new topic…"
          : "Write a message…";
    const relay = target?.local && !target.publisher ? null : publisher;
    $("#scope").textContent = relay
      ? "Public & permanent on Hive via @" + relay + " with your username."
      : "Visible to players · Saved in MydEmpire only";
    return relay;
  }
  function choose(p, focus = true) {
    reply = p;
    destination();
    $("#reply").hidden = !p;
    $("#reply").textContent = p ? "Replying to @" + p.author + " ×" : "";
    if (p && focus) input.focus();
  }
  $("#reply").onclick = () => choose(null);
  function summary(p) {
    const card = add(feed, "article", "");
    add(
      card,
      "small",
      p.monday ? "WEEKLY CHAT · Week of " + p.monday : "OFFICIAL UPDATE · " + date(p),
    );
    add(card, "h3", plainBold(p.title));
    if (!p.monday) {
      if (p.local_only)
        add(
          card,
          "small",
          p.publish_requested
            ? " · Hive publication pending"
            : " · MydEmpire only",
        );
      textBody(card, p.body);
    }
    link(card, p);
    return card;
  }
  let archiveAll = false;
  function paintWeekNav() {
    const browsing = tab === "archive";
    $("#weekbar").hidden = tab !== "chat" && !browsing;
    $("#week-label").textContent = browsing
      ? root?.monday ? "Week of " + root.monday + " · Read-only"
        : root ? "Archived post" : archiveAll ? "Archived posts" : "Previous weeks"
      : "Week of " + state.week;
    $("#week-previous").hidden = browsing && !root;
    $("#week-current").hidden = !browsing;
    $("#week-mode").hidden = !browsing || Boolean(root);
    $("#week-mode").textContent = archiveAll ? "Weekly rooms" : "All posts";
  }
  $("#week-previous").onclick = () => show("archive");
  $("#week-current").onclick = () => show("chat");
  $("#week-mode").onclick = () => show("archive", null, false, !archiveAll);
  async function archive(before = 2147483647) {
    const v = version, all = archiveAll;
    $("#older")?.setAttribute("disabled", "");
    let posts, visible, pages = 0;
    do {
      ({ posts } = await request("/archive/" + before));
      if (version !== v || root) return;
      visible = posts.filter(p => all || (p.monday && p.monday < state.week));
      before = posts.at(-1)?.id ?? 0;
      // Skip pages of updates, but bound each request to a few pages.
    } while (!visible.length && posts.length === 30 && ++pages < 3);
    $("#older")?.remove();
    for (const p of visible) {
      const card = summary(p);
      add(card, "button", p.monday ? "View topics & replies" : "Open discussion", () =>
        p.monday === state.week ? show("chat") : show("archive", p));
    }
    if (posts.length === 30) {
      add(feed, "button", all ? "Older posts" : "Older weeks", () => archive(before)).id = "older";
    } else if (!feed.querySelector("article")) {
      add(feed, "p", all ? "No archived posts yet." : "No previous weekly rooms yet.");
    }
  }
  // A native modal lives above the site's sticky navbar and blocks
  // interaction with the game while retaining the underlying page and scroll.
  let returnFocus, previousOverflow, requestedLauncher, inline = false, returnInline = false;
  const embeddedMount = () => document.getElementById("square-embedded");
  const embeddedActive = () => embeddedMount()?.closest(".tab-panel")?.classList.contains("tab-panel-active");
  function mountPanel(asInline) {
    if (panel.open) panel.close();
    if (inline && !asInline) host.removeAttribute("data-embedded");
    inline = asInline;
    panel.toggleAttribute("data-inline", inline);
    if (inline) {
      host.setAttribute("data-embedded", "");
      embeddedMount().append(host);
    } else {
      host.removeAttribute("data-embedded");
      document.body.append(host);
      previousOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
    }
    panel.hidden = false;
    if (inline) panel.show();
    else panel.showModal();
    setExpanded(true);
    open.hidden = !inline;
    fitPanel();
    fitAcademy();
  }
  function fitPanel() {
    if (panel.hidden) return;
    const view = window.visualViewport;
    const height = Math.max(1, Math.floor(view?.height || window.innerHeight));
    const width = Math.max(1, Math.floor(view?.width || window.innerWidth));
    panel.style.setProperty("--viewport-height", height + "px");
    panel.style.setProperty("--viewport-width", width + "px");
    panel.style.setProperty("--viewport-top", (view?.offsetTop || 0) + "px");
    panel.style.setProperty("--viewport-left", (view?.offsetLeft || 0) + "px");
    panel.classList.toggle("compact", (inline ? panel.clientHeight : height) < 440);
  }
  for (const target of [window, window.visualViewport]) {
    target?.addEventListener("resize", fitPanel);
    target?.addEventListener("scroll", fitPanel, { passive: true });
  }
  function setExpanded(value) {
    open.setAttribute("aria-expanded", String(value && !inline));
    document.getElementById("empireSquareLink")?.setAttribute("aria-expanded", String(value && (inline || returnInline)));
  }
  function show(page, p, asInline = false, allPosts = false, initialFocus = null) {
    hideMentions();
    saveDraft();
    topic = null;
    selected = null;
    topicFilter = "all";
    panel.removeAttribute("data-empty-filter");
    board.classList.remove("listing");
    $("aside").hidden = true;
    $("#mark-chat-read").hidden = true;
    $("#threadbar").hidden = true;
    $("#vote-bar").hidden = true;
    if (voteDialog.open) voteDialog.close();
    if (editDialog.open) editDialog.close();
    $("#faces").hidden = true;
    const opening = panel.hidden;
    if (opening) {
      returnFocus ||= document.activeElement === host ? open : document.activeElement;
      mountPanel(asInline);
    }
    panel.dataset.page = page;
    fitPanel();
    panel.scrollTop = 0;
    if (opening && !inline) $("#close").focus({ preventScroll: true });
    open.hidden = !inline;
    highlights.clear();
    tab = page;
    drawGift();
    if(page==="chat")void loadAcademy();
    if (page === "chat" || page === "manage") void loadGift();
    limit = 30;
    focusKey = initialFocus;
    version++;
    signature = "";
    choose(null);
    const next = p || (page === "chat" ? room() : null);
    if (root?.id !== next?.id) input.value = "";
    root = next;
    renderAcademy();
    archiveAll = page === "archive" && !p && allPosts;
    panel.toggleAttribute("data-topic-view", topicView());
    if (archivedWeek() && !initialFocus && window.matchMedia("(max-width:740px)").matches)
      board.classList.add("listing");
    paintWeekNav();
    attach();
    if (root && tab !== "chat") restoreDraft();
    status("");
    photoObserver.disconnect();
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
    } else if (page === "voice") {
      voiceOlder=[];voicePage=1;renderVoice();void loadVoice();
    } else if (page === "updates") {
      if (!updates().length) add(feed, "p", "No updates yet.");
      for (const post of updates()) {
        const card = summary(post);
        add(card, "button", "Discussion", () => show("updates", post));
        if (!post.seen) {
          const mark=add(card,"button","Mark read",async()=>{await seen(post);});
          mark.dataset.updateRead=post.id;
        }
        if (state.admin)
          add(card, "button", "Withdraw", async () => {
            if (
              !confirm(
                post.local_only && !post.publish_requested
                  ? "Hide this update in MydEmpire?"
                  : "Hide this update in MydEmpire? Any published Hive post will remain public.",
              )
            )
              return;
            await request("/withdraw", { id: post.id });
            await sync();
            show("updates");
          });
      }
      void seenUpdates(updates());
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
  // Each topic owns its replies. Preserve selection and drafts during polling.
  let selected = null,
    topic = null,
    threads = [],
    topicFilter = "all",
    writable = false,
    currentData;
  const drafts = new Map();
  const board = $("#board"),
    topics = $("#topics");
  const categories = [
    ["all","All"], ["players","Players"], ["gift","Gift drop"],
    ["gold","Golden gift"], ["quiz","Academy"], ["voice","Imperial Voice"],
    ["treasure","Treasure hunt"]
  ];
  const filters = $("#topic-filters");
  const visibleThreads = () => topicFilter === "all" ? threads :
    threads.filter(t => (eventInfo(t.m)?.kind || "players") === topicFilter);
  const filterLabel = () => categories.find(([id])=>id===topicFilter)?.[1] || "All";
  function paintFilters(){
    for(const button of filters.children)
      button.setAttribute("aria-pressed",String(button.dataset.filter===topicFilter));
  }
  function changeFilter(id){
    if(sending || id===topicFilter || !topicView() || !root || currentDataRoot!==root.id)return;
    saveDraft();
    const before=selected;
    topicFilter=id;
    const matches=visibleThreads();
    if(!matches.some(t=>t.id===selected))
      selected=matches[0]?.id || (id==="all" && writable ? "new" : null);
    limit=Math.max(30,matches.findIndex(t=>t.id===selected)+1);
    topics.scrollTop=0;
    renderDiscussion(before!==selected);
    if(before!==selected)restoreDraft();
    void acknowledgeVisible();
  }
  for(const [id,label] of categories){
    const button=add(filters,"button",label,()=>changeFilter(id));
    button.type="button";
    button.dataset.filter=id;
  }
  paintFilters();
  const toggle = $("#fold"),
    pref = "square-fold-" + user;
  function fold(value) {
    board.classList.toggle("folded", value);
    toggle.setAttribute("aria-expanded", String(!value));
    toggle.title = value ? "Expand topics" : "Collapse topics";
    toggle.setAttribute("aria-label", toggle.title);
    toggle.textContent = value ? "›" : "‹";
  }
  fold(false);
  try {
    fold(localStorage.getItem(pref) === "1");
  } catch {}
  toggle.onclick = () => {
    fold(!board.classList.contains("folded"));
    try {
      localStorage.setItem(
        pref,
        board.classList.contains("folded") ? "1" : "0",
      );
    } catch {}
  };
  const file = $("#photo-file"),
    pick = $("#pick"),
    preview = $("#attachment");
  let image,
    processing = false,
    job = 0;
  function attach(result) {
    job++;
    processing = false;
    image = result;
    preview.hidden = !image;
    if (image) $("#thumb").src = "data:image/jpeg;base64," + image;
    else $("#thumb").removeAttribute("src");
    $("#send").disabled = sending;
  }
  async function prepare(file) {
    if (!file || sending || pick.hidden) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 10485760)
      return status("Choose a JPG, PNG or WebP up to 10 MB.");
    const ticket = ++job;
    processing = true;
    $("#send").disabled = true;
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      if (ticket !== job) return;
      const canvas = document.createElement("canvas"),
        ctx = canvas.getContext("2d");
      for (const size of [1200, 960, 720, 540, 360]) {
        const ratio = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
        canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
        canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const jpeg = canvas
          .toDataURL("image/jpeg", size > 540 ? 0.83 : 0.68)
          .split(",")[1];
        if (jpeg && jpeg.length <= 80000) {
          attach(jpeg);
          status("");
          input.focus();
          return;
        }
      }
      throw Error();
    } catch {
      if (ticket === job) {
        attach(image);
        status("Could not prepare this image. Try a smaller file.");
      }
    } finally {
      bitmap?.close();
    }
  }
  pick.onclick = () => file.click();
  file.onchange = () => {
    prepare(file.files[0]);
    file.value = "";
  };
  input.addEventListener("paste", (e) => {
    const item = e.clipboardData?.files[0];
    if (item && !pick.hidden) {
      e.preventDefault();
      prepare(item);
    }
  });
  $("#remove-photo").onclick = () => {
    if (!sending) attach();
  };
  const lightbox = $("#lightbox");
  lightbox.onclick = () => lightbox.close();
  lightbox.onclose = () => $("#large").removeAttribute("src");
  const photoObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const btn = entry.target;
        photoObserver.unobserve(btn);
        if (!feed.contains(btn)) continue;
        async function load() {
          btn.disabled = true;
          try {
            const res = await fetch(
              api + "/images/" + encodeURIComponent(btn.dataset.id) + ".jpg",
              { signal: AbortSignal.timeout(15000) },
            );
            if (
              !res.ok ||
              !res.headers.get("content-type")?.startsWith("image/jpeg")
            )
              throw Error();
            const blob = await res.blob();
            if (!feed.contains(btn)) return;
            const reader = new FileReader();
            reader.onload = () => {
              btn.replaceChildren();
              const img = add(btn, "img", "");
              img.alt = "Open shared image";
              img.src = reader.result;
              btn.onclick = () => {
                $("#large").src = img.src;
                lightbox.showModal();
              };
            };
            reader.readAsDataURL(blob);
          } catch {
            btn.textContent = "Retry image";
            btn.onclick = load;
          } finally {
            btn.disabled = false;
          }
        }
        load();
      }
    },
    { root: feed, rootMargin: "150px" },
  );
  const excerpt = (m) =>
    m.body ? (m.image ? "Photo · " : "") + plainBold(m.body) : "Photo";
  function saveDraft() {
    if (!root) return;
    const id = root.id + ":" + selected;
    if (input.value || image)
      drafts.set(id, { body: input.value, reply, image });
    else drafts.delete(id);
  }
  function restoreDraft() {
    hideMentions();
    const draft = drafts.get(root.id + ":" + selected);
    attach(draft?.image);
    input.value = draft?.body || "";
    choose(draft?.reply || null, false);
    resizeMessage();
  }
  function avatar(container, author) {
    const box = add(container, "span", author.slice(0, 2).toUpperCase());
    box.className = "avatar";
    box.setAttribute("aria-hidden", "true");
    const img = add(box, "img", "");
    img.alt = "";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.onerror = () => img.remove();
    img.src =
      "https://images.hive.blog/u/" +
      encodeURIComponent(author) +
      "/avatar/small";
  }
  function relative(created) {
    const mins = Math.max(
      0,
      Math.floor((Date.now() - Date.parse(created)) / 60000),
    );
    if (mins < 1) return "now";
    if (mins < 60) return mins + "m ago";
    if (mins < 1440) return Math.floor(mins / 60) + "h ago";
    return Math.floor(mins / 1440) + "d ago";
  }
  function byline(parent, m) {
    const line = add(parent, "span", "");
    line.className = "byline";
    add(line, "b", "@" + m.author);
    const time = add(line, "time", relative(m.created));
    time.dateTime = m.created;
    time.title = date(m);
  }
  function plainBold(value) {
    return String(value || "").replace(/\*\*([^\s*](?:[^*\r\n]*?[^\s*])?)\*\*/g, "$1");
  }
  function renderBody(p, body) {
    p.replaceChildren();
    // Allow Markdown bold, HTTP(S) links and mentions using DOM text nodes.
    // Never interpret user-provided content as HTML.
    const tokens =
      /\[([^\]\r\n]+)\]\((https?:\/\/[^\s<>"']+?)\)|<?(https?:\/\/[^\s<>"']+)>?|(@[a-z][a-z0-9.-]{2,15})|\*\*([^\s*](?:[^*\r\n]*?[^\s*])?)\*\*/gi;
    let end = 0;
    for (const match of String(body || "").matchAll(tokens)) {
      p.append(String(body).slice(end, match.index));
      end = match.index + match[0].length;
      if (match[5]) {
        renderBody(add(p, "strong", ""), match[5]);
        continue;
      }
      if (match[4]) {
        add(p, "span", match[4]).className = "mention";
        continue;
      }
      let href = match[2] || match[3];
      let suffix = "";
      if (!match[2]) {
        while (
          /[.,!?;:]$/.test(href) ||
          (href.endsWith(")") &&
            (href.match(/\)/g) || []).length >
              (href.match(/\(/g) || []).length) ||
          (href.endsWith("]") &&
            (href.match(/\]/g) || []).length > (href.match(/\[/g) || []).length)
        ) {
          suffix = href.slice(-1) + suffix;
          href = href.slice(0, -1);
        }
      }
      let url;
      try {
        url = new URL(href);
      } catch {}
      if (
        !url ||
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password
      ) {
        p.append(match[0]);
        continue;
      }
      const a = add(p, "a", match[1] ? plainBold(match[1]) : href);
      a.className = "message-link";
      a.href = url.href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      p.append(suffix);
    }
    p.append(String(body || "").slice(end));
  }
  function textBody(parent, body) {
    renderBody(add(parent, "p", ""), body);
  }
  function selectTopic(id) {
    if (sending) return;
    saveDraft();
    if(id==="new"){topicFilter="all";limit=30;}
    selected = id;
    board.classList.remove("listing");
    renderDiscussion(true);
    restoreDraft();
    if (id === "new") input.focus();
    else void acknowledgeVisible();
  }
  $("#mobile-new").onclick = $("#new-topic").onclick = () => selectTopic("new");
  $("#back").onclick = () => {hideMentions();board.classList.add("listing")};
  const editDialog = $("#edit-dialog"), editBody = $("#edit-body"), editSave = $("#edit-save");
  let editTarget, editRevision = 0;
  function openEdit(m) {
    if (editSave.disabled || !m.can_edit || !root) return;
    editTarget = { root: root.id, key: messageKey(m), permlink: m.permlink, body: m.body, image: m.image };
    editBody.value = m.body;
    $("#edit-result").textContent = "";
    editDialog.showModal();
    editBody.focus();
  }
  $("#edit-cancel").onclick = () => editDialog.close();
  editSave.onclick = async () => {
    const target = editTarget;
    const body = editBody.value.trim();
    if (!target || body === target.body || (!body && !target.image)) {
      $("#edit-result").textContent = "Enter changed text.";
      return;
    }
    editSave.disabled = true;
    try {
      const result = await request("/edit/" + target.root, { permlink: target.permlink, body });
      if (!result.ok) throw Error(result.error || "Unable to edit this message.");
      if (root?.id === target.root && currentData) {
        const m = currentData.items.find(item => messageKey(item) === target.key);
        if (m) Object.assign(m, { body: result.body, edited_at: result.edited_at, edit_pending: result.edit_pending, can_edit: !result.edit_pending });
        editRevision++;
        signature = "";
        renderDiscussion();
      }
      editDialog.close();
      status(result.edit_pending ? "Edit saved · Hive sync pending." : "Edit saved.");
      void run(refresh);
    } catch (error) {
      $("#edit-result").textContent = error.message;
    } finally { editSave.disabled = false; }
  };
  const voteDialog = $("#vote-dialog"),
    percent = $("#vote-percent"),
    voteSubmit = $("#vote-submit");
  const pendingVotes = new Set(), confirmedVotes = new Map();
  const receiptKey = "mde:square:hive-votes:v1:" + user;
  const grace = 5 * 60 * 1000, retention = 30 * 24 * 60 * 60 * 1000;
  const heartIcon = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21 3.6 12.5C-2 6.5 6-1 12 5.5 18-1 26 6.5 20.4 12.5Z"/></svg><span></span>';
  try {
    for (const [key, value] of JSON.parse(localStorage.getItem(receiptKey) || "[]")) {
      if (typeof key === "string" && Number.isFinite(value?.at) &&
          Date.now() - value.at < retention &&
          (value.count === null || Number.isInteger(value.count)))
        confirmedVotes.set(key, value);
    }
  } catch { /* Storage is optional. Hive remains authoritative. */ }
  function persistVotes() {
    const now = Date.now();
    for (const [key, value] of confirmedVotes)
      if (now - value.at >= retention) confirmedVotes.delete(key);
    while (confirmedVotes.size > 1000) confirmedVotes.delete(confirmedVotes.keys().next().value);
    try { localStorage.setItem(receiptKey, JSON.stringify([...confirmedVotes])); } catch {}
  }
  function rememberVote(key, value) {
    confirmedVotes.delete(key);
    confirmedVotes.set(key, value);
    persistVotes();
  }
  let voteTarget, preferenceRevision = 0;
  const hiveKey = p => (p.publisher || p.author) + "/" + p.permlink;
  function voteState(p, info) {
    const key = hiveKey(p);
    const previous = confirmedVotes.get(key);
    const known = Number.isInteger(info?.count) && info.count >= 0 && typeof info.voted === "boolean";
    if (known && info.voted) {
      if (!previous || previous.pending || previous.count !== info.count)
        rememberVote(key, {at:Date.now(), count:info.count, pending:false});
      return {voted:true, count:info.count, known:true};
    }
    // A stale or unavailable RPC snapshot must not turn a confirmed heart
    // back into an actionable vote. A later authoritative negative can
    // reflect a vote removed elsewhere (after the propagation grace period).
    if (previous && (!known || Date.now() - previous.at < grace))
      return {voted:true, count:known ? Math.max(info.count+1,previous.count ?? 0) : previous.count, known};
    if (previous) {
      confirmedVotes.delete(key);
      persistVotes();
    }
    return {voted:false, count:known ? info.count : null, known};
  }
  function updateVotes() {
    for (const el of ui.querySelectorAll(".hive-vote")) {
      const {post, weekly, info} = el.voteData;
      const pending = pendingVotes.has(hiveKey(post));
      const state = voteState(post, info);
      const author = post.publisher || post.author;
      const count = state.count === null ? "—" : String(state.count);
      el.lastChild.textContent = pending ? "…" : count;
      el.setAttribute("aria-pressed", String(state.voted));
      const action = pending ? "Waiting for Hive confirmation" : state.voted
        ? "Voted" : !state.known ? "Vote status not available yet" : "Vote";
      el.title = action+" · "+(weekly?"Weekly post":"Comment")+" on Hive by @"+author+" · "+count;
      el.setAttribute("aria-label",el.title);
      if (el.tagName === "BUTTON")
        el.disabled = pending || state.voted || !state.known || !writable;
    }
    $("#vote-settings").textContent = "Vote settings ▾";
  }
  function voteButton(container, post, weekly, info, interactive = true) {
    const el = interactive ? add(container, "button", "", () => {
      const status = voteState(post, info);
      if (status.voted || !status.known || pendingVotes.has(hiveKey(post))) return;
      if (weekly) openVote(el.voteData);
      else if (!currentData.commentPercent) openVote(null);
      else return cast(el.voteData, currentData.commentPercent);
    }) : add(container, "span", "");
    el.className = "heart hive-vote";
    el.innerHTML = heartIcon;
    el.voteData = { post, weekly, info, roomId:root.id };
  }
  async function cast(target, weight) {
    const { post, roomId, info } = target;
    const key = hiveKey(post);
    const actual = voteState(post, info);
    if (pendingVotes.has(key) || actual.voted || !actual.known) return;
    if (
      !writable ||
      root?.id !== roomId ||
      !Number.isInteger(weight) ||
      weight < 1 ||
      weight > 100
    )
      throw Error("Reopen the conversation to vote.");
    if (!window.hive_keychain?.requestVote)
      throw Error("Open Hive Keychain to vote.");
    pendingVotes.add(key);
    updateVotes();
    try {
      await new Promise((resolve, reject) => {
        window.hive_keychain.requestVote(
          user,
          post.permlink,
          post.publisher || post.author,
          weight * 100,
          (result) => {
            if (result?.success) resolve();
            else
              reject(Error("Vote not confirmed. Check Hive before retrying."));
          },
        );
      });
      rememberVote(key, {at:Date.now(), count:actual.count+1, pending:true});
      if (root?.id === roomId) status("Hive vote confirmed.");
    } finally {
      pendingVotes.delete(key);
      updateVotes();
    }
  }
  function openVote(target) {
    // Comment settings never contain a post target. Only the explicit
    // weekly-post confirmation is allowed to cast a vote from this dialog.
    voteTarget = target?.weekly ? target : null;
    const weekly = Boolean(voteTarget);
    $("#vote-heading").textContent = weekly
      ? "Upvote weekly post"
      : "Comment vote weight";
    $("#vote-description").textContent =
      (weekly
        ? "Vote as @" +
          user +
          " on " +
          "the post" +
          " by @" +
          (target.post.publisher || target.post.author) +
          ". "
        : "") +
      (weekly
        ? "This choice applies only to this post."
        : "Save your default percentage. No vote is cast when you save. To vote, click the heart on an individual comment. Changing this setting never changes existing votes.") +
      " Hive votes use voting mana.";
    percent.value = weekly ? 50 : currentData.commentPercent || 10;
    percent.oninput();
    voteSubmit.textContent = weekly ? "Vote with Keychain" : "Save default";
    voteDialog.showModal();
  }
  percent.oninput = () => ($("#vote-value").textContent = percent.value + "%");
  $("#vote-settings").onclick = () => openVote(null);
  $("#vote-cancel").onclick = () => voteDialog.close();
  for (const n of [1, 5, 10, 25, 50, 75, 100])
    add($("#presets"), "button", n + "%", () => {
      percent.value = n;
      percent.oninput();
    });
  voteSubmit.onclick = () =>
    run(async () => {
      const target = voteTarget,
        weight = Number(percent.value);
      voteDialog.close();
      voteTarget = null;
      if (target?.weekly) {
        await cast(target, weight);
        return;
      }
      // Preferences only: no signing or broadcasting in this branch.
      const saved = await request("/vote-settings", { percent: weight });
      preferenceRevision++;
      if (currentData) currentData.commentPercent = saved.percent;
      signature = "";
      updateVotes();
      status("Default vote saved for future votes only. Click a comment heart to vote.");
    });
  const reacting = new Set();
  let heartRevision = 0;
  function paintHeart(el, m) {
    el.setAttribute("aria-pressed", String(m.liked));
    el.lastChild.textContent = m.likes;
    if (el.tagName === "BUTTON") {
      el.title = m.liked ? "Remove like" : "Like in Empire Square";
      el.setAttribute("aria-label", el.title + " · " + m.likes);
      el.disabled = !writable || reacting.has(messageKey(m));
    }
  }
  function heart(container, m, interactive) {
    if (!Number.isInteger(m.likes)) return;
    const target = messageKey(m);
    const el = add(container, interactive ? "button" : "span", "");
    el.className = "heart";
    el.dataset.message = target;
    el.innerHTML =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21 3.6 12.5C-2 6.5 6-1 12 5.5 18-1 26 6.5 20.4 12.5Z"/></svg><span></span>';
    paintHeart(el, m);
    if (!interactive) return;
    el.onclick = () =>
      run(async () => {
        if (!writable || reacting.has(target)) return;
        const id = root.id;
        reacting.add(target);
        el.disabled = true;
        try {
          const result = await request("/heart/" + id, {
            target,
            liked: !m.liked,
          });
          if (root?.id !== id) return;
          heartRevision++;
          const item = currentData.items.find((x) => messageKey(x) === target);
          if (item) {
            item.likes = result.likes;
            item.liked = result.liked;
          }
          signature = "";
        } finally {
          reacting.delete(target);
          const item = currentData?.items.find((x) => messageKey(x) === target);
          if (item)
            for (const node of ui.querySelectorAll(".heart"))
              if (node.dataset.message === target) paintHeart(node, item);
        }
      });
  }
  function drawList() {
    const prev = topics.scrollTop;
    topics.replaceChildren();
    const matches=visibleThreads();
    paintFilters();
    $("#topic-count").textContent =
      matches.length + " topic" + (matches.length === 1 ? "" : "s");
    $("#mobile-new").hidden = !writable || selected === "new";
    $("#new-topic").hidden = !writable;
    const allRead=$("#mark-chat-read");
    allRead.hidden=tab!=="chat"||!threads.some(t=>t.rows.some(n=>n.m.unread&&n.m.author!==user));
    allRead.disabled=markingAll;
    if (!matches.length) add(topics, "p", topicFilter==="all" ? "No topics yet." : "No "+filterLabel().toLowerCase()+" topics in this week.");
    for (const t of matches.slice(0, limit)) {
      const btn = add(topics, "button", "", () => selectTopic(t.id));
      const unread = t.rows.some(n => n.m.unread && n.m.author !== user);
      btn.className = "topic" + (unread ? " has-unread" : "");
      btn.setAttribute("aria-pressed", String(selected === t.id));
      btn.title = (unread ? "Unread activity · " : "") + "@" + t.m.author + " · " + excerpt(t.m).slice(0, 120);
      btn.setAttribute("aria-label", btn.title);
      avatar(btn, t.m.author);
      const copy = add(btn, "span", "");
      copy.className = "topic-copy";
      markEvent(btn, copy, t.m);
      byline(copy, { ...t.m, created: t.latest.created });
      copy.querySelector("time").title = "Latest activity · " + date(t.latest);
      add(copy, "span", excerpt(t.m)).className = "preview";
      const opening = giftMessage(t.m);
      if (opening) {
        const marker = add(copy,"span","🎁 Gift available");
        marker.className = "gift-topic-marker";
        marker.dataset.day = opening.day;
        marker.dataset.slot = opening.slot;
        marker.hidden = !canClaimGift(opening.day,opening.slot);
      }
      const n = t.rows.length - 1;
      add(
        copy,
        "span",
        "" +
          n +
          (n === 1 ? " reply" : " replies") +
          (t.direct ? "  ·  Replied to you" : ""),
      ).className = "meta";
      if (t.m.local && !t.m.publisher) heart(copy.lastChild, t.m, false);
      else if ((!t.m.local || t.m.sent) && currentData.commentPercent !== undefined)
        voteButton(copy.lastChild, t.m, false, t.m.vote, false);
    }
    if (matches.length > limit) {
      const earlier = add(topics, "button", "", () => {
        limit += 30;
        drawList();
      });
      earlier.id = "earlier";
      earlier.title = "Earlier conversations";
      earlier.setAttribute("aria-label", earlier.title);
      add(earlier, "span", earlier.title);
    }
    topics.scrollTop = prev;
    updateVotes();
  }
  function renderDiscussion(changed = false) {
    const scroll = feed.scrollTop,
      bottom = feed.scrollHeight - scroll - feed.clientHeight < 45;
    const split = topicView();
    const t = threads.find((t) => t.id === selected);
    topic = split ? t?.m : null;
    const emptyFilter=split && topicFilter!=="all" && !t;
    panel.toggleAttribute("data-empty-filter",emptyFilter);
    photoObserver.disconnect();
    feed.replaceChildren();
    const bar = $("#vote-bar");
    bar.querySelector(".hive-vote")?.remove();
    bar.hidden = tab !== "chat" || currentData.commentPercent === undefined;
    if (tab === "chat" && !root.local_only)
      voteButton(bar, root, true, currentData.weeklyVote);
    if (split) {
      drawList();
      $("#thread-label").textContent = topic
        ? "Conversation with @" + topic.author
        : emptyFilter ? filterLabel() : archivedWeek() ? "Archived topics" : "Start a new topic";
      $("#threadbar a")?.remove();
      link($("#threadbar"), root);
      if (!topic) {
        const blank = add(feed, "div", "");
        blank.className = "empty";
        add(blank, "h3", emptyFilter ? "No matching topics" : writable ? "Start a conversation" : "No topics yet");
        if (emptyFilter) add(blank,"p","Choose another category or All to see more conversations.");
        else if (writable)
          add(
            blank,
            "p",
            "Ask a question, share an achievement or discuss a trade. Your message will start a new topic.",
          );
      }
    } else summary(root);
    if (currentData.filters?.length) {
      const details = add(feed, "details", "");
      add(details, "summary", "Hidden in game");
      for (const target of currentData.filters)
        add(details, "button", "Restore " + target, () =>
          moderate(target, false),
        );
    }
    let focus;
    for (const group of split ? (t ? [t] : []) : threads) {
      for (const node of group.rows) {
        const m = node.m;
        const el = add(feed, "article", "");
        el.className = "entry";
        avatar(el, m.author);
        const content = add(el, "div", "");
        content.className = "content";
        if (messageKey(m) === focusKey) focus = el;
        if (highlights.has(messageKey(m))) {
          el.classList.add("direct-reply");
          add(content, "div", "↩ Replied to you").className = "for-you";
        }
        if (node.parent) {
          const parent = node.parent.m;
          const quote = add(
            content,
            "div",
            "@" + parent.author + "  " + excerpt(parent),
          );
          quote.className = "quote";
          quote.title = parent.body;
        } else if (m.parent_key)
          add(content, "small", "Original message unavailable");
        markEvent(el, content, m);
        byline(content, m);
        if (m.body) textBody(content, m.body);
        const opening = giftMessage(m);
        if (split && opening) {
          const claim = add(content,"button","",()=>claimGift(opening.day,opening.slot));
          claim.type = "button";
          claim.className = "chat-gift-claim";
          claim.dataset.day = opening.day;
          claim.dataset.slot = opening.slot;
          claim.hidden = true;
          const result = add(content,"small","");
          result.className = "chat-gift-result";
          result.dataset.day = opening.day;
          result.dataset.slot = opening.slot;
          result.hidden = true;
        }
        if (m.image && m.local) {
          const btn = add(content, "button", "Loading image…");
          btn.className = "photo";
          btn.dataset.id = m.permlink;
          photoObserver.observe(btn);
        }
        const actions = add(content, "div", "");
        actions.className = "actions";
        if (m.local && !m.publisher) heart(actions, m, true);
        else if (
          (!m.local || m.sent) &&
          currentData.commentPercent !== undefined
        )
          voteButton(actions, m, false, m.vote);
        if (writable) add(actions, "button", "Reply", () => choose(m));
        if (writable && m.can_edit) add(actions, "button", "Edit", () => openEdit(m));
        if (m.edit_pending) add(actions, "small", "Edit syncing to Hive");
        else if (m.edited_at) add(actions, "small", "Edited");
        if (m.local && m.publisher && !m.sent)
          add(actions, "small", "Waiting for Hive");
        link(actions, m);
        if (state.admin) {
          const more = add(actions, "details", "");
          add(more, "summary", "Moderate");
          add(more, "button", "Hide", () => moderate(messageKey(m)));
          if (m.author !== user)
            add(more, "button", "Mute", () => moderate(m.author));
        }
      }
    }
    syncChatGiftControls();
    updateVotes();
    if (!split && !threads.length) add(feed, "p", "No replies yet.");
    if (focus) {
      focus.scrollIntoView({ block: "nearest" });
      focusKey = null;
    } else if (changed) feed.scrollTop = 0;
    else feed.scrollTop = bottom && scroll > 0 ? feed.scrollHeight : scroll;
    destination();
  }
  function present(data) {
    currentData = data;currentDataRoot=root?.id;
    writable = !$("footer").hidden;
    const nodes = new Map(
      data.items.map((m) => [messageKey(m), { m, id: messageKey(m) }]),
    );
    const groups = new Map();
    let order = 0;
    for (const node of nodes.values()) {
      node.parent = nodes.get(node.m.parent_key);
      let first = node;
      for (let i = 0; i < nodes.size && nodes.has(first.m.parent_key); i++)
        first = nodes.get(first.m.parent_key);
      if (!groups.has(first.id))
        groups.set(first.id, { ...first, rows: [], time: -Infinity, latest: first.m, order: 0 });
      const t = groups.get(first.id);
      t.rows.push(node);
      const timestamp = Date.parse(node.m.created);
      if (timestamp >= t.time) {
        t.time = timestamp;
        t.latest = node.m;
        t.order = order;
      }
      order++;
      if (highlights.has(node.id)) t.direct = true;
    }
    threads = [...groups.values()].sort((a, b) => b.time - a.time || b.order - a.order);
    for (const t of threads)
      t.rows.sort((a, b) =>
        a === b
          ? 0
          : a.id === t.id
            ? -1
            : b.id === t.id
              ? 1
              : Date.parse(a.m.created) - Date.parse(b.m.created),
      );
    const previous = selected;
    const sent =
      focusKey && threads.find((t) => t.rows.some((n) => n.id === focusKey));
    if (topicView()) {
      if (sent) {
        if (!visibleThreads().some(t=>t.id===sent.id)) topicFilter="all";
        selected = sent.id;
      } else {
        const matches=visibleThreads();
        const fallback=()=> (matches.find(t=>t.direct)||matches[0])?.id ||
          (topicFilter==="all"&&!archivedWeek() ? "new" : null);
        if (!selected) selected=fallback();
        else if (selected!=="new"&&!matches.some(t=>t.id===selected)) {
          saveDraft();
          selected=fallback();
          if(!groups.has(previous))status("The previous topic is unavailable.");
        }
      }
      limit = Math.max(limit, visibleThreads().findIndex((t) => t.id === selected) + 1);
    }
    renderDiscussion(previous !== selected);
    if (previous !== selected) restoreDraft();
  }
  function resizeMessage() {
    input.style.height = "auto";
    input.style.height = input.scrollHeight + "px";
  }
  const mentionList=$("#mention-list");
  let mentionTimer,mentionRevision=0,mentionUsers=[],mentionIndex=0;
  function mentionToken(){
    if(input.selectionStart!==input.selectionEnd) return null;
    const cursor=input.selectionStart,before=input.value.slice(0,cursor);
    const match=/(?:^|[\s(\[{"'!,;:])@([a-z0-9.-]{0,16})$/i.exec(before);
    if(!match)return null;
    return {prefix:match[1].toLowerCase(),start:cursor-match[1].length-1,end:cursor+(input.value.slice(cursor).match(/^[a-z0-9.-]*/i)?.[0].length||0)};
  }
  function hideMentions(){
    clearTimeout(mentionTimer);
    mentionRevision++;
    mentionUsers=[];
    mentionList.hidden=true;
    mentionList.replaceChildren();
    input.removeAttribute("aria-activedescendant");
  }
  function selectMention(index){
    if(!mentionUsers.length)return;
    mentionIndex=(index+mentionUsers.length)%mentionUsers.length;
    for(const [i,b] of Array.from(mentionList.children).entries()) b.setAttribute("aria-selected",String(i===mentionIndex));
    const selected=mentionList.children[mentionIndex];
    input.setAttribute("aria-activedescendant",selected.id);
    const top=selected.offsetTop,bottom=top+selected.offsetHeight;
    if(top<mentionList.scrollTop)mentionList.scrollTop=top;
    else if(bottom>mentionList.scrollTop+mentionList.clientHeight)mentionList.scrollTop=bottom-mentionList.clientHeight;
  }
  function insertMention(username){
    const token=mentionToken();
    if(!token || !mentionUsers.includes(username)){hideMentions();return;}
    const suffix=input.value.slice(token.end);
    const value="@"+username+(/^\s/.test(suffix)?"":" ");
    if(input.value.length-(token.end-token.start)+value.length>input.maxLength)return;
    input.setRangeText(value,token.start,token.end,"end");
    hideMentions();
    input.focus();
    resizeMessage();
  }
  function showMentions(names,token){
    const prior=mentionUsers[mentionIndex];
    mentionUsers=[...new Set([...(state?.admin?["players"]:[]),...names])].filter(name=>typeof name==="string" && /^[a-z][a-z0-9.-]{2,15}$/.test(name) && name!==user && name!==publisher && name!=="mydempire-admin" && (name!=="players"||state?.admin) && name.startsWith(token.prefix)).slice(0,8);
    mentionList.replaceChildren();
    mentionList.hidden=!mentionUsers.length;
    if(!mentionUsers.length){input.removeAttribute("aria-activedescendant");return;}
    for(const [i,name] of mentionUsers.entries()){
      const btn=add(mentionList,"button","",()=>insertMention(name));
      btn.type="button";btn.id="mention-option-"+i;btn.tabIndex=-1;btn.setAttribute("role","option");
      add(btn,"span",name.slice(0,2)).className="mention-initial";
      add(btn,"span","@"+name+(name==="players"?" · Notify all players":""));
      btn.addEventListener("pointerdown",e=>e.preventDefault());
    }
    selectMention(Math.max(0,mentionUsers.indexOf(prior)));
  }
  function refreshMentions(){
    clearTimeout(mentionTimer);
    const revision=++mentionRevision,token=mentionToken();
    if(!token || input.disabled || panel.hidden || $("footer").hidden || ui.activeElement!==input){hideMentions();return;}
    // Recent conversation participants appear immediately; search other game accounts after a short debounce.
    const recent=[reply?.author,topic?.author,...(currentData?.items||[]).slice().reverse().map(m=>m.author)];
    showMentions(recent,token);
    mentionTimer=setTimeout(async()=>{
      try{
        const data=await request("/mentions"+(token.prefix?"/"+encodeURIComponent(token.prefix):""));
        const current=mentionToken();
        if(revision===mentionRevision && ui.activeElement===input && !panel.hidden && !input.disabled && current?.prefix===token.prefix && current?.start===token.start)
          showMentions([...recent,...(Array.isArray(data.users)?data.users:[])],current);
      }catch{/* Recent participants still work if lookup is offline. */}
    },160);
  }
  input.addEventListener("input",()=>{resizeMessage();refreshMentions()});
  input.addEventListener("click",refreshMentions);
  input.addEventListener("blur",hideMentions);
  input.addEventListener("keyup",e=>{if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key))refreshMentions()});
  input.addEventListener("keydown",e=>{
    if(mentionList.hidden || e.isComposing)return;
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();selectMention(mentionIndex+(e.key==="ArrowDown"?1:-1));}
    else if(e.key==="Enter"||e.key==="Tab"){e.preventDefault();insertMention(mentionUsers[mentionIndex]);}
    else if(e.key==="Escape"){e.preventDefault();e.stopPropagation();hideMentions();}
  });
  $("#emoji").onclick = () => ($("#faces").hidden = !$("#faces").hidden);
  for (const symbol of ["😊", "😂", "❤️", "🎉", "👍", "👑", "🏭", "🎁"]) {
    add($("#faces"), "button", symbol, () => {
      if (input.value.length + symbol.length <= 500)
        input.setRangeText(
          symbol,
          input.selectionStart,
          input.selectionEnd,
          "end",
        );
      $("#faces").hidden = true;
      input.focus();
      resizeMessage();
    });
  }

  async function refresh() {
    if (!root || panel.hidden || polling === version) return;
    const v = version;
    polling = v;
    try {
      const revision = heartRevision,
        preference = preferenceRevision, edit = editRevision;
      const data = await request("/thread/" + root.id);
      if (preference !== preferenceRevision)
        data.commentPercent = currentData.commentPercent;
      if (revision !== heartRevision && currentData) {
        const byId = new Map(currentData.items.map((m) => [messageKey(m), m]));
        for (const m of data.items) {
          const previous = byId.get(messageKey(m));
          if (previous) {
            m.likes = previous.likes;
            m.liked = previous.liked;
          }
        }
      }
      if (v !== version || document.hidden) return;
      const known=readSet(root.id);for(const m of data.items)if(known.has(messageKey(m)))m.unread=false;
      if (edit !== editRevision && currentData) {
        const previous = new Map(currentData.items.map(m => [messageKey(m), m]));
        for (const m of data.items) {
          const p = previous.get(messageKey(m));
          if (p?.edited_at && (!m.edited_at || new Date(p.edited_at) > new Date(m.edited_at)))
            Object.assign(m, { body: p.body, edited_at: p.edited_at, edit_pending: p.edit_pending, can_edit: p.can_edit });
        }
      }
      if (
        $("#status").textContent.startsWith("Loading") ||
        $("#status").textContent.includes("unavailable")
      )
        status("");
      $("footer").hidden =
        data.muted ||
        data.closed || archivedWeek() ||
        Boolean(root.monday && root.monday !== state.week);
      pick.hidden = !data.images;
      if (data.muted) status("Your chat access is muted.");
      if (data.closed || archivedWeek()) status("Archived discussion");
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
      if (key === signature) {
        await acknowledgeVisible();
        return;
      }
      signature = key;
      $("aside").hidden = !topicView();
      $("#threadbar").hidden = !topicView();
      present(data);
      if (tab === "chat") {
        await acknowledgeVisible();
        // Other topics may still have unread activity.
        void checkCounts();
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
      if (
        sending ||
        processing ||
        (!body && !image) ||
        !root ||
        $("footer").hidden || panel.hasAttribute("data-empty-filter")
      )
        return;
      if (image && pick.hidden)
        return status(
          "Image uploads are unavailable. Remove the image or try later.",
        );
      const universal=state?.admin && [...body.matchAll(/(?:^|[\s(\[{"\x27!,;:])@([a-z][a-z0-9.-]+)/gi)].some(m=>m[1].replace(/\.+$/,"").toLowerCase()==="players");
      if(universal && !window.confirm("Notify all MydEmpire players with @players?"))return;
      const parent = reply || topic ? messageKey(reply || topic) : null;
      const v = version,
        relay = destination();
      if (relay && !confirmRelay(relay)) return;
      const fingerprint = JSON.stringify([root.id, parent, body, relay, image]);
      if (lastAttempt?.fingerprint !== fingerprint)
        lastAttempt = { fingerprint, token: unique() };
      hideMentions();
      sending = true;
      $("#send").disabled = true;
      input.disabled = true;
      try {
        const result = await request("/thread/" + root.id, {
          body,
          image,
          parent,
          relay,
          token: lastAttempt.token,
        });
        if (result.error) throw Error(result.error);
        lastAttempt = null;
        if (v === version) {
          status("");
          drafts.delete(root.id + ":" + selected);
          attach();
          input.value = "";
          resizeMessage();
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
    add(feed, "section", "").id = "gift-admin";
    drawGift();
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
      "Newest update stays pinned until replaced or withdrawn.",
    );
    const title = add(feed, "input", ""),
      body = add(feed, "textarea", "");
    title.placeholder = "Headline";
    title.maxLength = 120;
    body.placeholder = "Update for players";
    body.rows = 6;
    body.maxLength = 4000;
    const modeLabel = add(feed, "label", "Publish to ");
    const mode = add(modeLabel, "select", "");
    mode.id = "update-mode";
    mode.style.cssText =
      "display:block;width:100%;padding:9px;border:1px solid #b7c9bf;border-radius:9px;background:white;color:#22372f;margin:5px 0";
    const local = add(mode, "option", "MydEmpire only (database)");
    local.value = "local";
    const hive = add(
      mode,
      "option",
      state.updatePublisher
        ? "Hive via @" + state.updatePublisher
        : "Hive publishing unavailable",
    );
    hive.value = "hive";
    hive.disabled = !state.updatePublisher;
    const hint = add(
      feed,
      "small",
      "Only signed-in players can view this update. Replies stay in MydEmpire.",
    );
    const label = add(feed, "label", ""),
      flag = add(label, "input", "");
    flag.type = "checkbox";
    label.append(" Show once per player");
    add(feed, "p", "");
    let attempt;
    const submit = add(feed, "button", "Publish in MydEmpire", async () => {
      if (publishing) return;
      if (!title.value.trim() || !body.value.trim())
        return status("Enter a headline and message.");
      const payload = {
        title: title.value.trim(),
        body: body.value.trim(),
        popup: flag.checked,
        mode: mode.value,
      };
      const fingerprint = JSON.stringify(payload);
      if (attempt?.fingerprint !== fingerprint)
        attempt = { fingerprint, token: unique() };
      if (
        payload.mode === "hive" &&
        !confirm(
          "Publish publicly on Hive using @" + state.updatePublisher + "?",
        )
      )
        return;
      publishing = true;
      submit.disabled = true;
      try {
        await request("/update", { ...payload, token: attempt.token });
        await sync();
        if (!panel.hidden) show("updates");
        status(
          payload.mode === "hive"
            ? "Update saved. Hive publication queued."
            : "Update saved in MydEmpire.",
        );
      } finally {
        publishing = false;
        submit.disabled = false;
      }
    });
    submit.className = "primary";
    mode.onchange = () => {
      submit.textContent =
        mode.value === "hive"
          ? "Publish via @" + state.updatePublisher
          : "Publish in MydEmpire";
      hint.textContent =
        mode.value === "hive"
          ? "Public and permanent on Hive. The admin account publishes automatically."
          : "Only signed-in players can view this update. Replies stay in MydEmpire.";
    };
    add(feed, "button", "Sync an existing update", () => {
      const permlink = prompt(
        "Paste the empire-update-… permlink from @mydempire. The checkbox above controls its popup.",
      );
      if (permlink)
        return register({ permlink: permlink.trim(), popup: flag.checked });
    });
  }
  for (const page of ["chat", "voice", "updates", "archive", "manage"])
    $("#" + page).onclick = () => show(page);
  function enter(launcher = open, asInline = false) {
    if (asInline && !embeddedActive()) return;
    if (!host.isConnected) {
      requestedLauncher = {launcher, asInline};
      return;
    }
    if (!panel.hidden) {
      if (inline && !asInline) {
        returnFocus = launcher;
        returnInline = true;
        mountPanel(false);
        $("#close").focus({ preventScroll: true });
      }
      return;
    }
    returnInline = false;
    returnFocus = launcher;
    run(async () => {
      show("chat", null, asInline);
      const v = version;
      await sync();
      if (
        v === version &&
        (root?.id !== room()?.id || root?.local_only !== room()?.local_only)
      )
        show("chat");
    });
  }
  window.MDEOpenSquare = enter;
  window.MDEEmbedSquare = launcher => enter(launcher, true);
  function openAcademyTopic(){
    if(!academyIconAvailable()||!academyQuiz.topic||!academyQuiz.room){
      enter(open);return;
    }
    const quiz=academyQuiz;
    run(async()=>{
      await sync();
      if(!academyIconAvailable()||academyQuiz.id!==quiz.id){enter(open);return;}
      const current=room();
      const isCurrent=current?.id===quiz.room.id;
      returnFocus=open;
      if(!panel.hidden&&inline){
        returnInline=true;mountPanel(false);$("#close").focus({preventScroll:true});
      }
      show(isCurrent?"chat":"archive",isCurrent?current:quiz.room,false,false,quiz.topic);
    });
  }
  open.onclick = event => {
    // When Academy is the only live activity, the main launcher also takes
    // the player straight to it; with other events, the hat targets the quiz.
    if(event.target.closest?.(".voice-alert")||(voiceNotice()&&!academyIconAvailable()&&!giftAvailable()&&!treasureAvailable())){returnFocus=open;show("voice");}
    else if(academyIconAvailable()&&(event.target.closest?.(".academy-hat")||(!giftAvailable()&&!treasureAvailable()&&!voiceNotice())))openAcademyTopic();
    else enter(open);
  };
  $("#expand").onclick = () => enter($("#expand"));
  function close(leaving = false) {
    if (panel.hidden) return;
    hideMentions();
    saveDraft();
    if (!inline) document.documentElement.style.overflow = previousOverflow || "";
    if (returnInline && embeddedActive() && !leaving) {
      returnInline = false;
      mountPanel(true);
      const target = returnFocus?.isConnected && returnFocus.getClientRects().length ? returnFocus : open;
      target.focus({ preventScroll: true });
      returnFocus = null;
      return;
    }
    panel.close();
    panel.hidden = true;
    inline = returnInline = false;
    panel.removeAttribute("data-inline");
    host.removeAttribute("data-embedded");
    document.body.append(host);
    setExpanded(false);
    open.hidden = false;
    version++;
    if (!leaving) {
      const target = returnFocus?.isConnected && returnFocus.getClientRects().length ? returnFocus : open;
      target.focus({ preventScroll: true });
    }
    returnFocus = null;
    void checkCounts();
  }
  window.MDELeaveSquare = () => {
    if (requestedLauncher?.asInline) requestedLauncher = null;
    if (inline) close(true);
    else returnInline = false;
  };
  $("#close").onclick = () => close();
  panel.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  // All drop start times fall on whole minutes. Ask the gift endpoint
  // directly at the boundary so unrelated Hive lookups cannot delay the badge.
  let giftCheck;
  function scheduleGiftCheck() {
    clearTimeout(giftCheck);
    if (document.hidden) return;
    giftCheck = setTimeout(
      function checkGiftMinute() {
        scheduleGiftCheck();
        void loadGift();
      },
      60000 - (Date.now() % 60000) + 150,
    );
  }
  let retries = 0;
  async function start() {
    try {
      await sync();
      document.body.append(host);
      if (requestedLauncher) {
        const {launcher, asInline} = requestedLauncher;
        requestedLauncher = null;
        enter(launcher, asInline);
      }
      void loadGift();
      void loadAcademy();
      void loadTreasure();
      void loadVoice();
      setInterval(loadVoice,30000);
      setInterval(loadTreasure,15000);
      setInterval(loadAcademy,60000);
      scheduleGiftCheck();
      void checkCounts();
      setInterval(checkCounts, 30000);
      document.addEventListener("visibilitychange", () => {
        scheduleGiftCheck();
        if (document.hidden) return;
        void loadGift();
        void loadAcademy();
        void loadTreasure();
        void loadVoice();
        void checkCounts();
        if (!panel.hidden && root) run(refresh);
      });
      if (location.pathname.endsWith("player-dashboard.html")) notify();
      setInterval(() => {
        if (!document.hidden && !panel.hidden && root) run(refresh);
        if (gift?.live || gift?.activeSlot) void loadGift();
      }, 6000);
      setInterval(() => {
        if (!document.hidden)
          run(async () => {
            const previous = state.week;
            await sync();
            if (
              !panel.hidden &&
              tab === "chat" &&
              (previous !== state.week ||
                root?.id !== room()?.id ||
                root?.local_only !== room()?.local_only)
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


