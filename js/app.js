const directory = document.getElementById("universeDirectory");

if (directory) {

    const searchInput = document.getElementById("universeSearch");
    const genreFilter = document.getElementById("genreFilter");
    const universeCount = document.getElementById("universeCount");

    function renderUniverses() {

        const search = searchInput.value.toLowerCase();
        const genre = genreFilter.value;

        const filteredUniverses = universes.filter(universe => {

            const matchesSearch =
                universe.name.toLowerCase().includes(search) ||
                universe.franchise.toLowerCase().includes(search);

            const matchesGenre =
                genre === "all" || universe.genre === genre;

            return matchesSearch && matchesGenre;
        });

        universeCount.textContent =
            `${filteredUniverses.length} UNIVERSES FOUND`;

        directory.innerHTML = "";

        
filteredUniverses.forEach(universe => {

    const card = document.createElement("a");

    card.className = "directory-card";

    card.href = `universe.html?id=${universe.id}`;

    card.innerHTML = `
        <div class="card-type">
            ${universe.genre.toUpperCase()}
        </div>

        <h3>${universe.name}</h3>

        <p>${universe.description}</p>

        <div class="card-franchise">
            ${universe.franchise.toUpperCase()}
            ·
            ${universe.type.toUpperCase()}
        </div>
    `;

    directory.appendChild(card);
});

        if (filteredUniverses.length === 0) {
            directory.innerHTML = "<p>No universes found.</p>";
        }
    }

    searchInput.addEventListener("input", renderUniverses);
    genreFilter.addEventListener("change", renderUniverses);

    renderUniverses();
}

/* =========================================
   MOBILE SIDEBAR
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const sidebar = document.getElementById("site-sidebar");
    const toggle = document.getElementById("mobile-menu-toggle");
    const backdrop = document.getElementById("sidebar-backdrop");

    if (!sidebar || !toggle || !backdrop) return;

    function openSidebar() {
        sidebar.classList.add("open");
        backdrop.classList.add("visible");

        document.body.classList.add("menu-open");

        toggle.setAttribute("aria-expanded", "true");
        toggle.setAttribute("aria-label", "Close navigation");
        toggle.textContent = "×";
    }

    function closeSidebar() {
        sidebar.classList.remove("open");
        backdrop.classList.remove("visible");

        document.body.classList.remove("menu-open");

        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open navigation");
        toggle.textContent = "☰";
    }

    toggle.addEventListener("click", () => {

        if (sidebar.classList.contains("open")) {
            closeSidebar();
        } else {
            openSidebar();
        }

    });

    backdrop.addEventListener("click", closeSidebar);

    sidebar.querySelectorAll(".nav-item").forEach(link => {
        link.addEventListener("click", closeSidebar);
    });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeSidebar();
        }

    });

    window.addEventListener("resize", () => {

        if (window.innerWidth > 800) {
            closeSidebar();
        }

    });

});


/* =========================================
   FICTIONAL ARCHIVE
   GLOBAL ACCOUNT MENU & SETTINGS
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const BASE_URL = "/fictional-archive";

    /* =====================================
       SETTINGS
    ===================================== */

    const DEFAULT_SETTINGS = {
        theme: "dark",
        textSize: "medium",
        density: "comfortable",
        reducedMotion: false
    };

    let settings = { ...DEFAULT_SETTINGS };

    try {
        const saved = JSON.parse(
            localStorage.getItem("fa_settings")
        );

        if (saved && typeof saved === "object") {
            settings = { ...DEFAULT_SETTINGS, ...saved };
        }
    } catch (error) {
        console.warn("Could not load FA settings:", error);
    }

    function saveSettings() {
        localStorage.setItem(
            "fa_settings",
            JSON.stringify(settings)
        );

        applySettings();
    }

    function applySettings() {

        const root = document.documentElement;

        root.dataset.faTheme = settings.theme;
        root.dataset.faTextSize = settings.textSize;
        root.dataset.faDensity = settings.density;

        root.dataset.faReducedMotion =
            settings.reducedMotion ? "true" : "false";

        const systemLight = window.matchMedia(
            "(prefers-color-scheme: light)"
        ).matches;

        const actualTheme =
            settings.theme === "system"
                ? (systemLight ? "light" : "dark")
                : settings.theme;

        root.dataset.faActiveTheme = actualTheme;
    }

    applySettings();

    window.matchMedia(
        "(prefers-color-scheme: light)"
    ).addEventListener("change", () => {
        if (settings.theme === "system") {
            applySettings();
        }
    });


    /* =====================================
       ACCOUNT MENU ELEMENTS
    ===================================== */

    const topbar = document.querySelector(".topbar");

    if (!topbar) return;

    const topbarRight = topbar.querySelector(".topbar-right");

    const accountContainer = document.createElement("div");
    accountContainer.className = "fa-account-container";

    accountContainer.innerHTML = `
        <button class="fa-account-trigger"
                id="faAccountTrigger"
                aria-expanded="false"
                aria-label="Account menu">

            <img id="faAccountAvatar"
                 class="fa-account-avatar"
                 src=""
                 alt=""
                 hidden>

            <span id="faAccountFallback"
                  class="fa-account-fallback">
                <span>U</span>
            </span>

            <span class="fa-account-name"
                  id="faAccountName">
                Account
            </span>

            <span class="fa-account-chevron">⌄</span>
        </button>

        <div class="fa-account-dropdown"
             id="faAccountDropdown"
             hidden>

            <div class="fa-account-identity">
                <div class="fa-account-identity-avatar"
                     id="faIdentityAvatar">
                    U
                </div>

                <div class="fa-account-identity-info">
                    <strong id="faIdentityName">Guest</strong>
                    <small id="faIdentityHandle">Not signed in</small>
                </div>
            </div>

            <div class="fa-dropdown-divider"></div>

            <a href="${BASE_URL}/account/dashboard/"
               class="fa-dropdown-item">
                <span>◉</span> My account
            </a>

            <button class="fa-dropdown-item"
                    id="faOpenSettings">
                <span>⚙</span> Settings
            </button>

            <div class="fa-dropdown-divider"></div>

            <a href="${BASE_URL}/account/login/"
               class="fa-dropdown-item"
               id="faLoginLink">
                <span>↗</span> Sign in
            </a>

            <button class="fa-dropdown-item fa-signout"
                    id="faSignOut"
                    hidden>
                <span>⇥</span> Sign out
            </button>

        </div>
    `;

    if (topbarRight) {
        topbarRight.insertAdjacentElement(
            "afterend",
            accountContainer
        );
    } else {
        topbar.appendChild(accountContainer);
    }


    /* =====================================
       SETTINGS PANEL
    ===================================== */

    const settingsPanel = document.createElement("div");

    settingsPanel.className = "fa-settings-overlay";
    settingsPanel.id = "faSettingsOverlay";

    settingsPanel.hidden = true;

    settingsPanel.innerHTML = `
        <section class="fa-settings-panel"
                 role="dialog"
                 aria-modal="true"
                 aria-labelledby="faSettingsTitle">

            <header class="fa-settings-header">

                <div>
                    <span class="fa-settings-eyebrow">
                        PREFERENCES
                    </span>

                    <h2 id="faSettingsTitle">
                        Settings
                    </h2>
                </div>

                <button class="fa-settings-close"
                        id="faCloseSettings"
                        aria-label="Close settings">
                    ×
                </button>

            </header>

            <div class="fa-settings-content">

                <section class="fa-setting-section">

                    <h3>Appearance</h3>

                    <p>Choose how Fictional Archive looks.</p>

                    <label class="fa-setting-label"
                           for="faThemeSetting">
                        Theme
                    </label>

                    <select id="faThemeSetting">
                        <option value="dark">Dark mode</option>
                        <option value="light">Light mode</option>
                        <option value="system">System default</option>
                    </select>

                </section>

                <section class="fa-setting-section">

                    <h3>Accessibility</h3>

                    <p>Adjust the reading experience.</p>

                    <label class="fa-setting-label"
                           for="faTextSizeSetting">
                        Text size
                    </label>

                    <select id="faTextSizeSetting">
                        <option value="small">Small</option>
                        <option value="medium">Medium</option>
                        <option value="large">Large</option>
                    </select>

                    <div class="fa-setting-toggle-row">
                        <div>
                            <strong>Reduced motion</strong>
                            <small>Limit interface animations.</small>
                        </div>

                        <label class="fa-switch">
                            <input type="checkbox"
                                   id="faReducedMotionSetting">
                            <span></span>
                        </label>
                    </div>

                </section>

                <section class="fa-setting-section">

                    <h3>Interface</h3>

                    <p>Adjust the spacing of archive elements.</p>

                    <label class="fa-setting-label"
                           for="faDensitySetting">
                        Interface density
                    </label>

                    <select id="faDensitySetting">
                        <option value="compact">Compact</option>
                        <option value="comfortable">Comfortable</option>
                    </select>

                </section>

            </div>

            <footer class="fa-settings-footer">

                <button id="faResetSettings"
                        class="fa-settings-reset">
                    Reset defaults
                </button>

                <button id="faDoneSettings"
                        class="fa-settings-done">
                    Done
                </button>

            </footer>

        </section>
    `;

    document.body.appendChild(settingsPanel);


    /* =====================================
       SETTINGS CONTROLS
    ===================================== */

    const themeInput =
        document.getElementById("faThemeSetting");

    const textSizeInput =
        document.getElementById("faTextSizeSetting");

    const densityInput =
        document.getElementById("faDensitySetting");

    const motionInput =
        document.getElementById("faReducedMotionSetting");

    function syncSettingsControls() {

        themeInput.value = settings.theme;
        textSizeInput.value = settings.textSize;
        densityInput.value = settings.density;
        motionInput.checked = settings.reducedMotion;

    }

    syncSettingsControls();

    themeInput.addEventListener("change", () => {
        settings.theme = themeInput.value;
        saveSettings();
    });

    textSizeInput.addEventListener("change", () => {
        settings.textSize = textSizeInput.value;
        saveSettings();
    });

    densityInput.addEventListener("change", () => {
        settings.density = densityInput.value;
        saveSettings();
    });

    motionInput.addEventListener("change", () => {
        settings.reducedMotion = motionInput.checked;
        saveSettings();
    });


    /* =====================================
       OPEN / CLOSE SETTINGS
    ===================================== */

    function openSettings() {
        settingsPanel.hidden = false;
        document.body.classList.add("fa-settings-open");
        syncSettingsControls();
    }

    function closeSettings() {
        settingsPanel.hidden = true;
        document.body.classList.remove("fa-settings-open");
    }

    document.getElementById("faOpenSettings")
        .addEventListener("click", openSettings);

    document.getElementById("faCloseSettings")
        .addEventListener("click", closeSettings);

    document.getElementById("faDoneSettings")
        .addEventListener("click", closeSettings);

    settingsPanel.addEventListener("click", event => {
        if (event.target === settingsPanel) {
            closeSettings();
        }
    });

    document.getElementById("faResetSettings")
        .addEventListener("click", () => {

            settings = { ...DEFAULT_SETTINGS };

            saveSettings();
            syncSettingsControls();

        });


    /* =====================================
       ACCOUNT DROPDOWN
    ===================================== */

    const accountTrigger =
        document.getElementById("faAccountTrigger");

    const accountDropdown =
        document.getElementById("faAccountDropdown");

    function closeAccountMenu() {
        accountDropdown.hidden = true;
        accountTrigger.setAttribute("aria-expanded", "false");
    }

    accountTrigger.addEventListener("click", () => {

        const isOpen = !accountDropdown.hidden;

        accountDropdown.hidden = isOpen;

        accountTrigger.setAttribute(
            "aria-expanded",
            String(!isOpen)
        );

    });

    document.addEventListener("click", event => {

        if (!accountContainer.contains(event.target)) {
            closeAccountMenu();
        }

    });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeAccountMenu();
            closeSettings();
        }

    });


    /* =====================================
       SUPABASE ACCOUNT INFORMATION
    ===================================== */

    async function loadAccount() {

        const client = window.supabaseClient;

        if (!client) {
            console.warn("FA: Supabase client unavailable.");
            return;
        }

        try {

            const {
                data: { user },
                error
            } = await client.auth.getUser();

            if (error || !user) {
                showGuestAccount();
                return;
            }

            const { data: profile } = await client
                .from("profiles")
                .select("username, display_name, avatar_url")
                .eq("id", user.id)
                .maybeSingle();

            const username = profile?.username || "User";
            const displayName =
                profile?.display_name || username;

            const avatarUrl = profile?.avatar_url;

            document.getElementById("faAccountName")
                .textContent = displayName;

            document.getElementById("faIdentityName")
                .textContent = displayName;

            document.getElementById("faIdentityHandle")
                .textContent = `@${username}`;

            const avatar =
                document.getElementById("faAccountAvatar");

            const fallback =
                document.getElementById("faAccountFallback");

            const identityAvatar =
                document.getElementById("faIdentityAvatar");

            identityAvatar.textContent =
                displayName.charAt(0).toUpperCase();

            if (avatarUrl) {

                avatar.src = avatarUrl;
                avatar.hidden = false;
                fallback.hidden = true;

                identityAvatar.innerHTML = "";

                const identityImage =
                    document.createElement("img");

                identityImage.src = avatarUrl;
                identityImage.alt = "";

                identityAvatar.appendChild(identityImage);

            } else {

                avatar.hidden = true;
                fallback.hidden = false;

            }

            document.getElementById("faLoginLink").hidden = true;
            document.getElementById("faSignOut").hidden = false;

        } catch (error) {

            console.error("FA account loading failed:", error);
            showGuestAccount();

        }

    }

    function showGuestAccount() {

        document.getElementById("faAccountName")
            .textContent = "Account";

        document.getElementById("faIdentityName")
            .textContent = "Guest";

        document.getElementById("faIdentityHandle")
            .textContent = "Not signed in";

        document.getElementById("faLoginLink").hidden = false;
        document.getElementById("faSignOut").hidden = true;

    }

    document.getElementById("faSignOut")
        .addEventListener("click", async () => {

            if (!window.supabaseClient) return;

            const { error } =
                await window.supabaseClient.auth.signOut();

            if (error) {
                console.error("Sign out failed:", error);
                return;
            }

            window.location.href =
                `${BASE_URL}/account/login/`;

        });


    /* =====================================
       AUTH STATE
    ===================================== */

    loadAccount();

    if (window.supabaseClient) {

        window.supabaseClient.auth.onAuthStateChange(
            () => {
                loadAccount();
            }
        );

    }

});
