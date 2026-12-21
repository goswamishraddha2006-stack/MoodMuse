import json
import os

import numpy as np


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "..", "data", "songs.json")


class MusicRecommender:

    def __init__(self):
        with open(DATA_PATH, "r", encoding="utf-8") as file:
            self.songs = json.load(file)

        if not self.songs:
            raise ValueError("Song dataset is empty.")

        required = ["id", "title", "artist", "moods", "genre", "language", "tempo", "energy", "youtubeId"]
        for song in self.songs:
            missing = [column for column in required if column not in song]
            if missing:
                raise ValueError(f"Missing columns: {', '.join(missing)}")

        self.all_moods = sorted({
            str(mood).lower()
            for song in self.songs
            for mood in song["moods"]
        })

        self.features = []
        for song in self.songs:
            song_moods = {str(mood).lower() for mood in song["moods"]}
            vector = [int(mood in song_moods) for mood in self.all_moods]
            vector.extend([
                float(song["tempo"]),
                float(song["energy"])
            ])
            self.features.append(vector)

        self.features = np.array(self.features, dtype=float)
        if len(self.features):
            tempo_min = self.features[:, -2].min()
            tempo_range = max(float(np.ptp(self.features[:, -2])), 1.0)
            energy_min = self.features[:, -1].min()
            energy_range = max(float(np.ptp(self.features[:, -1])), 1.0)
            self.features[:, -2] = (self.features[:, -2] - tempo_min) / tempo_range
            self.features[:, -1] = (self.features[:, -1] - energy_min) / energy_range

        print("Recommendation system is ready!")

    def recommend(self, mood, language=None, genre=None, limit=5):
        mood = mood.strip().lower()
        if not mood:
            raise ValueError("Please select a mood.")
        if mood not in self.all_moods:
            raise ValueError(f"Unknown mood: {mood}")

        language = language.strip().lower() if language else None
        genre = genre.strip().lower() if genre else None

        query = [int(item == mood) for item in self.all_moods]
        query.extend([0.5, 0.5])
        distances = np.linalg.norm(self.features - np.array(query, dtype=float), axis=1)

        recommendations = []
        for index in np.argsort(distances):
            song = self.songs[index]

            if language and str(song["language"]).lower() != language:
                continue
            if genre and str(song["genre"]).lower() != genre:
                continue

            recommendations.append({
                "id": int(song["id"]),
                "title": song["title"],
                "name": song["title"],
                "artist": song["artist"],
                "moods": song["moods"],
                "mood": song["moods"],
                "genre": song["genre"],
                "language": song["language"],
                "tempo": float(song["tempo"]),
                "energy": float(song["energy"]),
                "youtubeId": song["youtubeId"],
                "youtube_id": song["youtubeId"],
                "distance": round(float(distances[index]), 4)
            })

            if len(recommendations) >= limit:
                break

        return recommendations


music_recommender = MusicRecommender()
