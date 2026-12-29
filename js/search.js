
/* =====================================================
   FICTIONAL ARCHIVE
   GLOBAL ARCHIVE SEARCH
===================================================== */

(() => {

    const BASE = "/fictional-archive";

    const CONFIG = {
        minimumCharacters: 2,
        maximumResults: 9,
        resultsPerCategory: 5,
        debounceDelay: 250
    };

    let searchTimeout = null;
    let activeIndex = -1;
    let currentResults = [];
    let requestNumber = 0;
    let doomsdayWatched = false;

    /* =================================================
       SEARCH INTERFACE
    ================================================= */

    function createSearchInterface() {

        const topbar = document.querySelector(".topbar");

        if (!topbar || document.getElementById("faGlobalSearch")) {
            return;
        }

        const search = document.createElement("div");
        search.className = "fa-global-search";
        search.id = "faGlobalSearch";

        search.innerHTML = `
            <div class="fa-search-field">

                <span class="fa-search-icon" aria-hidden="true">⌕</span>

                <input
                    type="search"
                    id="faGlobalSearchInput"
                    placeholder="Search the archive..."
                    autocomplete="off"
                    spellcheck="false"
                    aria-label="Search the Fictional Archive"
                    aria-controls="faSearchResults"
                    aria-expanded="false"
                    role="combobox"
                    aria-autocomplete="list"
                >

                <kbd class="fa-search-shortcut">/</kbd>

                <button
                    type="button"
                    class="fa-search-clear"
                    id="faSearchClear"
                    aria-label="Clear search"
                    hidden
                >×</button>

            </div>

            <div
                class="fa-search-results"
                id="faSearchResults"
                role="listbox"
                hidden
            ></div>
        `;

        const main = topbar.querySelector(".topbar-main");
        const left = topbar.querySelector(".topbar-left");
        const navigation = topbar.querySelector(".category-navigation");
        const topbarRight = topbar.querySelector(".topbar-right");

        if (main && left) {
            left.insertAdjacentElement("afterend", search);
        } else if (navigation) {
            navigation.insertAdjacentElement("beforebegin", search);
        } else if (topbarRight) {
            topbarRight.insertAdjacentElement("beforebegin", search);
        } else {
            topbar.appendChild(search);
        }

        bindSearchEvents();

    }


    /* =================================================
       ELEMENTS
    ================================================= */

    function getElements() {

        return {
            container: document.getElementById("faGlobalSearch"),
            input: document.getElementById("faGlobalSearchInput"),
            results: document.getElementById("faSearchResults"),
            clear: document.getElementById("faSearchClear")
        };

    }


    /* =================================================
       SEARCH EVENTS
    ================================================= */

    function bindSearchEvents() {

        const { container, input, results, clear } = getElements();

        if (!container || !input || !results || !clear) {
            return;
        }

        input.addEventListener("input", () => {

            const query = input.value.trim();

            clear.hidden = query.length === 0;
            activeIndex = -1;

            clearTimeout(searchTimeout);

            if (query.length < CONFIG.minimumCharacters) {

                closeResults();

                if (query.length === 0) {
                    return;
                }

                showMessage("Type at least 2 characters to search.");
                return;

            }

            showMessage("Searching the archive...");

            searchTimeout = setTimeout(() => {
                performSearch(query);
            }, CONFIG.debounceDelay);

        });


        input.addEventListener("keydown", event => {

            if (event.key === "ArrowDown") {

                if (currentResults.length === 0) return;

                event.preventDefault();

                activeIndex = Math.min(
                    activeIndex + 1,
                    currentResults.length - 1
                );

                updateActiveResult();

            }

            if (event.key === "ArrowUp") {

                if (currentResults.length === 0) return;

                event.preventDefault();

                activeIndex = Math.max(activeIndex - 1, 0);

                updateActiveResult();

            }

            if (event.key === "Enter") {

                if (activeIndex >= 0 && currentResults[activeIndex]) {

                    event.preventDefault();

                    window.location.href =
                        currentResults[activeIndex].url;

                } else if (currentResults.length > 0) {

                    event.preventDefault();

                    window.location.href = currentResults[0].url;

                }

            }

            if (event.key === "Escape") {
                closeResults();
                input.blur();
            }

        });


        clear.addEventListener("click", () => {

            input.value = "";
            clear.hidden = true;

            currentResults = [];
            activeIndex = -1;

            closeResults();
            input.focus();

        });


        document.addEventListener("click", event => {

            if (!container.contains(event.target)) {
                closeResults();
            }

        });


        document.addEventListener("keydown", event => {

            const target = event.target;

            const typing =
                target instanceof HTMLInputElement ||
                target instanceof HTMLTextAreaElement ||
                target instanceof HTMLSelectElement ||
                target.isContentEditable;

            if (event.key === "/" && !typing) {

                event.preventDefault();
                input.focus();

            }

        });

    }


    /* =================================================
       DOOMSDAY VIEW
    ================================================= */

    async function getDoomsdayStatus() {

        try {

            const client = window.supabaseClient;

            if (!client) return false;

            const {
                data: { user },
                error: userError
            } = await client.auth.getUser();

            if (userError || !user) {
                return false;
            }

            const { data, error } = await client
                .from("user_timeline_progress")
                .select("event_id")
                .eq("user_id", user.id)
                .eq("event_id", 39)
                .eq("status", "watched")
                .limit(1);

            if (error) {
                console.error("SEARCH DOOMSDAY STATUS ERROR:", error);
                return false;
            }

            return (data || []).length > 0;

        } catch (error) {

            console.error("SEARCH DOOMSDAY ERROR:", error);
            return false;

        }

    }


    /* =================================================
       SAFE SEARCH TERM
    ================================================= */

    function prepareSearchTerm(value) {

        return value
            .replace(/[(),]/g, " ")
            .replace(/[%_*]/g, " ")
            .replace(/\s+/g, " ")
            .trim();

    }


    /* =================================================
       DATABASE SEARCH
    ================================================= */

    async function performSearch(rawQuery) {

        const thisRequest = ++requestNumber;
        const query = prepareSearchTerm(rawQuery);

        if (!query) {
            closeResults();
            return;
        }

        const client = window.supabaseClient;

        if (!client) {
            showMessage("The archive database is unavailable.");
            return;
        }

        try {

            doomsdayWatched = await getDoomsdayStatus();

            const pattern = `%${query}%`;
            const limit = CONFIG.resultsPerCategory;

            const searches = [

                /* CHARACTERS */

                client
                    .from("characters")
                    .select("id, name, Alias, description, post_doomsday")
                    .or(`name.ilike.${pattern},Alias.ilike.${pattern}`)
                    .eq("post_doomsday", doomsdayWatched)
                    .limit(limit),

                /* FRANCHISES */

                client
                    .from("franchises")
                    .select("id, name, abbreviation, owner, description")
                    .or(`name.ilike.${pattern},abbreviation.ilike.${pattern},owner.ilike.${pattern}`)
                    .limit(limit),

                /* LOCATIONS */

                client
                    .from("locations")
                    .select("id, name, location_type, description")
                    .ilike("name", pattern)
                    .limit(limit),

                /* ORGANISATIONS */

                client
                    .from("organisations")
                    .select("id, name, abbreviation, type, description")
                    .or(`name.ilike.${pattern},abbreviation.ilike.${pattern}`)
                    .limit(limit),

                /* OBJECTS */

                client
                    .from("objects")
                    .select("id, name, type, description")
                    .or(`name.ilike.${pattern},type.ilike.${pattern}`)
                    .limit(limit)

            ];

            const responses = await Promise.all(searches);

            if (thisRequest !== requestNumber) return;

            const [
                characterResponse,
                franchiseResponse,
                locationResponse,
                organisationResponse,
                objectResponse
            ] = responses;

            const errors = responses.filter(response => response.error);

            if (errors.length > 0) {
                console.error("GLOBAL SEARCH ERRORS:", errors);
            }

            const results = [];

            function addResults(items, category, makeResult) {

                if (!items) return;

                items.forEach(item => {

                    if (results.length >= CONFIG.maximumResults) {
                        return;
                    }

                    results.push(makeResult(item, category));

                });

            }


            addResults(
                characterResponse.data,
                "CHARACTER",
                item => ({
                    id: `character-${item.id}`,
                    name: formatName(item.name),
                    category: "CHARACTER",
                    description: item.Alias || item.description || "Character record",
                    url: `${BASE}/characters/character.html?id=${encodeURIComponent(item.id)}`
                })
            );


            addResults(
                franchiseResponse.data,
                "FRANCHISE",
                item => ({
                    id: `franchise-${item.id}`,
                    name: item.name,
                    category: "FRANCHISE",
                    description: item.owner || item.abbreviation || "Media collection",
                    url: `${BASE}/franchises/franchise.html?id=${encodeURIComponent(item.id)}`
                })
            );


            addResults(
                locationResponse.data,
                "LOCATION",
                item => ({
                    id: `location-${item.id}`,
                    name: item.name,
                    category: "LOCATION",
                    description: item.location_type || item.description || "Location record",
                    url: `${BASE}/locations/location.html?id=${encodeURIComponent(item.id)}`
                })
            );


            addResults(
                organisationResponse.data,
                "ORGANISATION",
                item => ({
                    id: `organisation-${item.id}`,
                    name: item.name,
                    category: "ORGANISATION",
                    description: item.type || item.abbreviation || "Organisation record",
                    url: `${BASE}/organisations/organisation.html?id=${encodeURIComponent(item.id)}`
                })
            );


            addResults(
                objectResponse.data,
                "OBJECT",
                item => ({
                    id: `object-${item.id}`,
                    name: item.name,
                    category: "OBJECT",
                    description: item.type || item.description || "Object record",
                    url: `${BASE}/objects/object.html?id=${encodeURIComponent(item.id)}`
                })
            );


            /* STATIC UNIVERSES FROM DATA.JS */

            if (typeof universes !== "undefined" && Array.isArray(universes)) {

                const matchingUniverses = universes
                    .filter(universe => {

                        const name = String(universe.name || "").toLowerCase();
                        const franchise = String(universe.franchise || "").toLowerCase();

                        return (
                            name.includes(query.toLowerCase()) ||
                            franchise.includes(query.toLowerCase())
                        );

                    })
                    .slice(0, limit);

                addResults(
                    matchingUniverses,
                    "UNIVERSE",
                    item => ({
                        id: `universe-${item.id}`,
                        name: item.name,
                        category: "UNIVERSE",
                        description: item.franchise || item.genre || "Fictional reality",
                        url: `${BASE}/universes/universe.html?id=${encodeURIComponent(item.id)}`
                    })
                );

            }


            if (thisRequest !== requestNumber) return;

            currentResults = results;

            renderResults(results, rawQuery);

        } catch (error) {

            console.error("GLOBAL SEARCH ERROR:", error);

            if (thisRequest === requestNumber) {
                showMessage("An error occurred while searching.");
            }

        }

    }


    /* =================================================
       NAME FORMATTING
    ================================================= */

    function formatName(name) {

        if (!name) return "Unknown";

        const parts = name.split(",");

        if (parts.length < 2) {
            return name.trim();
        }

        return `${parts.slice(1).join(",").trim()} ${parts[0].trim()}`;

    }


    /* =================================================
       RENDER RESULTS
    ================================================= */

    function renderResults(results, query) {

        const { input, results: panel } = getElements();

        panel.innerHTML = "";

        if (results.length === 0) {

            showMessage(`No results found for "${query}".`);
            return;

        }

        const heading = document.createElement("div");
        heading.className = "fa-search-results-heading";
        heading.textContent = `${results.length} ARCHIVE MATCHES`;

        panel.appendChild(heading);


        results.forEach((result, index) => {

            const link = document.createElement("a");

            link.className = "fa-search-result";
            link.href = result.url;
            link.id = `faSearchResult-${index}`;
            link.setAttribute("role", "option");
            link.setAttribute("aria-selected", "false");

            const category = document.createElement("span");
            category.className = "fa-search-result-category";
            category.textContent = result.category;

            const content = document.createElement("span");
            content.className = "fa-search-result-content";

            const name = document.createElement("strong");
            name.textContent = result.name;

            const description = document.createElement("small");
            description.textContent = result.description || "";

            content.append(name, description);

            const arrow = document.createElement("span");
            arrow.className = "fa-search-result-arrow";
            arrow.textContent = "↗";

            link.append(category, content, arrow);

            link.addEventListener("mouseenter", () => {
                activeIndex = index;
                updateActiveResult();
            });

            panel.appendChild(link);

        });


        panel.hidden = false;
        input.setAttribute("aria-expanded", "true");

    }


    /* =================================================
       RESULT NAVIGATION
    ================================================= */

    function updateActiveResult() {

        const { results } = getElements();

        const items = results.querySelectorAll(".fa-search-result");

        items.forEach((item, index) => {

            const active = index === activeIndex;

            item.classList.toggle("active", active);
            item.setAttribute("aria-selected", String(active));

        });

        const activeItem = items[activeIndex];

        if (activeItem) {
            activeItem.scrollIntoView({
                block: "nearest"
            });
        }

    }


    /* =================================================
       MESSAGE / PANEL STATES
    ================================================= */

    function showMessage(message) {

        const { input, results } = getElements();

        if (!results) return;

        results.innerHTML = "";

        const messageElement = document.createElement("div");
        messageElement.className = "fa-search-message";
        messageElement.textContent = message;

        results.appendChild(messageElement);

        results.hidden = false;

        input?.setAttribute("aria-expanded", "true");

    }


    function closeResults() {

        const { input, results } = getElements();

        if (results) {
            results.hidden = true;
        }

        input?.setAttribute("aria-expanded", "false");

        activeIndex = -1;

    }


    /* =================================================
       INITIALISE
    ================================================= */

    function initialise() {

        createSearchInterface();

    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialise);
    } else {
        initialise();
    }

})();
