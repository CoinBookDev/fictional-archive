
/* =========================================
   FICTIONAL ARCHIVE
   ACHIEVEMENTS
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const client = window.supabaseClient;

    const grid = document.getElementById("achievementGrid");

    if (!grid) return;

    if (!client) {
        grid.textContent = "Unable to connect to the archive.";
        return;
    }

    let achievements = [];
    let unlocked = [];
    let timelineCount = 0;

    const filter = document.getElementById("achievementFilter");

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    async function loadAchievements() {

        grid.textContent = "Loading achievements...";

        try {

            const {
                data: { user },
                error: authError
            } = await client.auth.getUser();

            if (authError) throw authError;

            if (!user) {
                grid.textContent =
                    "Sign in to view your achievements.";
                return;
            }

            const [
                achievementResult,
                unlockedResult,
                progressResult
            ] = await Promise.all([

                client
                    .from("achievements")
                    .select("*")
                    .eq("is_published", true),

                client
                    .from("user_achievements")
                    .select("achievement_id, unlocked_at")
                    .eq("user_id", user.id),

                client
                    .from("user_timeline_progress")
                    .select("event_id")
                    .eq("user_id", user.id)
                    .eq("status", "watched")

            ]);

            if (achievementResult.error) {
                throw achievementResult.error;
            }

            if (unlockedResult.error) {
                throw unlockedResult.error;
            }

            if (progressResult.error) {
                throw progressResult.error;
            }

            achievements = achievementResult.data || [];
            unlocked = unlockedResult.data || [];
            timelineCount = progressResult.data?.length || 0;

            renderAchievements();

        } catch (error) {

            console.error("FA achievements error:", error);

            grid.textContent =
                "Unable to load achievements.";

        }
    }


    function renderAchievements() {

        const unlockedIds = new Set(
            unlocked.map(item => item.achievement_id)
        );

        const visible = achievements.filter(item => {

            const earned = unlockedIds.has(item.id);

            if (
                item.achievement_type === "secret" &&
                !earned
            ) {
                return false;
            }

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

        const unlockedCount = unlocked.length;

        const totalCount = achievements.filter(item =>
            item.achievement_type !== "secret" ||
            unlockedIds.has(item.id)
        ).length;

        const completion = totalCount
            ? Math.round((unlockedCount / totalCount) * 100)
            : 0;

        document.getElementById(
            "achievementUnlockedCount"
        ).textContent = unlockedCount;

        document.getElementById(
            "achievementTotalCount"
        ).textContent = totalCount;

        document.getElementById(
            "achievementCompletion"
        ).textContent = `${completion}%`;

        document.getElementById(
            "achievementRewardCount"
        ).textContent = "—";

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

            let progress = 0;

            if (
                item.rule_type === "timeline_events_watched"
            ) {
                progress = Math.min(
                    timelineCount,
                    item.rule_value
                );
            }

            const percentage = item.rule_value
                ? Math.min(
                    100,
                    Math.round(
                        (progress / item.rule_value) * 100
                    )
                )
                : 0;

            const progressText = earned
                ? "COMPLETED"
                : item.achievement_type === "event"
                    ? "SPECIAL EVENT"
                    : item.rule_value
                        ? `${progress} / ${item.rule_value}`
                        : "NOT YET UNLOCKED";

            const date = unlocked.find(
                record => record.achievement_id === item.id
            )?.unlocked_at;

            const dateText = date
                ? new Date(date).toLocaleDateString()
                : "";

            return `
                <article class="
                    achievement-card
                    ${earned ? "unlocked" : "locked"}
                ">

                    <div class="achievement-icon">
                        <span>${escapeHTML(item.icon)}</span>
                    </div>

                    <div class="achievement-information">

                        <div class="achievement-category">
                            ${escapeHTML(item.category)}
                        </div>

                        <h3>${escapeHTML(item.name)}</h3>

                        <p>
                            ${escapeHTML(item.description)}
                        </p>

                        <div class="achievement-progress">

                            <div class="achievement-progress-label">
                                <span>${progressText}</span>
                                <span>${earned ? "100%" : percentage + "%"}</span>
                            </div>

                            <div class="achievement-progress-track">
                                <div
                                    class="achievement-progress-fill"
                                    style="width: ${
                                        earned ? 100 : percentage
                                    }%"
                                ></div>
                            </div>

                        </div>

                        <div class="achievement-footer">
                            <span>
                                ${earned ? "UNLOCKED" : "IN PROGRESS"}
                            </span>

                            <span>${escapeHTML(dateText)}</span>
                        </div>

                    </div>

                </article>
            `;

        }).join("");

    }


    filter.addEventListener("change", renderAchievements);

    loadAchievements();

});
