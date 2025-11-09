# auth_routes.py
from flask import Blueprint, request, jsonify, session
from config.database import db   # use your db connection

auth_bp = Blueprint('auth', __name__, url_prefix="/api/auth")

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.json or {}
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')
    role = data.get('role', 'guest')
    phone = data.get('phone', '')

    # Debug logging
    print(f"Registration attempt - Name: {name}, Email: {email}, Role: {role}")

    if not name or not email or not password:
        print("ERROR: Missing required fields")
        return jsonify({'error': 'Name, email, and password are required'}), 400

    try:
        rows = db.execute_query("SELECT user_id FROM `User` WHERE email = %s", (email,))
        if rows and len(rows) > 0:
            return jsonify({'error': 'Email already registered'}), 400

        # 👇 plain password insert
        insert_res = db.execute_query(
            "INSERT INTO `User` (name, role, email, phone, password) VALUES (%s, %s, %s, %s, %s)",
            (name, role, email, phone, password)
        )

        return jsonify({'message': 'Registration successful'}), 201

    except Exception as e:
        print(f"ERROR during registration: {str(e)}")
        return jsonify({'error': f'Registration failed: {str(e)}'}), 500


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.json or {}
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'error': 'Email and password required'}), 400

    try:
        rows = db.execute_query(
            "SELECT user_id, name, role, email, password FROM `User` WHERE email = %s",
            (email,)
        )
    except Exception as e:
        print("DB ERROR:", e)
        return jsonify({'error': 'Invalid credentials'}), 401

    if not rows or len(rows) == 0:
        return jsonify({'error': 'Invalid credentials'}), 401

    user = rows[0]

    # 👇 plain password check
    stored_pw = user.get('password')

    if password != stored_pw:
        return jsonify({'error': 'Invalid credentials'}), 401

    # ✅ set session
    session['user_id'] = user['user_id']
    session['name'] = user['name']
    session['role'] = user['role']
    session['email'] = user['email']

    return jsonify({
        'message': 'Login successful',
        'user': {
            'user_id': user['user_id'],
            'name': user['name'],
            'role': user['role'],
            'email': user['email']
        }
    }), 200


@auth_bp.route('/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'message': 'Logout successful'}), 200


@auth_bp.route('/check-session', methods=['GET'])
def check_session():
    if 'user_id' in session:
        return jsonify({
            'logged_in': True,
            'user': {
                'user_id': session['user_id'],
                'name': session['name'],
                'role': session['role'],
                'email': session['email']
            }
        }), 200
    return jsonify({'logged_in': False}), 200
