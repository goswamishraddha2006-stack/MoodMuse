
from flask import Flask, request, jsonify
from flask_cors import CORS

from recommender import music_recommender

app = Flask(__name__)
CORS(app)


# Home route
@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Welcome to MoodMuse API!",
        "status": "Backend is running"
    })


# Get available moods
@app.route("/api/moods", methods=["GET"])
def get_moods():
    moods = sorted({
        mood
        for song in music_recommender.songs
        for mood in song.get("moods", [])
    })

    return jsonify({
        "success": True,
        "moods": moods
    })


# Get song recommendations
@app.route("/recommend", methods=["POST", "OPTIONS"])
@app.route("/api/recommend", methods=["POST", "OPTIONS"])
def recommend_songs():

    if request.method == "OPTIONS":
        return "", 200

    try:
        data = request.get_json(silent=True) or {}

        moods = data.get("moods", [])
        genre = data.get("genre")
        language = data.get("language")
        search = data.get("search", "")

        # Support a single mood too
        if not moods and data.get("mood"):
            moods = [data.get("mood")]

        # Normalize filters
        if isinstance(moods, str):
            moods = [moods]

        if genre == "All":
            genre = None

        if language == "All":
            language = None

        limit = min(int(data.get("limit", 30)), 30)

        if limit < 1:
            return jsonify({
                "success": False,
                "error": "Limit must be at least 1"
            }), 400

        # Search takes priority when a search query is provided
        if search and search.strip():
            recommendations = music_recommender.search(
                search.strip(),
                limit=limit
            )
        else:
            recommendations = music_recommender.recommend(
                moods=moods,
                genre=genre,
                language=language,
                limit=limit
            )

        return jsonify({
            "success": True,
            "total": len(recommendations),
            "recommendations": recommendations
        })

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
