import json
import re
from difflib import SequenceMatcher
from pathlib import Path


DATA_FILE = Path(__file__).resolve().parent.parent / "data" / "songs.json"


def normalize(text):
    text = str(text or "").lower()
    text = re.sub(r"[^\w\s]", " ", text)
    return " ".join(text.split())


class MoodMuseRecommender:

    def __init__(self):
        with open(DATA_FILE, "r", encoding="utf-8") as file:
            self.songs = json.load(file)

        if not self.songs:
            raise ValueError("Song dataset is empty.")

        for song in self.songs:
            if "moods" not in song:
                raise ValueError(f"Song is missing moods: {song.get('title', 'unknown')}")

    def recommend(self, moods=None, genre=None, language=None, limit=10):
        if isinstance(moods, str):
            moods = [moods]

        selected_moods = {normalize(mood) for mood in (moods or [])}
        genre = normalize(genre) if genre else ""
        language = normalize(language) if language else ""
        results = []

        for song in self.songs:
            song_moods = {normalize(mood) for mood in song.get("moods", [])}
            song_genre = normalize(song.get("genre"))
            song_language = normalize(song.get("language"))

            if selected_moods and not selected_moods.intersection(song_moods):
                continue
            if genre and genre != "all" and genre != song_genre:
                continue
            if language and language != "all" and language != song_language:
                continue

            score = len(selected_moods.intersection(song_moods))
            results.append((score, song))

        results.sort(key=lambda result: result[0], reverse=True)
        return [song for _, song in results[:limit]]

    def search(self, query, limit=10):
        query = normalize(query)
        if not query:
            return []

        results = []
        for song in self.songs:
            title = normalize(song.get("title"))
            artist = normalize(song.get("artist"))
            if query in title or query in artist:
                score = 2 if query == title or query == artist else 1
                results.append((score, song))
                continue

            similarity = max(
                SequenceMatcher(None, query, title).ratio(),
                SequenceMatcher(None, query, artist).ratio()
            )
            if similarity >= 0.72:
                results.append((similarity, song))

        results.sort(key=lambda result: result[0], reverse=True)
        return [song for _, song in results[:limit]]


music_recommender = MoodMuseRecommender()
