
/* =========================================
   FICTIONAL ARCHIVE
   SHARED TIMELINE ENGINE
========================================= */


/* =========================================
   DATABASE ACCESS
========================================= */

window.TimelineEngine = {


    /* =====================================
       GET ONE TIMELINE
    ===================================== */

    async getTimeline(slug) {

        if (!window.supabaseClient) {
            throw new Error("Supabase client unavailable.");
        }

        const { data, error } = await window.supabaseClient
            .from("timelines")
            .select("*")
            .eq("slug", slug)
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!data) {
            throw new Error(`Timeline "${slug}" not found.`);
        }

        return data;
    },


    /* =====================================
       GET ALL PUBLISHED TIMELINES
    ===================================== */

    async getAllTimelines() {

        if (!window.supabaseClient) {
            throw new Error("Supabase client unavailable.");
        }

        const { data, error } = await window.supabaseClient
            .from("timelines")
            .select("*")
            .eq("status", "published");

        if (error) {
            throw error;
        }

        return data || [];
    },


    /* =====================================
       GET TIMELINE EVENTS
    ===================================== */

    async getEvents(timelineId) {

        if (!window.supabaseClient) {
            throw new Error("Supabase client unavailable.");
        }

        const { data, error } = await window.supabaseClient
            .from("timeline_events")
            .select("*")
            .eq("timeline_id", timelineId);

        if (error) {
            throw error;
        }

        return data || [];
    },


    /* =====================================
       LOAD TIMELINE
    ===================================== */

    async load(slug) {

        const timeline = await this.getTimeline(slug);

        const events = await this.getEvents(timeline.id);

        return {
            timeline,
            events: events.map(event => this.normalizeEvent(event))
        };
    },


    /* =====================================
       USER AUTHENTICATION
    ===================================== */

    async getCurrentUser() {

        if (!window.supabaseClient) {
            return null;
        }

        const { data, error } =
            await window.supabaseClient.auth.getUser();

        if (error) {
            throw error;
        }

        return data.user || null;
    },


    /* =====================================
       GET USER TIMELINE PROGRESS
    ===================================== */

    async getUserProgress(eventIds) {

        const user = await this.getCurrentUser();

        if (!user || !eventIds.length) {
            return {};
        }

        const ids = eventIds.map(Number);

        const { data, error } = await window.supabaseClient
            .from("user_timeline_progress")
            .select("event_id, status")
            .eq("user_id", user.id)
            .in("event_id", ids);

        if (error) {
            throw error;
        }

        const progress = {};

        (data || []).forEach(entry => {
            progress[String(entry.event_id)] = entry.status;
        });

        return progress;
    },

/* =====================================
   GET ALL USER PROGRESS
===================================== */

async getAllUserProgress() {

    const user = await this.getCurrentUser();

    if (!user) {
        return [];
    }

    const { data, error } = await window.supabaseClient
        .from("user_timeline_progress")
        .select("event_id, status, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });

    if (error) {
        throw error;
    }

    return data || [];
},
    /* =====================================
       UPDATE USER TIMELINE PROGRESS
    ===================================== */

  /* =====================================
   UPDATE USER TIMELINE PROGRESS
===================================== */

async setEventProgress(eventId, status) {

    const user = await this.getCurrentUser();

    if (!user) {
        throw new Error("You must be signed in to track progress.");
    }

    const allowedStatuses = [
        "unwatched",
        "watching",
        "watched"
    ];

    if (!allowedStatuses.includes(status)) {
        throw new Error("Invalid viewing progress status.");
    }

    const numericEventId = Number(eventId);

    if (!Number.isSafeInteger(numericEventId) || numericEventId <= 0) {
        throw new Error("Invalid event ID.");
    }

    const { error } = await window.supabaseClient
        .from("user_timeline_progress")
        .upsert(
            {
                user_id: user.id,
                event_id: numericEventId,
                status: status,
                updated_at: new Date().toISOString()
            },
            {
                onConflict: "user_id,event_id"
            }
        );

    if (error) {
        throw error;
    }

    return status;
},
    /* =====================================
       NORMALISE EVENT DATA
    ===================================== */

    normalizeEvent(event) {

        const chronologySort = event.chronology_sort;

        return {

            id: String(event.id),

            title: event.title || "Untitled Record",

            type: event.event_type || "unknown",

            description:
                event.description || "No description available.",

            chronologyLabel:
                event.chronology_label || null,

            chronologySort:
                chronologySort !== null &&
                chronologySort !== undefined &&
                Number.isFinite(Number(chronologySort))
                    ? Number(chronologySort)
                    : null,

            releaseDate: event.release_date || null,

            franchiseId: event.franchise_id ?? null,

            realityId: event.reality_id ?? null,

            entityId: event.entity_id ?? null,

            imageUrl: event.image_url || null,

            status: event.status || "draft"

        };
    },


    /* =====================================
       CHRONOLOGICAL SORTING
    ===================================== */

    sortChronologically(events) {

        return [...events].sort((a, b) => {

            if (a.chronologySort === null) return 1;
            if (b.chronologySort === null) return -1;

            return a.chronologySort - b.chronologySort;

        });
    },


    /* =====================================
       RELEASE SORTING
    ===================================== */

    sortByRelease(events) {

        return [...events].sort((a, b) => {

            if (!a.releaseDate) return 1;
            if (!b.releaseDate) return -1;

            return a.releaseDate.localeCompare(b.releaseDate);

        });
    }

};
