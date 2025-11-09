# routes/owner_routes.py
from flask import Blueprint, request, jsonify, session
from config.database import db

owner_bp = Blueprint('owner', __name__, url_prefix="/api/owner")

def owner_required(f):
    def decorated_function(*args, **kwargs):
        if 'role' not in session or session['role'] not in ['owner', 'admin']:
            return jsonify({'error': 'Owner access required'}), 403
        return f(*args, **kwargs)
    decorated_function.__name__ = f.__name__
    return decorated_function

# =====================================================
# HOMES
# =====================================================
@owner_bp.route('/homes', methods=['GET'])
@owner_required
def get_my_homes():
    homes = db.execute_query(
        "CALL GetHomesByOwner(%s)", 
        (session['user_id'],),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if homes is None:
        return jsonify({'error': 'Failed to fetch homes'}), 500
    return jsonify({'homes': homes}), 200

@owner_bp.route('/homes', methods=['POST'])
@owner_required
def add_home():
    data = request.json or {}
    address = data.get('address')
    if not address:
        return jsonify({'error': 'Address required'}), 400
    
    res = db.execute_query(
        "CALL AddHomeToUserProc(%s,%s)", 
        (session['user_id'], address),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to add home'}), 500
    return jsonify({'message': 'Home added'}), 201

@owner_bp.route('/homes/<int:home_id>', methods=['PUT'])
@owner_required
def update_home(home_id):
    data = request.json or {}
    new_address = data.get('address')
    if not new_address:
        return jsonify({'error': 'Address required'}), 400
    
    # Verify ownership
    if session['role'] == 'owner':
        homes = db.execute_query(
            "CALL GetHomesByOwner(%s)", 
            (session['user_id'],),
            user=session.get('db_user'), 
            password=session.get('db_password')
        )
        if not any(h['home_id'] == home_id for h in homes):
            return jsonify({'error': 'Access denied'}), 403
    
    res = db.execute_query(
        "CALL UpdateHomeAddressProc(%s,%s)", 
        (home_id, new_address),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to update home'}), 500
    return jsonify({'message': 'Home updated'}), 200

@owner_bp.route('/homes/<int:home_id>', methods=['DELETE'])
@owner_required
def delete_home(home_id):
    if session['role'] == 'owner':
        homes = db.execute_query(
            "CALL GetHomesByOwner(%s)", 
            (session['user_id'],),
            user=session.get('db_user'), 
            password=session.get('db_password')
        )
        if not any(h['home_id'] == home_id for h in homes):
            return jsonify({'error': 'Access denied'}), 403
    
    res = db.execute_query(
        "CALL DeleteHomeProc(%s)", 
        (home_id,),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to delete home'}), 500
    return jsonify({'message': 'Home deleted'}), 200

# =====================================================
# ROOMS
# =====================================================
@owner_bp.route('/homes/<int:home_id>/rooms', methods=['GET'])
@owner_required
def get_home_rooms(home_id):
    if session['role'] == 'owner':
        homes = db.execute_query(
            "CALL GetHomesByOwner(%s)", 
            (session['user_id'],),
            user=session.get('db_user'), 
            password=session.get('db_password')
        )
        if not any(h['home_id'] == home_id for h in homes):
            return jsonify({'error': 'Access denied'}), 403
    
    rooms = db.execute_query(
        "CALL GetRoomsByHome(%s)", 
        (home_id,),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if rooms is None:
        return jsonify({'error': 'Failed to fetch rooms'}), 500
    return jsonify({'rooms': rooms}), 200

@owner_bp.route('/homes/<int:home_id>/rooms', methods=['POST'])
@owner_required
def add_room(home_id):
    data = request.json or {}
    name = data.get('name')
    if not name:
        return jsonify({'error': 'Room name required'}), 400
    
    if session['role'] == 'owner':
        homes = db.execute_query(
            "CALL GetHomesByOwner(%s)", 
            (session['user_id'],),
            user=session.get('db_user'), 
            password=session.get('db_password')
        )
        if not any(h['home_id'] == home_id for h in homes):
            return jsonify({'error': 'Access denied'}), 403
    
    res = db.execute_query(
        "CALL AddRoomToHomeProc(%s,%s)", 
        (home_id, name),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to add room'}), 500
    return jsonify({'message': 'Room added'}), 201

@owner_bp.route('/rooms/<int:room_id>', methods=['PUT'])
@owner_required
def update_room(room_id):
    data = request.json or {}
    new_name = data.get('name')
    if not new_name:
        return jsonify({'error': 'Room name required'}), 400
    
    res = db.execute_query(
        "CALL UpdateRoomNameProc(%s,%s)", 
        (room_id, new_name),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to update room'}), 500
    return jsonify({'message': 'Room updated'}), 200

@owner_bp.route('/rooms/<int:room_id>', methods=['DELETE'])
@owner_required
def delete_room(room_id):
    res = db.execute_query(
        "CALL DeleteRoomProc(%s)", 
        (room_id,),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to delete room'}), 500
    return jsonify({'message': 'Room deleted'}), 200

# =====================================================
# DEVICES
# =====================================================
@owner_bp.route('/rooms/<int:room_id>/devices', methods=['GET'])
@owner_required
def get_room_devices(room_id):
    devices = db.execute_query(
        "CALL GetDevicesByRoom(%s)", 
        (room_id,),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if devices is None:
        return jsonify({'error': 'Failed to fetch devices'}), 500
    return jsonify({'devices': devices}), 200

@owner_bp.route('/rooms/<int:room_id>/devices', methods=['POST'])
@owner_required
def add_device(room_id):
    data = request.json or {}
    device_type = data.get('type')
    brand = data.get('brand')
    power = data.get('power_rating', 0)
    status = data.get('status', 'OFF')
    
    if not device_type or not brand:
        return jsonify({'error': 'Device type and brand required'}), 400
    
    res = db.execute_query(
        "CALL AddDeviceToRoomProc(%s,%s,%s,%s,%s)",
        (room_id, device_type, brand, power, status),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to add device'}), 500
    return jsonify({'message': 'Device added'}), 201

@owner_bp.route('/devices/<int:device_id>', methods=['PUT'])
@owner_required
def update_device(device_id):
    data = request.json or {}
    device_type = data.get('type')
    brand = data.get('brand')
    power = data.get('power_rating', 0)
    status = data.get('status', 'OFF')
    
    if not device_type or not brand:
        return jsonify({'error': 'Device type and brand required'}), 400
    
    res = db.execute_query(
        "CALL UpdateDeviceProc(%s,%s,%s,%s,%s)",
        (device_id, device_type, brand, power, status),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to update device'}), 500
    return jsonify({'message': 'Device updated'}), 200

@owner_bp.route('/devices/<int:device_id>', methods=['DELETE'])
@owner_required
def delete_device(device_id):
    res = db.execute_query(
        "CALL DeleteDeviceProc(%s)", 
        (device_id,),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to delete device'}), 500
    return jsonify({'message': 'Device deleted'}), 200

@owner_bp.route('/devices/<int:device_id>/status', methods=['PUT'])
@owner_required
def update_device_status(device_id):
    data = request.json or {}
    status = data.get('status')
    if status not in ['ON', 'OFF']:
        return jsonify({'error': 'Invalid status'}), 400
    
    event_type = 'turned_on' if status == 'ON' else 'turned_off'
    res = db.execute_query(
        "CALL LogDeviceEventProc(%s,%s,%s)", 
        (device_id, event_type, None),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to update status'}), 500
    return jsonify({'message': 'Device status updated'}), 200

# =====================================================
# AUTOMATION RULES
# =====================================================
@owner_bp.route('/automation-rules', methods=['GET'])
@owner_required
def get_automation_rules():
    rules = db.execute_query(
        "CALL GetAutomationRulesByOwner(%s)", 
        (session['user_id'],),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if rules is None:
        return jsonify({'error': 'Failed to fetch automation rules'}), 500
    return jsonify({'rules': rules}), 200

@owner_bp.route('/automation-rules', methods=['POST'])
@owner_required
def add_automation_rule():
    data = request.json or {}
    home_id = data.get('home_id')
    trigger = data.get('trigger_condition')
    action = data.get('action')
    priority = data.get('priority', 1)
    
    if not home_id or not trigger or not action:
        return jsonify({'error': 'Home ID, trigger and action required'}), 400
    
    res = db.execute_query(
        "CALL AddAutomationRuleProc(%s,%s,%s,%s,%s)",
        (home_id, session['user_id'], trigger, action, priority),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to add rule'}), 500
    return jsonify({'message': 'Automation rule added'}), 201

@owner_bp.route('/automation-rules/<int:rule_id>', methods=['PUT'])
@owner_required
def update_automation_rule(rule_id):
    data = request.json or {}
    trigger = data.get('trigger_condition')
    action = data.get('action')
    priority = data.get('priority', 1)
    
    if not trigger or not action:
        return jsonify({'error': 'Trigger and action required'}), 400
    
    res = db.execute_query(
        "CALL UpdateAutomationRuleProc(%s,%s,%s,%s)",
        (rule_id, trigger, action, priority),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to update rule'}), 500
    return jsonify({'message': 'Automation rule updated'}), 200

@owner_bp.route('/automation-rules/<int:rule_id>', methods=['DELETE'])
@owner_required
def delete_automation_rule(rule_id):
    res = db.execute_query(
        "CALL DeleteAutomationRuleProc(%s)", 
        (rule_id,),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if res is None:
        return jsonify({'error': 'Failed to delete rule'}), 500
    return jsonify({'message': 'Automation rule deleted'}), 200

# =====================================================
# ENERGY & ALERTS
# =====================================================
@owner_bp.route('/energy-usage', methods=['GET'])
@owner_required
def get_energy_usage():
    usage = db.execute_query(
        "CALL GetEnergyUsageByOwnerProc(%s)", 
        (session['user_id'],),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if usage is None:
        return jsonify({'error': 'Failed to fetch energy usage'}), 500
    return jsonify({'energy_usage': usage}), 200

@owner_bp.route('/alerts', methods=['GET'])
@owner_required
def get_my_alerts():
    alerts = db.execute_query(
        "CALL GetAlertsByOwnerProc(%s)", 
        (session['user_id'],),
        user=session.get('db_user'), 
        password=session.get('db_password')
    )
    if alerts is None:
        return jsonify({'error': 'Failed to fetch alerts'}), 500
    return jsonify({'alerts': alerts}), 200