/* =========================================
   FICTIONAL ARCHIVE
   SETTINGS UI
========================================= */

const FA_SETTINGS_KEY = "fa_settings";

const FA_DEFAULT_SETTINGS = {
    theme: "dark",
    accent: "gold",
    density: "comfortable",
    corners: "default",
    textSize: "medium",
    reducedMotion: false,
    highContrast: false,
    timelineOrder: "chronological",
    spoilerMode: "enabled"
};

let faSettings = {
    ...FA_DEFAULT_SETTINGS,
    ...JSON.parse(localStorage.getItem(FA_SETTINGS_KEY) || "{}")
};

let faSettingsUser = null;
let faBackgrounds = [];
let faOwnedBackgrounds = [];
let faEquippedBackground = null;
let faBackgroundFilter = "all";


/* =========================================
   SAVE AND APPLY PREFERENCES
========================================= */

function faApplySettings() {
    const attributes = {
        "data-fa-theme": faSettings.theme,
        "data-fa-accent": faSettings.accent,
        "data-fa-density": faSettings.density,
        "data-fa-corners": faSettings.corners,
        "data-fa-text-size": faSettings.textSize,
        "data-fa-reduced-motion": String(faSettings.reducedMotion),
        "data-fa-high-contrast": String(faSettings.highContrast)
    };

    [document.documentElement, document.body].forEach(element => {
        Object.entries(attributes).forEach(([key, value]) => {
            element.setAttribute(key, value);
        });
    });
}


function faSaveSettings() {
    localStorage.setItem(FA_SETTINGS_KEY, JSON.stringify(faSettings));

    faApplySettings();

    const status = document.getElementById("settingsSaveStatus");

    if (status) {
        status.textContent = "PREFERENCES SAVED";

        clearTimeout(status._timer);

        status._timer = setTimeout(() => {
            status.textContent = "ALL CHANGES SAVED LOCALLY";
        }, 1500);
    }
}


/* =========================================
   NAVIGATION
========================================= */

function faInitialiseSettingsNavigation() {
    const buttons = document.querySelectorAll("[data-settings-section]");
    const panels = document.querySelectorAll(".settings-panel");

    buttons.forEach(button => {
        button.addEventListener("click", () => {
            const target = button.dataset.settingsSection;

            buttons.forEach(item => {
                item.classList.toggle("active", item === button);
            });

            panels.forEach(panel => {
                panel.classList.toggle(
                    "active",
                    panel.id === `settings-${target}`
                );
            });
        });
    });
}


/* =========================================
   THEME AND ACCENT BUTTONS
========================================= */

function faUpdateThemeButtons() {
    document.querySelectorAll("[data-theme]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.theme === faSettings.theme
        );
    });

    document.querySelectorAll("[data-accent]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.accent === faSettings.accent
        );
    });
}


function faInitialiseThemeButtons() {
    document.querySelectorAll("[data-theme]").forEach(button => {
        button.addEventListener("click", () => {
            faSettings.theme = button.dataset.theme;

            faSaveSettings();
            faUpdateThemeButtons();
        });
    });

    document.querySelectorAll("[data-accent]").forEach(button => {
        button.addEventListener("click", () => {
            faSettings.accent = button.dataset.accent;

            faSaveSettings();
            faUpdateThemeButtons();
        });
    });
}


/* =========================================
   PREFERENCE CONTROLS
========================================= */

function faInitialisePreferenceControls() {
    const controls = {
        settingDensity: "density",
        settingCorners: "corners",
        settingTextSize: "textSize",
        settingTimelineOrder: "timelineOrder",
        settingSpoilers: "spoilerMode",
        settingReducedMotion: "reducedMotion",
        settingHighContrast: "highContrast"
    };

    Object.entries(controls).forEach(([id, key]) => {
        const element = document.getElementById(id);

        if (!element) return;

        if (element.type === "checkbox") {
            element.checked = Boolean(faSettings[key]);

            element.addEventListener("change", () => {
                faSettings[key] = element.checked;
                faSaveSettings();
            });
        } else {
            element.value = faSettings[key];

            element.addEventListener("change", () => {
                faSettings[key] = element.value;
                faSaveSettings();
            });
        }
    });
}


/* =========================================
   RESET PREFERENCES
========================================= */

function faResetPreferences() {
    if (!confirm("Reset all appearance and archive preferences?")) {
        return;
    }

    faSettings = { ...FA_DEFAULT_SETTINGS };

    localStorage.setItem(
        FA_SETTINGS_KEY,
        JSON.stringify(faSettings)
    );

    faApplySettings();

    document.querySelectorAll("[data-theme]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.theme === faSettings.theme
        );
    });

    document.querySelectorAll("[data-accent]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.accent === faSettings.accent
        );
    });

    faInitialisePreferenceValues();

    document.getElementById("settingsSaveStatus").textContent =
        "PREFERENCES RESET";
}


function faInitialisePreferenceValues() {
    const controls = {
        settingDensity: "density",
        settingCorners: "corners",
        settingTextSize: "textSize",
        settingTimelineOrder: "timelineOrder",
        settingSpoilers: "spoilerMode",
        settingReducedMotion: "reducedMotion",
        settingHighContrast: "highContrast"
    };

    Object.entries(controls).forEach(([id, key]) => {
        const element = document.getElementById(id);

        if (!element) return;

        if (element.type === "checkbox") {
            element.checked = Boolean(faSettings[key]);
        } else {
            element.value = faSettings[key];
        }
    });
}


/* =========================================
   SUPABASE ACCOUNT
========================================= */

function faGetClient() {
    return window.supabaseClient || null;
}


async function faLoadSettingsAccount() {
    const client = faGetClient();

    if (!client) return;

    const { data, error } = await client.auth.getUser();

    if (error || !data.user) return;

    faSettingsUser = data.user;

    const { data: profile } = await client
        .from("profiles")
        .select("username, display_name, avatar_url")
        .eq("id", faSettingsUser.id)
        .maybeSingle();

    const name =
        profile?.display_name ||
        profile?.username ||
        faSettingsUser.email?.split("@")[0] ||
        "Archive User";

    document.getElementById("settingsAccountName").textContent = name;

    document.getElementById("settingsAccountEmail").textContent =
        faSettingsUser.email || "";

    const avatar = document.getElementById("settingsAccountAvatar");

    if (profile?.avatar_url) {
        const image = document.createElement("img");

        image.src = profile.avatar_url;
        image.alt = "Profile picture";

        image.onerror = () => {
            avatar.textContent = name.charAt(0).toUpperCase();
        };

        avatar.replaceChildren(image);
    } else {
        avatar.textContent = name.charAt(0).toUpperCase();
    }

    await faLoadBackgrounds();
}


/* =========================================
   BACKGROUND COLLECTION
========================================= */

async function faLoadBackgrounds() {
    const client = faGetClient();
    const grid = document.getElementById("settingsBackgroundGrid");

    if (!client || !faSettingsUser) {
        grid.innerHTML = `
            <div class="settings-empty">
                Sign in to access your background collection.
            </div>
        `;
        return;
    }

    grid.innerHTML = `
        <div class="settings-loading">
            LOADING COLLECTION...
        </div>
    `;

    const [backgroundResult, ownershipResult, equippedResult] =
        await Promise.all([
            client
                .from("backgrounds")
                .select("*, background_collections(name), background_releases(*)")
                .eq("is_published", true),

            client
                .from("user_backgrounds")
                .select("background_id, claimed_at"),

            client
                .from("user_background_equipped")
                .select("background_id")
                .eq("user_id", faSettingsUser.id)
                .maybeSingle()
        ]);

    if (backgroundResult.error) {
        console.error("Background query:", backgroundResult.error);

        grid.innerHTML = `
            <div class="settings-empty">
                Unable to load backgrounds. Check your Supabase policies.
            </div>
        `;
        return;
    }

    if (ownershipResult.error) {
        console.error("Ownership query:", ownershipResult.error);

        grid.innerHTML = `
            <div class="settings-empty">
                Unable to load your collection.
            </div>
        `;
        return;
    }

    if (equippedResult.error) {
        console.error("Equipped background query:", equippedResult.error);
    }

    faBackgrounds = backgroundResult.data || [];
    faOwnedBackgrounds = ownershipResult.data || [];
    faEquippedBackground = equippedResult.data?.background_id || null;

    faUpdateCollectionCounters();
    faRenderBackgrounds();
}


/* =========================================
   BACKGROUND STATUS
========================================= */

function faGetBackgroundStatus(background) {
    const owned = faOwnedBackgrounds.some(item =>
        item.background_id === background.id
    );

    if (owned) return "owned";

    const now = Date.now();

    const releases = background.background_releases || [];

    const available = releases.some(release =>
        release.is_active &&
        ["limited_time", "event", "permanent"].includes(release.unlock_type) &&
        new Date(release.release_start).getTime() <= now &&
        (!release.release_end ||
            new Date(release.release_end).getTime() >= now) &&
        (release.max_claims === null ||
            release.claimed_count < release.max_claims)
    );

    if (available) return "available";

    const upcoming = releases.some(release =>
        release.is_active &&
        new Date(release.release_start).getTime() > now
    );

    if (upcoming) return "upcoming";

    return "expired";
}


function faGetClaimableRelease(background) {
    const now = Date.now();

    return (background.background_releases || []).find(release =>
        release.is_active &&
        ["limited_time", "event", "permanent"].includes(release.unlock_type) &&
        new Date(release.release_start).getTime() <= now &&
        (!release.release_end ||
            new Date(release.release_end).getTime() >= now) &&
        (release.max_claims === null ||
            release.claimed_count < release.max_claims)
    );
}


/* =========================================
   COLLECTION COUNTERS
========================================= */

function faUpdateCollectionCounters() {
    const ownedCount = faOwnedBackgrounds.length;

    const availableCount = faBackgrounds.filter(background =>
        faGetBackgroundStatus(background) === "available"
    ).length;

    document.getElementById("backgroundOwnedCount").textContent =
        ownedCount;

    document.getElementById("backgroundAvailableCount").textContent =
        availableCount;
}


/* =========================================
   SAFE TEXT HELPERS
========================================= */

function faEscapeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


/* =========================================
   RENDER BACKGROUNDS
========================================= */

function faRenderBackgrounds() {
    const grid = document.getElementById("settingsBackgroundGrid");

    const filtered = faBackgrounds.filter(background => {
        const status = faGetBackgroundStatus(background);

        if (faBackgroundFilter === "all") return true;
        if (faBackgroundFilter === "available") return status === "available";
        if (faBackgroundFilter === "owned") return status === "owned";

        return status === "expired" || status === "upcoming";
    });

    if (!filtered.length) {
        grid.innerHTML = `
            <div class="settings-empty">
                No backgrounds found in this category.
            </div>
        `;
        return;
    }

    grid.replaceChildren();

    filtered.forEach(background => {
        const status = faGetBackgroundStatus(background);
        const release = faGetClaimableRelease(background);
        const equipped = faEquippedBackground === background.id;

        const collectionName =
            background.background_collections?.name ||
            "ARCHIVE COLLECTION";

        const card = document.createElement("article");
        card.className = "settings-background-card";

        const image = document.createElement("div");
        image.className = "settings-background-image";

        image.style.backgroundImage =
            `url("${background.thumbnail_url || background.image_url}")`;

        const rarity = document.createElement("span");
        rarity.className = "settings-background-rarity";
        rarity.textContent = background.rarity || "Common";

        image.appendChild(rarity);

        const details = document.createElement("div");
        details.className = "settings-background-details";

        const title = document.createElement("h3");
        title.textContent = background.name;

        const description = document.createElement("p");
        description.textContent =
            background.description || "No description available.";

        const meta = document.createElement("div");
        meta.className = "settings-background-meta";
        meta.textContent = `${collectionName} · ${status.toUpperCase()}`;

        const button = document.createElement("button");
        button.className = "settings-background-button";

        if (status === "available" && release) {
            button.textContent = "CLAIM BACKGROUND";

            button.addEventListener("click", () => {
                faClaimBackground(release.id, button);
            });

        } else if (status === "owned" && equipped) {
            button.textContent = "CURRENTLY EQUIPPED";
            button.classList.add("secondary");
            button.disabled = true;

        } else if (status === "owned") {
            button.textContent = "EQUIP BACKGROUND";

            button.addEventListener("click", () => {
                faEquipBackground(background.id, button);
            });

        } else if (status === "upcoming") {
            button.textContent = "COMING SOON";
            button.classList.add("secondary");
            button.disabled = true;

        } else {
            button.textContent = "NOT AVAILABLE";
            button.classList.add("secondary");
            button.disabled = true;
        }

        details.append(title, description, meta, button);
        card.append(image, details);
        grid.appendChild(card);
    });
}


/* =========================================
   CLAIM BACKGROUND
========================================= */

async function faClaimBackground(releaseId, button) {
    const client = faGetClient();

    if (!client || !faSettingsUser) {
        alert("Please sign in to claim backgrounds.");
        return;
    }

    button.disabled = true;
    button.textContent = "CLAIMING...";

    const { data, error } = await client.rpc("claim_background", {
        p_release_id: releaseId
    });

    if (error) {
        console.error("Claim error:", error);

        alert(error.message || "Unable to claim this background.");

        button.disabled = false;
        button.textContent = "CLAIM BACKGROUND";
        return;
    }

    if (data?.status === "already_owned") {
        alert("You already own this background.");
    } else {
        alert("Background successfully added to your collection!");
    }

    await faLoadBackgrounds();
}


/* =========================================
   EQUIP BACKGROUND
========================================= */

async function faEquipBackground(backgroundId, button) {
    const client = faGetClient();

    if (!client || !faSettingsUser) return;

    button.disabled = true;
    button.textContent = "EQUIPPING...";

    const { error } = await client
        .from("user_background_equipped")
        .upsert({
            user_id: faSettingsUser.id,
            background_id: backgroundId,
            updated_at: new Date().toISOString()
        }, {
            onConflict: "user_id"
        });

    if (error) {
        console.error("Equip error:", error);

        alert(error.message || "Unable to equip background.");

        button.disabled = false;
        button.textContent = "EQUIP BACKGROUND";
        return;
    }

    faEquippedBackground = backgroundId;

    localStorage.setItem("fa_equipped_background", backgroundId);

    await faLoadBackgrounds();
}


/* =========================================
   COLLECTION FILTERS
========================================= */

function faInitialiseBackgroundFilters() {
    document.querySelectorAll("[data-background-filter]").forEach(button => {
        button.addEventListener("click", () => {
            faBackgroundFilter = button.dataset.backgroundFilter;

            document.querySelectorAll("[data-background-filter]").forEach(tab => {
                tab.classList.toggle("active", tab === button);
            });

            faRenderBackgrounds();
        });
    });
}


/* =========================================
   SIGN OUT
========================================= */

function faInitialiseSignOut() {
    document.getElementById("settingsSignOut")
        ?.addEventListener("click", async () => {

            const client = faGetClient();

            if (!client) return;

            if (!confirm("Are you sure you want to sign out?")) return;

            const { error } = await client.auth.signOut();

            if (error) {
                alert(error.message);
                return;
            }

            window.location.href = "../login/";
        });
}


/* =========================================
   INITIALISE
========================================= */

document.addEventListener("DOMContentLoaded", async () => {

    faApplySettings();

    faInitialiseSettingsNavigation();
    faInitialiseThemeButtons();
    faInitialisePreferenceControls();
    faInitialiseBackgroundFilters();
    faInitialiseSignOut();

    faUpdateThemeButtons();

    document.getElementById("resetAllSettings")
        ?.addEventListener("click", faResetPreferences);

    await faLoadSettingsAccount();

});
