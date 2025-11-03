from flask import Blueprint, request, jsonify, current_app
from werkzeug.security import generate_password_hash, check_password_hash
from models import db, User
import jwt
from datetime import datetime, timedelta

bp = Blueprint('auth', __name__)


def create_token(user_id, exp_minutes=60*24):
    payload = {
        'user_id': user_id,
        'exp': datetime.utcnow() + timedelta(minutes=exp_minutes)
    }
    token = jwt.encode(payload, current_app.config['SECRET_KEY'], algorithm='HS256')
    # PyJWT >= 2 returns str, older versions return bytes
    if isinstance(token, bytes):
        token = token.decode('utf-8')
    return token


def token_required(f):
    from functools import wraps

    @wraps(f)
    def decorated(*args, **kwargs):
        auth = request.headers.get('Authorization', None)
        if not auth:
            return jsonify({'error': 'Authorization header required'}), 401

        parts = auth.split()
        if len(parts) != 2 or parts[0].lower() != 'bearer':
            return jsonify({'error': 'Authorization header must be Bearer token'}), 401

        token = parts[1]
        try:
            data = jwt.decode(token, current_app.config['SECRET_KEY'], algorithms=['HS256'])
            user = User.query.get(data.get('user_id'))
            if not user:
                return jsonify({'error': 'Invalid token (user not found)'}), 401
            # attach user to request context
            request._auth_user = user
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Token expired'}), 401
        except Exception as e:
            return jsonify({'error': 'Invalid token'}), 401

        return f(*args, **kwargs)

    return decorated


@bp.route('/api/signup', methods=['POST'])
def signup():
    data = request.get_json() or {}
    name = data.get('name', '')
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not email or not password:
        return jsonify({'error': 'email and password are required'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'email already registered'}), 400

    pwd_hash = generate_password_hash(password)
    user = User(name=name.strip() or None, email=email, password_hash=pwd_hash)
    db.session.add(user)
    db.session.commit()

    token = create_token(user.id)
    return jsonify({'user': user.to_dict(), 'token': token}), 201


@bp.route('/api/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not email or not password:
        return jsonify({'error': 'email and password are required'}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({'error': 'invalid credentials'}), 401

    token = create_token(user.id)
    return jsonify({'user': user.to_dict(), 'token': token}), 200


@bp.route('/api/profile', methods=['GET'])
@token_required
def profile():
    user = getattr(request, '_auth_user', None)
    if not user:
        return jsonify({'error': 'unauthorized'}), 401
    return jsonify({'user': user.to_dict()})
