(function () {
  const avatarScript = document.createElement("script");
  avatarScript.src = "js/hive-avatars.js?v=20261209";
  document.head.appendChild(avatarScript);
  // A saved username is not authentication. Only a verified server session counts.
  const user = window.MDEAuth ? window.MDEAuth.getUsername() : "";
  let squareScript;
  if (user) {
    squareScript = document.createElement("script");
    squareScript.src = "js/empire-square.js?v=20270101-activity-icons";
    document.head.appendChild(squareScript);
    const treasureScript = document.createElement("script");
    treasureScript.src = "js/empire-treasure.js?v=3";
    document.head.appendChild(treasureScript);
  }
  const params = new URLSearchParams(window.location.search);
  const viewedUser = params.get("user") || params.get("view") || user;

  const empireHubLink = viewedUser
    ? `empire-hub.html?user=${encodeURIComponent(viewedUser)}`
    : "empire-hub.html";
  const authLinks = user
    ? `
    <a id="dashboardLink" href="player-dashboard.html" class="appbar-link">Dashboard</a>
    <div class="shop-nav-dropdown">
      <a id="shopLink" href="shop.html" class="appbar-link shop-nav-link">
        Shop ▼
      </a>
      <div class="shop-nav-dropdown-menu">
        <a id="marketplaceLink" href="marketplace.html" class="shop-nav-dropdown-item">
          🏪 Marketplace
        </a>
      </div>
    </div>
    <a href="${empireHubLink}" class="appbar-link">
      Empire Hub
    </a>
    <a href="factory-products.html" class="appbar-link">
      Goods
    </a>
  `
    : ""

  const navbar = `
    <header class="appbar">
      <div class="appbar-inner">

        <div class="appbar-left">
          <a href="index.html" class="appbar-logo">
            <img src="assets/logo.png" alt="MydEmpire">
          </a>

          <button id="mobileMenuBtn" class="mobile-menu-btn" type="button">
            ☰
          </button>

          <nav id="mobileNavMenu" class="appbar-nav">
          <div class="home-nav-dropdown">
  <a href="index.html" class="appbar-link appbar-home-link">
    Home ▾
  </a>

<div class="home-nav-dropdown-menu">
  <a href="economy.html">💰 Economy</a>
  <a href="codex.html">📖 Codex</a>
  <a href="transparency.html">🔍 Transparency</a>
  <a href="past-events.html">🎉 Past Offers &amp; Events</a>
</div>
</div>
${authLinks}

${
  user
    ? `
      <div class="exchange-nav-dropdown">
        <a
          href="exchange.html"
          class="appbar-link exchange-nav-link"
        >
          Imperial Markets ▼
        </a>

        <div class="exchange-nav-dropdown-menu">
          <a href="exchange.html">
            ⚡ EMP Exchange
          </a>

          <a href="industrial-investment-board.html">
            📈 Industrial Investment Board
          </a>
        </div>
      </div>
    `
    : ``
}         



 ${user ? `<a href="empire-rebirth.html" class="appbar-link" style="color:#fff!important;text-decoration:underline!important;text-underline-offset:5px;">🎆 Empire Rebirth 2027</a>` : ""}
 </nav>
        </div>

        <div class="appbar-right">
          ${
            user
              ? `
              <button id="notification-bell-btn" class="notification-bell-btn" type="button">
                🔔 <span id="notification-count">0</span>
              </button>

              <div id="notification-panel" class="notification-panel" style="display:none;">
                <div id="notification-list">
                  <div class="notification-item">No notifications yet.</div>
                </div>
              </div>

              <div id="appbarAccountWrap" class="appbar-account-wrap">
                <button id="appbarAccountBtn" class="appbar-account-btn" type="button">
                  @${user} ▼
                </button>

                <div id="appbarDropdown" class="appbar-dropdown">
                  <div id="appbarDropdownHead" class="appbar-dropdown-head">
                    @${user}
                  </div>

                  <a href="player-dashboard.html" class="appbar-dropdown-link">
                    Visit My Empire
                  </a>

                  <button id="visitOtherEmpireBtn" type="button" class="appbar-dropdown-link">
                    Visit Other Empire
                  </button>

                  <button id="appbarLogoutBtn" type="button" class="appbar-dropdown-link">
                    Logout
                  </button>
                </div>
              </div>
            `
              : `
              <button id="appbarLoginBtn" class="appbar-login-btn" type="button">
                Connect Wallet
              </button>
            `
          }
        </div>

      </div>
    </header>
  `;

  const mount = document.getElementById("mde-navbar");
  if (mount) {
    mount.innerHTML = navbar;
  }

  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileNavMenu = document.getElementById("mobileNavMenu");

  if (mobileMenuBtn && mobileNavMenu) {
    mobileMenuBtn.addEventListener("click", function () {
      mobileNavMenu.classList.toggle("mobile-open");
    });
  }
  const academyLink=document.getElementById("empireAcademyLink");
  if(user&&academyLink){
    academyLink.hidden=false;academyLink.style.removeProperty("display");
    const academyScript=document.createElement("script");
    academyScript.src="js/empire-academy.js?v=3";
    document.head.appendChild(academyScript);
    academyLink.addEventListener("click",()=>{
      window.setActiveTab?.("academy");
      if(!window.MDEAcademyArchive)academyScript.addEventListener("load",()=>window.MDEAcademyArchive?.(),{once:true});
    });
  }
  const squareLink = document.getElementById("empireSquareLink");
  if (user && squareLink) {
    squareLink.hidden = false;
    squareLink.style.removeProperty("display");
    squareLink.addEventListener("click", () => {
      window.setActiveTab?.("square");
      if (window.MDEEmbedSquare) window.MDEEmbedSquare(squareLink);
      else squareScript?.addEventListener("load", () => window.MDEEmbedSquare?.(squareLink), { once:true });
    });
  }
  const homeDropdown = document.querySelector(
    "#mobileNavMenu .home-nav-dropdown",
  );
  const homeLink = document.querySelector("#mobileNavMenu .appbar-home-link");

  if (homeDropdown && homeLink) {
    homeLink.addEventListener("click", function (e) {
      if (window.innerWidth <= 1100) {
        e.preventDefault();
        e.stopPropagation();
        homeDropdown.classList.toggle("home-mobile-open");
      }
    });
  }
  const accountBtn = document.getElementById("appbarAccountBtn");
  const dropdown = document.getElementById("appbarDropdown");

  if (accountBtn && dropdown) {
    accountBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();

      dropdown.style.display =
        dropdown.style.display === "block" ? "none" : "block";
    });

    document.addEventListener("click", function () {
      dropdown.style.display = "none";
    });
  }

  const logoutBtn = document.getElementById("appbarLogoutBtn");

  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      if (window.MDEAuth) window.MDEAuth.clearSession();
      localStorage.removeItem("mde_username");
      localStorage.removeItem("hiveUsername");
      localStorage.removeItem("username");
      window.location.href = "index.html";
    });
  }

  const visitOtherEmpireBtn = document.getElementById("visitOtherEmpireBtn");

  if (visitOtherEmpireBtn && visitOtherEmpireBtn.dataset.ready !== "true") {
    visitOtherEmpireBtn.dataset.ready = "true";

    visitOtherEmpireBtn.addEventListener("mousedown", function (e) {
      e.preventDefault();
      e.stopPropagation();

      const target = prompt("Enter Hive username to visit:");
      if (target === null) return;

      const cleanTarget = String(target).trim().replace("@", "").toLowerCase();

      if (!cleanTarget) return;

      window.location.href = `player-dashboard.html?user=${encodeURIComponent(cleanTarget)}`;
    });
  }
})();


