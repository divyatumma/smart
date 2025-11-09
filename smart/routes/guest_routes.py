# routes/guest_routes.py
from flask import Blueprint, request, jsonify, session
from config.database import db

guest_bp = Blueprint('guest', __name__, url_prefix="/api/guest")

def login_required(f):
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({'error': 'Login required'}), 401
        return f(*args, **kwargs)
    decorated_function.__name__ = f.__name__
    return decorated_function

@guest_bp.route('/homes', methods=['GET'])
@login_required
def get_homes():
    """Get all homes using stored procedure"""
    rows = db.execute_query(
        "CALL GetAllHomesForGuest()", 
        (),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if rows is None:
        return jsonify({'error': 'Failed to fetch homes'}), 500
    return jsonify({'homes': rows}), 200

@guest_bp.route('/devices', methods=['GET'])
@login_required
def get_devices():
    """Get all devices using stored procedure"""
    devices = db.execute_query(
        "CALL GetAllDevicesForGuest()", 
        (),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if devices is None:
        return jsonify({'error': 'Failed to fetch devices'}), 500
    return jsonify({'devices': devices}), 200

@guest_bp.route('/sensors', methods=['GET'])
@login_required
def get_sensors():
    """Get unresolved alerts (sensors data) using stored procedure"""
    sensors = db.execute_query(
        "CALL GetUnresolvedAlertsProc()", 
        (),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if sensors is None:
        return jsonify({'error': 'Failed to fetch sensors'}), 500
    return jsonify({'sensors': sensors}), 200