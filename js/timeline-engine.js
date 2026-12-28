/* =========================================
   FICTIONAL ARCHIVE
   SHARED TIMELINE ENGINE
========================================= */

window.TimelineEngine = {

    async getTimeline(slug) {
        if (!window.supabaseClient) {
            throw new Error("Supabase client unavailable.");
        }

        const { data, error } = await window.supabaseClient
            .from("timelines")
            .select("*")
            .eq("slug", slug)
            .maybeSingle();

        if (error) throw error;
        if (!data) throw new Error(`Timeline "${slug}" not found.`);
        return data;
    },

    async getAllTimelines() {
        if (!window.supabaseClient) {
            throw new Error("Supabase client unavailable.");
        }

        const { data, error } = await window.supabaseClient
            .from("timelines")
            .select("*")
            .eq("status", "published");

        if (error) throw error;
        return data || [];
    },

    async getEvents(timelineId) {
        if (!window.supabaseClient) {
            throw new Error("Supabase client unavailable.");
        }

        const { data, error } = await window.supabaseClient
            .from("timeline_events")
            .select("*")
            .eq("timeline_id", timelineId);

        if (error) throw error;
        return data || [];
    },
async getSubFranchises(franchiseIds) {
    if (!window.supabaseClient || !franchiseIds.length) {
        return [];
    }

    const uniqueIds = [...new Set(
        franchiseIds
            .filter(id => id !== null && id !== undefined)
            .map(Number)
    )];

    if (!uniqueIds.length) return [];

    const { data, error } = await window.supabaseClient
        .from("sub_franchises")
        .select("id, franchise_id, name, slug, description")
        .in("franchise_id", uniqueIds)
        .order("name");

    if (error) throw error;

    return data || [];
},
async load(slug) {
    const timeline = await this.getTimeline(slug);
    const rawEvents = await this.getEvents(timeline.id);

    const eventIds = rawEvents.map(event => Number(event.id));

    const franchiseIds = [
        ...new Set(
            rawEvents
                .map(event => event.franchise_id)
                .filter(id => id !== null && id !== undefined)
                .map(Number)
        )
    ];

    const subFranchises = await this.getSubFranchises(franchiseIds);

    let eventSubFranchises = [];

    if (eventIds.length) {
        const { data, error } = await window.supabaseClient
            .from("timeline_event_sub_franchises")
            .select("event_id, sub_franchise_id")
            .in("event_id", eventIds);

        if (error) throw error;

        eventSubFranchises = data || [];
    }

    const subFranchiseMap = {};

    eventSubFranchises.forEach(entry => {
        const eventId = String(entry.event_id);

        if (!subFranchiseMap[eventId]) {
            subFranchiseMap[eventId] = [];
        }

        subFranchiseMap[eventId].push(
            String(entry.sub_franchise_id)
        );
    });

    const events = rawEvents.map(event => ({
        ...this.normalizeEvent(event),
        subFranchiseIds: subFranchiseMap[String(event.id)] || []
    }));

    return {
        timeline,
        events,
        subFranchises
    };
},

    async getCurrentUser() {
        if (!window.supabaseClient) return null;

        const { data, error } =
            await window.supabaseClient.auth.getUser();

        if (error) throw error;
        return data.user || null;
    },

    async getUserProgress(eventIds) {
        const user = await this.getCurrentUser();

        if (!user || !eventIds.length) return {};

        const ids = eventIds.map(Number);

        const { data, error } = await window.supabaseClient
            .from("user_timeline_progress")
            .select("event_id, status")
            .eq("user_id", user.id)
            .in("event_id", ids);

        if (error) throw error;

        const progress = {};
        (data || []).forEach(entry => {
            progress[String(entry.event_id)] = entry.status;
        });

        return progress;
    },

    async getAllUserProgress() {
        const user = await this.getCurrentUser();
        if (!user) return [];

        const { data, error } = await window.supabaseClient
            .from("user_timeline_progress")
            .select("event_id, status, updated_at")
            .eq("user_id", user.id)
            .order("updated_at", { ascending: false });

        if (error) throw error;
        return data || [];
    },

    async setEventProgress(eventId, status) {
        const user = await this.getCurrentUser();

        if (!user) {
            throw new Error("You must be signed in to track progress.");
        }

        const allowedStatuses = ["unwatched", "watching", "watched"];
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
                    status,
                    updated_at: new Date().toISOString()
                },
                { onConflict: "user_id,event_id" }
            );

        if (error) throw error;
        return status;
    },

    normalizeEvent(event) {
        const chronologySort = event.chronology_sort;

        return {
            id: String(event.id),
            title: event.title || "Untitled Record",
            type: event.event_type || "unknown",
            description: event.description || "No description available.",
            chronologyLabel: event.chronology_label || null,
            chronologySort:
                chronologySort !== null &&
                chronologySort !== undefined &&
                Number.isFinite(Number(chronologySort))
                    ? Number(chronologySort)
                    : null,
releaseDate: event.release_date || null,

// Catalogue grouping metadata
phase: event.phase ?? null,
phaseName: event.phase_name || null,

franchiseId: event.franchise_id ?? null,
            realityId: event.reality_id ?? null,
            entityId: event.entity_id ?? null,
            imageUrl: event.image_url || null,
            status: event.status || "draft",

            // Episode grouping metadata
            seriesId: event.series_id === null || event.series_id === undefined
                ? null
                : String(event.series_id),
            seasonNumber: event.season_number === null || event.season_number === undefined
                ? null
                : Number(event.season_number),
            episodeNumber: event.episode_number === null || event.episode_number === undefined
                ? null
                : Number(event.episode_number)
        };
    },

    sortChronologically(events) {
        return [...events].sort((a, b) => {
            if (a.chronologySort === null && b.chronologySort === null) {
                return Number(a.id) - Number(b.id);
            }
            if (a.chronologySort === null) return 1;
            if (b.chronologySort === null) return -1;
            return a.chronologySort - b.chronologySort;
        });
    },

    sortByRelease(events) {
        return [...events].sort((a, b) => {
            if (!a.releaseDate && !b.releaseDate) {
                return Number(a.id) - Number(b.id);
            }
            if (!a.releaseDate) return 1;
            if (!b.releaseDate) return -1;
            return a.releaseDate.localeCompare(b.releaseDate);
        });
    },

    /*
       Converts a sorted event list into display items.
       Only adjacent episodes from the same series and season,
       with consecutive episode numbers, are grouped.
       The original episode records remain untouched.
    */
    groupConsecutiveEpisodes(events) {
        const items = [];
        let index = 0;

        while (index < events.length) {
            const first = events[index];

            if (
                String(first.type).toLowerCase() !== "episode" ||
                !first.seriesId ||
                !Number.isInteger(first.seasonNumber) ||
                !Number.isInteger(first.episodeNumber)
            ) {
                items.push({ kind: "event", event: first });
                index++;
                continue;
            }

            const episodes = [first];
            let nextIndex = index + 1;

            while (nextIndex < events.length) {
                const previous = episodes[episodes.length - 1];
                const candidate = events[nextIndex];

                const isConsecutive =
                    String(candidate.type).toLowerCase() === "episode" &&
                    candidate.seriesId === first.seriesId &&
                    candidate.seasonNumber === first.seasonNumber &&
                    Number.isInteger(candidate.episodeNumber) &&
                    candidate.episodeNumber === previous.episodeNumber + 1;

                if (!isConsecutive) break;

                episodes.push(candidate);
                nextIndex++;
            }

            if (episodes.length >= 2) {
                items.push({
                    kind: "episode-group",
                    seriesId: first.seriesId,
                    seasonNumber: first.seasonNumber,
                    episodes
                });
            } else {
                items.push({ kind: "event", event: first });
            }

            index += episodes.length;
        }

        return items;
    }

};
