from flask import Flask, jsonify
from models import db
from flask_cors import CORS
import os

def create_app(test_config=None):
    app = Flask(__name__, instance_relative_config=False)

    # Configuration
    app.config['SECRET_KEY'] = os.environ.get('FILLIX_SECRET', 'dev-secret-fillix')
    db_path = os.environ.get('FILLIX_DB', 'sqlite:///fillix.db')
    app.config['SQLALCHEMY_DATABASE_URI'] = db_path
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    if test_config:
        app.config.update(test_config)

    # Initialize extensions
    db.init_app(app)
    # enable CORS for dev / popup consumption
    CORS(app)

    # Register blueprints
    from routes.auth import bp as auth_bp
    app.register_blueprint(auth_bp)
    from routes.autofill import bp as autofill_bp
    app.register_blueprint(autofill_bp)

    @app.route('/api/health')
    def health():
        return jsonify({'status': 'ok'})

    # Create DB tables if missing
    with app.app_context():
        db.create_all()

    return app


if __name__ == '__main__':
    app = create_app()
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
