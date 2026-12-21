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

            <a href="${BASE_URL}/account/settings/"
               class="fa-dropdown-item">
                <span>⚙</span> Settings
            </a>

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
                        <option value="doomsday">Doomsday</option>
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
                <section class="fa-setting-section fa-background-section">

                    <h3>Background Collection</h3>

                    <p>
                        Discover, claim and equip backgrounds for your archive.
                    </p>

                    <div id="faBackgroundPreview" class="fa-background-preview">
                        <div class="fa-background-preview-placeholder">
                            <span>NO BACKGROUND SELECTED</span>
                        </div>
                    </div>

                    <div class="fa-background-collection-heading">
                        <span>AVAILABLE COLLECTIONS</span>
                        <small id="faBackgroundCount">Loading...</small>
                    </div>

                    <div id="faBackgroundGallery"
                         class="fa-background-gallery">

                        <p class="fa-background-loading">
                            Loading background collection...
                        </p>

                    </div>

                </section>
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
       BACKGROUND COLLECTION SYSTEM
    ===================================== */

    const backgroundGallery =
        document.getElementById("faBackgroundGallery");

    const backgroundPreview =
        document.getElementById("faBackgroundPreview");

    const backgroundCount =
        document.getElementById("faBackgroundCount");

    let backgroundData = [];
    let ownedBackgrounds = new Set();
    let equippedBackgroundId = null;

    function safeImageUrl(value) {
        if (!value) return null;

        try {
            const url = new URL(value);

            if (url.protocol !== "https:" && url.protocol !== "http:") {
                return null;
            }

            return url.href;
        } catch {
            return null;
        }
    }

    function applyEquippedBackground(imageUrl) {
        const safeUrl = safeImageUrl(imageUrl);

        if (!safeUrl) {
            document.documentElement.style.removeProperty(
                "--fa-user-background"
            );
            document.documentElement.dataset.faHasBackground = "false";
            return;
        }

        document.documentElement.style.setProperty(
            "--fa-user-background",
            `url("${safeUrl}")`
        );

        document.documentElement.dataset.faHasBackground = "true";
    }

    async function loadEquippedBackground() {
        const client = window.supabaseClient;

        if (!client) return;

        try {
            const {
                data: { user }
            } = await client.auth.getUser();

            if (!user) {
                equippedBackgroundId = null;
                applyEquippedBackground(null);
                return;
            }

            const { data: equipped, error } = await client
                .from("user_background_equipped")
                .select("background_id")
                .eq("user_id", user.id)
                .maybeSingle();

            if (error) throw error;

            if (!equipped) {
                equippedBackgroundId = null;
                applyEquippedBackground(null);
                return;
            }

            equippedBackgroundId = equipped.background_id;

            const { data: background, error: backgroundError } =
                await client
                    .from("backgrounds")
                    .select("image_url")
                    .eq("id", equipped.background_id)
                    .eq("is_published", true)
                    .maybeSingle();

            if (backgroundError) throw backgroundError;

            applyEquippedBackground(background?.image_url);

        } catch (error) {
            console.error("FA background loading failed:", error);
        }
    }


    /* =====================================
       LOAD BACKGROUND COLLECTIONS
    ===================================== */

    async function loadBackgrounds() {
        const client = window.supabaseClient;

        if (!client || !backgroundGallery) return;

        backgroundGallery.innerHTML =
            '<p class="fa-background-loading">Loading backgrounds...</p>';

        try {
            const {
                data: { user },
                error: authError
            } = await client.auth.getUser();

            if (authError) throw authError;

            const [
                collectionsResult,
                backgroundsResult,
                releasesResult
            ] = await Promise.all([

                client
                    .from("background_collections")
                    .select("*")
                    .eq("is_published", true),

                client
                    .from("backgrounds")
                    .select("*")
                    .eq("is_published", true),

                client
                    .from("background_releases")
                    .select("*")
            ]);

            if (collectionsResult.error) throw collectionsResult.error;
            if (backgroundsResult.error) throw backgroundsResult.error;
            if (releasesResult.error) throw releasesResult.error;

            const collections = collectionsResult.data || [];
            const backgrounds = backgroundsResult.data || [];
            const releases = releasesResult.data || [];

            ownedBackgrounds = new Set();
            equippedBackgroundId = null;

            if (user) {
                const { data: owned, error: ownedError } =
                    await client
                        .from("user_backgrounds")
                        .select("background_id")
                        .eq("user_id", user.id);

                if (ownedError) throw ownedError;

                ownedBackgrounds = new Set(
                    (owned || []).map(item => item.background_id)
                );

                const { data: equipped, error: equippedError } =
                    await client
                        .from("user_background_equipped")
                        .select("background_id")
                        .eq("user_id", user.id)
                        .maybeSingle();

                if (equippedError) throw equippedError;

                equippedBackgroundId =
                    equipped?.background_id || null;
            }

            backgroundData = backgrounds.map(background => {

                const releaseOptions = releases
                    .filter(release =>
                        release.background_id === background.id
                    )
                    .sort((a, b) =>
                        new Date(b.release_start) -
                        new Date(a.release_start)
                    );

                const now = Date.now();

                const release = releaseOptions.find(item => {
                    const started =
                        new Date(item.release_start).getTime() <= now;

                    const notExpired =
                        !item.release_end ||
                        now < new Date(item.release_end).getTime();

                    return item.is_active && started && notExpired;
                }) || null;

                return {
                    ...background,
                    collection: collections.find(
                        collection =>
                            collection.id === background.collection_id
                    ) || null,
                    release,
                    releases: releaseOptions
                };
            });

            renderBackgrounds();

        } catch (error) {
            console.error("FA background collection failed:", error);

            backgroundGallery.innerHTML = `
                <p class="fa-background-error">
                    Could not load the background collection.
                    Please try again later.
                </p>
            `;

            backgroundCount.textContent = "Unavailable";
        }
    }


    /* =====================================
       RENDER BACKGROUND GALLERY
    ===================================== */

    function renderBackgrounds() {
        if (!backgroundGallery) return;

        backgroundGallery.innerHTML = "";

        backgroundCount.textContent =
            `${backgroundData.length} BACKGROUNDS`;

        if (!backgroundData.length) {
            backgroundGallery.innerHTML = `
                <p class="fa-background-empty">
                    No backgrounds have been published yet.
                </p>
            `;
            return;
        }

        const collectionGroups = new Map();

        backgroundData.forEach(background => {
            const collectionName =
                background.collection?.name || "Other backgrounds";

            if (!collectionGroups.has(collectionName)) {
                collectionGroups.set(collectionName, []);
            }

            collectionGroups.get(collectionName).push(background);
        });

        collectionGroups.forEach((items, collectionName) => {

            const group = document.createElement("div");
            group.className = "fa-background-group";

            const heading = document.createElement("h4");
            heading.className = "fa-background-group-title";
            heading.textContent = collectionName;

            group.appendChild(heading);

            const grid = document.createElement("div");
            grid.className = "fa-background-grid";

            items.forEach(background => {

                const card = document.createElement("article");
                card.className = "fa-background-card";

                if (background.id === equippedBackgroundId) {
                    card.classList.add("equipped");
                }

                const image = document.createElement("img");
                image.className = "fa-background-card-image";
                image.alt = background.name;

                image.src =
                    safeImageUrl(background.thumbnail_url) ||
                    safeImageUrl(background.image_url) ||
                    "";

                const details = document.createElement("div");
                details.className = "fa-background-card-details";

                const name = document.createElement("h5");
                name.textContent = background.name;

                const rarity = document.createElement("span");
                rarity.className =
                    `fa-background-rarity rarity-${background.rarity}`;
                rarity.textContent = background.rarity;

                const description = document.createElement("p");
                description.textContent =
                    background.description || "No description available.";

                const status = document.createElement("small");
                status.className = "fa-background-status";

                const owned = ownedBackgrounds.has(background.id);
                const isEquipped =
                    background.id === equippedBackgroundId;

                if (isEquipped) {
                    status.textContent = "CURRENTLY EQUIPPED";
                } else if (owned) {
                    status.textContent = "OWNED";
                } else if (background.release) {
                    status.textContent = "AVAILABLE TO CLAIM";
                } else {
                    status.textContent = "NOT CURRENTLY AVAILABLE";
                }

                const actions = document.createElement("div");
                actions.className = "fa-background-actions";

                const previewButton = document.createElement("button");
                previewButton.type = "button";
                previewButton.textContent = "Preview";

                previewButton.addEventListener("click", () => {
                    previewBackground(background);
                });

                actions.appendChild(previewButton);

                if (owned) {
                    const equipButton = document.createElement("button");
                    equipButton.type = "button";
                    equipButton.textContent =
                        isEquipped ? "Equipped" : "Equip";

                    equipButton.disabled = isEquipped;

                    equipButton.addEventListener("click", () => {
                        equipBackground(background.id);
                    });

                    actions.appendChild(equipButton);

                } else {
                    const claimButton = document.createElement("button");
                    claimButton.type = "button";

                    const release = background.release;

                    const supportedUnlock = release &&
                        ["limited_time", "event", "permanent"]
                            .includes(release.unlock_type);

                    const soldOut = release &&
                        release.max_claims !== null &&
                        release.claimed_count >= release.max_claims;

                    claimButton.textContent = !release
                        ? "Unavailable"
                        : !supportedUnlock
                            ? "Special unlock"
                            : soldOut
                                ? "Sold out"
                                : "Claim";

                    claimButton.disabled =
                        !release || !supportedUnlock || soldOut;

                    claimButton.addEventListener("click", () => {
                        claimBackground(release.id);
                    });

                    actions.appendChild(claimButton);
                }

                details.appendChild(name);
                details.appendChild(rarity);
                details.appendChild(description);
                details.appendChild(status);
                details.appendChild(actions);

                card.appendChild(image);
                card.appendChild(details);

                grid.appendChild(card);
            });

            group.appendChild(grid);
            backgroundGallery.appendChild(group);
        });
    }


    /* =====================================
       BACKGROUND PREVIEW
    ===================================== */

    function previewBackground(background) {
        if (!backgroundPreview) return;

        backgroundPreview.innerHTML = "";

        const imageUrl =
            safeImageUrl(background.image_url) ||
            safeImageUrl(background.thumbnail_url);

        if (imageUrl) {
            const image = document.createElement("img");
            image.src = imageUrl;
            image.alt = background.name;

            backgroundPreview.appendChild(image);
        }

        const label = document.createElement("div");
        label.className = "fa-background-preview-label";

        const title = document.createElement("strong");
        title.textContent = background.name;

        const subtitle = document.createElement("span");
        subtitle.textContent =
            `${background.rarity.toUpperCase()} BACKGROUND`;

        label.appendChild(title);
        label.appendChild(subtitle);

        backgroundPreview.appendChild(label);
    }


    /* =====================================
       CLAIM BACKGROUND
    ===================================== */

    async function claimBackground(releaseId) {
        const client = window.supabaseClient;

        if (!client) return;

        try {
            const {
                data: { user },
                error: authError
            } = await client.auth.getUser();

            if (authError) throw authError;

            if (!user) {
                alert("Please sign in to claim backgrounds.");
                return;
            }

            const { data, error } = await client.rpc(
                "claim_background",
                { p_release_id: releaseId }
            );

            if (error) throw error;

            if (data?.status === "claimed") {
                alert("Background successfully claimed.");
            } else if (data?.status === "already_owned") {
                alert("You already own this background.");
            } else {
                alert("The background could not be claimed.");
            }

            await loadBackgrounds();

        } catch (error) {
            console.error("FA background claim failed:", error);
            alert(error.message || "Could not claim this background.");
        }
    }


    /* =====================================
       EQUIP BACKGROUND
    ===================================== */

    async function equipBackground(backgroundId) {
        const client = window.supabaseClient;

        if (!client) return;

        try {
            const {
                data: { user },
                error: authError
            } = await client.auth.getUser();

            if (authError) throw authError;

            if (!user) {
                alert("Please sign in to equip backgrounds.");
                return;
            }

            if (!ownedBackgrounds.has(backgroundId)) {
                throw new Error("You do not own this background.");
            }

            const { error } = await client
                .from("user_background_equipped")
                .upsert(
                    {
                        user_id: user.id,
                        background_id: backgroundId,
                        updated_at: new Date().toISOString()
                    },
                    { onConflict: "user_id" }
                );

            if (error) throw error;

            equippedBackgroundId = backgroundId;

            const selected = backgroundData.find(
                item => item.id === backgroundId
            );

            applyEquippedBackground(selected?.image_url);

            renderBackgrounds();

        } catch (error) {
            console.error("FA background equip failed:", error);
            alert(error.message || "Could not equip this background.");
        }
    }



    /* =====================================
       OPEN / CLOSE SETTINGS
    ===================================== */

    function openSettings() {
        settingsPanel.hidden = false;
        document.body.classList.add("fa-settings-open");

        syncSettingsControls();
        loadBackgrounds();
    }

    function closeSettings() {
        settingsPanel.hidden = true;
        document.body.classList.remove("fa-settings-open");
    }

    document.getElementById("faCloseSettings")
        ?.addEventListener("click", closeSettings);

    document.getElementById("faDoneSettings")
        ?.addEventListener("click", closeSettings);

    settingsPanel.addEventListener("click", event => {
        if (event.target === settingsPanel) {
            closeSettings();
        }
    });

    document.getElementById("faResetSettings")
        ?.addEventListener("click", () => {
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

    
    // Open settings from the account dropdown.
    const settingsLink = accountDropdown.querySelector(
        'a[href$="/account/settings/"]'
    );

    if (settingsLink) {
        settingsLink.addEventListener("click", event => {
            event.preventDefault();

            closeAccountMenu();
            openSettings();
        });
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

if (window.supabaseClient) {

    window.supabaseClient.auth.onAuthStateChange(() => {

        setTimeout(() => {
            loadAccount();
            loadEquippedBackground();

            if (!settingsPanel.hidden) {
                loadBackgrounds();
            }
        }, 0);

    });

}

/* Initial account and background loading */
loadAccount();
loadEquippedBackground();

});
