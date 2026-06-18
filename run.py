"""
EduTrack — Flask Application Entry Point
"""
import os
from dotenv import load_dotenv

load_dotenv()

from app import create_app

app = create_app(os.getenv("FLASK_ENV", "development"))

if __name__ == "__main__":
    print("\n" + "="*55)
    print(" [Presence AI] Local server is launching...")
    print(" Domain link: http://presence.ai:8080")
    print(" (Make sure presence.ai is mapped to 127.0.0.1 in your hosts file)")
    print("="*55 + "\n")
    app.run(host="0.0.0.0", port=8080, debug=app.config.get("DEBUG", False))
