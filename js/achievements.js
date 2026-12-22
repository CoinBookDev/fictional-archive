
/* =========================================
   FICTIONAL ARCHIVE
   ACHIEVEMENT GALLERY
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const client = window.supabaseClient;
    const grid = document.getElementById("achievementGrid");
    const filter = document.getElementById("achievementFilter");

    if (!grid || !filter) return;

    let achievements = [];
    let selectedAchievement = null;
    let unlockedIds = new Set();

    const iconMap = {
        trophy: "♜",
        archive: "▤",
        users: "♟",
        star: "★",
        shield: "⬡",
        film: "▣",
        globe: "◎",
        crown: "♛",
        book: "▤",
        flag: "⚑",
        question: "?"
    };

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }


    /* =====================================
       CREATE DETAIL PANEL
    ===================================== */

    function createDetailPanel() {

        if (document.getElementById("achievementDetailOverlay")) {
            return;
        }

        const overlay = document.createElement("div");

        overlay.id = "achievementDetailOverlay";
        overlay.className = "achievement-detail-overlay";

        overlay.innerHTML = `
            <div class="achievement-detail-panel"
                 role="dialog"
                 aria-modal="true"
                 aria-labelledby="achievementDetailTitle">

                <button
                    class="achievement-detail-close"
                    id="achievementDetailClose"
                    aria-label="Close achievement details">
                    ×
                </button>

                <div id="achievementDetailContent"></div>

            </div>
        `;

        document.body.appendChild(overlay);

        overlay.addEventListener("click", event => {
            if (event.target === overlay) {
                closeDetailPanel();
            }
        });

        document.getElementById(
            "achievementDetailClose"
        ).addEventListener("click", closeDetailPanel);

        document.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                closeDetailPanel();
            }
        });
    }


    function closeDetailPanel() {

        const overlay = document.getElementById(
            "achievementDetailOverlay"
        );

        if (overlay) {
            overlay.classList.remove("active");
        }

        selectedAchievement = null;
    }


    /* =====================================
       LOAD ACHIEVEMENTS
    ===================================== */

    async function loadAchievements() {

        grid.innerHTML = `
            <p class="achievement-loading">
                Connecting to the archive...
            </p>
        `;

        try {

            if (!client) {
                throw new Error("Supabase client unavailable.");
            }

            const {
                data: { user },
                error: authError
            } = await client.auth.getUser();

            if (authError) throw authError;

            if (!user) {
                grid.innerHTML = `
                    <div class="achievement-empty">
                        Sign in to view your achievements.
                    </div>
                `;
                return;
            }

            const [
                galleryResult,
                inventoryResult
            ] = await Promise.all([

                client.rpc("fa_get_achievement_gallery"),

                client
                    .from("user_cosmetics")
                    .select("cosmetic_id", {
                        count: "exact",
                        head: true
                    })
                    .eq("user_id", user.id)

            ]);

            if (galleryResult.error) {
                throw galleryResult.error;
            }

            if (inventoryResult.error) {
                throw inventoryResult.error;
            }

            achievements = galleryResult.data || [];

            unlockedIds = new Set(
                achievements
                    .filter(item => item.unlocked_at)
                    .map(item => item.id)
            );

            createDetailPanel();

            renderAchievements(inventoryResult.count || 0);

        } catch (error) {

            console.error("FA achievements error:", error);

            grid.innerHTML = `
                <div class="achievement-empty">
                    Unable to load achievements.
                    <br>
                    <small>${escapeHTML(error.message)}</small>
                </div>
            `;

        }
    }


    /* =====================================
       ACHIEVEMENT FILTERING
    ===================================== */

    function getVisibleAchievements() {

        return achievements.filter(item => {

            const earned = unlockedIds.has(item.id);

            if (filter.value === "unlocked") {
                return earned;
            }

            if (filter.value === "locked") {
                return !earned;
            }

            if (filter.value === "event") {
                return item.achievement_type === "event";
            }

            return true;

        });

    }


    /* =====================================
       RENDER GALLERY
    ===================================== */

    function renderAchievements(rewardCount = 0) {

        const visible = getVisibleAchievements();

        const unlockedCount = unlockedIds.size;

        const available = achievements.filter(item =>
            item.achievement_type !== "secret" ||
            unlockedIds.has(item.id)
        ).length;

        const completion = available
            ? Math.round((unlockedCount / available) * 100)
            : 0;

        document.getElementById(
            "achievementUnlockedCount"
        ).textContent = unlockedCount;

        document.getElementById(
            "achievementTotalCount"
        ).textContent = available;

        document.getElementById(
            "achievementCompletion"
        ).textContent = `${completion}%`;

        document.getElementById(
            "achievementRewardCount"
        ).textContent = rewardCount;

        if (!visible.length) {

            grid.innerHTML = `
                <div class="achievement-empty">
                    No achievements found.
                </div>
            `;

            return;
        }

        grid.innerHTML = visible.map(item => {

            const earned = unlockedIds.has(item.id);
            const secret = item.achievement_type === "secret" && !earned;

            const icon = secret
                ? "?"
                : iconMap[item.icon] || item.icon || "★";

            const title = secret
                ? "Secret achievement"
                : item.name;

            const description = secret
                ? "A hidden achievement."
                : item.description;

            return `
                <button
                    type="button"
                    class="
                        achievement-tile
                        ${earned ? "unlocked" : "locked"}
                        ${secret ? "secret" : ""}
                    "
                    data-achievement-id="${escapeHTML(item.id)}"
                    title="${escapeHTML(title)}: ${escapeHTML(description)}"
                    aria-label="${escapeHTML(title)}">

                    <span class="achievement-tile-icon">
                        ${escapeHTML(icon)}
                    </span>

                    <span class="achievement-tile-indicator">
                        ${earned ? "✓" : ""}
                    </span>

                </button>
            `;

        }).join("");

        grid.querySelectorAll(".achievement-tile").forEach(tile => {

            tile.addEventListener("click", () => {
                openDetailPanel(tile.dataset.achievementId);
            });

        });

    }


    /* =====================================
       LOAD REWARD DETAILS
    ===================================== */

    async function getRewards(achievementId) {

        const { data, error } = await client
            .from("achievement_rewards")
            .select("cosmetic_id, collection_id")
            .eq("achievement_id", achievementId);

        if (error) {
            console.error("Achievement reward error:", error);
            return [];
        }

        const rewards = data || [];

        const cosmeticIds = rewards
            .map(item => item.cosmetic_id)
            .filter(Boolean);

        const collectionIds = rewards
            .map(item => item.collection_id)
            .filter(Boolean);

        let result = [];

        if (cosmeticIds.length) {

            const { data: cosmetics } = await client
                .from("cosmetics")
                .select("id, name, cosmetic_type, rarity")
                .in("id", cosmeticIds);

            result.push(...(cosmetics || []));

        }

        if (collectionIds.length) {

            const { data: collections } = await client
                .from("cosmetic_collections")
                .select("id, name, description")
                .in("id", collectionIds);

            for (const collection of collections || []) {

                result.push({
                    name: collection.name,
                    cosmetic_type: "collection",
                    description: collection.description
                });

            }

        }

        return result;
    }


    /* =====================================
       DETAIL PANEL
    ===================================== */

    async function openDetailPanel(id) {

        const item = achievements.find(
            achievement => achievement.id === id
        );

        if (!item) return;

        selectedAchievement = item;

        const earned = unlockedIds.has(item.id);
        const secret = item.achievement_type === "secret" && !earned;

        const overlay = document.getElementById(
            "achievementDetailOverlay"
        );

        const content = document.getElementById(
            "achievementDetailContent"
        );

        overlay.classList.add("active");

        content.innerHTML = `
            <div class="achievement-detail-loading">
                Loading achievement details...
            </div>
        `;

        let progress = 0;
        let target = 0;
        let progressLabel = "Special achievement";

        if (!secret) {

            if (item.rule_type === "timeline_events_watched") {

                progress = Number(item.watched_events_count || 0);
                target = Number(item.rule_value || 0);

                progressLabel = `${Math.min(progress, target)} / ${target} events watched`;

            } else if (
                item.rule_type === "all_required_events_watched"
            ) {

                progress = Number(item.watched_required_events_count || 0);
                target = Number(item.required_events_count || 0);

                progressLabel = `${progress} / ${target} required events watched`;

            } else if (item.achievement_type === "event") {

                progressLabel = earned
                    ? "Event achievement completed"
                    : "Special event achievement";

            }

        }

        const percentage = target
            ? Math.min(100, Math.round((progress / target) * 100))
            : earned ? 100 : 0;

        const rewards = secret
            ? []
            : await getRewards(item.id);

        const dateText = item.unlocked_at
            ? new Date(item.unlocked_at).toLocaleDateString()
            : null;

        const icon = secret
            ? "?"
            : iconMap[item.icon] || item.icon || "★";

        content.innerHTML = `

            <div class="achievement-detail-icon ${earned ? "gold" : ""}">
                ${escapeHTML(icon)}
            </div>

            <span class="eyebrow">
                ${escapeHTML(secret ? "CLASSIFIED" : item.category)}
            </span>

            <h2 id="achievementDetailTitle">
                ${escapeHTML(secret ? "Unknown Achievement" : item.name)}
            </h2>

            <p class="achievement-detail-description">
                ${escapeHTML(secret
                    ? "This achievement has not yet been discovered."
                    : item.description)}
            </p>

            <div class="achievement-detail-status">
                <span class="${earned ? "status-earned" : "status-locked"}">
                    ${earned ? "ACHIEVEMENT UNLOCKED" : "NOT YET UNLOCKED"}
                </span>
                ${dateText ? `
                    <span>Unlocked ${escapeHTML(dateText)}</span>
                ` : ""}
            </div>

            ${!secret && target ? `

                <div class="achievement-detail-progress">

                    <div class="achievement-detail-progress-heading">
                        <span>PROGRESS</span>
                        <span>${percentage}%</span>
                    </div>

                    <div class="achievement-progress-track">
                        <div
                            class="achievement-progress-fill"
                            style="width:${earned ? 100 : percentage}%">
                        </div>
                    </div>

                    <p>${escapeHTML(progressLabel)}</p>

                </div>

            ` : ""}

            ${!secret && item.achievement_type === "event" ? `
                <div class="achievement-detail-requirement">
                    <span class="eyebrow">UNLOCK TYPE</span>
                    <p>Special event achievement. Awarded by an administrator.</p>
                </div>
            ` : ""}

            ${!secret ? `

                <div class="achievement-detail-rewards">

                    <span class="eyebrow">REWARDS</span>

                    ${rewards.length ? rewards.map(reward => `
                        <div class="achievement-reward-item">
                            <span class="reward-symbol">◇</span>
                            <div>
                                <strong>${escapeHTML(reward.name)}</strong>
                                <small>
                                    ${escapeHTML(
                                        reward.cosmetic_type === "collection"
                                            ? "Cosmetic collection"
                                            : reward.cosmetic_type
                                    )}
                                </small>
                            </div>
                        </div>
                    `).join("") : `
                        <p class="achievement-no-rewards">
                            No rewards attached.
                        </p>
                    `}

                </div>

            ` : ""}

        `;

    }


    /* =====================================
       FILTER EVENTS
    ===================================== */

    filter.addEventListener("change", () => {

        const rewardCount = document.getElementById(
            "achievementRewardCount"
        ).textContent;

        renderAchievements(Number(rewardCount) || 0);

    });


    /* =====================================
       INITIALIZE
    ===================================== */

    loadAchievements();

});
