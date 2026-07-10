"""
Flask application entry point for the AI Assignment Feedback Platform.
Initializes the app, registers blueprints, and creates database tables.
"""

import os
import sys
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from config import Config
from models import db

# Add parent directory to path for AI module imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def create_app(config_class=Config):
    """Application factory pattern."""
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    # Ensure upload directory exists
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    
    # Initialize extensions
    CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)
    db.init_app(app)
    jwt = JWTManager(app)
    
    # JWT error handlers
    @jwt.expired_token_loader
    def expired_token(jwt_header, jwt_payload):
        return jsonify({'error': 'Token has expired. Please log in again.'}), 401
    
    @jwt.invalid_token_loader
    def invalid_token(error):
        return jsonify({'error': 'Invalid token. Please log in again.'}), 401
    
    @jwt.unauthorized_loader
    def missing_token(error):
        return jsonify({'error': 'Authorization token is required.'}), 401
    
    # Register blueprints
    from routes.auth import auth_bp
    from routes.assignments import assignments_bp
    from routes.rubrics import rubrics_bp
    from routes.submissions import submissions_bp
    from routes.feedback import feedback_bp
    from routes.analytics import analytics_bp
    from routes.admin import admin_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api')
    app.register_blueprint(assignments_bp, url_prefix='/api')
    app.register_blueprint(rubrics_bp, url_prefix='/api')
    app.register_blueprint(submissions_bp, url_prefix='/api')
    app.register_blueprint(feedback_bp, url_prefix='/api')
    app.register_blueprint(analytics_bp, url_prefix='/api')
    app.register_blueprint(admin_bp, url_prefix='/api')
    
    # Health check endpoint
    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({'status': 'healthy', 'message': 'AI Assignment Feedback Platform API is running'}), 200
    
    # Create all database tables
    with app.app_context():
        db.create_all()
    
    return app


if __name__ == '__main__':
    app = create_app()
    print("\n" + "=" * 60)
    print("  AI Assignment Feedback Platform — Backend Server")
    print("  Running on: http://localhost:5000")
    print("  API Base:   http://localhost:5000/api")
    print("  Health:     http://localhost:5000/api/health")
    print("=" * 60 + "\n")
    app.run(debug=True, host='0.0.0.0', port=5000)
