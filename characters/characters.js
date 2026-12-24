/* =========================================
   FICTIONAL ARCHIVE
   CHARACTER DIRECTORY
========================================= */


/* =========================================
   ELEMENTS
========================================= */

const directory = document.getElementById("characterDirectory");
const searchInput = document.getElementById("characterSearch");
const characterCount = document.getElementById("characterCount");
const pagination = document.getElementById("characterPagination");

const franchiseFilter = document.getElementById("franchiseFilter");
const statusFilter = document.getElementById("statusFilter");
const speciesFilter = document.getElementById("speciesFilter");
const earthFilter = document.getElementById("earthFilter");
const resetFilters = document.getElementById("resetFilters");


/* =========================================
   CONFIGURATION
========================================= */

let allCharacters = [];
let filteredCharacters = [];

let currentPage = 1;
const pageSize = 50;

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
   NAME FORMATTING
========================================= */

function formatCharacterName(name) {

    if (!name) return "Unknown Character";

    const parts = name.split(",");

    if (parts.length < 2) {
        return name.trim();
    }

    const lastName = parts[0].trim();
    const firstName = parts.slice(1).join(",").trim();

    return `${firstName} ${lastName}`;
}


function getCharacterSurname(name) {

    if (!name) return "";

    const parts = name.split(",");

    if (parts.length >= 2) {
        return parts[0].trim().toLowerCase();
    }

    const words = name.trim().split(/\s+/);

    return words.length > 1
        ? words[words.length - 1].toLowerCase()
        : words[0].toLowerCase();
}


function getCharacterFirstName(name) {

    if (!name) return "";

    const parts = name.split(",");

    if (parts.length >= 2) {
        return parts.slice(1).join(",").trim().toLowerCase();
    }

    return name.trim().split(/\s+/)[0].toLowerCase();
}


/* =========================================
   LOAD CHARACTERS
========================================= */

async function loadCharacters() {

    directory.innerHTML = "<p>Loading characters...</p>";
    pagination.innerHTML = "";

    try {

        const { data, error } = await window.supabaseClient
            .from("characters")
            .select("*");

        if (error) {
            throw error;
        }

               const doomsdayWatched = await hasWatchedDoomsday();

        allCharacters = (data || []).filter(character =>
            character.post_doomsday === doomsdayWatched
        );

        // Sort by surname, then first name

        sortCharacters(allCharacters);

        // Generate filter options

        populateFilters();

        // Apply filters and render

        applyFilters();

    } catch (error) {

        directory.innerHTML =
            `<p>DATABASE ERROR: ${error.message}</p>`;

        characterCount.textContent = "DATABASE ERROR";

        console.error("CHARACTER ERROR:", error);
    }
}


/* =========================================
   SORT CHARACTERS
========================================= */

function sortCharacters(characters) {

    characters.sort((a, b) => {

        const surnameA = getCharacterSurname(a.name);
        const surnameB = getCharacterSurname(b.name);

        const surnameComparison = surnameA.localeCompare(
            surnameB,
            undefined,
            { sensitivity: "base" }
        );

        if (surnameComparison !== 0) {
            return surnameComparison;
        }

        return getCharacterFirstName(a.name).localeCompare(
            getCharacterFirstName(b.name),
            undefined,
            { sensitivity: "base" }
        );

    });

}


/* =========================================
   POPULATE FILTERS
========================================= */

function populateFilters() {

    populateFilter(franchiseFilter, "franchise", "ALL FRANCHISES");
    populateFilter(statusFilter, "Status", "ALL STATUSES");
    populateFilter(speciesFilter, "species", "ALL SPECIES");
    populateFilter(earthFilter, "earth", "ALL REALITIES");

}


function populateFilter(select, field, defaultLabel) {

    // Keep the default option

    select.innerHTML = "";

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = defaultLabel;

    select.appendChild(defaultOption);

    // Get unique values from characters

    const values = [
        ...new Set(
            allCharacters
                .map(character => character[field])
                .filter(value =>
                    value !== null &&
                    value !== undefined &&
                    String(value).trim() !== ""
                )
                .map(value => String(value).trim())
        )
    ];

    values.sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: "base" })
    );

    values.forEach(value => {

        const option = document.createElement("option");

        option.value = value;
        option.textContent = value;

        select.appendChild(option);

    });

}


/* =========================================
   APPLY FILTERS
========================================= */

function applyFilters() {

    const searchTerm = searchInput.value.trim().toLowerCase();

    const selectedFranchise = franchiseFilter.value;
    const selectedStatus = statusFilter.value;
    const selectedSpecies = speciesFilter.value;
    const selectedEarth = earthFilter.value;

    filteredCharacters = allCharacters.filter(character => {

        const name = formatCharacterName(character.name).toLowerCase();
        const originalName = (character.name || "").toLowerCase();
        const alias = (character.Alias || "").toLowerCase();

        // Search

        const matchesSearch =
            !searchTerm ||
            name.includes(searchTerm) ||
            originalName.includes(searchTerm) ||
            alias.includes(searchTerm);

        // Franchise

        const matchesFranchise =
            !selectedFranchise ||
            String(character.franchise ?? "").trim() === selectedFranchise;

        // Status

        const matchesStatus =
            !selectedStatus ||
            String(character.Status ?? "").trim() === selectedStatus;

        // Species

        const matchesSpecies =
            !selectedSpecies ||
            String(character.species ?? "").trim() === selectedSpecies;

        // Earth / Reality

        const matchesEarth =
            !selectedEarth ||
            String(character.earth ?? "").trim() === selectedEarth;

        return (
            matchesSearch &&
            matchesFranchise &&
            matchesStatus &&
            matchesSpecies &&
            matchesEarth
        );

    });

    currentPage = 1;

    renderDirectory();

}


/* =========================================
   RENDER DIRECTORY
========================================= */

function renderDirectory() {

    const totalCharacters = filteredCharacters.length;

    characterCount.textContent =
        `${totalCharacters} CHARACTERS FOUND`;

    const from = (currentPage - 1) * pageSize;

    const paginatedCharacters = filteredCharacters.slice(
        from,
        from + pageSize
    );

    renderCharacters(paginatedCharacters);
    renderPagination(totalCharacters);

}


/* =========================================
   RENDER CHARACTERS
========================================= */

function renderCharacters(characters) {

    directory.innerHTML = "";

    if (!characters || characters.length === 0) {
        directory.innerHTML = "<p>No characters found.</p>";
        return;
    }

    let currentLetter = "";

    characters.forEach(character => {

        const surname = getCharacterSurname(character.name);
        const letter = surname.charAt(0).toUpperCase();

        // Alphabetical heading

        if (letter !== currentLetter) {

            currentLetter = letter;

            const heading = document.createElement("div");
            heading.className = "character-letter-heading";
            heading.textContent = currentLetter;

            directory.appendChild(heading);
        }

        // Character card

        const card = document.createElement("div");
        card.className = "directory-card";
        card.style.cursor = "pointer";

        card.addEventListener("click", () => {
            window.location.href =
                `character.html?id=${character.id}`;
        });

        const type = document.createElement("div");
        type.className = "card-type";
        type.textContent = "CHARACTER";

        const title = document.createElement("h3");
        title.textContent = formatCharacterName(character.name);

        const description = document.createElement("p");
        description.textContent =
            character.description || "No description available.";

        const species = document.createElement("div");
        species.className = "card-franchise";
        species.textContent =
            (character.species || "UNKNOWN").toUpperCase();

        card.append(type, title, description, species);

        directory.appendChild(card);

    });

}


/* =========================================
   PAGINATION
========================================= */

function renderPagination(totalCharacters) {

    pagination.innerHTML = "";

    const totalPages = Math.ceil(totalCharacters / pageSize);

    if (totalPages <= 1) {
        return;
    }

    function createButton(label, page, disabled = false, active = false) {

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = label;
        button.className = "directory-page-button";

        if (active) {
            button.classList.add("active");
        }

        button.disabled = disabled;

        button.addEventListener("click", () => {

            currentPage = page;

            renderDirectory();

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        });

        pagination.appendChild(button);
    }

    createButton(
        "Previous",
        currentPage - 1,
        currentPage === 1
    );

    for (let page = 1; page <= totalPages; page++) {

        createButton(
            page,
            page,
            false,
            page === currentPage
        );

    }

    createButton(
        "Next",
        currentPage + 1,
        currentPage === totalPages
    );

}


/* =========================================
   FILTER EVENTS
========================================= */

searchInput.addEventListener("input", applyFilters);

franchiseFilter.addEventListener("change", applyFilters);
statusFilter.addEventListener("change", applyFilters);
speciesFilter.addEventListener("change", applyFilters);
earthFilter.addEventListener("change", applyFilters);


/* =========================================
   RESET FILTERS
========================================= */

resetFilters.addEventListener("click", () => {

    searchInput.value = "";

    franchiseFilter.value = "";
    statusFilter.value = "";
    speciesFilter.value = "";
    earthFilter.value = "";

    applyFilters();

});


/* =========================================
   INITIALISE
========================================= */

loadCharacters();
