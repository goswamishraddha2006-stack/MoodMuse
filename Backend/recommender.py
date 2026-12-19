
import json
import os

import pandas as pd
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import MinMaxScaler


# Find the dataset file
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "..", "data", "songs.json")


class MusicRecommender:

    def __init__(self):

        # Load JSON dataset
        with open(DATA_PATH, "r", encoding="utf-8") as file:
            self.songs = json.load(file)

        if not self.songs:
            raise ValueError("Song dataset is empty.")

        self.df = pd.DataFrame(self.songs)

        # Check required columns
        required = [
            "id", "name", "artist", "mood",
            "genre", "language", "tempo",
            "energy", "youtube_id"
        ]

        for column in required:
            if column not in self.df.columns:
                raise ValueError(f"Missing column: {column}")

        # Convert values into consistent formats
        self.df["mood"] = self.df["mood"].apply(
            lambda moods: [str(m).lower() for m in moods]
        )

        self.df["genre"] = self.df["genre"].str.lower()
        self.df["language"] = self.df["language"].str.lower()

        self.df["tempo"] = pd.to_numeric(
            self.df["tempo"], errors="coerce"
        ).fillna(self.df["tempo"].median())

        self.df["energy"] = pd.to_numeric(
            self.df["energy"], errors="coerce"
        ).fillna(0.5)

        # Keep energy between 0 and 1
        self.df["energy"] = self.df["energy"].clip(0, 1)

        # Create numerical features
        self.feature_columns = []

        all_moods = sorted({
            mood
            for moods in self.df["mood"]
            for mood in moods
        })

        all_genres = sorted(self.df["genre"].unique())
        all_languages = sorted(self.df["language"].unique())

        for mood in all_moods:
            column = f"mood_{mood}"
            self.df[column] = self.df["mood"].apply(
                lambda moods: int(mood in moods)
            )
            self.feature_columns.append(column)

        for genre in all_genres:
            column = f"genre_{genre}"
            self.df[column] = (
                self.df["genre"] == genre
            ).astype(int)
            self.feature_columns.append(column)

        for language in all_languages:
            column = f"language_{language}"
            self.df[column] = (
                self.df["language"] == language
            ).astype(int)
            self.feature_columns.append(column)

        # Scale tempo and energy
        self.scaler = MinMaxScaler()

        numerical = self.scaler.fit_transform(
            self.df[["tempo", "energy"]]
        )

        self.df["tempo_scaled"] = numerical[:, 0]
        self.df["energy_scaled"] = numerical[:, 1]

        self.feature_columns.extend([
            "tempo_scaled",
            "energy_scaled"
        ])

        # Train KNN
        self.knn = NearestNeighbors(
            n_neighbors=len(self.df),
            metric="euclidean"
        )

        self.knn.fit(self.df[self.feature_columns])

        print("KNN recommendation system is ready!")


    def recommend(self, mood, language=None, genre=None, limit=5):

        mood = mood.strip().lower()

        if not mood:
            raise ValueError("Please select a mood.")

        # Create a preference vector
        query = {
            column: 0
            for column in self.feature_columns
        }

        mood_column = f"mood_{mood}"

        if mood_column not in query:
            raise ValueError(f"Unknown mood: {mood}")

        query[mood_column] = 1

        # Add optional preferences to query
        if genre:
            genre_column = f"genre_{genre.strip().lower()}"
            if genre_column in query:
                query[genre_column] = 1

        if language:
            language_column = (
                f"language_{language.strip().lower()}"
            )
            if language_column in query:
                query[language_column] = 1

        # Use average scaled numerical values
        query["tempo_scaled"] = 0.5
        query["energy_scaled"] = 0.5

        query_df = pd.DataFrame(
            [query],
            columns=self.feature_columns
        )

        # Find nearest songs using KNN
        distances, indices = self.knn.kneighbors(query_df)

        recommendations = []

        # Apply filters and collect nearest songs
        for distance, index in zip(distances[0], indices[0]):

            song = self.df.iloc[index]

            if language and song["language"] != language.strip().lower():
                continue

            if genre and song["genre"] != genre.strip().lower():
                continue

            result = {
                "id": int(song["id"]),
                "name": song["name"],
                "artist": song["artist"],
                "mood": song["mood"],
                "genre": song["genre"],
                "language": song["language"],
                "tempo": float(song["tempo"]),
                "energy": float(song["energy"]),
                "youtube_id": song["youtube_id"],
                "distance": round(float(distance), 4)
            }

            recommendations.append(result)

            if len(recommendations) >= limit:
                break

        return recommendations


# Create recommender object
music_recommender = MusicRecommender()
