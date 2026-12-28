/* =========================================
   FICTIONAL ARCHIVE
   MCU TIMELINE ENGINE
========================================= */


/* =========================================
   CONFIGURATION
========================================= */

const CURRENT_TIMELINE = "mcu";

let timelineData = [];
let currentTimeline = null;

let currentUser = null;
let eventProgress = {};

let currentView = "catalogue";
let currentOrder = "chronological";
let currentType = "all";
let enabledStatuses = new Set(["published", "future"]);

let subFranchises = [];
let enabledSubFranchises = new Set();

let currentZoom = 1;
let selectedEvent = null;


/* =========================================
   ELEMENTS
========================================= */

const timelineEvents = document.getElementById("timelineEvents");
const timelineViewport = document.getElementById("timelineViewport");
const timelineCanvas = document.getElementById("timelineCanvas");
const timelineCount = document.getElementById("timelineCount");

const intelligencePanel = document.getElementById("intelligencePanel");
const panelOverlay = document.getElementById("panelOverlay");
const panelContent = document.getElementById("panelContent");

const databaseStatus = document.getElementById("databaseStatus");
const zoomLabel = document.getElementById("zoomLabel");

const subFranchiseToggle =
    document.getElementById("subFranchiseFilterToggle");

const subFranchisePanel =
    document.getElementById("subFranchiseOptions");

const subFranchiseCheckboxes =
    document.getElementById("subFranchiseCheckboxes");

const clearSubFranchiseFilters =
    document.getElementById("clearSubFranchiseFilters");

const catalogueView = document.getElementById("catalogueView");
const chronologicalView = document.getElementById("chronologicalView");
const multiverseView = document.getElementById("multiverseView");

const catalogueEvents = document.getElementById("catalogueEvents");
const multiverseEvents = document.getElementById("multiverseEvents");

/* =========================================
   CATEGORY SYSTEM
========================================= */

const CATEGORY_STYLES = {
    movie: {
        label: "FEATURE FILM",
        accent: "var(--category-film)"
    },

    film: {
        label: "FEATURE FILM",
        accent: "var(--category-film)"
    },

    series: {
        label: "TELEVISION SERIES",
        accent: "var(--category-series)"
    },

    episode: {
        label: "TELEVISION EPISODE",
        accent: "var(--category-series)"
    },

    short: {
        label: "SHORT FILM",
        accent: "var(--category-short)"
    },

    special: {
        label: "SPECIAL PRESENTATION",
        accent: "var(--category-special)"
    },

    event: {
        label: "MAJOR HISTORICAL EVENT",
        accent: "var(--category-event)"
    },

    one_shot: {
        label: "MARVEL ONE-SHOT",
        accent: "var(--category-one-shot)"
    },

    web_series: {
        label: "WEB SERIES",
        accent: "var(--category-web-series)"
    }
};


function getNormalizedType(type) {
    return String(type || "unknown").toLowerCase().trim();
}


function getTypeClass(type) {
    return `event-type-${getNormalizedType(type).replace(/[^a-z0-9_-]/g, "")}`;
}


function getTypeLabel(type) {
    const normalized = getNormalizedType(type);

    return CATEGORY_STYLES[normalized]?.label || "ARCHIVE RECORD";
}


function getCategoryAccent(type) {
    const normalized = getNormalizedType(type);

    return CATEGORY_STYLES[normalized]?.accent ||
        "var(--category-film)";
}


/* =========================================
   ARTWORK
========================================= */

function createArtwork(event, className = "event-artwork") {

    const artwork = document.createElement("div");
    artwork.className = className;

    const imageUrl = event?.imageUrl;

    if (imageUrl && String(imageUrl).trim()) {

        const image = document.createElement("img");

        image.src = String(imageUrl).trim();
        image.alt = `${event.title || "Timeline event"} artwork`;
        image.loading = "lazy";
        image.decoding = "async";

        image.addEventListener("error", () => {

            image.remove();

            const placeholder = document.createElement("div");
            placeholder.className = "event-artwork-placeholder";
            placeholder.textContent = "FA";

            artwork.appendChild(placeholder);

        }, { once: true });

        artwork.appendChild(image);

    } else {

        const placeholder = document.createElement("div");
        placeholder.className = "event-artwork-placeholder";
        placeholder.textContent = "FA";

        artwork.appendChild(placeholder);

    }

    return artwork;

}


/* =========================================
   LOAD DATABASE
========================================= */

async function loadTimeline() {

    try {

        showLoading();

        const result = await TimelineEngine.load(CURRENT_TIMELINE);

        currentTimeline = result.timeline;
        timelineData = result.events;
        subFranchises = result.subFranchises || [];

        renderSubFranchiseOptions();

        currentUser = await TimelineEngine.getCurrentUser();

        eventProgress = currentUser
            ? await TimelineEngine.getUserProgress(
                timelineData.map(event => event.id)
            )
            : {};

        databaseStatus.textContent = "CONNECTED";

        document.getElementById("timelineDescription").textContent =
            currentTimeline.description || "Explore the history of the MCU.";

        renderTimeline();

    } catch (error) {

        console.error("MCU timeline error:", error);

        databaseStatus.textContent = "ERROR";

        showError("Unable to retrieve MCU timeline data.");

    }

}


/* =========================================
   LOADING STATES
========================================= */

function showLoading() {

    timelineEvents.innerHTML = "";

    const message = document.createElement("div");

    message.className = "timeline-message";
    message.textContent = "ACCESSING ARCHIVE DATABASE...";

    timelineEvents.appendChild(message);

    timelineCount.textContent = "LOADING";

}


function showError(message) {

    timelineEvents.innerHTML = "";

    const element = document.createElement("div");

    element.className = "timeline-message";
    element.textContent = message;

    timelineEvents.appendChild(element);

    timelineCount.textContent = "DATABASE ERROR";

}


/* =========================================
   SORTING
========================================= */

function getSortedEvents() {

    if (currentOrder === "release") {
        return TimelineEngine.sortByRelease(timelineData);
    }

    return TimelineEngine.sortChronologically(timelineData);

}


/* =========================================
   FILTERING
========================================= */

function getFilteredEvents() {

    const events = getSortedEvents().filter(event => {

        const eventType = getNormalizedType(event.type);
        const eventStatus = (event.status || "draft").toLowerCase();

        // EVENT TYPE FILTER
        const matchesType =
            currentType === "all" ||
            eventType === currentType ||
            (currentType === "movie" && eventType === "film") ||
            (currentType === "series" && eventType === "episode");

        // EVENT STATUS FILTER
        const matchesStatus = enabledStatuses.has(eventStatus);

        // SUB-FRANCHISE FILTER
        const matchesSubFranchise =
            enabledSubFranchises.size === 0 ||
            (event.subFranchiseIds || []).some(id =>
                enabledSubFranchises.has(String(id))
            );

        return matchesType &&
            matchesStatus &&
            matchesSubFranchise;

    });

    // IDENTIFY SERIES THAT HAVE VISIBLE EPISODES
    const seriesWithEpisodes = new Set(
        events
            .filter(event =>
                getNormalizedType(event.type) === "episode" &&
                event.seriesId
            )
            .map(event => String(event.seriesId))
    );

    // HIDE ORIGINAL SERIES RECORDS WHEN EPISODES EXIST
    return events.filter(event => {

        if (getNormalizedType(event.type) === "series") {
            return !seriesWithEpisodes.has(String(event.id));
        }

        return true;

    });

}


/* =========================================
   DATE FORMATTING
========================================= */

function formatYear(event) {

    if (currentOrder === "release") {
        return event.releaseDate || "UNKNOWN RELEASE DATE";
    }

    return event.chronologyLabel ||
        (event.chronologySort !== null && event.chronologySort !== undefined
            ? `${event.chronologySort} CE`
            : "UNKNOWN DATE");

}


/* =========================================
   VIEWING PROGRESS CONTROL
========================================= */

function createProgressControl(event) {

    const container = document.createElement("div");

    container.className = "event-progress";

    if (!currentUser) {

        const link = document.createElement("a");

        link.href = "../../account/login/";
        link.className = "progress-login-link";
        link.textContent = "SIGN IN TO TRACK";

        container.appendChild(link);

        return container;
    }

    const label = document.createElement("label");

    label.textContent = "YOUR PROGRESS";

    const select = document.createElement("select");

    select.className = "progress-select";

    const options = [
        { value: "unwatched", label: "Unwatched" },
        { value: "watching", label: "Watching" },
        { value: "watched", label: "Watched" }
    ];

    options.forEach(option => {

        const element = document.createElement("option");

        element.value = option.value;
        element.textContent = option.label;

        select.appendChild(element);

    });

    select.value = eventProgress[event.id] || "unwatched";

    select.addEventListener("change", async () => {

        const newStatus = select.value;

        select.disabled = true;

        try {

            await TimelineEngine.setEventProgress(
                event.id,
                newStatus
            );

            eventProgress[event.id] = newStatus;

            container.dataset.status = newStatus;

            refreshEpisodeGroupProgress();

        } catch (error) {

            console.error("Progress update failed:", error);

            select.value = eventProgress[event.id] || "unwatched";

            alert("Unable to save viewing progress. Please try again.");

        } finally {

            select.disabled = false;

        }

    });

    container.dataset.status = select.value;

    container.appendChild(label);
    container.appendChild(select);

    return container;

}


/* =========================================
   EPISODE GROUPING
========================================= */

function getTimelineItems(events) {
    return TimelineEngine.groupConsecutiveEpisodes(events);
}


function getEpisodeGroupTitle(group) {

    const series = timelineData.find(
        event => String(event.id) === String(group.seriesId)
    );

    return series ? series.title : "Unknown Series";

}


function getEpisodeGroupSeries(group) {

    return timelineData.find(
        event => String(event.id) === String(group.seriesId)
    ) || null;

}


function getGroupProgress(group) {

    const watched = group.episodes.filter(
        episode => eventProgress[episode.id] === "watched"
    ).length;

    return {
        watched,
        total: group.episodes.length,
        percentage: group.episodes.length
            ? (watched / group.episodes.length) * 100
            : 0
    };

}


function refreshEpisodeGroupProgress() {

    document.querySelectorAll(".episode-group-item").forEach(element => {

        const ids = JSON.parse(element.dataset.eventIds || "[]");

        const watched = ids.filter(
            id => eventProgress[id] === "watched"
        ).length;

        const total = ids.length;

        const label = element.querySelector(".group-progress");
        const fill = element.querySelector(".group-progress-fill");

        if (label) {
            label.textContent = `${watched}/${total} WATCHED`;
        }

        if (fill) {
            fill.style.width = `${total ? (watched / total) * 100 : 0}%`;
        }

    });

}


/* =========================================
   CREATE EPISODE GROUP
========================================= */

function createEpisodeGroup(group, index) {

    const position = index % 2 === 0 ? "above" : "below";

    const element = document.createElement("article");

    const title = getEpisodeGroupTitle(group);
    const series = getEpisodeGroupSeries(group);
    const progress = getGroupProgress(group);

    const eventIds = group.episodes.map(episode => episode.id);

    const eventType = "series";

    element.className =
        `timeline-event episode-group-item ${position} ${getTypeClass(eventType)}`;

    element.dataset.seriesId = group.seriesId;
    element.dataset.seasonNumber = group.seasonNumber;

    element.innerHTML = `
        <div class="event-connector"></div>
        <div class="event-node series-node"></div>

        <div class="episode-group">

            <button class="event-card episode-group-card ${getTypeClass(eventType)}"
                    type="button"
                    aria-expanded="false">

                <div class="event-card-content">

                    <div class="event-type">TELEVISION SERIES</div>
                    <div class="event-status">EPISODE GROUP</div>

                    <h3 class="group-title"></h3>

                    <div class="event-date"></div>

                    <div class="group-progress"></div>

                    <div class="group-progress-track">
                        <span class="group-progress-fill"></span>
                    </div>

                    <span class="group-expand-label">VIEW EPISODES +</span>

                </div>

            </button>

            <div class="episode-group-dropdown" hidden>

                <div class="episode-group-heading">
                    <span class="episode-group-name"></span>

                    <button class="episode-group-close"
                            type="button"
                            aria-label="Collapse episode list">×</button>
                </div>

                <div class="episode-group-list"></div>

            </div>

        </div>

        <div class="event-year"></div>
    `;

    const card = element.querySelector(".episode-group-card");
    const dropdown = element.querySelector(".episode-group-dropdown");
    const list = element.querySelector(".episode-group-list");

    // SERIES ARTWORK
    card.insertBefore(
        createArtwork(series),
        card.firstChild
    );

    element.dataset.eventIds = JSON.stringify(eventIds);

    element.querySelector(".group-title").textContent = title;

    element.querySelector(".event-date").textContent =
        `SEASON ${group.seasonNumber} · ${group.episodes.length} EPISODES`;

    element.querySelector(".group-progress").textContent =
        `${progress.watched}/${progress.total} WATCHED`;

    element.querySelector(".group-progress-fill").style.width =
        `${progress.percentage}%`;

    element.querySelector(".episode-group-name").textContent =
        `${title} · SEASON ${group.seasonNumber}`;

    element.querySelector(".event-year").textContent =
        formatYear(group.episodes[0]);

    // EPISODES
    group.episodes.forEach(episode => {

        const row = document.createElement("div");

        row.className = "episode-row";
        row.dataset.id = episode.id;

        const info = document.createElement("button");

        info.type = "button";
        info.className = "episode-row-info";

        const number = document.createElement("span");

        number.className = "episode-number";
        number.textContent =
            `E${String(episode.episodeNumber).padStart(2, "0")}`;

        const name = document.createElement("span");

        name.className = "episode-title";
        name.textContent = episode.title;

        info.append(number, name);

        info.addEventListener("click", () => openEvent(episode.id));

        row.appendChild(info);
        row.appendChild(createProgressControl(episode));

        list.appendChild(row);

    });

    // EXPAND / COLLAPSE
    function setExpanded(expanded) {

        dropdown.hidden = !expanded;

        card.setAttribute("aria-expanded", String(expanded));

        element.classList.toggle("group-expanded", expanded);

        element.querySelector(".group-expand-label").textContent =
            expanded ? "HIDE EPISODES −" : "VIEW EPISODES +";

    }

    card.addEventListener("click", () => {
        setExpanded(dropdown.hidden);
    });

    element.querySelector(".episode-group-close").addEventListener(
        "click",
        () => setExpanded(false)
    );

    return element;

}


/* =========================================
   CREATE EVENT
========================================= */

function createTimelineEvent(event, index) {

    const position = index % 2 === 0 ? "above" : "below";

    const element = document.createElement("article");

    const eventType = getNormalizedType(event.type);
    const eventStatus = (event.status || "draft").toLowerCase();

    const typeClass = getTypeClass(eventType);

    element.className =
        `timeline-event ${position} ${typeClass}`;

    element.dataset.id = event.id;
    element.dataset.status = eventStatus;
    element.dataset.type = eventType;

    const nodeClass = eventType === "series"
        ? "series-node"
        : eventType === "event"
            ? "event-node-major"
            : "";

    element.innerHTML = `
        <div class="event-connector"></div>

        <div class="event-node ${nodeClass}"></div>

        <button class="event-card ${typeClass}" type="button">

            <div class="event-card-content">

                <div class="event-type"></div>
                <div class="event-status"></div>

                <h3></h3>

                <div class="event-date"></div>

            </div>

        </button>

        <div class="event-year"></div>
    `;

    const card = element.querySelector(".event-card");

    // ARTWORK
    card.insertBefore(
        createArtwork(event),
        card.firstChild
    );

    // TEXT
    element.querySelector(".event-type").textContent =
        getTypeLabel(eventType);

    element.querySelector(".event-status").textContent =
        eventStatus.toUpperCase();

    element.querySelector("h3").textContent =
        event.title;

    element.querySelector(".event-date").textContent =
        formatYear(event);

    element.querySelector(".event-year").textContent =
        formatYear(event);

    // OPEN INTELLIGENCE PANEL
    card.addEventListener("click", () => {
        openEvent(event.id);
    });

    // VIEWING PROGRESS
    element.appendChild(createProgressControl(event));

    return element;

}

/* =========================================
   CATALOGUE VIEW
========================================= */

function getCatalogueGroup(event) {

    const rawPhase = event.phaseName || event.phase;

    // PHASE GROUPING
    if (
        rawPhase !== null &&
        rawPhase !== undefined &&
        String(rawPhase).trim() !== ""
    ) {

        const phase = String(rawPhase)
            .replace(/^phase\s*/i, "")
            .trim();

        return `PHASE ${phase.toUpperCase()}`;

    }

    // RELEASE YEAR FALLBACK
    const date = String(event.releaseDate || "");
    const year = date.match(/\b\d{4}\b/);

    return year ? year[0] : "UNDATED RECORDS";

}


function createCatalogueCard(event) {

    const type = getNormalizedType(event.type);
    const status = (event.status || "draft").toUpperCase();

    const card = document.createElement("article");
    card.className = `catalogue-card ${getTypeClass(type)}`;
    card.dataset.id = event.id;

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "catalogue-card-open";
    openButton.addEventListener("click", () => openEvent(event.id));

    openButton.appendChild(createArtwork(event, "catalogue-artwork"));

    const information = document.createElement("div");
    information.className = "catalogue-card-information";

    const category = document.createElement("span");
    category.className = "catalogue-card-type";
    category.textContent = getTypeLabel(type);

    const title = document.createElement("h3");
    title.textContent = event.title || "Untitled record";

    const date = document.createElement("span");
    date.className = "catalogue-card-date";
    date.textContent = event.releaseDate || formatYear(event);

    const state = document.createElement("span");
    state.className = "catalogue-card-status";
    state.textContent = status;

    information.append(category, title, date, state);
    openButton.appendChild(information);

    card.append(openButton, createProgressControl(event));

    return card;
}

function groupCatalogueEpisodes(events) {

    const items = [];
    const groups = new Map();

    events.forEach(event => {

        const isEpisode =
            getNormalizedType(event.type) === "episode" &&
            event.seriesId &&
            Number.isInteger(event.seasonNumber);

        if (!isEpisode) {
            items.push({ kind: "event", event });
            return;
        }

        const key = `${event.seriesId}-${event.seasonNumber}`;

        if (!groups.has(key)) {

            const group = {
                kind: "episode-group",
                seriesId: event.seriesId,
                seasonNumber: event.seasonNumber,
                episodes: [],
                position: items.length
            };

            groups.set(key, group);
            items.push(group);

        }

        groups.get(key).episodes.push(event);

    });

    // Sort episodes within each season.
    groups.forEach(group => {

        group.episodes.sort((a, b) =>
            a.episodeNumber - b.episodeNumber
        );

    });

    // Keep single-episode groups as normal cards.
    return items.flatMap(item => {

        if (
            item.kind === "episode-group" &&
            item.episodes.length < 2
        ) {
            return item.episodes.map(event => ({
                kind: "event",
                event
            }));
        }

        return [item];

    });

}

function createCatalogueEpisodeGroup(group) {

    const series = getEpisodeGroupSeries(group);
    const episodes = group.episodes;

    const watched = episodes.filter(
        episode => eventProgress[episode.id] === "watched"
    ).length;

    const total = episodes.length;

    const card = document.createElement("article");

    card.className =
        "catalogue-card catalogue-episode-group episode-group-item";

    card.dataset.eventIds = JSON.stringify(
        episodes.map(episode => episode.id)
    );

    card.dataset.seriesId = group.seriesId;
    card.dataset.seasonNumber = group.seasonNumber;

    const toggle = document.createElement("button");

    toggle.type = "button";
    toggle.className =
        "catalogue-card-open catalogue-episode-group-toggle";

    toggle.setAttribute("aria-expanded", "false");

    if (series) {
        toggle.appendChild(
            createArtwork(series, "catalogue-artwork")
        );
    }

    const information = document.createElement("div");

    information.className = "catalogue-card-information";

    const category = document.createElement("span");
    category.className = "catalogue-card-type";
    category.textContent = "TELEVISION SERIES";

    const title = document.createElement("h3");
    title.textContent = getEpisodeGroupTitle(group);

    const season = document.createElement("span");
    season.className = "catalogue-card-date";
    season.textContent =
        `SEASON ${group.seasonNumber} · ${total} EPISODES`;

    const progress = document.createElement("span");
    progress.className = "group-progress";
    progress.textContent = `${watched}/${total} WATCHED`;

    const progressTrack = document.createElement("div");
    progressTrack.className = "group-progress-track";

    const progressFill = document.createElement("span");
    progressFill.className = "group-progress-fill";

    progressFill.style.width =
        `${total ? watched / total * 100 : 0}%`;

    progressTrack.appendChild(progressFill);

    const expandLabel = document.createElement("span");
    expandLabel.className = "group-expand-label";
    expandLabel.textContent = "VIEW EPISODES +";

    information.append(
        category,
        title,
        season,
        progress,
        progressTrack,
        expandLabel
    );

    toggle.appendChild(information);

    const dropdown = document.createElement("div");

    dropdown.className = "episode-group-dropdown";
    dropdown.hidden = true;

    const heading = document.createElement("div");
    heading.className = "episode-group-heading";

    const headingTitle = document.createElement("span");
    headingTitle.className = "episode-group-name";
    headingTitle.textContent =
        `${getEpisodeGroupTitle(group)} · SEASON ${group.seasonNumber}`;

    const close = document.createElement("button");
    close.type = "button";
    close.className = "episode-group-close";
    close.textContent = "×";
    close.setAttribute("aria-label", "Collapse episode list");

    heading.append(headingTitle, close);

    const list = document.createElement("div");
    list.className = "episode-group-list";

    episodes.forEach(episode => {

        const row = document.createElement("div");
        row.className = "episode-row";
        row.dataset.id = episode.id;

        const info = document.createElement("button");
        info.type = "button";
        info.className = "episode-row-info";

        const number = document.createElement("span");
        number.className = "episode-number";
        number.textContent =
            `E${String(episode.episodeNumber).padStart(2, "0")}`;

        const name = document.createElement("span");
        name.className = "episode-title";
        name.textContent = episode.title;

        info.append(number, name);

        info.addEventListener("click", () => {
            openEvent(episode.id);
        });

        row.append(
            info,
            createProgressControl(episode)
        );

        list.appendChild(row);

    });

    dropdown.append(heading, list);

    function setExpanded(expanded) {

        dropdown.hidden = !expanded;

        toggle.setAttribute(
            "aria-expanded",
            String(expanded)
        );

        card.classList.toggle(
            "group-expanded",
            expanded
        );

        expandLabel.textContent = expanded
            ? "HIDE EPISODES −"
            : "VIEW EPISODES +";

    }

    toggle.addEventListener("click", () => {
        setExpanded(dropdown.hidden);
    });

    close.addEventListener("click", () => {
        setExpanded(false);
    });

    card.append(toggle, dropdown);

    return card;

}



function renderCatalogue(events) {

    catalogueEvents.innerHTML = "";

    if (!events.length) {
        catalogueEvents.innerHTML =
            '<div class="timeline-message">NO RECORDS FOUND</div>';
        return;
    }

    const groups = new Map();

    TimelineEngine.sortByRelease(events).forEach(event => {

        const label = getCatalogueGroup(event);

        if (!groups.has(label)) {
            groups.set(label, []);
        }

        groups.get(label).push(event);

    });

    groups.forEach((groupEvents, label) => {

        const section = document.createElement("section");
        section.className = "catalogue-group";

        const heading = document.createElement("div");
        heading.className = "catalogue-group-heading";

        const title = document.createElement("h3");
        title.textContent = label;

        const count = document.createElement("span");
        count.textContent = `${groupEvents.length} RECORDS`;

        heading.append(title, count);

        const grid = document.createElement("div");
        grid.className = "catalogue-grid";

        // GROUP EPISODES BY SERIES AND SEASON
        const items = groupCatalogueEpisodes(groupEvents);

        items.forEach(item => {

            if (item.kind === "episode-group") {

                grid.appendChild(
                    createCatalogueEpisodeGroup(item)
                );

            } else {

                grid.appendChild(
                    createCatalogueCard(item.event)
                );

            }

        });

        section.append(heading, grid);
        catalogueEvents.appendChild(section);

    });

}

/* =========================================
   MULTIVERSE VIEW
========================================= */

function renderMultiverse(events) {

    multiverseEvents.innerHTML = "";

    if (!events.length) {
        multiverseEvents.innerHTML =
            '<div class="timeline-message">NO RECORDS FOUND</div>';
        return;
    }

    const realities = new Map();

    events.forEach(event => {

        const reality = event.realityId === null ||
                        event.realityId === undefined
            ? "unassigned"
            : String(event.realityId);

        if (!realities.has(reality)) {
            realities.set(reality, []);
        }

        realities.get(reality).push(event);

    });

    realities.forEach((realityEvents, realityId) => {

        const section = document.createElement("section");
        section.className = "reality-group";

        const heading = document.createElement("div");
        heading.className = "reality-heading";

        const title = document.createElement("h3");
        title.textContent = realityId === "unassigned"
            ? "UNASSIGNED REALITY"
            : `REALITY ${realityId}`;

        const count = document.createElement("span");
        count.textContent = `${realityEvents.length} RECORDS`;

        heading.append(title, count);

        const grid = document.createElement("div");
        grid.className = "reality-event-list";

        realityEvents.forEach(event => {
            grid.appendChild(createCatalogueCard(event));
        });

        section.append(heading, grid);
        multiverseEvents.appendChild(section);

    });

}

/* =========================================
   VIEW CONTROLLER
========================================= */

function renderTimeline() {

    const events = getFilteredEvents();

    // Update the visible view.
    catalogueView.hidden = currentView !== "catalogue";
    chronologicalView.hidden = currentView !== "chronological";
    multiverseView.hidden = currentView !== "multiverse";

    catalogueView.classList.toggle(
        "active",
        currentView === "catalogue"
    );

    chronologicalView.classList.toggle(
        "active",
        currentView === "chronological"
    );

    multiverseView.classList.toggle(
        "active",
        currentView === "multiverse"
    );

    // Render the selected presentation.
    if (currentView === "catalogue") {

        renderCatalogue(events);

    } else if (currentView === "chronological") {

        renderChronological(events);

    } else if (currentView === "multiverse") {

        renderMultiverse(events);

    }

    timelineCount.textContent = `${events.length} RECORDS`;

    // Close the panel if its event is no longer visible.
    if (
        selectedEvent &&
        !events.some(event =>
            String(event.id) === String(selectedEvent)
        )
    ) {
        closePanel();
    }

    // Restore selection styling.
    if (selectedEvent) {

        const selectedNode = document.querySelector(
            `[data-id="${selectedEvent}"]`
        );

        if (selectedNode) {
            selectedNode.classList.add("selected");
        }

    }

}


/* =========================================
   CHRONOLOGICAL VIEW
========================================= */

function renderChronological(events) {

    const items = getTimelineItems(events);

    timelineEvents.innerHTML = "";

    if (!items.length) {

        const message = document.createElement("div");
        message.className = "timeline-message";
        message.textContent = "NO RECORDS FOUND";

        timelineEvents.appendChild(message);
        return;

    }

    items.forEach((item, index) => {

        if (item.kind === "episode-group") {

            timelineEvents.appendChild(
                createEpisodeGroup(item, index)
            );

        } else {

            timelineEvents.appendChild(
                createTimelineEvent(item.event, index)
            );

        }

    });

}


/* =========================================
   INTELLIGENCE PANEL
========================================= */

function openEvent(id) {

    const event = timelineData.find(
        item => String(item.id) === String(id)
    );

    if (!event) return;

    selectedEvent = event.id;

    document.querySelectorAll(
        ".timeline-event, .episode-row"
    ).forEach(node => {
        node.classList.remove("selected");
    });

    const selectedNode =
        document.querySelector(
            `.timeline-event[data-id="${event.id}"]`
        ) ||
        document.querySelector(
            `.episode-row[data-id="${event.id}"]`
        );

    if (selectedNode) {
        selectedNode.classList.add("selected");
    }

    const eventType = getNormalizedType(event.type);

    panelContent.innerHTML = `
        <div class="panel-category"></div>

        <div class="panel-artwork"></div>

        <h2 class="panel-title"></h2>

        <div class="panel-date"></div>

        <hr class="panel-divider">

        <div class="panel-section-label">HISTORICAL OVERVIEW</div>

        <p class="panel-description"></p>

        <div class="panel-meta">

            <div class="panel-meta-item">
                <span>ARCHIVE ID</span>
                <strong class="meta-id"></strong>
            </div>

            <div class="panel-meta-item">
                <span>EVENT STATUS</span>
                <strong class="meta-status"></strong>
            </div>

            <div class="panel-meta-item">
                <span>FRANCHISE ID</span>
                <strong class="meta-franchise"></strong>
            </div>

            <div class="panel-meta-item">
                <span>CHRONOLOGICAL DATE</span>
                <strong class="meta-chronology"></strong>
            </div>

            <div class="panel-meta-item">
                <span>RELEASE DATE</span>
                <strong class="meta-release"></strong>
            </div>

            <div class="panel-meta-item">
                <span>REALITY ID</span>
                <strong class="meta-reality"></strong>
            </div>

            <div class="panel-meta-item">
                <span>ENTITY ID</span>
                <strong class="meta-entity"></strong>
            </div>

        </div>
    `;

    // CATEGORY ACCENT
    panelContent.style.setProperty(
        "--panel-accent",
        getCategoryAccent(eventType)
    );

    // CATEGORY LABEL
    panelContent.querySelector(".panel-category").textContent =
        getTypeLabel(eventType);

    // ARTWORK
    const panelArtwork = panelContent.querySelector(".panel-artwork");

    if (event.imageUrl && String(event.imageUrl).trim()) {

        const image = document.createElement("img");

        image.src = String(event.imageUrl).trim();
        image.alt = `${event.title || "Timeline event"} artwork`;
        image.loading = "eager";

        image.addEventListener("error", () => {
            panelArtwork.remove();
        }, { once: true });

        panelArtwork.appendChild(image);

    } else {

        panelArtwork.remove();

    }

    // EVENT INFORMATION
    panelContent.querySelector(".panel-title").textContent =
        event.title;

    panelContent.querySelector(".panel-date").textContent =
        formatYear(event);

    panelContent.querySelector(".panel-description").textContent =
        event.description || "No historical overview has been archived for this event.";

    // DATABASE METADATA
    panelContent.querySelector(".meta-id").textContent =
        event.id;

    panelContent.querySelector(".meta-status").textContent =
        (event.status || "draft").toUpperCase();

    panelContent.querySelector(".meta-franchise").textContent =
        event.franchiseId ?? "UNASSIGNED";

    panelContent.querySelector(".meta-chronology").textContent =
        event.chronologyLabel || (event.chronologySort ?? "UNKNOWN");

    panelContent.querySelector(".meta-release").textContent =
        event.releaseDate || "UNKNOWN";

    panelContent.querySelector(".meta-reality").textContent =
        event.realityId ?? "UNASSIGNED";

    panelContent.querySelector(".meta-entity").textContent =
        event.entityId ?? "UNASSIGNED";

    intelligencePanel.classList.add("open");
    panelOverlay.classList.add("open");

}


/* =========================================
   CLOSE INTELLIGENCE PANEL
========================================= */

function closePanel() {

    intelligencePanel.classList.remove("open");
    panelOverlay.classList.remove("open");

    document.querySelectorAll(
        ".timeline-event, .episode-row"
    ).forEach(node => {
        node.classList.remove("selected");
    });

    selectedEvent = null;

}


/* =========================================
   PANEL CONTROLS
========================================= */

document.getElementById("closePanel").addEventListener(
    "click",
    closePanel
);

panelOverlay.addEventListener("click", closePanel);

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closePanel();
    }

});


/* =========================================
   VIEW SWITCH
========================================= */

document.querySelectorAll(".view-button").forEach(button => {

    button.addEventListener("click", () => {

        currentView = button.dataset.view;

        document.querySelectorAll(".view-button").forEach(item => {
            item.classList.toggle("active", item === button);
        });

        closePanel();
        renderTimeline();

        timelineViewport.scrollTop = 0;
        timelineViewport.scrollLeft = 0;

    });

});


/* =========================================
   SUB-FRANCHISE FILTER
========================================= */

function renderSubFranchiseOptions() {

    if (!subFranchiseCheckboxes) return;

    subFranchiseCheckboxes.innerHTML = "";

    if (!subFranchises.length) {

        const message = document.createElement("span");

        message.className = "sub-franchise-loading";
        message.textContent = "NO CATEGORIES AVAILABLE";

        subFranchiseCheckboxes.appendChild(message);

        return;

    }

    subFranchises.forEach(category => {

        const label = document.createElement("label");

        label.className = "sub-franchise-option";

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.value = String(category.id);

        checkbox.checked = enabledSubFranchises.has(
            String(category.id)
        );

        const name = document.createElement("span");

        name.textContent = category.name;

        checkbox.addEventListener("change", () => {

            const id = String(category.id);

            if (checkbox.checked) {
                enabledSubFranchises.add(id);
            } else {
                enabledSubFranchises.delete(id);
            }

            updateSubFranchiseLabel();

            renderTimeline();

            timelineViewport.scrollLeft = 0;

        });

        label.append(checkbox, name);

        subFranchiseCheckboxes.appendChild(label);

    });

    updateSubFranchiseLabel();

}


function updateSubFranchiseLabel() {

    const summary = document.getElementById("subFranchiseSummary");

    if (!summary) return;

    const selectedCount = enabledSubFranchises.size;

    if (selectedCount === 0) {

        summary.textContent = "ALL CATEGORIES";

    } else if (selectedCount === 1) {

        const selectedId = [...enabledSubFranchises][0];

        const selected = subFranchises.find(
            category => String(category.id) === selectedId
        );

        summary.textContent = selected
            ? selected.name.toUpperCase()
            : "1 CATEGORY SELECTED";

    } else {

        summary.textContent =
            `${selectedCount} CATEGORIES SELECTED`;

    }

}


/* =========================================
   COLLAPSIBLE SUB-FRANCHISE GRID
========================================= */

// OPEN / CLOSE GRID
if (subFranchiseToggle && subFranchisePanel) {

    subFranchiseToggle.addEventListener("click", () => {

        const isExpanded =
            subFranchiseToggle.getAttribute("aria-expanded") === "true";

        subFranchiseToggle.setAttribute(
            "aria-expanded",
            String(!isExpanded)
        );

        subFranchisePanel.hidden = isExpanded;

    });

}


// CLEAR FILTERS
if (clearSubFranchiseFilters) {

    clearSubFranchiseFilters.addEventListener("click", () => {

        enabledSubFranchises.clear();

        renderSubFranchiseOptions();
        renderTimeline();

        timelineViewport.scrollLeft = 0;

    });

}


// CLOSE PANEL WHEN CLICKING OUTSIDE IT
document.addEventListener("click", event => {

    if (!subFranchiseToggle || !subFranchisePanel) return;

    const section = subFranchiseToggle.closest(".sub-franchise-section");

    if (!section || section.contains(event.target)) return;

    subFranchisePanel.hidden = true;

    subFranchiseToggle.setAttribute(
        "aria-expanded",
        "false"
    );

});


/* =========================================
   EVENT TYPE FILTERS
========================================= */

document.querySelectorAll(".type-filter").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".type-filter").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        currentType = button.dataset.type;

        renderTimeline();

        timelineViewport.scrollLeft = 0;

    });

});


/* =========================================
   EVENT STATUS FILTERS
========================================= */

document.querySelectorAll(".status-filter").forEach(button => {

    button.addEventListener("click", () => {

        const status = button.dataset.status;

        if (enabledStatuses.has(status)) {

            enabledStatuses.delete(status);
            button.classList.remove("active");

        } else {

            enabledStatuses.add(status);
            button.classList.add("active");

        }

        renderTimeline();

        timelineViewport.scrollLeft = 0;

    });

});


/* =========================================
   ZOOM
========================================= */

function updateZoom() {

    timelineCanvas.style.transform =
        `scale(${currentZoom})`;

    zoomLabel.textContent =
        `${Math.round(currentZoom * 100)}%`;

}


document.getElementById("zoomIn").addEventListener("click", () => {

    currentZoom = Math.min(1.5, currentZoom + 0.1);

    updateZoom();

});


document.getElementById("zoomOut").addEventListener("click", () => {

    currentZoom = Math.max(0.7, currentZoom - 0.1);

    updateZoom();

});


/* =========================================
   INITIALISE
========================================= */

loadTimeline();
updateZoom();
