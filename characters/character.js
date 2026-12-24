
/* =========================================
   FICTIONAL ARCHIVE
   CHARACTER PROFILE SYSTEM
========================================= */

const parameters = new URLSearchParams(window.location.search);
const characterId = parameters.get("id");

/* =========================================
   HELPER FUNCTIONS
========================================= */

function displayValue(value) {
    if (value === null || value === undefined || value === "") {
        return "-";
    }

    if (Array.isArray(value)) {
        return value.length ? value.join(", ") : "-";
    }

    return value;
}

/* FORMAT CHARACTER NAMES
   Database: Odinson, Loki
   Display:  Loki Odinson
========================================= */

function formatCharacterName(name) {
    if (!name) {
        return "-";
    }

    if (!name.includes(",")) {
        return name;
    }

    const parts = name.split(",").map(part => part.trim());

    const surname = parts[0];
    const givenNames = parts.slice(1);

    return [...givenNames, surname].join(" ");
}

/* FORMAT CHARACTER STATUS
========================================= */

function formatStatus(status) {
    if (!status) {
        return "Unknown status";
    }

    return String(status)
        .replace(/_/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

/* =========================================
   SPOILER PROTECTION
========================================= */

function isSpoilerProtectionEnabled() {
    return localStorage.getItem("fa_no_spoiler") === "true";
}

/* =========================================
   DOOMSDAY VIEWING STATUS
========================================= */

async function hasWatchedDoomsday() {

    const {
        data: { user },
        error: userError
    } = await window.supabaseClient.auth.getUser();

    if (userError || !user) {
        return false;
    }

    const { data, error } = await window.supabaseClient
        .from("user_timeline_progress")
        .select("event_id")
        .eq("user_id", user.id)
        .eq("event_id", 39)
        .eq("status", "watched")
        .limit(1);

    if (error) {
        console.error("DOOMSDAY STATUS ERROR:", error);
        return false;
    }

    return data.length > 0;
}
/* =========================================
   LOAD CHARACTER STATE HISTORY

   Each character incarnation has its own
   independent status history.

   With spoiler protection enabled:
   Only watched events are revealed.

   With spoiler protection disabled:
   All recorded states are revealed.
========================================= */

async function loadCharacterStateData(
    characterId,
    spoilerProtectionEnabled
) {
    const result = {
        main: {
            hasHistory: false,
            hasHiddenInfo: false,
            status: null,
            description: null
        },
        versions: new Map()
    };

    try {
        /* FETCH CHARACTER STATES */

        const {
            data: states,
            error: statesError
        } = await window.supabaseClient
            .from("character_states")
            .select(`
                id,
                character_id,
                character_version_id,
                timeline_event_id,
                status,
                description
            `)
            .eq("character_id", characterId);

        if (statesError) {
            throw statesError;
        }

        if (!states || states.length === 0) {
            return result;
        }

        /* IDENTIFY CHARACTER INCARNATIONS */

        states.forEach(state => {
            if (state.character_version_id === null) {
                result.main.hasHistory = true;
            } else {
                const versionId = String(state.character_version_id);

                if (!result.versions.has(versionId)) {
                    result.versions.set(versionId, {
                        hasHistory: true,
                        hasHiddenInfo: false,
                        status: null,
                        description: null
                    });
                }
            }
        });

        /* GET CURRENT USER */

        const {
            data: { user },
            error: userError
        } = await window.supabaseClient.auth.getUser();

        if (userError) {
            console.warn("Could not retrieve current user:", userError);
        }

        /* FETCH WATCHED EVENTS */

        let watchedEventIds = new Set();

        if (user) {
            const {
                data: progress,
                error: progressError
            } = await window.supabaseClient
                .from("user_timeline_progress")
                .select("event_id")
                .eq("user_id", user.id)
                .eq("status", "watched");

            if (progressError) {
                throw progressError;
            }

            watchedEventIds = new Set(
                (progress || []).map(item => String(item.event_id))
            );
        }

        /* GET EVENT CHRONOLOGY */

        const eventIds = [
            ...new Set(states.map(state => state.timeline_event_id))
        ];

        const {
            data: events,
            error: eventsError
        } = await window.supabaseClient
            .from("timeline_events")
            .select("id, chronology_sort")
            .in("id", eventIds);

        if (eventsError) {
            throw eventsError;
        }

        const eventOrder = new Map(
            (events || []).map(event => [
                String(event.id),
                Number(event.chronology_sort ?? 0)
            ])
        );

        /* GROUP STATES BY CHARACTER INCARNATION */

        const groupedStates = new Map();

        states.forEach(state => {
            const key = state.character_version_id === null
                ? "main"
                : String(state.character_version_id);

            if (!groupedStates.has(key)) {
                groupedStates.set(key, []);
            }

            groupedStates.get(key).push(state);
        });

        /* FIND LATEST REVEALED STATE */

        groupedStates.forEach((group, key) => {
            const hiddenStates = group.filter(state =>
                !watchedEventIds.has(
                    String(state.timeline_event_id)
                )
            );

            const availableStates = spoilerProtectionEnabled
                ? group.filter(state =>
                    watchedEventIds.has(
                        String(state.timeline_event_id)
                    )
                )
                : group;

            const latestState = availableStates
                .slice()
                .sort((a, b) => {
                    const orderA =
                        eventOrder.get(String(a.timeline_event_id)) ?? 0;

                    const orderB =
                        eventOrder.get(String(b.timeline_event_id)) ?? 0;

                    return orderB - orderA;
                })[0];

            const stateData = {
                hasHistory: true,
                hasHiddenInfo:
                    spoilerProtectionEnabled && hiddenStates.length > 0,
                status: latestState ? latestState.status : null,
                description: latestState ? latestState.description : null
            };

            if (key === "main") {
                result.main = stateData;
            } else {
                result.versions.set(key, stateData);
            }
        });

    } catch (error) {
        console.error("CHARACTER STATE ERROR:", error);
    }

    return result;
}

/* =========================================
   LOAD CHARACTER
========================================= */

async function loadCharacter() {
    const characterName =
        document.getElementById("character-name");

    const characterDescription =
        document.getElementById("character-description");

    if (!characterName || !characterDescription) {
        return;
    }

    if (!characterId) {
        characterName.textContent = "Character not found";
        characterDescription.textContent =
            "No character ID was provided.";
        return;
    }

    try {
        /* FETCH CHARACTER */

        const { data: character, error } = await window.supabaseClient
            .from("characters")
            .select("*")
            .eq("id", characterId)
            .single();

        if (error || !character) {
            characterName.textContent = "Character not found";

            characterDescription.textContent =
                error ? error.message : "This character does not exist.";

            console.error("CHARACTER ERROR:", error);
            return;
        }

              /* DOOMSDAY CHARACTER VISIBILITY */

        const doomsdayWatched = await hasWatchedDoomsday();

        if (character.post_doomsday !== doomsdayWatched) {

            characterName.textContent = "Character unavailable";

            characterDescription.textContent =
                "This character is not available with your current viewing progress.";

            return;
        }
       
        console.log("Character loaded:", character);

        /* FORMAT NAME */

        const formattedName =
            formatCharacterName(character.name);

        document.title =
            `${formattedName} | Fictional Archive`;

        /* CHECK SPOILER SETTINGS */

        const spoilerProtectionEnabled =
            isSpoilerProtectionEnabled();

        /* LOAD CHARACTER STATES */

        const characterStateData =
            await loadCharacterStateData(
                character.id,
                spoilerProtectionEnabled
            );

        /* CHARACTER HEADER */

        characterName.textContent = formattedName;

        characterDescription.textContent =
            character.description || "No description available.";

        /* CHARACTER STATUS */

        let displayedCharacterStatus;

        if (characterStateData.main.hasHistory) {
            displayedCharacterStatus =
                characterStateData.main.status
                    ? formatStatus(characterStateData.main.status)
                    : "Not yet discovered";
        } else {
            displayedCharacterStatus =
                formatStatus(character.Status);
        }

        /* CHARACTER INFORMATION */

        const characterFields = {
            "character-species": character.species,
            "character-first-appearance": character.first_appearence,
            "character-gender": character.Gender,
            "character-status": displayedCharacterStatus,
            "character-alias": character.Alias,
            "character-citizenship": character.Citizenship,
            "character-id": character.id,
            "character-franchise": character.franchise,
            "character-earth": character.earth
        };

        Object.entries(characterFields).forEach(([id, value]) => {
            const element = document.getElementById(id);

            if (element) {
                element.textContent = displayValue(value);
            }
        });

         /* SPOILER INDICATOR */
         
         const spoilerIndicator =
             document.getElementById("spoiler-indicator");
         
         if (spoilerIndicator) {
             spoilerIndicator.hidden = true;
         }

        /* CHARACTER IMAGE */

        const characterImage =
            document.getElementById("character-image");

        if (character.image_url) {
            characterImage.src = character.image_url;
            characterImage.hidden = false;

            characterImage.onerror = () => {
                characterImage.hidden = true;
            };
        } else {
            characterImage.hidden = true;
        }

        /* LOAD CHARACTER VERSIONS */

        await loadCharacterVersions(
            character.id,
            characterStateData,
            spoilerProtectionEnabled
        );

    } catch (error) {
        console.error("CHARACTER PAGE ERROR:", error);

        characterName.textContent = "Something went wrong";

        characterDescription.textContent =
            "Unable to load character information.";
    }
}

/* =========================================
   LOAD CHARACTER VERSIONS
========================================= */

async function loadCharacterVersions(
    characterId,
    characterStateData,
    spoilerProtectionEnabled
) {
    const versionContainer =
        document.getElementById("characterVersions");

    const versionCount =
        document.getElementById("versionCount");

    const { data: versions, error } = await window.supabaseClient
        .from("character_versions")
        .select("*")
        .eq("character_id", characterId)
        .order("name");

    if (error) {
        versionContainer.textContent =
            "Could not load versions: " + error.message;

        console.error("VERSION ERROR:", error);
        return;
    }

    /* VERSION COUNT */

    versionCount.textContent = versions.length;
    versionContainer.innerHTML = "";

    /* EMPTY VERSIONS */

    if (versions.length === 0) {
        versionContainer.textContent =
            "No character versions found.";

        return;
    }

    /* DISPLAY VERSIONS */

    versions.forEach(version => {
        /* MAIN CARD */

        const card = document.createElement("article");
        card.className = "character-version-card";

        /* CARD HEADER BUTTON */

        const toggle = document.createElement("button");

        toggle.type = "button";
        toggle.className = "character-version-toggle";

        toggle.setAttribute("aria-expanded", "false");

        /* IMAGE */

        const imageWrapper = document.createElement("div");

        imageWrapper.className = "version-image-wrapper";

        if (version.image_url) {
            const image = document.createElement("img");

            image.src = version.image_url;
            image.alt =
                formatCharacterName(version.name);

            image.loading = "lazy";

            image.onerror = () => {
                imageWrapper.classList.add("no-image");
                image.remove();
            };

            imageWrapper.appendChild(image);

        } else {
            imageWrapper.classList.add("no-image");
        }

        /* BASIC INFORMATION */

        const basicInfo = document.createElement("div");

        basicInfo.className = "version-basic-info";

        const name = document.createElement("h3");

        name.textContent =
            formatCharacterName(version.name);

        const universe = document.createElement("p");

        universe.className = "version-universe";

        universe.textContent =
            version.universe || "Unknown universe";

        /* VERSION STATUS */

        const status = document.createElement("span");

        status.className = "version-status";

        const versionState =
            characterStateData.versions.get(String(version.id));

        let displayedVersionStatus;

        if (versionState && versionState.hasHistory) {
            displayedVersionStatus = versionState.status
                ? formatStatus(versionState.status)
                : "Not yet discovered";
        } else {
            displayedVersionStatus =
                formatStatus(version.status);
        }

        status.textContent = displayedVersionStatus;

        basicInfo.append(name, universe, status);

        /* CHEVRON */

        const arrow = document.createElement("span");

        arrow.className = "version-chevron";
        arrow.innerHTML = "&#9662;";
        arrow.setAttribute("aria-hidden", "true");

        toggle.append(imageWrapper, basicInfo, arrow);

        /* EXPANDED INFORMATION */

        const details = document.createElement("div");

        details.className = "character-version-details";
        details.hidden = true;

        const detailsId = `version-details-${version.id}`;

        details.id = detailsId;

        toggle.setAttribute("aria-controls", detailsId);

        /* DESCRIPTION */

        const hideDescription =
            spoilerProtectionEnabled &&
            versionState &&
            versionState.hasHiddenInfo;

        if (version.description && !hideDescription) {
            const description = document.createElement("p");

            description.className = "version-description";
            description.textContent = version.description;

            details.appendChild(description);
        } else if (hideDescription) {
            const description = document.createElement("p");

            description.className = "version-description";
            description.textContent =
                "This information is hidden by spoiler protection.";

            details.appendChild(description);
        }

        /* INFORMATION GRID */

        const infoGrid = document.createElement("div");

        infoGrid.className = "version-details-grid";

        const fields = [
            ["VERSION ID", version.id],
            ["GENDER", version.gender],
            ["FIRST APPEARANCE", version.first_appearence],
            ["ALIASES", version.aliases]
        ];

        fields.forEach(([label, value]) => {
            if (
                value === null ||
                value === undefined ||
                value === "" ||
                (Array.isArray(value) && value.length === 0)
            ) {
                return;
            }

            const item = document.createElement("div");

            item.className = "version-detail-item";

            const fieldLabel = document.createElement("span");

            fieldLabel.className = "info-label";
            fieldLabel.textContent = label;

            const fieldValue = document.createElement("span");

            fieldValue.className = "info-value";
            fieldValue.textContent = displayValue(value);

            item.append(fieldLabel, fieldValue);

            infoGrid.appendChild(item);
        });

        details.appendChild(infoGrid);

        /* TOGGLE CARD */

        toggle.addEventListener("click", () => {
            const isExpanded =
                toggle.getAttribute("aria-expanded") === "true";

            toggle.setAttribute(
                "aria-expanded",
                String(!isExpanded)
            );

            details.hidden = isExpanded;

            card.classList.toggle("expanded", !isExpanded);
        });

        /* ADD TO PAGE */

        card.append(toggle, details);

        versionContainer.appendChild(card);
    });
}

/* =========================================
   SPOILER SETTING LISTENERS
========================================= */

/* UPDATE WHEN GLOBAL TOGGLE CHANGES */

window.addEventListener("spoilerModeChanged", () => {
    loadCharacter();
});

/* UPDATE WHEN SETTING CHANGES IN ANOTHER TAB */

window.addEventListener("storage", event => {
    if (event.key === "fa_no_spoiler") {
        loadCharacter();
    }
});

/* =========================================
   INITIALIZE
========================================= */

loadCharacter();
