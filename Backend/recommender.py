
import json
import re
from pathlib import Path

import numpy as np
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import StandardScaler


# ==========================================
# MOODMUSE RECOMMENDATION ENGINE
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = BASE_DIR / "data" / "songs.json"

FEATURES = [
    "tempo",
    "energy",
    "valence",
    "danceability",
    "acousticness"
]


class MoodMuseRecommender:

    def __init__(self):
        self.songs = []
        self.model = None
        self.scaler = None
        self.feature_matrix = None

        self.load_dataset()

    # ======================================
    # LOAD DATASET
    # ======================================

    def load_dataset(self):

        if not DATASET_PATH.exists():
            raise FileNotFoundError(
                f"Dataset not found: {DATASET_PATH}"
            )

        with open(DATASET_PATH, "r", encoding="utf-8") as file:
            self.songs = json.load(file)

        if not isinstance(self.songs, list):
            raise ValueError(
                "songs.json must contain a JSON list of songs."
            )

        if not self.songs:
            raise ValueError("The song dataset is empty.")

        self.train_model()

        print(f"MoodMuse loaded {len(self.songs)} songs.")

    # ======================================
    # PREPARE NUMERICAL FEATURES
    # ======================================

    def get_features(self, song):

        values = []

        for feature in FEATURES:

            try:
                value = float(song.get(feature, 0))
            except (ValueError, TypeError):
                value = 0.0

            values.append(value)

        return values

    # ======================================
    # TRAIN KNN MODEL
    # ======================================

    def train_model(self):

        self.feature_matrix = np.array(
            [self.get_features(song) for song in self.songs],
            dtype=float
        )

        self.scaler = StandardScaler()

        scaled_features = self.scaler.fit_transform(
            self.feature_matrix
        )

        self.model = NearestNeighbors(
            metric="euclidean",
            algorithm="auto"
        )

        self.model.fit(scaled_features)

    # ======================================
    # NORMALIZE TEXT
    # ======================================

    @staticmethod
    def normalize(value):

        return str(value or "").strip().casefold()

    # ======================================
    # FILTER SONGS
    # ======================================

    def filter_songs(
        self,
        moods=None,
        genre="All",
        language="All"
    ):

        moods = moods or []

        selected_moods = {
            self.normalize(mood)
            for mood in moods
        }

        filtered = []

        for song in self.songs:

            # Genre filter
            if genre and self.normalize(genre) != "all":

                song_genre = self.normalize(song.get("genre"))

                if self.normalize(genre) not in song_genre:
                    continue

            # Language filter
            if language and self.normalize(language) != "all":

                song_language = self.normalize(
                    song.get("language")
                )

                if self.normalize(language) not in song_language:
                    continue

            # Mood filter: a song may match any selected mood.
            if selected_moods:

                song_moods = {
                    self.normalize(mood)
                    for mood in song.get("moods", [])
                }

                if not selected_moods.intersection(song_moods):
                    continue

            filtered.append(song)

        return filtered

    # ======================================
    # SEARCH SONGS
    # ======================================

    def search_songs(self, query):

        query = self.normalize(query)

        if not query:
            return []

        results = []

        for song in self.songs:

            searchable = " ".join([
                str(song.get("title", "")),
                str(song.get("artist", "")),
                str(song.get("genre", "")),
                str(song.get("language", ""))
            ])

            if query in self.normalize(searchable):
                results.append(song)

        return results

    # ======================================
    # RECOMMEND SONGS USING KNN
    # ======================================

    def recommend(
        self,
        moods=None,
        genre="All",
        language="All",
        search=""
    ):

        moods = moods or []

        # Search mode: return matching tracks.
        if search and search.strip():

            results = self.search_songs(search)

            # Apply genre and language filters to search results.
            if genre and self.normalize(genre) != "all":

                results = [
                    song for song in results
                    if self.normalize(genre)
                    in self.normalize(song.get("genre"))
                ]

            if language and self.normalize(language) != "all":

                results = [
                    song for song in results
                    if self.normalize(language)
                    in self.normalize(song.get("language"))
                ]

            return results[:30]

        # Apply selected filters.
        candidates = self.filter_songs(
            moods=moods,
            genre=genre,
            language=language
        )

        if not candidates:
            return []

        if len(candidates) == 1:
            return candidates

        # Build a target profile from matching mood songs.
        mood_matches = []

        if moods:

            selected = {
                self.normalize(mood)
                for mood in moods
            }

            for song in self.songs:

                song_moods = {
                    self.normalize(mood)
                    for mood in song.get("moods", [])
                }

                if selected.intersection(song_moods):
                    mood_matches.append(song)

        if mood_matches:

            target = np.mean(
                [self.get_features(song) for song in mood_matches],
                axis=0
            )

        else:

            target = np.mean(
                [self.get_features(song) for song in candidates],
                axis=0
            )

        target_scaled = self.scaler.transform(
            target.reshape(1, -1)
        )

        # Run KNN across the complete dataset.
        distances, indices = self.model.kneighbors(
            target_scaled,
            n_neighbors=len(self.songs)
        )

        candidate_ids = {
            id(song) for song in candidates
        }

        ranked = []

        for distance, index in zip(
            distances[0],
            indices[0]
        ):

            song = self.songs[index]

            if id(song) in candidate_ids:

                ranked.append((float(distance), song))

        ranked.sort(key=lambda item: item[0])

        return [
            song for _, song in ranked[:30]
        ]


# ==========================================
# CREATE RECOMMENDER INSTANCE
# ==========================================

recommender = MoodMuseRecommender()


def get_recommendations(
    moods=None,
    genre="All",
    language="All",
    search=""
):

    return recommender.recommend(
        moods=moods,
        genre=genre,
        language=language,
        search=search
    )
