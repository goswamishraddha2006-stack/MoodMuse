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
        for mood in song["moods"]
    })

    return jsonify({
        "success": True,
        "moods": moods
    })

# Get song recommendations
@app.route("/api/recommend", methods=["POST"])
@app.route("/recommend", methods=["POST"])
def recommend_songs():
    
    try:

        data = request.get_json(silent=True) or {}

        mood = data.get("mood")
        language = data.get("language")
        genre = data.get("genre")
        limit = data.get("limit", 5)

        if not mood:
            return jsonify({
                "success": False,
                "error": "Mood is required"
            }), 400

        limit = int(limit)

        if limit < 1 or limit > 20:
            return jsonify({
                "success": False,
                "error": "Limit must be between 1 and 20"
            }), 400

        recommendations = music_recommender.recommend(
            mood=mood,
            language=language,
            genre=genre,
            limit=limit
        )

        return jsonify({
            "success": True,
            "selected_mood": mood,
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
