# admin_routes.py
from flask import Blueprint, request, jsonify
from config.database import db

admin_bp = Blueprint("admin_bp", __name__, url_prefix="/api/admin")

def admin_required(f):
    """Decorator to check if user is admin"""
    def wrapper(*args, **kwargs):
        if 'user_id' not in session or session.get('role') != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        return f(*args, **kwargs)
    wrapper.__name__ = f.__name__
    return wrapper

@admin_bp.route('/register-user', methods=['POST'])
@admin_required
def register_user():
    """Admin can register new owners and guests"""
    data = request.json or {}
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')
    role = data.get('role', 'guest')
    phone = data.get('phone', '')

    if not name or not email or not password:
        return jsonify({'error': 'Name, email, and password are required'}), 400

    if role not in ['owner', 'guest']:
        return jsonify({'error': 'Role must be owner or guest'}), 400

    # Use stored procedure to register user
    result = db.execute_query(
        "CALL RegisterUser(%s,%s,%s,%s,%s)",
        (name, role, email, phone, password),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    
    if result is None or len(result) == 0:
        return jsonify({'error': 'User registration failed'}), 500

    return jsonify({
        'message': 'User registered successfully',
        'user_id': result[0].get('user_id') if result else None
    }), 201

@admin_bp.route('/users', methods=['GET'])
@admin_required
def get_all_users():
    """Get all users using stored procedure"""
    rows = db.execute_query(
        "CALL GetAllUsers()",
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    return jsonify({'users': rows or []}), 200

@admin_bp.route('/users/<int:user_id>', methods=['DELETE'])
@admin_required
def delete_user(user_id):
    """Delete a user using stored procedure"""
    result = db.execute_query(
        "CALL DeleteUserProc(%s)", 
        (user_id,),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if result is not None:
        return jsonify({'message': 'User deleted successfully'}), 200
    return jsonify({'error': 'Failed to delete user'}), 500

@admin_bp.route('/users/<int:user_id>', methods=['PUT'])
@admin_required
def update_user(user_id):
    """Update user details using stored procedure"""
    data = request.json or {}
    name = data.get('name')
    email = data.get('email')
    phone = data.get('phone', '')
    role = data.get('role')

    if not name or not email or not role:
        return jsonify({'error': 'Name, email and role are required'}), 400
    
    if role not in ['owner', 'guest', 'admin']:
        return jsonify({'error': 'Invalid role'}), 400
    
    result = db.execute_query(
        "CALL UpdateUserProc(%s,%s,%s,%s,%s)",
        (user_id, name, email, phone, role),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    
    if result is not None:
        return jsonify({'message': 'User updated successfully'}), 200
    return jsonify({'error': 'Failed to update user'}), 500