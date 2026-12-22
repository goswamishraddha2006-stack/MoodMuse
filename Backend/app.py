from flask import Flask, jsonify, request
from flask_cors import CORS

from recommender import music_recommender


app = Flask(__name__)
CORS(app)


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Welcome to MoodMuse API!",
        "status": "Backend is running"
    })


@app.route("/api/moods", methods=["GET"])
def get_moods():
    moods = sorted({
        mood
        for song in music_recommender.songs
        for mood in song.get("moods", [])
    })
    return jsonify({"success": True, "moods": moods})


@app.route("/recommend", methods=["POST", "OPTIONS"])
@app.route("/api/recommend", methods=["POST", "OPTIONS"])
def recommend_songs():
    if request.method == "OPTIONS":
        return "", 200

    try:
        data = request.get_json(silent=True) or {}
        moods = data.get("moods", [])
        if not moods and data.get("mood"):
            moods = [data["mood"]]
        if isinstance(moods, str):
            moods = [moods]

        genre = data.get("genre")
        language = data.get("language")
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

        search = data.get("search", "")
        if search and search.strip():
            recommendations = music_recommender.search(search.strip(), limit)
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
        return jsonify({"success": False, "error": str(error)}), 400
    except Exception as error:
        return jsonify({"success": False, "error": str(error)}), 500


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
