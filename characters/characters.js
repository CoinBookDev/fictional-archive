
const directory = document.getElementById("characterDirectory");
const searchInput = document.getElementById("characterSearch");
const characterCount = document.getElementById("characterCount");
const pagination = document.getElementById("characterPagination");

let currentPage = 1;
const pageSize = 50;
let searchTerm = "";


/* =========================================
   NAME FORMATTING
========================================= */

// Convert "Octavius, Otto" into "Otto Octavius"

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


// Extract surname for alphabetical sorting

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


// Extract first name for secondary sorting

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

        let query = window.supabaseClient
            .from("characters")
            .select("*", { count: "exact" });

        // Search by name or alias

        if (searchTerm) {

            const safeSearch = searchTerm
                .replace(/[,%()\\]/g, " ")
                .trim();

            if (safeSearch) {
                query = query.or(
                    `name.ilike.%${safeSearch}%,Alias.ilike.%${safeSearch}%`
                );
            }
        }

        // Fetch all matching records for correct sorting

        const { data, error, count } = await query;

        if (error) {
            throw error;
        }

        // Sort by surname, then first name

        data.sort((a, b) => {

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

        characterCount.textContent =
            `${count} CHARACTERS FOUND`;

        // Apply pagination after sorting

        const from = (currentPage - 1) * pageSize;
        const paginatedCharacters = data.slice(
            from,
            from + pageSize
        );

        renderCharacters(paginatedCharacters);

        renderPagination(count);

    } catch (error) {

        directory.innerHTML =
            `<p>DATABASE ERROR: ${error.message}</p>`;

        characterCount.textContent = "DATABASE ERROR";

        console.error("CHARACTER ERROR:", error);
    }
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

        // Add alphabetical heading when surname changes

        if (letter !== currentLetter) {

            currentLetter = letter;

            const heading = document.createElement("div");
            heading.className = "character-letter-heading";
            heading.textContent = currentLetter;

            directory.appendChild(heading);
        }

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
            loadCharacters();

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
   SEARCH
========================================= */

searchInput.addEventListener("input", () => {

    searchTerm = searchInput.value.trim();

    currentPage = 1;

    loadCharacters();

});


/* =========================================
   INITIALISE
========================================= */

loadCharacters();
