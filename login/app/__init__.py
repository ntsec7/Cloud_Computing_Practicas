import os

from flask import Flask
from flask_cors import CORS


def create_app():
    app = Flask(__name__)

    origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ]

    production_origin = os.getenv("FRONTEND_ORIGIN") #para cuando se despliegue

    if production_origin:
        origins.append(production_origin)

    CORS(app, origins=origins)

    from app.routes import admin_bp, auth_bp, health_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(health_bp)

    return app