// dashboard.js - Complete with Owner CRUD Operations & Admin Edit

let currentUser = null;
let currentHomeId = null;
let currentRoomId = null;
let editingUserId = null;

// Check session and load appropriate dashboard
window.addEventListener('load', async () => {
    try {
        const response = await fetch('/api/auth/check-session');
        const data = await response.json();
        
        if (!data.logged_in) {
            window.location.href = '/';
            return;
        }
        
        currentUser = data.user;
        document.getElementById('user-name').textContent = currentUser.name;
        document.getElementById('user-role').textContent = currentUser.role.toUpperCase();
        
        loadDashboardByRole(currentUser.role);
        
    } catch (error) {
        console.error('Session check error:', error);
        window.location.href = '/';
    }
});

function loadDashboardByRole(role) {
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.style.display = 'none';
    });
    
    if (role === 'admin') {
        document.getElementById('admin-section').style.display = 'block';
        loadAdminDashboard();
    } else if (role === 'owner') {
        document.getElementById('owner-section').style.display = 'block';
        loadOwnerDashboard();
    } else if (role === 'guest') {
        document.getElementById('guest-section').style.display = 'block';
        loadGuestDashboard();
    }
}

// ========== ADMIN DASHBOARD ==========
async function loadAdminDashboard() {
    loadAllUsers();
}

async function loadAllUsers() {
    try {
        const response = await fetch('/api/admin/users');
        const data = await response.json();
        
        const tbody = document.getElementById('users-table-body');
        tbody.innerHTML = '';
        
        if (data.users && data.users.length > 0) {
            data.users.forEach(user => {
                const row = `
                    <tr>
                        <td>${user.user_id}</td>
                        <td>${user.name}</td>
                        <td>${user.email}</td>
                        <td>${user.phone || '-'}</td>
                        <td><span class="badge badge-${user.role}">${user.role}</span></td>
                        <td>
                            <button onclick="editUser(${user.user_id}, '${user.name}', '${user.email}', '${user.phone || ''}', '${user.role}')" class="btn btn-sm">Edit</button>
                            <button onclick="deleteUser(${user.user_id})" class="btn btn-sm btn-danger">Delete</button>
                        </td>
                    </tr>
                `;
                tbody.innerHTML += row;
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="6">No users found</td></tr>';
        }
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

function showAddUserForm() {
    editingUserId = null;
    document.getElementById('user-form-title').textContent = 'Add New User';
    document.getElementById('user-form').reset();
    document.getElementById('user-form-modal').style.display = 'block';
}

function editUser(userId, name, email, phone, role) {
    editingUserId = userId;
    document.getElementById('user-form-title').textContent = 'Edit User';
    document.getElementById('user-name-input').value = name;
    document.getElementById('user-email-input').value = email;
    document.getElementById('user-phone-input').value = phone;
    document.getElementById('user-role-input').value = role;
    document.getElementById('user-form-modal').style.display = 'block';
}

function closeUserForm() {
    document.getElementById('user-form-modal').style.display = 'none';
    editingUserId = null;
}

document.getElementById('user-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('user-name-input').value,
        email: document.getElementById('user-email-input').value,
        password: document.getElementById('user-password-input').value,
        phone: document.getElementById('user-phone-input').value,
        role: document.getElementById('user-role-input').value
    };
    
    try {
        let response;
        if (editingUserId) {
            // Update existing user
            response = await fetch(`/api/admin/users/${editingUserId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        } else {
            // Add new user
            response = await fetch('/api/admin/register-user', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        }
        
        const data = await response.json();
        
        if (response.ok) {
            alert(editingUserId ? 'User updated successfully!' : 'User added successfully!');
            closeUserForm();
            loadAllUsers();
        } else {
            alert(data.error || 'Operation failed');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Network error');
    }
});

async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user?')) return;
    
    try {
        const response = await fetch(`/api/admin/users/${userId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            alert('User deleted successfully');
            loadAllUsers();
        } else {
            alert('Failed to delete user');
        }
    } catch (error) {
        console.error('Error deleting user:', error);
    }
}

// ========== OWNER DASHBOARD ==========
async function loadOwnerDashboard() {
    showOwnerTab('homes');
}

function showOwnerTab(tab) {
    document.querySelectorAll('.owner-tab-content').forEach(t => t.style.display = 'none');
    document.querySelectorAll('.owner-tab-btn').forEach(btn => btn.classList.remove('active'));
    
    document.getElementById(`owner-${tab}-tab`).style.display = 'block';
    event.target.classList.add('active');
    
    if (tab === 'homes') loadOwnerHomes();
    else if (tab === 'rules') loadAutomationRules();
    else if (tab === 'alerts') loadOwnerAlerts();
    else if (tab === 'energy') loadOwnerEnergyUsage();
}

// ===== HOMES CRUD =====
async function loadOwnerHomes() {
    try {
        const response = await fetch('/api/owner/homes');
        const data = await response.json();
        
        const container = document.getElementById('homes-list');
        container.innerHTML = '';
        
        if (data.homes && data.homes.length > 0) {
            data.homes.forEach(home => {
                container.innerHTML += `
                    <div class="card">
                        <h3>${home.address || 'Home ' + home.home_id}</h3>
                        <p>Rooms: ${home.total_rooms || 0} | Devices: ${home.total_devices || 0}</p>
                        <div class="card-actions">
                            <button onclick="viewHomeRooms(${home.home_id})" class="btn btn-sm">View Rooms</button>
                            <button onclick="editHome(${home.home_id}, '${home.address}')" class="btn btn-sm">Edit</button>
                            <button onclick="deleteHome(${home.home_id})" class="btn btn-sm btn-danger">Delete</button>
                        </div>
                    </div>
                `;
            });
        } else {
            container.innerHTML = '<p>No homes found. Add your first home!</p>';
        }
    } catch (error) {
        console.error('Error loading homes:', error);
        document.getElementById('homes-list').innerHTML = '<p>Error loading homes</p>';
    }
}

function showAddHomeModal() {
    document.getElementById('home-modal-title').textContent = 'Add Home';
    document.getElementById('home-address').value = '';
    document.getElementById('home-id').value = '';
    document.getElementById('home-modal').style.display = 'block';
}

function editHome(homeId, address) {
    document.getElementById('home-modal-title').textContent = 'Edit Home';
    document.getElementById('home-address').value = address;
    document.getElementById('home-id').value = homeId;
    document.getElementById('home-modal').style.display = 'block';
}

function closeHomeModal() {
    document.getElementById('home-modal').style.display = 'none';
}

async function saveHome() {
    const address = document.getElementById('home-address').value;
    const homeId = document.getElementById('home-id').value;
    
    if (!address) {
        alert('Please enter an address');
        return;
    }
    
    try {
        let response;
        if (homeId) {
            response = await fetch(`/api/owner/homes/${homeId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ address })
            });
        } else {
            response = await fetch('/api/owner/homes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ address })
            });
        }
        
        if (response.ok) {
            alert(homeId ? 'Home updated!' : 'Home added!');
            closeHomeModal();
            loadOwnerHomes();
        } else {
            const data = await response.json();
            alert(data.error || 'Failed to save home');
        }
    } catch (error) {
        console.error('Error saving home:', error);
        alert('Network error');
    }
}

async function deleteHome(homeId) {
    if (!confirm('Delete this home and all its rooms/devices?')) return;
    
    try {
        const response = await fetch(`/api/owner/homes/${homeId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            alert('Home deleted');
            loadOwnerHomes();
        } else {
            alert('Failed to delete home');
        }
    } catch (error) {
        console.error('Error deleting home:', error);
    }
}

// ===== ROOMS CRUD =====
async function viewHomeRooms(homeId) {
    currentHomeId = homeId;
    document.getElementById('rooms-section').style.display = 'block';
    loadRooms(homeId);
}

function closeRoomsSection() {
    document.getElementById('rooms-section').style.display = 'none';
    currentHomeId = null;
}

async function loadRooms(homeId) {
    try {
        const response = await fetch(`/api/owner/homes/${homeId}/rooms`);
        const data = await response.json();
        
        const container = document.getElementById('rooms-list');
        container.innerHTML = '';
        
        if (data.rooms && data.rooms.length > 0) {
            data.rooms.forEach(room => {
                container.innerHTML += `
                    <div class="card">
                        <h4>${room.name || 'Room ' + room.room_id}</h4>
                        <div class="card-actions">
                            <button onclick="viewRoomDevices(${room.room_id})" class="btn btn-sm">View Devices</button>
                            <button onclick="editRoom(${room.room_id}, '${room.name}')" class="btn btn-sm">Edit</button>
                            <button onclick="deleteRoom(${room.room_id})" class="btn btn-sm btn-danger">Delete</button>
                        </div>
                    </div>
                `;
            });
        } else {
            container.innerHTML = '<p>No rooms found. Add your first room!</p>';
        }
    } catch (error) {
        console.error('Error loading rooms:', error);
    }
}

function showAddRoomModal() {
    if (!currentHomeId) {
        alert('Please select a home first');
        return;
    }
    document.getElementById('room-modal-title').textContent = 'Add Room';
    document.getElementById('room-name').value = '';
    document.getElementById('room-id').value = '';
    document.getElementById('room-modal').style.display = 'block';
}

function editRoom(roomId, name) {
    document.getElementById('room-modal-title').textContent = 'Edit Room';
    document.getElementById('room-name').value = name;
    document.getElementById('room-id').value = roomId;
    document.getElementById('room-modal').style.display = 'block';
}

function closeRoomModal() {
    document.getElementById('room-modal').style.display = 'none';
}

async function saveRoom() {
    const name = document.getElementById('room-name').value;
    const roomId = document.getElementById('room-id').value;
    
    if (!name) {
        alert('Please enter a room name');
        return;
    }
    
    try {
        let response;
        if (roomId) {
            response = await fetch(`/api/owner/rooms/${roomId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name })
            });
        } else {
            response = await fetch(`/api/owner/homes/${currentHomeId}/rooms`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name })
            });
        }
        
        if (response.ok) {
            alert(roomId ? 'Room updated!' : 'Room added!');
            closeRoomModal();
            loadRooms(currentHomeId);
        } else {
            const data = await response.json();
            alert(data.error || 'Failed to save room');
        }
    } catch (error) {
        console.error('Error saving room:', error);
        alert('Network error');
    }
}

async function deleteRoom(roomId) {
    if (!confirm('Delete this room and all its devices?')) return;
    
    try {
        const response = await fetch(`/api/owner/rooms/${roomId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            alert('Room deleted');
            loadRooms(currentHomeId);
        } else {
            alert('Failed to delete room');
        }
    } catch (error) {
        console.error('Error deleting room:', error);
    }
}

// ===== DEVICES CRUD =====
async function viewRoomDevices(roomId) {
    currentRoomId = roomId;
    document.getElementById('devices-section').style.display = 'block';
    loadDevices(roomId);
}

function closeDevicesSection() {
    document.getElementById('devices-section').style.display = 'none';
    currentRoomId = null;
}

async function loadDevices(roomId) {
    try {
        const response = await fetch(`/api/owner/rooms/${roomId}/devices`);
        const data = await response.json();
        
        const container = document.getElementById('devices-list');
        container.innerHTML = '';
        
        if (data.devices && data.devices.length > 0) {
            data.devices.forEach(device => {
                container.innerHTML += `
                    <div class="card">
                        <h4>${device.type || 'Device'}</h4>
                        <p><strong>Brand:</strong> ${device.brand || 'N/A'}</p>
                        <p><strong>Power:</strong> ${device.power_rating || 0}W</p>
                        <p><strong>Status:</strong> <span class="badge badge-${device.status === 'ON' ? 'success' : 'danger'}">${device.status || 'OFF'}</span></p>
                        <div class="card-actions">
                            <button onclick="toggleDevice(${device.device_id}, '${device.status}')" class="btn btn-sm">
                                ${device.status === 'ON' ? 'Turn OFF' : 'Turn ON'}
                            </button>
                            <button onclick="editDevice(${device.device_id}, '${device.type}', '${device.brand}', ${device.power_rating}, '${device.status}')" class="btn btn-sm">Edit</button>
                            <button onclick="deleteDevice(${device.device_id})" class="btn btn-sm btn-danger">Delete</button>
                        </div>
                    </div>
                `;
            });
        } else {
            container.innerHTML = '<p>No devices found. Add your first device!</p>';
        }
    } catch (error) {
        console.error('Error loading devices:', error);
    }
}

function showAddDeviceModal() {
    if (!currentRoomId) {
        alert('Please select a room first');
        return;
    }
    document.getElementById('device-modal-title').textContent = 'Add Device';
    document.getElementById('device-form').reset();
    document.getElementById('device-id').value = '';
    document.getElementById('device-modal').style.display = 'block';
}

function editDevice(deviceId, type, brand, power, status) {
    document.getElementById('device-modal-title').textContent = 'Edit Device';
    document.getElementById('device-type').value = type;
    document.getElementById('device-brand').value = brand;
    document.getElementById('device-power').value = power;
    document.getElementById('device-status').value = status;
    document.getElementById('device-id').value = deviceId;
    document.getElementById('device-modal').style.display = 'block';
}

function closeDeviceModal() {
    document.getElementById('device-modal').style.display = 'none';
}

async function saveDevice() {
    const type = document.getElementById('device-type').value;
    const brand = document.getElementById('device-brand').value;
    const power_rating = document.getElementById('device-power').value;
    const status = document.getElementById('device-status').value;
    const deviceId = document.getElementById('device-id').value;
    
    if (!type || !brand) {
        alert('Please enter device type and brand');
        return;
    }
    
    try {
        let response;
        if (deviceId) {
            response = await fetch(`/api/owner/devices/${deviceId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type, brand, power_rating, status })
            });
        } else {
            response = await fetch(`/api/owner/rooms/${currentRoomId}/devices`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type, brand, power_rating, status })
            });
        }
        
        if (response.ok) {
            alert(deviceId ? 'Device updated!' : 'Device added!');
            closeDeviceModal();
            loadDevices(currentRoomId);
        } else {
            const data = await response.json();
            alert(data.error || 'Failed to save device');
        }
    } catch (error) {
        console.error('Error saving device:', error);
        alert('Network error');
    }
}

async function toggleDevice(deviceId, currentStatus) {
    const newStatus = currentStatus === 'ON' ? 'OFF' : 'ON';
    
    try {
        const response = await fetch(`/api/owner/devices/${deviceId}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        
        if (response.ok) {
            alert(`Device turned ${newStatus}`);
            loadDevices(currentRoomId);
        } else {
            alert('Failed to toggle device');
        }
    } catch (error) {
        console.error('Error toggling device:', error);
    }
}

async function deleteDevice(deviceId) {
    if (!confirm('Delete this device?')) return;
    
    try {
        const response = await fetch(`/api/owner/devices/${deviceId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            alert('Device deleted');
            loadDevices(currentRoomId);
        } else {
            alert('Failed to delete device');
        }
    } catch (error) {
        console.error('Error deleting device:', error);
    }
}

// ===== AUTOMATION RULES =====
async function loadAutomationRules() {
    try {
        const response = await fetch('/api/owner/automation-rules');
        const data = await response.json();
        
        const container = document.getElementById('automation-rules-list');
        container.innerHTML = '';
        
        if (data.rules && data.rules.length > 0) {
            data.rules.forEach(rule => {
                container.innerHTML += `
                    <div class="card">
                        <h4>Rule #${rule.rule_id}</h4>
                        <p><strong>Home:</strong> ${rule.home_address}</p>
                        <p><strong>Trigger:</strong> ${rule.trigger_condition}</p>
                        <p><strong>Action:</strong> ${rule.action}</p>
                        <p><strong>Priority:</strong> ${rule.priority}</p>
                        <div class="card-actions">
                            <button onclick="editAutomationRule(${rule.rule_id}, '${rule.trigger_condition}', '${rule.action}', ${rule.priority})" class="btn btn-sm">Edit</button>
                            <button onclick="deleteAutomationRule(${rule.rule_id})" class="btn btn-sm btn-danger">Delete</button>
                        </div>
                    </div>
                `;
            });
        } else {
            container.innerHTML = '<p>No automation rules found. Add your first rule!</p>';
        }
    } catch (error) {
        console.error('Error loading rules:', error);
    }
}

function showAddRuleModal() {
    document.getElementById('rule-modal-title').textContent = 'Add Automation Rule';
    document.getElementById('rule-form').reset();
    document.getElementById('rule-id').value = '';
    document.getElementById('rule-modal').style.display = 'block';
}

function editAutomationRule(ruleId, trigger, action, priority) {
    document.getElementById('rule-modal-title').textContent = 'Edit Automation Rule';
    document.getElementById('rule-trigger').value = trigger;
    document.getElementById('rule-action').value = action;
    document.getElementById('rule-priority').value = priority;
    document.getElementById('rule-id').value = ruleId;
    document.getElementById('rule-modal').style.display = 'block';
}

function closeRuleModal() {
    document.getElementById('rule-modal').style.display = 'none';
}

async function saveAutomationRule() {
    const trigger_condition = document.getElementById('rule-trigger').value;
    const action = document.getElementById('rule-action').value;
    const priority = document.getElementById('rule-priority').value;
    const home_id = document.getElementById('rule-home-id').value;
    const ruleId = document.getElementById('rule-id').value;
    
    if (!trigger_condition || !action) {
        alert('Please enter trigger and action');
        return;
    }
    
    try {
        let response;
        if (ruleId) {
            response = await fetch(`/api/owner/automation-rules/${ruleId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ trigger_condition, action, priority })
            });
        } else {
            if (!home_id) {
                alert('Please select a home');
                return;
            }
            response = await fetch('/api/owner/automation-rules', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ home_id, trigger_condition, action, priority })
            });
        }
        
        if (response.ok) {
            alert(ruleId ? 'Rule updated!' : 'Rule added!');
            closeRuleModal();
            loadAutomationRules();
        } else {
            const data = await response.json();
            alert(data.error || 'Failed to save rule');
        }
    } catch (error) {
        console.error('Error saving rule:', error);
        alert('Network error');
    }
}

async function deleteAutomationRule(ruleId) {
    if (!confirm('Delete this automation rule?')) return;
    
    try {
        const response = await fetch(`/api/owner/automation-rules/${ruleId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            alert('Rule deleted');
            loadAutomationRules();
        } else {
            alert('Failed to delete rule');
        }
    } catch (error) {
        console.error('Error deleting rule:', error);
    }
}

// ===== ALERTS =====
async function loadOwnerAlerts() {
    try {
        const response = await fetch('/api/owner/alerts');
        const data = await response.json();
        
        const container = document.getElementById('owner-alerts');
        container.innerHTML = '';
        
        if (data.alerts && data.alerts.length > 0) {
            data.alerts.forEach(alert => {
                container.innerHTML += `
                    <div class="alert alert-${alert.severity ? alert.severity.toLowerCase() : 'low'}">
                        <strong>${alert.alert_type || 'Alert'}</strong>
                        <p>${alert.sensor_type} in ${alert.room_name}</p>
                        <small>${alert.timestamp ? new Date(alert.timestamp).toLocaleString() : ''}</small>
                    </div>
                `;
            });
        } else {
            container.innerHTML = '<p>No alerts</p>';
        }
    } catch (error) {
        console.error('Error loading alerts:', error);
        document.getElementById('owner-alerts').innerHTML = '<p>Error loading alerts</p>';
    }
}

// ===== ENERGY USAGE =====
async function loadOwnerEnergyUsage() {
    try {
        const response = await fetch('/api/owner/energy-usage');
        const data = await response.json();
        
        const container = document.getElementById('owner-energy');
        container.innerHTML = '';
        
        if (data.energy_usage && data.energy_usage.length > 0) {
            data.energy_usage.forEach(usage => {
                container.innerHTML += `
                    <div class="card">
                        <p><strong>Device:</strong> ${usage.device_name || usage.device_id}</p>
                        <p><strong>Energy:</strong> ${usage.energy_kwh || 0} kWh</p>
                        <p><strong>Cost:</strong> $${usage.cost || 0}</p>
                        <p><strong>Date:</strong> ${usage.date ? new Date(usage.date).toLocaleDateString() : 'N/A'}</p>
                    </div>
                `;
            });
        } else {
            container.innerHTML = '<p>No energy usage data</p>';
        }
    } catch (error) {
        console.error('Error loading energy usage:', error);
        document.getElementById('owner-energy').innerHTML = '<p>Error loading energy usage</p>';
    }
}

// ========== GUEST DASHBOARD ==========
async function loadGuestDashboard() {
    loadGuestHomes();
    loadGuestDevices();
    loadGuestSensors();
}

async function loadGuestHomes() {
    try {
        const response = await fetch('/api/guest/homes');
        const data = await response.json();
        
        const container = document.getElementById('guest-homes');
        container.innerHTML = '';
        
        if (data.homes && data.homes.length > 0) {
            data.homes.forEach(home => {
                container.innerHTML += `
                    <div class="card">
                        <h3>${home.address || 'Home'}</h3>
                        <p><strong>Owner:</strong> ${home.owner_name || 'N/A'}</p>
                        <p><strong>Rooms:</strong> ${home.total_rooms || 0}</p>
                        <p><strong>Devices:</strong> ${home.total_devices || 0}</p>
                    </div>
                `;
            });
        } else {
            container.innerHTML = '<p>No homes available</p>';
        }
    } catch (error) {
        console.error('Error loading homes:', error);
    }
}

async function loadGuestDevices() {
    try {
        const response = await fetch('/api/guest/devices');
        const data = await response.json();
        
        const container = document.getElementById('guest-devices');
        container.innerHTML = '';
        
        if (data.devices && data.devices.length > 0) {
            data.devices.forEach(device => {
                container.innerHTML += `
                    <div class="card">
                        <h4>${device.type || 'Device'}</h4>
                        <p><strong>Brand:</strong> ${device.brand || 'N/A'}</p>
                        <p><strong>Location:</strong> ${device.room_name} - ${device.home_address}</p>
                        <p><strong>Status:</strong> <span class="badge badge-${device.status === 'ON' ? 'success' : 'danger'}">${device.status}</span></p>
                    </div>
                `;
            });
        } else {
            container.innerHTML = '<p>No devices available</p>';
        }
    } catch (error) {
        console.error('Error loading devices:', error);
    }
}

async function loadGuestSensors() {
    try {
        const response = await fetch('/api/guest/sensors');
        const data = await response.json();
        
        const container = document.getElementById('guest-sensors');
        container.innerHTML = '';
        
        if (data.sensors && data.sensors.length > 0) {
            data.sensors.forEach(sensor => {
                container.innerHTML += `
                    <div class="card">
                        <h3>${sensor.alert_type || sensor.sensor_type || 'Sensor'}</h3>
                        <p><strong>Location:</strong> ${sensor.room_name || 'Unknown'}</p>
                        <p><strong>Value:</strong> ${sensor.sensor_value || 'N/A'}</p>
                        <small>${sensor.timestamp ? new Date(sensor.timestamp).toLocaleString() : ''}</small>
                    </div>
                `;
            });
        } else {
            container.innerHTML = '<p>No sensor data available</p>';
        }
    } catch (error) {
        console.error('Error loading sensors:', error);
        document.getElementById('guest-sensors').innerHTML = '<p>Error loading sensors</p>';
    }
}

// Logout
document.getElementById('logout-btn').addEventListener('click', async () => {
    try {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/';
    } catch (error) {
        console.error('Logout error:', error);
    }
});