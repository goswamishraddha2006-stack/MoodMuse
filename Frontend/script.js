
/* ============================================================
   MOODMUSE — FIND YOUR SOUNDTRACK
   Cosmic Renaissance / Midnight Muse

   Frontend JavaScript
   HTML: index.html
   Backend: Python Flask
   Recommendation Algorithm: KNN
   Dataset: JSON
============================================================ */


/* ============================================================
   1. CONFIGURATION
============================================================ */

const CONFIG = {

    // Flask API endpoint.
    API_URL: "http://127.0.0.1:5000/recommend",

    // Number of recommendations to display.
    MAX_RESULTS: 30,

    // YouTube player settings.
    YOUTUBE_AUTOPLAY: true,

    // Scroll animation.
    SCROLL_BEHAVIOR: "smooth"

};


/* ============================================================
   2. DOM ELEMENT REFERENCES
============================================================ */

const DOM = {

    // Mood selection.
    moodCards: document.querySelectorAll(".mood-card"),

    // Filters.
    genre: document.getElementById("genre"),
    language: document.getElementById("language"),

    // Main buttons.
    discoverButton: document.getElementById("discover-btn"),
    searchButton: document.getElementById("search-btn"),
    searchToggle: document.getElementById("search-toggle"),

    // Search.
    searchInput: document.getElementById("music-search"),

    // Recommendation section.
    recommendationSection: document.getElementById("recommendations"),
    songContainer: document.getElementById("song-container"),

    // Recommendation information.
    resultCount: document.getElementById("result-count"),
    selectedMoodInfo: document.getElementById("selected-mood-info"),
    selectedMoodsContainer: document.getElementById("selected-moods"),

    // Empty and error states.
    emptyMessage: document.getElementById("empty-message"),
    noResults: document.getElementById("no-results"),

    // Music player.
    playerSection: document.getElementById("player"),
    currentSong: document.getElementById("current-song"),
    currentArtist: document.getElementById("current-artist"),
    trackArtwork: document.getElementById("track-artwork"),
    youtubePlayer: document.getElementById("youtube-player")

};


/* ============================================================
   3. APPLICATION STATE

   These variables store what the user is currently doing.
============================================================ */

const state = {

    // Selected moods.
    selectedMoods: [],

    // Songs received from the backend.
    recommendations: [],

    // Currently playing song.
    currentSong: null,

    // Current search query.
    searchQuery: "",

    // Loading state.
    isLoading: false,

    // Last successful request.
    lastRequest: null

};


/* ============================================================
   4. GENERAL HELPER FUNCTIONS
============================================================ */

// Safely scroll to a section.

function scrollToSection(element) {

    if (!element) return;

    element.scrollIntoView({

        behavior: CONFIG.SCROLL_BEHAVIOR,
        block: "start"

    });

}


// Display a message in the result count.

function updateResultCount(message) {

    if (DOM.resultCount) {

        DOM.resultCount.textContent = message;

    }

}


// Create an HTML element safely.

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


// Check whether a value is a valid non-empty string.

function isValidString(value) {

    return typeof value === "string" && value.trim().length > 0;

}


// Get a safe song title.

function getSongTitle(song) {

    return isValidString(song.title)
        ? song.title
        : "Unknown Song";

}


// Get a safe artist name.

function getArtistName(song) {

    return isValidString(song.artist)
        ? song.artist
        : "Unknown Artist";

}


// Normalize values for text searching.

function normalizeText(value) {

    return String(value || "")
        .toLowerCase()
        .trim();

}


/* ============================================================
   5. MOOD SELECTION SYSTEM

   Allows users to select multiple moods.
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

                // Remove selected appearance.
                this.style.outline = "none";
                this.style.borderColor = "";
                this.style.backgroundColor = "";

            } else {

                state.selectedMoods.push(mood);

                this.classList.add("active");
                this.setAttribute("aria-pressed", "true");

                // Visible selected appearance.
                this.style.outline = "2px solid #c4a5ff";
                this.style.outlineOffset = "3px";
                this.style.borderColor = "#c4a5ff";
                this.style.backgroundColor = "rgba(145, 100, 210, 0.18)";

            }

            updateSelectedMoods();

        });

    });

}



// Add or remove a selected mood.

function toggleMood(mood, card) {

    const moodIndex = state.selectedMoods.indexOf(mood);

    if (moodIndex !== -1) {

        // Remove mood if already selected.

        state.selectedMoods.splice(moodIndex, 1);

        card.classList.remove("active");

        card.setAttribute("aria-pressed", "false");

    } else {

        // Add mood if not selected.

        state.selectedMoods.push(mood);

        card.classList.add("active");

        card.setAttribute("aria-pressed", "true");

    }

    updateSelectedMoods();

}


// Update the selected mood display.

function updateSelectedMoods() {

    if (!DOM.selectedMoodsContainer) return;

    DOM.selectedMoodsContainer.innerHTML = "";

    state.selectedMoods.forEach(mood => {

        const tag = createElement(
            "span",
            "selected-mood-tag",
            mood
        );

        DOM.selectedMoodsContainer.appendChild(tag);

    });


    if (DOM.selectedMoodInfo) {

        if (state.selectedMoods.length === 0) {

            DOM.selectedMoodInfo.textContent =
                "Choose the mood you're feeling";

        } else {

            DOM.selectedMoodInfo.textContent =
                `${state.selectedMoods.length} mood(s) selected`;

        }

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

    });

    updateSelectedMoods();

}


/* ============================================================
   7. GET FILTER VALUES
============================================================ */

function getCurrentFilters() {

    return {

        moods: [...state.selectedMoods],

        genre: DOM.genre
            ? DOM.genre.value
            : "All",

        language: DOM.language
            ? DOM.language.value
            : "All",

        search: state.searchQuery

    };

}


/* ============================================================
   8. BACKEND COMMUNICATION

   Sends the user's preferences to Flask.

   Expected request:

   {
       "moods": ["Chill", "Melancholic"],
       "genre": "All",
       "language": "All",
       "search": ""
   }

   Expected response:

   {
       "recommendations": [
           {
               "id": 1,
               "title": "Weightless",
               "artist": "Marconi Union",
               "genre": "Ambient",
               "language": "Instrumental",
               "moods": ["Chill", "Melancholic"],
               "youtubeId": "..."
           }
       ]
   }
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

        throw new Error(
            `Backend returned HTTP ${response.status}`
        );

    }


    const data = await response.json();


    // Support common backend response formats.

    if (Array.isArray(data)) {

        return data;

    }


    if (Array.isArray(data.recommendations)) {

        return data.recommendations;

    }


    if (Array.isArray(data.songs)) {

        return data.songs;

    }


    throw new Error(
        "The backend response does not contain a song array."
    );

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


    // Save search query.

    state.searchQuery = searchQuery.trim();


    // Read the filters.

    const filters = getCurrentFilters();


    // Validate user input.

    const hasMood = filters.moods.length > 0;

    const hasGenre =
        filters.genre &&
        filters.genre !== "All";

    const hasLanguage =
        filters.language &&
        filters.language !== "All";

    const hasSearch = filters.search.length > 0;


    if (!hasMood && !hasGenre && !hasLanguage && !hasSearch) {

        alert(
            "Choose at least one mood, filter, or search term to discover music!"
        );

        return;

    }


    // Start loading.

    setLoading(true);


    try {

        state.lastRequest = filters;


        // Contact Flask backend.

        const songs = await fetchRecommendations(filters);


        // Store results.

        state.recommendations = songs.slice(
            0,
            CONFIG.MAX_RESULTS
        );


        // Display results.

        displayRecommendations(state.recommendations);


    } catch (error) {

        console.error("MoodMuse recommendation error:", error);

        displayError(
            "We couldn't connect to the music recommendation server. Please check whether the backend is running."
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


// Perform search.

function performSearch() {

    if (!DOM.searchInput) return;

    const query = DOM.searchInput.value.trim();


    if (!query) {

        alert(
            "Please enter a song title, artist, or keyword."
        );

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

        const searchSection =
            document.getElementById("search-section");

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


    // Clear old results.

    DOM.songContainer.innerHTML = "";


    // No results found.

    if (!songs || songs.length === 0) {

        displayNoResults();

        return;

    }


    // Hide empty states.

    if (DOM.emptyMessage) {

        DOM.emptyMessage.style.display = "none";

    }

    if (DOM.noResults) {

        DOM.noResults.style.display = "none";

    }


    // Update result counter.

    updateResultCount(
        `${songs.length} songs discovered for you`
    );


    // Create song cards.

    songs.forEach((song, index) => {

        const card = createSongCard(song, index);

        DOM.songContainer.appendChild(card);

    });

}


/* ============================================================
   15. CREATE INDIVIDUAL SONG CARDS
============================================================ */

function createSongCard(song, index) {

    const card = createElement(
        "article",
        "song-card"
    );


    // Store song ID if available.

    if (song.id !== undefined) {

        card.dataset.songId = song.id;

    }


    // Song number.

    const number = createElement(
        "span",
        "song-number",
        String(index + 1).padStart(2, "0")
    );


    // Song title.

    const title = createElement(
        "h3",
        "song-title",
        getSongTitle(song)
    );


    // Artist.

    const artist = createElement(
        "p",
        "song-artist",
        getArtistName(song)
    );


    // Genre.

    const genre = createElement(
        "span",
        "song-genre",
        song.genre || "Unknown Genre"
    );


    // Language.

    const language = createElement(
        "span",
        "song-language",
        song.language || "Unknown Language"
    );


    // Song moods.

    const moods = createElement(
        "p",
        "song-moods",
        Array.isArray(song.moods)
            ? song.moods.join(" • ")
            : "Mood not specified"
    );


    // Metadata container.

    const metadata = createElement(
        "div",
        "song-metadata"
    );

    metadata.appendChild(genre);

    metadata.appendChild(language);


    // Play button.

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


    // Build card.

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


    // Update song title.

    if (DOM.currentSong) {

        DOM.currentSong.textContent =
            getSongTitle(song);

    }


    // Update artist.

    if (DOM.currentArtist) {

        DOM.currentArtist.textContent =
            getArtistName(song);

    }


    // Update artwork if available.

    if (DOM.trackArtwork && song.artwork) {

        if (DOM.trackArtwork.tagName === "IMG") {

            DOM.trackArtwork.src = song.artwork;

            DOM.trackArtwork.alt =
                `${getSongTitle(song)} artwork`;

        }

    }


    // Get YouTube ID.

    const youtubeId = song.youtubeId;


    if (!isValidString(youtubeId)) {

        console.warn(
            "This song does not have a YouTube video ID."
        );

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


    // Prepare YouTube URL.

    const autoplay = CONFIG.YOUTUBE_AUTOPLAY ? "1" : "0";

    const youtubeURL =
        `https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}?autoplay=${autoplay}&rel=0`;


    // Create iframe.

    const iframe = document.createElement("iframe");

    iframe.src = youtubeURL;

    iframe.title =
        `Playing ${getSongTitle(song)} on YouTube`;

    iframe.width = "100%";

    iframe.height = "100%";

    iframe.setAttribute("frameborder", "0");

    iframe.setAttribute(
        "allow",
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    );

    iframe.setAttribute("allowfullscreen", "");

    iframe.style.border = "none";


    // Replace previous video.

    if (DOM.youtubePlayer) {

        DOM.youtubePlayer.innerHTML = "";

        DOM.youtubePlayer.appendChild(iframe);

    }


    // Move to player.

    scrollToSection(DOM.playerSection);

}


/* ============================================================
   19. INITIAL PAGE STATE
============================================================ */

function initializePage() {

    // Show initial empty state.

    if (DOM.emptyMessage) {

        DOM.emptyMessage.style.display = "block";

    }


    // Hide no-results message.

    if (DOM.noResults) {

        DOM.noResults.style.display = "none";

    }


    // Initial result count.

    updateResultCount(
        "Waiting for your vibe..."
    );


    // Initialize mood tags.

    updateSelectedMoods();


    // Accessibility defaults.

    DOM.moodCards.forEach(card => {

        card.setAttribute("aria-pressed", "false");

    });

}


/* ============================================================
   20. START MOODMUSE
============================================================ */

function initializeMoodMuse() {

    console.log(
        "🌙 MoodMuse is initializing..."
    );


    initializePage();

    initializeMoodSelection();

    initializeDiscoverButton();

    initializeSearch();

    initializeSearchNavigation();


    console.log(
        "🎵 MoodMuse successfully loaded!"
    );

}


// Start after HTML is ready.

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
