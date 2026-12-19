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

        const eventType = (event.type || "").toLowerCase();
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
                event.type.toLowerCase() === "episode" &&
                event.seriesId
            )
            .map(event => event.seriesId)
    );

    // HIDE ORIGINAL SERIES RECORDS WHEN EPISODES EXIST
    return events.filter(event => {

        if (event.type.toLowerCase() === "series") {
            return !seriesWithEpisodes.has(event.id);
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
        (event.chronologySort !== null
            ? `${event.chronologySort} CE`
            : "UNKNOWN DATE");

}


/* =========================================
   EVENT LABELS
========================================= */

function getTypeLabel(type) {

    const labels = {
        movie: "FEATURE FILM",
        film: "FEATURE FILM",
        series: "TELEVISION SERIES",
        episode: "TELEVISION EPISODE",
        short: "SHORT FILM",
        special: "SPECIAL PRESENTATION",
        event: "MAJOR HISTORICAL EVENT"
    };

    return labels[type] || "ARCHIVE RECORD";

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
    const series = timelineData.find(event => event.id === group.seriesId);
    return series ? series.title : "Unknown Series";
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
        const watched = ids.filter(id => eventProgress[id] === "watched").length;
        const total = ids.length;

        const label = element.querySelector(".group-progress");
        const fill = element.querySelector(".group-progress-fill");

        if (label) label.textContent = `${watched}/${total} WATCHED`;
        if (fill) fill.style.width = `${total ? (watched / total) * 100 : 0}%`;
    });
}

function createEpisodeGroup(group, index) {
    const position = index % 2 === 0 ? "above" : "below";
    const element = document.createElement("article");
    const title = getEpisodeGroupTitle(group);
    const progress = getGroupProgress(group);
    const eventIds = group.episodes.map(episode => episode.id);

    element.className = `timeline-event episode-group-item ${position}`;
    element.dataset.seriesId = group.seriesId;
    element.dataset.seasonNumber = group.seasonNumber;

    element.innerHTML = `
        <div class="event-connector"></div>
        <div class="event-node series-node"></div>

        <div class="episode-group">
            <button class="event-card episode-group-card" type="button"
                    aria-expanded="false">
                <div class="event-type">TELEVISION SERIES</div>
                <div class="event-status">EPISODE GROUP</div>
                <h3 class="group-title"></h3>
                <div class="event-date"></div>
                <div class="group-progress"></div>
                <div class="group-progress-track">
                    <span class="group-progress-fill"></span>
                </div>
                <span class="group-expand-label">VIEW EPISODES +</span>
            </button>

            <div class="episode-group-dropdown" hidden>
                <div class="episode-group-heading">
                    <span class="episode-group-name"></span>
                    <button class="episode-group-close" type="button"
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

    group.episodes.forEach(episode => {
        const row = document.createElement("div");
        row.className = "episode-row";
        row.dataset.id = episode.id;

        const info = document.createElement("button");
        info.type = "button";
        info.className = "episode-row-info";

        const number = document.createElement("span");
        number.className = "episode-number";
        number.textContent = `E${String(episode.episodeNumber).padStart(2, "0")}`;

        const name = document.createElement("span");
        name.className = "episode-title";
        name.textContent = episode.title;

        info.append(number, name);
        info.addEventListener("click", () => openEvent(episode.id));

        row.appendChild(info);
        row.appendChild(createProgressControl(episode));
        list.appendChild(row);
    });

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

    const eventType = (event.type || "unknown").toLowerCase();
    const eventStatus = (event.status || "draft").toLowerCase();

    element.className = `timeline-event ${position}`;
    element.dataset.id = event.id;
    element.dataset.status = eventStatus;

    const nodeClass = eventType === "series"
        ? "series-node"
        : eventType === "event"
            ? "event-node-major"
            : "";

    element.innerHTML = `
        <div class="event-connector"></div>
        <div class="event-node ${nodeClass}"></div>

        <button class="event-card event-type-${eventType}" type="button">
            <div class="event-type"></div>
            <div class="event-status"></div>
            <h3></h3>
            <div class="event-date"></div>
        </button>

        <div class="event-year"></div>
    `;

    element.querySelector(".event-type").textContent =
        getTypeLabel(eventType);

    element.querySelector(".event-status").textContent =
        eventStatus.toUpperCase();

    element.querySelector("h3").textContent = event.title;

    element.querySelector(".event-date").textContent =
        formatYear(event);

    element.querySelector(".event-year").textContent =
        formatYear(event);

element.querySelector(".event-card").addEventListener("click", () => {
    openEvent(event.id);
});

// Add viewing progress control
element.appendChild(createProgressControl(event));

    return element;

}


/* =========================================
   RENDER TIMELINE
========================================= */

function renderTimeline() {

    const events = getFilteredEvents();
    const items = getTimelineItems(events);

    timelineEvents.innerHTML = "";

    if (items.length === 0) {
        const message = document.createElement("div");
        message.className = "timeline-message";
        message.textContent = "NO RECORDS FOUND";
        timelineEvents.appendChild(message);
    }

    items.forEach((item, index) => {
        if (item.kind === "episode-group") {
            timelineEvents.appendChild(createEpisodeGroup(item, index));
        } else {
            timelineEvents.appendChild(
                createTimelineEvent(item.event, index)
            );
        }
    });

    const groupedCount = items.filter(
        item => item.kind === "episode-group"
    ).length;

    timelineCount.textContent =
        `${events.length} RECORDS · ${groupedCount} EPISODE GROUPS`;

    // Close the panel only if its selected event is no longer visible.
    if (selectedEvent && !events.some(event => event.id === selectedEvent)) {
        closePanel();
    }

    if (selectedEvent) {
        const selectedNode =
            document.querySelector(`.timeline-event[data-id="${selectedEvent}"]`) ||
            document.querySelector(`.episode-row[data-id="${selectedEvent}"]`);

        if (selectedNode) selectedNode.classList.add("selected");
    }
}


/* =========================================
   INTELLIGENCE PANEL
========================================= */

function openEvent(id) {

    const event = timelineData.find(item => item.id === String(id));

    if (!event) return;

    selectedEvent = event.id;

    document.querySelectorAll(".timeline-event, .episode-row").forEach(node => {
        node.classList.remove("selected");
    });

    const selectedNode =
        document.querySelector(`.timeline-event[data-id="${event.id}"]`) ||
        document.querySelector(`.episode-row[data-id="${event.id}"]`);

    if (selectedNode) selectedNode.classList.add("selected");

    panelContent.innerHTML = `
        <div class="panel-category"></div>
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

    panelContent.querySelector(".panel-category").textContent =
        getTypeLabel(event.type);

    panelContent.querySelector(".panel-title").textContent =
        event.title;

    panelContent.querySelector(".panel-date").textContent =
        formatYear(event);

    panelContent.querySelector(".panel-description").textContent =
        event.description;

    panelContent.querySelector(".meta-id").textContent = event.id;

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


function closePanel() {

    intelligencePanel.classList.remove("open");
    panelOverlay.classList.remove("open");

    document.querySelectorAll(".timeline-event, .episode-row").forEach(node => {
        node.classList.remove("selected");
    });

    selectedEvent = null;

}


/* =========================================
   PANEL CONTROLS
========================================= */

document.getElementById("closePanel").addEventListener(
    "click", closePanel
);

panelOverlay.addEventListener("click", closePanel);

document.addEventListener("keydown", event => {

    if (event.key === "Escape") closePanel();

});


/* =========================================
   ORDER SWITCH
========================================= */

document.querySelectorAll(".view-button").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".view-button").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        currentOrder = button.dataset.order;

        document.getElementById("timelineModeLabel").textContent =
            currentOrder === "chronological"
                ? "CHRONOLOGICAL ORDER"
                : "RELEASE ORDER";

        closePanel();
        renderTimeline();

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

// CLOSE DROPDOWN WHEN CLICKING OUTSIDE
document.addEventListener("click", event => {

    if (
        subFranchiseToggle &&
        subFranchiseDropdown &&
        !event.target.closest(".sub-franchise-control")
    ) {

        subFranchiseDropdown.hidden = true;

        subFranchiseToggle.setAttribute(
            "aria-expanded",
            "false"
        );

    }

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

    timelineCanvas.style.transform = `scale(${currentZoom})`;

    zoomLabel.textContent = `${Math.round(currentZoom * 100)}%`;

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
