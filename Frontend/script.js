
/* ============================================================
   MOODMUSE — FIND YOUR SOUNDTRACK
   Cosmic Renaissance / Midnight Muse
   Frontend JavaScript
============================================================ */


/* ============================================================
   1. CONFIGURATION
============================================================ */

const CONFIG = {
    API_URL: "http://127.0.0.1:5000/recommend",
    MAX_RESULTS: 30,
    YOUTUBE_AUTOPLAY: true,
    SCROLL_BEHAVIOR: "smooth"
};


/* ============================================================
   2. DOM ELEMENT REFERENCES
============================================================ */

const DOM = {
    moodCards: document.querySelectorAll(".mood-card"),

    genre: document.getElementById("genre"),
    language: document.getElementById("language"),

    discoverButton: document.getElementById("discover-btn"),
    searchButton: document.getElementById("search-btn"),
    searchToggle: document.getElementById("search-toggle"),

    searchInput: document.getElementById("music-search"),

    recommendationSection: document.getElementById("recommendations"),
    songContainer: document.getElementById("song-container"),

    resultCount: document.getElementById("result-count"),
    selectedMoodInfo: document.getElementById("selected-mood-info"),
    selectedMoodsContainer: document.getElementById("selected-moods"),

    emptyMessage: document.getElementById("empty-message"),
    noResults: document.getElementById("no-results"),

    playerSection: document.getElementById("player"),
    currentSong: document.getElementById("current-song"),
    currentArtist: document.getElementById("current-artist"),
    trackArtwork: document.getElementById("track-artwork"),
    youtubePlayer: document.getElementById("youtube-player")
};


/* ============================================================
   3. APPLICATION STATE
============================================================ */

const state = {
    selectedMoods: [],
    recommendations: [],
    currentSong: null,
    searchQuery: "",
    isLoading: false,
    lastRequest: null
};


/* ============================================================
   4. GENERAL HELPER FUNCTIONS
============================================================ */

function scrollToSection(element) {
    if (!element) return;

    element.scrollIntoView({
        behavior: CONFIG.SCROLL_BEHAVIOR,
        block: "start"
    });
}


function updateResultCount(message) {
    if (DOM.resultCount) {
        DOM.resultCount.textContent = message;
    }
}


function createElement(tag, className, textContent = "") {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (textContent !== "") {
        element.textContent = textContent;
    }

    return element;
}


function isValidString(value) {
    return typeof value === "string" && value.trim().length > 0;
}


function getSongTitle(song) {
    return isValidString(song.title)
        ? song.title
        : "Unknown Song";
}


function getArtistName(song) {
    return isValidString(song.artist)
        ? song.artist
        : "Unknown Artist";
}


function normalizeText(value) {
    return String(value || "").toLowerCase().trim();
}


/* ============================================================
   5. MOOD SELECTION SYSTEM
============================================================ */

function initializeMoodSelection() {
    DOM.moodCards.forEach(card => {
        card.style.cursor = "pointer";
        card.setAttribute("role", "button");
        card.setAttribute("aria-pressed", "false");

        card.addEventListener("click", function () {
            const mood = this.dataset.mood;

            if (!mood) return;

            const isSelected = state.selectedMoods.includes(mood);

            if (isSelected) {
                state.selectedMoods =
                    state.selectedMoods.filter(item => item !== mood);

                this.classList.remove("active");
                this.setAttribute("aria-pressed", "false");

                this.style.outline = "none";
                this.style.borderColor = "";
                this.style.backgroundColor = "";

            } else {
                state.selectedMoods.push(mood);

                this.classList.add("active");
                this.setAttribute("aria-pressed", "true");

                this.style.outline = "2px solid #c4a5ff";
                this.style.outlineOffset = "3px";
                this.style.borderColor = "#c4a5ff";
                this.style.backgroundColor = "rgba(145, 100, 210, 0.18)";
            }

            updateSelectedMoods();
        });
    });
}


function toggleMood(mood, card) {
    const moodIndex = state.selectedMoods.indexOf(mood);

    if (moodIndex !== -1) {
        state.selectedMoods.splice(moodIndex, 1);
        card.classList.remove("active");
        card.setAttribute("aria-pressed", "false");
    } else {
        state.selectedMoods.push(mood);
        card.classList.add("active");
        card.setAttribute("aria-pressed", "true");
    }

    updateSelectedMoods();
}


function updateSelectedMoods() {
    if (!DOM.selectedMoodsContainer) return;

    DOM.selectedMoodsContainer.innerHTML = "";

    state.selectedMoods.forEach(mood => {
        const tag = createElement("span", "selected-mood-tag", mood);
        DOM.selectedMoodsContainer.appendChild(tag);
    });

    if (DOM.selectedMoodInfo) {
        DOM.selectedMoodInfo.textContent =
            state.selectedMoods.length === 0
                ? "Choose the mood you're feeling"
                : `${state.selectedMoods.length} mood(s) selected`;
    }
}


/* ============================================================
   6. CLEAR FILTERS
============================================================ */

function clearFilters() {
    state.selectedMoods = [];
    state.searchQuery = "";

    if (DOM.searchInput) {
        DOM.searchInput.value = "";
    }

    if (DOM.genre) {
        DOM.genre.selectedIndex = 0;
    }

    if (DOM.language) {
        DOM.language.selectedIndex = 0;
    }

    DOM.moodCards.forEach(card => {
        card.classList.remove("active");
        card.setAttribute("aria-pressed", "false");
        card.style.outline = "none";
        card.style.borderColor = "";
        card.style.backgroundColor = "";
    });

    updateSelectedMoods();
}


/* ============================================================
   7. GET FILTER VALUES
============================================================ */

function getCurrentFilters() {
    return {
        moods: [...state.selectedMoods],

        genre: DOM.genre ? DOM.genre.value : "All",

        language: DOM.language ? DOM.language.value : "All",

        search: state.searchQuery
    };
}


/* ============================================================
   8. BACKEND COMMUNICATION
============================================================ */

async function fetchRecommendations(filters) {

    const response = await fetch(CONFIG.API_URL, {
        method: "POST",

        headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
        },

        body: JSON.stringify(filters)
    });

    if (!response.ok) {
        throw new Error(`Backend returned HTTP ${response.status}`);
    }

    const data = await response.json();

    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data.recommendations)) {
        return data.recommendations;
    }

    if (Array.isArray(data.songs)) {
        return data.songs;
    }

    throw new Error("Backend response does not contain a song array.");
}


/* ============================================================
   9. LOADING STATE
============================================================ */

function setLoading(isLoading) {
    state.isLoading = isLoading;

    if (DOM.discoverButton) {
        DOM.discoverButton.disabled = isLoading;

        DOM.discoverButton.textContent = isLoading
            ? "Finding your soundtrack..."
            : "Discover";
    }

    if (DOM.searchButton) {
        DOM.searchButton.disabled = isLoading;
    }

    if (isLoading) {
        updateResultCount("Finding songs for your vibe...");

        if (DOM.emptyMessage) {
            DOM.emptyMessage.style.display = "none";
        }

        if (DOM.noResults) {
            DOM.noResults.style.display = "none";
        }
    }
}


/* ============================================================
   10. MAIN RECOMMENDATION FUNCTION
============================================================ */

async function getRecommendations(searchQuery = "") {

    if (state.isLoading) return;

    state.searchQuery = searchQuery.trim();

    const filters = getCurrentFilters();

    const hasMood = filters.moods.length > 0;
    const hasGenre = filters.genre && filters.genre !== "All";
    const hasLanguage = filters.language && filters.language !== "All";
    const hasSearch = filters.search.length > 0;

    if (!hasMood && !hasGenre && !hasLanguage && !hasSearch) {
        alert("Choose at least one mood, filter, or search term to discover music!");
        return;
    }

    setLoading(true);

    try {
        state.lastRequest = filters;

        const songs = await fetchRecommendations(filters);

        state.recommendations = songs.slice(0, CONFIG.MAX_RESULTS);

        displayRecommendations(state.recommendations);

    } catch (error) {
        console.error("MoodMuse recommendation error:", error);

        displayError(
            `Unable to retrieve recommendations: ${error.message}`
        );

    } finally {
        setLoading(false);
    }
}


/* ============================================================
   11. DISCOVER BUTTON
============================================================ */

function initializeDiscoverButton() {
    if (!DOM.discoverButton) return;

    DOM.discoverButton.addEventListener("click", async () => {
        await getRecommendations();
        scrollToSection(DOM.recommendationSection);
    });
}


/* ============================================================
   12. SEARCH FUNCTIONALITY
============================================================ */

function initializeSearch() {

    if (DOM.searchButton) {
        DOM.searchButton.addEventListener("click", () => {
            performSearch();
        });
    }

    if (DOM.searchInput) {
        DOM.searchInput.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                event.preventDefault();
                performSearch();
            }
        });
    }
}


function performSearch() {
    if (!DOM.searchInput) return;

    const query = DOM.searchInput.value.trim();

    if (!query) {
        alert("Please enter a song title, artist, or keyword.");
        DOM.searchInput.focus();
        return;
    }

    getRecommendations(query);
    scrollToSection(DOM.recommendationSection);
}


/* ============================================================
   13. SEARCH NAVIGATION
============================================================ */

function initializeSearchNavigation() {
    if (!DOM.searchToggle) return;

    DOM.searchToggle.addEventListener("click", () => {
        const searchSection = document.getElementById("search-section");

        scrollToSection(searchSection);

        setTimeout(() => {
            DOM.searchInput?.focus();
        }, 500);
    });
}


/* ============================================================
   14. RECOMMENDATION DISPLAY
============================================================ */

function displayRecommendations(songs) {

    if (!DOM.songContainer) return;

    DOM.songContainer.innerHTML = "";

    if (!songs || songs.length === 0) {
        displayNoResults();
        return;
    }

    if (DOM.emptyMessage) {
        DOM.emptyMessage.style.display = "none";
    }

    if (DOM.noResults) {
        DOM.noResults.style.display = "none";
    }

    updateResultCount(`${songs.length} songs discovered for you`);

    songs.forEach((song, index) => {
        const card = createSongCard(song, index);
        DOM.songContainer.appendChild(card);
    });
}


/* ============================================================
   15. CREATE SONG CARDS
============================================================ */

function createSongCard(song, index) {

    const card = createElement("article", "song-card");

    if (song.id !== undefined) {
        card.dataset.songId = song.id;
    }

    const number = createElement(
        "span",
        "song-number",
        String(index + 1).padStart(2, "0")
    );

    const title = createElement(
        "h3",
        "song-title",
        getSongTitle(song)
    );

    const artist = createElement(
        "p",
        "song-artist",
        getArtistName(song)
    );

    const genre = createElement(
        "span",
        "song-genre",
        song.genre || "Unknown Genre"
    );

    const language = createElement(
        "span",
        "song-language",
        song.language || "Unknown Language"
    );

    const moods = createElement(
        "p",
        "song-moods",
        Array.isArray(song.moods)
            ? song.moods.join(" • ")
            : "Mood not specified"
    );

    const metadata = createElement("div", "song-metadata");

    metadata.appendChild(genre);
    metadata.appendChild(language);

    const playButton = createElement(
        "button",
        "play-song-btn",
        "▶ Play Song"
    );

    playButton.type = "button";

    playButton.setAttribute(
        "aria-label",
        `Play ${getSongTitle(song)} by ${getArtistName(song)}`
    );

    playButton.addEventListener("click", () => {
        playSong(song);
    });

    card.appendChild(number);
    card.appendChild(title);
    card.appendChild(artist);
    card.appendChild(metadata);
    card.appendChild(moods);
    card.appendChild(playButton);

    return card;
}


/* ============================================================
   16. NO RESULTS STATE
============================================================ */

function displayNoResults() {

    if (DOM.songContainer) {
        DOM.songContainer.innerHTML = "";
    }

    if (DOM.noResults) {
        DOM.noResults.style.display = "block";
    } else {
        const message = createElement(
            "p",
            "no-results-message",
            "No matching songs found. Try changing your filters!"
        );

        DOM.songContainer?.appendChild(message);
    }

    updateResultCount("No matching songs found.");
}


/* ============================================================
   17. ERROR DISPLAY
============================================================ */

function displayError(message) {

    if (DOM.songContainer) {
        DOM.songContainer.innerHTML = "";

        const error = createElement(
            "p",
            "error-message",
            message
        );

        DOM.songContainer.appendChild(error);
    }

    if (DOM.noResults) {
        DOM.noResults.style.display = "none";
    }

    updateResultCount("Something went wrong.");
}


/* ============================================================
   18. YOUTUBE MUSIC PLAYER
============================================================ */

function playSong(song) {

    if (!song) return;

    state.currentSong = song;

    if (DOM.currentSong) {
        DOM.currentSong.textContent = getSongTitle(song);
    }

    if (DOM.currentArtist) {
        DOM.currentArtist.textContent = getArtistName(song);
    }

    if (DOM.trackArtwork && song.artwork) {
        if (DOM.trackArtwork.tagName === "IMG") {
            DOM.trackArtwork.src = song.artwork;
            DOM.trackArtwork.alt = `${getSongTitle(song)} artwork`;
        }
    }

    const youtubeId = song.youtubeId;

    if (!isValidString(youtubeId)) {

        console.warn("This song does not have a YouTube video ID.");

        if (DOM.youtubePlayer) {
            DOM.youtubePlayer.innerHTML = "";

            const message = createElement(
                "p",
                "player-error",
                "A YouTube video is not available for this song."
            );

            DOM.youtubePlayer.appendChild(message);
        }

        scrollToSection(DOM.playerSection);
        return;
    }

    const autoplay = CONFIG.YOUTUBE_AUTOPLAY ? "1" : "0";

    const youtubeURL =
        `https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}?autoplay=${autoplay}&rel=0`;

    const iframe = document.createElement("iframe");

    iframe.src = youtubeURL;
    iframe.title = `Playing ${getSongTitle(song)} on YouTube`;
    iframe.width = "100%";
    iframe.height = "100%";

    iframe.setAttribute("frameborder", "0");

    iframe.setAttribute(
        "allow",
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    );

    iframe.setAttribute("allowfullscreen", "");
    iframe.style.border = "none";

    if (DOM.youtubePlayer) {
        DOM.youtubePlayer.innerHTML = "";
        DOM.youtubePlayer.appendChild(iframe);
    }

    scrollToSection(DOM.playerSection);
}


/* ============================================================
   19. INITIAL PAGE STATE
============================================================ */

function initializePage() {

    if (DOM.emptyMessage) {
        DOM.emptyMessage.style.display = "block";
    }

    if (DOM.noResults) {
        DOM.noResults.style.display = "none";
    }

    updateResultCount("Waiting for your vibe...");

    updateSelectedMoods();

    DOM.moodCards.forEach(card => {
        card.setAttribute("aria-pressed", "false");
    });
}


/* ============================================================
   20. START MOODMUSE
============================================================ */

function initializeMoodMuse() {

    console.log("🌙 MoodMuse is initializing...");

    initializePage();
    initializeMoodSelection();
    initializeDiscoverButton();
    initializeSearch();
    initializeSearchNavigation();

    console.log("🎵 MoodMuse successfully loaded!");
}


if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeMoodMuse
    );

} else {

    initializeMoodMuse();

}


/* ============================================================
   END OF MOODMUSE JAVASCRIPT
============================================================ */
