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

function faReadSettings() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(FA_SETTINGS_KEY) || "{}"
        );

        return {
            ...FA_DEFAULT_SETTINGS,
            ...(saved && typeof saved === "object" ? saved : {})
        };
    } catch (error) {
        console.warn("Could not read saved settings:", error);
        return { ...FA_DEFAULT_SETTINGS };
    }
}

let faSettings = faReadSettings();

let faSettingsUser = null;
let faBackgrounds = [];
let faOwnedBackgrounds = [];
let faEquippedBackground = null;
let faBackgroundFilter = "all";


/* =========================================
   HELPERS
========================================= */

function faGetClient() {
    return window.supabaseClient || null;
}

function faElement(id) {
    return document.getElementById(id);
}

function faEscapeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function faGetReleases(background) {
    const releases = background.background_releases;

    if (!releases) return [];
    return Array.isArray(releases) ? releases : [releases];
}

function faIsReleaseInDateRange(release) {
    const now = Date.now();

    const start = release.release_start
        ? new Date(release.release_start).getTime()
        : 0;

    const end = release.release_end
        ? new Date(release.release_end).getTime()
        : Infinity;

    return (
        release.is_active === true &&
        start <= now &&
        end >= now
    );
}

function faHasClaimsRemaining(release) {
    return (
        release.max_claims === null ||
        release.max_claims === undefined ||
        Number(release.claimed_count || 0) < Number(release.max_claims)
    );
}

function faGetReleaseLabel(release) {
    const type = String(release?.unlock_type || "permanent")
        .toLowerCase();

    const labels = {
        limited_time: "LIMITED RELEASE",
        event: "EVENT RELEASE",
        permanent: "PERMANENT RELEASE",
        achievement: "ACHIEVEMENT",
        secret: "SECRET RELEASE"
    };

    return labels[type] || type.replaceAll("_", " ").toUpperCase();
}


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
        if (!element) return;

        Object.entries(attributes).forEach(([key, value]) => {
            element.setAttribute(key, value);
        });
    });
}

function faSaveSettings() {
    localStorage.setItem(
        FA_SETTINGS_KEY,
        JSON.stringify(faSettings)
    );

    faApplySettings();

    const status = faElement("settingsSaveStatus");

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
    const buttons = document.querySelectorAll(
        "[data-settings-section]"
    );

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

const FA_PREFERENCE_CONTROLS = {
    settingDensity: "density",
    settingCorners: "corners",
    settingTextSize: "textSize",
    settingTimelineOrder: "timelineOrder",
    settingSpoilers: "spoilerMode",
    settingReducedMotion: "reducedMotion",
    settingHighContrast: "highContrast"
};

function faInitialisePreferenceValues() {
    Object.entries(FA_PREFERENCE_CONTROLS).forEach(([id, key]) => {
        const element = faElement(id);
        if (!element) return;

        if (element.type === "checkbox") {
            element.checked = Boolean(faSettings[key]);
        } else {
            element.value = faSettings[key];
        }
    });
}

function faInitialisePreferenceControls() {
    Object.entries(FA_PREFERENCE_CONTROLS).forEach(([id, key]) => {
        const element = faElement(id);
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
    faUpdateThemeButtons();
    faInitialisePreferenceValues();

    const status = faElement("settingsSaveStatus");

    if (status) {
        status.textContent = "PREFERENCES RESET";
    }
}


/* =========================================
   ACCOUNT INFORMATION
========================================= */

async function faLoadSettingsAccount() {
    const client = faGetClient();

    if (!client) {
        console.error("Supabase client unavailable.");
        return;
    }

    const { data, error } = await client.auth.getUser();

    if (error || !data?.user) {
        console.warn("No signed-in user found.");
        return;
    }

    faSettingsUser = data.user;

    const { data: profile, error: profileError } = await client
        .from("profiles")
        .select("username, display_name, avatar_url")
        .eq("id", faSettingsUser.id)
        .maybeSingle();

    if (profileError) {
        console.error("Profile query:", profileError);
    }

    const name =
        profile?.display_name ||
        profile?.username ||
        faSettingsUser.email?.split("@")[0] ||
        "Archive User";

    const nameElement = faElement("settingsAccountName");
    const emailElement = faElement("settingsAccountEmail");
    const avatar = faElement("settingsAccountAvatar");

    if (nameElement) nameElement.textContent = name;
    if (emailElement) emailElement.textContent = faSettingsUser.email || "";

    if (avatar) {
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
    }

    await faLoadBackgrounds();
}


/* =========================================
   BACKGROUND COLLECTION
========================================= */

async function faLoadBackgrounds() {
    const client = faGetClient();
    const grid = faElement("settingsBackgroundGrid");

    if (!grid) return;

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

    const [
        backgroundResult,
        ownershipResult,
        equippedResult
    ] = await Promise.all([
        client
            .from("backgrounds")
            .select("*, background_collections(name), background_releases(*)")
            .eq("is_published", true),

        client
            .from("user_backgrounds")
            .select("background_id, claimed_at")
            .eq("user_id", faSettingsUser.id),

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
                Unable to load backgrounds. Check the backgrounds
                table and its access policies.
            </div>
        `;
        return;
    }

    if (ownershipResult.error) {
        console.error("Ownership query:", ownershipResult.error);

        grid.innerHTML = `
            <div class="settings-empty">
                Unable to load your collection. Check the
                user_backgrounds access policies.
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

    // Keep the locally cached ID in sync with Supabase.
    if (faEquippedBackground) {
        localStorage.setItem(
            "fa_equipped_background",
            faEquippedBackground
        );
    } else {
        localStorage.removeItem("fa_equipped_background");
    }

    faApplyEquippedBackground();
    faUpdateCollectionCounters();
    faRenderBackgrounds();
}


/* =========================================
   BACKGROUND STATUS
========================================= */

function faIsOwned(background) {
    return faOwnedBackgrounds.some(item =>
        String(item.background_id) === String(background.id)
    );
}

function faGetClaimableRelease(background) {
    return faGetReleases(background).find(release =>
        faIsReleaseInDateRange(release) &&
        faHasClaimsRemaining(release)
    ) || null;
}

function faGetBackgroundStatus(background) {
    if (faIsOwned(background)) {
        return "owned";
    }

    const releases = faGetReleases(background);

    if (faGetClaimableRelease(background)) {
        return "available";
    }

    const upcoming = releases.some(release => {
        if (!release.is_active || !release.release_start) {
            return false;
        }

        return new Date(release.release_start).getTime() > Date.now();
    });

    if (upcoming) return "upcoming";

    return "expired";
}


/* =========================================
   COLLECTION COUNTERS
========================================= */

function faUpdateCollectionCounters() {
    const ownedCount = faOwnedBackgrounds.length;

    const availableCount = faBackgrounds.filter(background =>
        faGetBackgroundStatus(background) === "available"
    ).length;

    const ownedElement = faElement("backgroundOwnedCount");
    const availableElement = faElement("backgroundAvailableCount");

    if (ownedElement) ownedElement.textContent = ownedCount;
    if (availableElement) availableElement.textContent = availableCount;
}


/* =========================================
   RENDER BACKGROUNDS
========================================= */

function faRenderBackgrounds() {
    const grid = faElement("settingsBackgroundGrid");
    if (!grid) return;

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
        const equipped =
            String(faEquippedBackground) === String(background.id);

        const collectionName =
            background.background_collections?.name ||
            "ARCHIVE COLLECTION";

        const card = document.createElement("article");
        card.className = "settings-background-card";

        const image = document.createElement("div");
        image.className = "settings-background-image";

        const imageUrl =
            background.thumbnail_url ||
            background.image_url;

        if (imageUrl) {
            image.style.backgroundImage =
                `url(${JSON.stringify(imageUrl)})`;
        }

        const rarity = document.createElement("span");
        rarity.className = "settings-background-rarity";
        rarity.textContent = background.rarity || "Common";

        image.appendChild(rarity);

        const details = document.createElement("div");
        details.className = "settings-background-details";

        const title = document.createElement("h3");
        title.textContent = background.name || "Untitled Background";

        const description = document.createElement("p");
        description.textContent =
            background.description || "No description available.";

        const meta = document.createElement("div");
        meta.className = "settings-background-meta";

        const releaseLabel = release
            ? faGetReleaseLabel(release)
            : status.toUpperCase();

        meta.textContent = `${collectionName} · ${releaseLabel}`;

        const button = document.createElement("button");
        button.className = "settings-background-button";

        if (status === "available" && release) {
            const unlockType = String(
                release.unlock_type || "permanent"
            ).toLowerCase();

            const labels = {
                limited_time: "CLAIM BACKGROUND",
                event: "CLAIM EVENT BACKGROUND",
                permanent: "CLAIM BACKGROUND",
                achievement: "UNLOCK ACHIEVEMENT",
                secret: "REVEAL SECRET BACKGROUND"
            };

            button.textContent =
                labels[unlockType] || "CLAIM BACKGROUND";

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

        alert(
            error.message ||
            "Unable to claim this background. Check the release requirements."
        );

        button.disabled = false;
        button.textContent = "TRY AGAIN";
        return;
    }

    const result = Array.isArray(data) ? data[0] : data;
    const resultStatus =
        typeof result === "string" ? result : result?.status;

    if (resultStatus === "already_owned") {
        alert("You already own this background.");
    } else if (
        resultStatus === "success" ||
        resultStatus === "claimed" ||
        resultStatus === "unlocked" ||
        resultStatus === undefined
    ) {
        alert("Background successfully added to your collection!");
    } else {
        alert(`Claim result: ${resultStatus}`);
    }

    await faLoadBackgrounds();
}


/* =========================================
   EQUIP BACKGROUND
========================================= */

async function faEquipBackground(backgroundId, button) {
    const client = faGetClient();

    if (!client || !faSettingsUser) return;

    // Never allow equipping a background that isn't owned.
    const owned = faOwnedBackgrounds.some(item =>
        String(item.background_id) === String(backgroundId)
    );

    if (!owned) {
        alert("You do not own this background.");
        return;
    }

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

    localStorage.setItem(
        "fa_equipped_background",
        backgroundId
    );

    faApplyEquippedBackground();
    await faLoadBackgrounds();
}


/* =========================================
   APPLY EQUIPPED BACKGROUND
========================================= */

function faApplyEquippedBackground() {
    const background = faBackgrounds.find(item =>
        String(item.id) === String(faEquippedBackground)
    );

    const imageUrl = background
        ? background.image_url || background.thumbnail_url
        : null;

    if (!imageUrl) {
        document.body.style.backgroundImage = "";
        document.body.style.backgroundAttachment = "";
        return;
    }

    // The image is layered with a dark overlay to keep text readable.
    const safeUrl = JSON.stringify(imageUrl);

    document.body.style.backgroundImage =
        `linear-gradient(rgba(7, 10, 16, 0.72), rgba(7, 10, 16, 0.88)), url(${safeUrl})`;

    document.body.style.backgroundAttachment = "fixed";
    document.body.style.backgroundPosition = "center";
    document.body.style.backgroundSize = "cover";
    document.body.style.backgroundRepeat = "no-repeat";
}


/* =========================================
   COLLECTION FILTERS
========================================= */

function faInitialiseBackgroundFilters() {
    document.querySelectorAll("[data-background-filter]")
        .forEach(button => {

            button.addEventListener("click", () => {
                faBackgroundFilter =
                    button.dataset.backgroundFilter;

                document.querySelectorAll("[data-background-filter]")
                    .forEach(tab => {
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
    faElement("settingsSignOut")
        ?.addEventListener("click", async () => {

            const client = faGetClient();
            if (!client) return;

            if (!confirm("Are you sure you want to sign out?")) {
                return;
            }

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

    faElement("resetAllSettings")
        ?.addEventListener("click", faResetPreferences);

    await faLoadSettingsAccount();
});
