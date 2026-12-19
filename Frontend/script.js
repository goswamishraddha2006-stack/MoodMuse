
/* =========================================
   MOODMUSE — FRONTEND JAVASCRIPT
   Connects the website to the Flask backend
========================================= */

const API_URL = "http://127.0.0.1:5000";

let selectedMoods = [];

/* =========================================
   1. START THE WEBSITE
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    setupMoodCards();
    setupDiscoverButton();
    setupSearch();
    setupNavigation();
});

/* =========================================
   2. MOOD SELECTION
========================================= */

function setupMoodCards() {
    const moodCards = document.querySelectorAll(".mood-card");

    moodCards.forEach(card => {
        card.addEventListener("click", () => {
            const mood = card.dataset.mood;

            if (!mood) return;

            if (selectedMoods.includes(mood)) {
                selectedMoods = selectedMoods.filter(
                    item => item !== mood
                );
                card.classList.remove("selected");
                card.classList.remove("active");
            } else {
                selectedMoods.push(mood);
                card.classList.add("selected");
            }

            updateSelectedMoods();
        });
    });
}

function updateSelectedMoods() {
    const moodContainer = document.querySelector("#selected-moods");
    const moodInfo = document.querySelector("#selected-mood-info");

    if (moodContainer) {
        moodContainer.textContent = selectedMoods.length
            ? selectedMoods.join(", ")
            : "No moods selected";
    }

    if (moodInfo) {
        moodInfo.textContent = selectedMoods.length
            ? "Your selected moods"
            : "Choose your mood to discover music";
    }
}

/* =========================================
   3. DISCOVER BUTTON
========================================= */

function setupDiscoverButton() {
    const button = document.querySelector("#discover-btn");

    if (button) {
        button.addEventListener("click", getRecommendations);
    }
}

/* =========================================
   4. SEARCH
========================================= */

function setupSearch() {
    const searchButton = document.querySelector("#search-btn");
    const searchInput = document.querySelector("#music-search");

    if (searchButton) {
        searchButton.addEventListener(
            "click",
            getRecommendations
        );
    }

    if (searchInput) {
        searchInput.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                getRecommendations();
            }
        });
    }
}

/* =========================================
   5. GET RECOMMENDATIONS FROM BACKEND
========================================= */

async function getRecommendations() {
    const genre = document.querySelector("#genre")?.value || "All";
    const language = document.querySelector("#language")?.value || "All";
    const search = document.querySelector("#music-search")?.value.trim() || "";

    const container = document.querySelector("#song-container");

    if (container) {
        container.textContent = "Finding your soundtrack...";
    }

    try {
        const response = await fetch(`${API_URL}/api/recommend`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                moods: selectedMoods,
                genre: genre,
                language: language,
                search: search
            })
        });

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();

        const songs = Array.isArray(data)
            ? data
            : data.recommendations || data.songs || [];

        displayRecommendations(songs);

    } catch (error) {
        console.error("MoodMuse error:", error);

        if (container) {
            container.textContent =
                "Unable to connect to MoodMuse. Please make sure the backend server is running.";
        }
    }
}

/* =========================================
   6. DISPLAY RECOMMENDED SONGS
========================================= */

function displayRecommendations(songs) {
    const container = document.querySelector("#song-container");
    const emptyMessage = document.querySelector("#empty-message");
    const noResults = document.querySelector("#no-results");
    const resultCount = document.querySelector("#result-count");

    if (!container) return;

    container.replaceChildren();

    if (emptyMessage) {
        emptyMessage.style.display = "none";
    }

    if (!Array.isArray(songs) || songs.length === 0) {
        if (noResults) {
            noResults.style.display = "block";
        }

        if (resultCount) {
            resultCount.textContent = "0";
        }

        return;
    }

    if (noResults) {
        noResults.style.display = "none";
    }

    if (resultCount) {
        resultCount.textContent = String(songs.length);
    }

    songs.forEach(song => {
        const card = document.createElement("div");
        card.className = "song-card";

        const title = document.createElement("h3");
        title.textContent = song.title || "Unknown song";

        const artist = document.createElement("p");
        artist.textContent = song.artist || "Unknown artist";

        const genre = document.createElement("p");
        genre.textContent = song.genre || "";

        const playButton = document.createElement("button");
        playButton.type = "button";
        playButton.textContent = "Play";

        playButton.addEventListener("click", () => {
            playSong(song);
        });

        card.append(title, artist, genre, playButton);
        container.appendChild(card);
    });
}

/* =========================================
   7. YOUTUBE MUSIC PLAYER
========================================= */

function playSong(song) {
    const currentSong = document.querySelector("#current-song");
    const currentArtist = document.querySelector("#current-artist");
    const player = document.querySelector("#youtube-player");

    if (currentSong) {
        currentSong.textContent = song.title || "Unknown song";
    }

    if (currentArtist) {
        currentArtist.textContent = song.artist || "Unknown artist";
    }

    if (!player) return;

    player.replaceChildren();

    if (!song.youtubeId) {
        const message = document.createElement("p");
        message.textContent =
            "YouTube video ID has not been added for this song yet.";

        player.appendChild(message);
        return;
    }

    const iframe = document.createElement("iframe");

    iframe.width = "100%";
    iframe.height = "315";
    iframe.src =
        `https://www.youtube.com/embed/${encodeURIComponent(song.youtubeId)}`;

    iframe.title = "MoodMuse YouTube Music Player";
    iframe.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;

    player.appendChild(iframe);
}

/* =========================================
   8. NAVIGATION
========================================= */

function setupNavigation() {
    document.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", () => {
            document.querySelectorAll(".nav-link").forEach(item => {
                item.classList.remove("active");
            });

            link.classList.add("active");
        });
    });
}
