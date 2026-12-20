
import json
import re
from pathlib import Path
from difflib import SequenceMatcher

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


BASE_DIR = Path(__file__).resolve().parent.parent
DATA_FILE = BASE_DIR / "data" / "songs.json"

STOP_WORDS = {
    "the", "a", "an", "and", "or", "of", "to",
    "in", "on", "for", "by", "with", "song"
}


def normalize(text):
    text = str(text or "").lower()
    text = re.sub(r"[^\w\s]", " ", text)
    return " ".join(text.split())


def similarity(a, b):
    return SequenceMatcher(None, a, b).ratio()


class MoodMuseRecommender:

    def __init__(self):
        with open(DATA_FILE, "r", encoding="utf-8") as file:
            self.songs = json.load(file)

        self.song_texts = []

        for song in self.songs:
            text = " ".join([
                str(song.get("title", "")),
                str(song.get("artist", "")),
                str(song.get("genre", "")),
                str(song.get("language", "")),
                " ".join(song.get("moods", []))
            ])

            self.song_texts.append(text)

        self.vectorizer = TfidfVectorizer(
            lowercase=True,
            token_pattern=r"(?u)\b\w+\b",
            ngram_range=(1, 2)
        )

        self.tfidf_matrix = self.vectorizer.fit_transform(
            self.song_texts
        )

    def recommend(self, moods=None, genre=None, language=None, limit=10):

        moods = moods or []
        results = []

        if isinstance(moods, str):
            moods = [moods]

        for song in self.songs:
            score = 0

            song_moods = [
                normalize(mood)
                for mood in song.get("moods", [])
            ]

            for mood in moods:
                if normalize(mood) in song_moods:
                    score += 3

            if genre and normalize(genre) != "all":
                if normalize(genre) == normalize(song.get("genre")):
                    score += 2

            if language and normalize(language) != "all":
                if normalize(language) == normalize(song.get("language")):
                    score += 2

            if score > 0:
                results.append((score, song))

        results.sort(key=lambda item: item[0], reverse=True)

        return [
            song for score, song in results[:limit]
        ]

    def search(self, query, limit=10):

        query = normalize(query)

        if not query:
            return []

        query_words = [
            word for word in query.split()
            if word not in STOP_WORDS
        ]

        if not query_words:
            return []

        results = []

        query_vector = self.vectorizer.transform([query])

        for index, song in enumerate(self.songs):

            title = normalize(song.get("title", ""))
            artist = normalize(song.get("artist", ""))

            title_words = title.split()
            artist_words = artist.split()

            score = 0

            # Exact title match
            if query == title:
                score = 200

            # Exact artist match
            elif query == artist:
                score = 190

            # Full phrase match
            elif query in title:
                score = 160

            elif query in artist:
                score = 170

            else:
                # Compare against title and artist only
                for field, words in [
                    (title, title_words),
                    (artist, artist_words)
                ]:

                    # Fuzzy full-phrase matching
                    phrase_score = similarity(query, field)

                    if phrase_score >= 0.72:
                        score = max(
                            score,
                            100 + phrase_score * 40
                        )

                    # Match meaningful query words
                    matched_words = 0

                    for query_word in query_words:
                        best_match = max(
                            [
                                similarity(query_word, word)
                                for word in words
                            ],
                            default=0
                        )

                        if query_word in words or best_match >= 0.78:
                            matched_words += 1

                    if matched_words == len(query_words):
                        score = max(
                            score,
                            90 + matched_words * 10
                        )

                    # Single-word partial matches
                    if len(query_words) == 1:
                        word = query_words[0]

                        if word in field.split():
                            score = max(score, 100)

            # TF-IDF is used only to refine already-matched results
            if score > 0:
                tfidf_score = cosine_similarity(
                    query_vector,
                    self.tfidf_matrix[index]
                )[0][0]

                score += float(tfidf_score) * 5

                results.append((score, index))

        results.sort(key=lambda item: item[0], reverse=True)

        return [
            self.songs[index]
            for score, index in results[:limit]
        ]


recommender = MoodMuseRecommender()


def get_recommendations(moods=None, genre=None, language=None, limit=10):
    return recommender.recommend(moods, genre, language, limit)


def search_songs(query, limit=10):
    return recommender.search(query, limit)


music_recommender = recommender
