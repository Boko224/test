// Инициализация на картата
const map = L.map('map').setView([42.6977, 23.3219], 12);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

// Ключове за localStorage
const STORAGE_KEYS = {
    hospitals: 'hospital_monitoring_hospitals',
    ambulances: 'hospital_monitoring_ambulances',
    incidents: 'hospital_monitoring_incidents'
};

// Инициализиране на данните
const defaultHospitals = [
    {
        id: 1,
        name: "УМБАЛ 'Св. Иван Рилски'",
        lat: 42.6850,
        lng: 23.3180,
        departments: {
            intensive: { total: 20, available: 5 },
            emergency: { total: 30, available: 12 }
        }
    },
    {
        id: 2,
        name: "УМБАЛ 'Александровска'",
        lat: 42.7100,
        lng: 23.3300,
        departments: {
            intensive: { total: 15, available: 3 },
            emergency: { total: 25, available: 8 }
        }
    },
    {
        id: 3,
        name: "УМБАЛ 'Пирогов'",
        lat: 42.6800,
        lng: 23.3500,
        departments: {
            intensive: { total: 18, available: 7 },
            emergency: { total: 28, available: 15 }
        }
    },
    {
        id: 4,
        name: "МБАЛ 'Софиямед'",
        lat: 42.7000,
        lng: 23.3000,
        departments: {
            intensive: { total: 12, available: 2 },
            emergency: { total: 20, available: 6 }
        }
    },
    {
        id: 5,
        name: "МБАЛ 'Св. София'",
        lat: 42.6950,
        lng: 23.3400,
        departments: {
            intensive: { total: 10, available: 4 },
            emergency: { total: 22, available: 10 }
        }
    }
];

const defaultAmbulances = [
    { id: 'AMB-001', lat: 42.6900, lng: 23.3200, status: 'available', destination: null },
    { id: 'AMB-002', lat: 42.7050, lng: 23.3150, status: 'on-call', destination: null },
    { id: 'AMB-003', lat: 42.6750, lng: 23.3250, status: 'available', destination: null },
    { id: 'AMB-004', lat: 42.7100, lng: 23.3450, status: 'on-call', destination: null },
    { id: 'AMB-005', lat: 42.6850, lng: 23.3350, status: 'available', destination: null }
];

// Функции за работа с localStorage
function loadHospitals() {
    const stored = localStorage.getItem(STORAGE_KEYS.hospitals);
    if (stored) {
        return JSON.parse(stored);
    }
    // Инициализиране с default данни
    saveHospitals(defaultHospitals);
    return defaultHospitals;
}

function saveHospitals(hospitals) {
    localStorage.setItem(STORAGE_KEYS.hospitals, JSON.stringify(hospitals));
}

function loadAmbulances() {
    const stored = localStorage.getItem(STORAGE_KEYS.ambulances);
    if (stored) {
        return JSON.parse(stored);
    }
    // Инициализиране с default данни
    saveAmbulances(defaultAmbulances);
    return defaultAmbulances;
}

function saveAmbulances(ambulances) {
    localStorage.setItem(STORAGE_KEYS.ambulances, JSON.stringify(ambulances));
}

function loadIncidents() {
    const stored = localStorage.getItem(STORAGE_KEYS.incidents);
    if (stored) {
        return JSON.parse(stored);
    }
    return [];
}

function saveIncidents(incidents) {
    localStorage.setItem(STORAGE_KEYS.incidents, JSON.stringify(incidents));
}

// Зареждане на данните
let hospitals = loadHospitals();
let ambulances = loadAmbulances();
let incidents = loadIncidents();

// Избрана локация за нов случай
let selectedIncidentLocation = null;
let incidentLocationMarker = null;

// Маркери на картата
const hospitalMarkers = [];
const ambulanceMarkers = [];
const incidentMarkers = [];
let userMarker = null;
let userLocation = null;

// Икони
const hospitalIcon = L.divIcon({
    className: 'hospital-icon',
    html: '<div style="background: #28a745; width: 30px; height: 30px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center;"><i class="fas fa-hospital" style="color: white; font-size: 14px;"></i></div>',
    iconSize: [30, 30],
    iconAnchor: [15, 15]
});

const ambulanceIcon = L.divIcon({
    className: 'ambulance-icon',
    html: '<div style="background: #ff6b6b; width: 25px; height: 25px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center;"><i class="fas fa-ambulance" style="color: white; font-size: 12px;"></i></div>',
    iconSize: [25, 25],
    iconAnchor: [12, 12]
});

// Функция за създаване на икона за случай според приоритета
function createIncidentIcon(priority) {
    const colors = {
        'urgent': '#dc3545',
        'high': '#fd7e14',
        'medium': '#ffc107',
        'low': '#28a745'
    };
    const color = colors[priority] || '#dc3545';
    
    return L.divIcon({
        className: 'incident-icon',
        html: `<div style="background: ${color}; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); animation: pulse 2s infinite;"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
    });
}

// Функция за изчисляване на разстояние
function calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // Радиус на Земята в km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

// Намиране на най-близката болница
function findNearestHospital(lat, lng) {
    let nearest = null;
    let minDistance = Infinity;
    
    hospitals.forEach(hospital => {
        const distance = calculateDistance(lat, lng, hospital.lat, hospital.lng);
        if (distance < minDistance) {
            minDistance = distance;
            nearest = hospital;
        }
    });
    
    return { hospital: nearest, distance: minDistance };
}

// Рендиране на болници
function renderHospitals() {
    // Зареждане на актуални данни
    hospitals = loadHospitals();
    
    const user = authDB.getCurrentUser() || {};
    const hospitalsList = document.getElementById('hospitalsList');
    hospitalsList.innerHTML = '';
    
    // Премахване на стари маркери
    hospitalMarkers.forEach(m => map.removeLayer(m));
    hospitalMarkers.length = 0;
    
    hospitals.forEach(hospital => {
        // Показваме всички болници, но редактирането е само за собствените
        const marker = L.marker([hospital.lat, hospital.lng], { icon: hospitalIcon })
            .addTo(map)
            .bindPopup(`
                <b>${hospital.name}</b><br>
                Интензивно: ${hospital.departments.intensive.available}/${hospital.departments.intensive.total}<br>
                Спешно: ${hospital.departments.emergency.available}/${hospital.departments.emergency.total}
            `);
        
        hospitalMarkers.push(marker);
        
        const card = document.createElement('div');
        card.className = 'hospital-card';
        card.onclick = () => {
            map.setView([hospital.lat, hospital.lng], 15);
            document.querySelectorAll('.hospital-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
        };
        
        const intensiveBeds = hospital.departments.intensive.available;
        const emergencyBeds = hospital.departments.emergency.available;
        const intensiveClass = intensiveBeds > 5 ? 'available' : intensiveBeds > 2 ? 'low' : 'full';
        const emergencyClass = emergencyBeds > 10 ? 'available' : emergencyBeds > 5 ? 'low' : 'full';
        
        // Проверка дали потребителят може да редактира (доктор или админ)
        const canEdit = (user.role === 'hospital' && user.hospitalId === hospital.id) || user.role === 'admin';
        
        card.innerHTML = `
            <div class="hospital-name">${hospital.name}</div>
            <div class="department">
                <span class="department-name">Интензивно отделение:</span>
                <span class="beds ${intensiveClass}">${intensiveBeds}/${hospital.departments.intensive.total}</span>
                ${canEdit ? `
                    <div class="bed-controls">
                        <button class="btn-bed" onclick="updateBeds(${hospital.id}, 'intensive', -1)" title="Намали">-</button>
                        <button class="btn-bed" onclick="updateBeds(${hospital.id}, 'intensive', 1)" title="Увеличи">+</button>
                    </div>
                ` : ''}
            </div>
            <div class="department">
                <span class="department-name">Спешно отделение:</span>
                <span class="beds ${emergencyClass}">${emergencyBeds}/${hospital.departments.emergency.total}</span>
                ${canEdit ? `
                    <div class="bed-controls">
                        <button class="btn-bed" onclick="updateBeds(${hospital.id}, 'emergency', -1)" title="Намали">-</button>
                        <button class="btn-bed" onclick="updateBeds(${hospital.id}, 'emergency', 1)" title="Увеличи">+</button>
                    </div>
                ` : ''}
            </div>
        `;
        
        hospitalsList.appendChild(card);
    });
}

// Функция за обновяване на леглата
window.updateBeds = function(hospitalId, department, change) {
    // Зареждане на актуални данни
    hospitals = loadHospitals();
    
    const hospital = hospitals.find(h => h.id === hospitalId);
    if (!hospital) return;
    
    const dept = hospital.departments[department];
    const newAvailable = Math.max(0, Math.min(dept.total, dept.available + change));
    
    if (newAvailable !== dept.available) {
        dept.available = newAvailable;
        
        // Запазване в localStorage
        saveHospitals(hospitals);
        
        // Обновяване на маркера
        const markerIndex = hospitals.findIndex(h => h.id === hospitalId);
        if (hospitalMarkers[markerIndex]) {
            hospitalMarkers[markerIndex].setPopupContent(`
                <b>${hospital.name}</b><br>
                Интензивно: ${hospital.departments.intensive.available}/${hospital.departments.intensive.total}<br>
                Спешно: ${hospital.departments.emergency.available}/${hospital.departments.emergency.total}
            `);
        }
        
        // Прерисуване
        renderHospitals();
        updateStats();
    }
};

// Рендиране на линейки
function renderAmbulances() {
    // Зареждане на актуални данни
    ambulances = loadAmbulances();
    
    const user = authDB.getCurrentUser() || {};
    
    // Премахване на стари маркери
    ambulanceMarkers.forEach(am => map.removeLayer(am.marker));
    ambulanceMarkers.length = 0;
    
    ambulances.forEach(ambulance => {
        // Показваме всички линейки, но редактирането е само за собствените
        const statusText = {
            'available': 'Свободна',
            'on-call': 'На обаждане',
            'busy': 'Заета',
            'returning': 'Връща се'
        };
        
        const marker = L.marker([ambulance.lat, ambulance.lng], { icon: ambulanceIcon })
            .addTo(map)
            .bindPopup(`
                <b>${ambulance.id}</b><br>
                Статус: ${statusText[ambulance.status] || ambulance.status}
            `);
        
        ambulanceMarkers.push({ marker, ambulance });
    });
    
    updateAmbulancesList();
}

// Обновяване на списъка с линейки
function updateAmbulancesList() {
    // Зареждане на актуални данни
    ambulances = loadAmbulances();
    
    const list = document.getElementById('ambulancesList');
    list.innerHTML = '';
    const user = authDB.getCurrentUser() || {};
    
    ambulances.forEach(ambulance => {
        // Показваме всички линейки
        const statusText = {
            'available': 'Свободна',
            'on-call': 'На обаждане',
            'busy': 'Заета',
            'returning': 'Връща се'
        };
        
        const item = document.createElement('div');
        item.className = 'ambulance-item';
        item.innerHTML = `
            <div class="ambulance-icon"><i class="fas fa-ambulance"></i></div>
            <div class="ambulance-info">
                <div class="ambulance-id">${ambulance.id}</div>
                <div class="ambulance-status">${statusText[ambulance.status] || ambulance.status}</div>
            </div>
        `;
        list.appendChild(item);
    });
    
    // Показване на формата за промяна на статус за персонал в линейки
    if (user.role === 'ambulance') {
        const userAmbulance = ambulances.find(a => a.id === user.ambulanceId);
        if (userAmbulance) {
            document.getElementById('ambulanceStatusSection').style.display = 'block';
            document.getElementById('ambulanceStatusId').textContent = userAmbulance.id;
            document.getElementById('ambulanceStatusCurrent').textContent = 
                `Текущ статус: ${statusText[userAmbulance.status] || userAmbulance.status}`;
            document.getElementById('ambulanceStatusSelect').value = userAmbulance.status;
        }
    } else {
        document.getElementById('ambulanceStatusSection').style.display = 'none';
    }
}

// Функция за обновяване на статуса на линейката
window.updateAmbulanceStatus = function() {
    const user = authDB.getCurrentUser() || {};
    if (user.role !== 'ambulance') return;
    
    // Зареждане на актуални данни
    ambulances = loadAmbulances();
    
    const statusSelect = document.getElementById('ambulanceStatusSelect');
    const newStatus = statusSelect.value;
    
    const ambulance = ambulances.find(a => a.id === user.ambulanceId);
    if (ambulance) {
        ambulance.status = newStatus;
        
        // Запазване в localStorage
        saveAmbulances(ambulances);
        
        // Обновяване на маркера
        const markerIndex = ambulanceMarkers.findIndex(am => am.ambulance.id === ambulance.id);
        if (markerIndex !== -1 && ambulanceMarkers[markerIndex]) {
            const statusText = {
                'available': 'Свободна',
                'on-call': 'На обаждане',
                'busy': 'Заета',
                'returning': 'Връща се'
            };
            
            ambulanceMarkers[markerIndex].marker.setPopupContent(`
                <b>${ambulance.id}</b><br>
                Статус: ${statusText[newStatus] || newStatus}
            `);
        }
        
        updateAmbulancesList();
        
        // Показване на съобщение за успех
        alert('Статусът е обновен успешно!');
    }
};

// Рендиране на случаи
// Функция за поемане на случай от линейка
window.takeIncident = function(index) {
    const user = authDB.getCurrentUser() || {};
    if (!user || user.role !== 'ambulance') {
        console.warn('takeIncident: current user missing or not ambulance', user);
        alert('Тази операция е разрешена само за персонал на линейки.');
        return;
    }

    // Зареждане на актуални данни
    incidents = loadIncidents();
    ambulances = loadAmbulances();

    const incident = incidents[index];
    if (!incident) return;
    if (incident.assignedTo) {
        alert('Случаят вече е поет от друга линейка.');
        return;
    }

    const ambulanceId = user.ambulanceId;
    if (!ambulanceId) {
        alert('Потребителят няма асоциирана линейка.');
        return;
    }

    // Маркираме случая като поет
    incident.assignedTo = ambulanceId;

    // Обновяваме статуса и дестинацията на линейката
    const amb = ambulances.find(a => a.id === ambulanceId);
    if (amb) {
        amb.status = 'busy';
        amb.destination = { lat: incident.lat, lng: incident.lng };
    }

    // Записване и обновяване на UI
    saveIncidents(incidents);
    saveAmbulances(ambulances);

    renderIncidents();
    renderAmbulances();
    updateStats();

    alert(`Успешно поехте случая (${ambulanceId}).`);
};

// Рендиране на случаи
function renderIncidents() {
    // Зареждане на актуални данни
    incidents = loadIncidents();
    const user = authDB.getCurrentUser() || {};
    
    const list = document.getElementById('incidentsList');
    list.innerHTML = '';
    
    // Премахване на стари маркери
    incidentMarkers.forEach(m => map.removeLayer(m));
    incidentMarkers.length = 0;
    
    const typeNames = {
        'heart-attack': 'Инфаркт',
        'stroke': 'Инсулт',
        'trauma': 'Мозачна травма',
        'respiratory': 'Респираторни проблеми',
        'cardiac-arrest': 'Сърдечен арест',
        'accident': 'ПТП',
        'fall': 'Падане',
        'burn': 'Изгаряне',
        'poisoning': 'Отравяне',
        'other': 'Друго'
    };
    
    const priorityNames = {
        'urgent': 'Спешен',
        'high': 'Висок',
        'medium': 'Среден',
        'low': 'Нисък'
    };
    
    incidents.forEach((incident, index) => {
        const icon = createIncidentIcon(incident.priority || 'urgent');
        const marker = L.marker([incident.lat, incident.lng], { icon })
            .addTo(map)
            .bindPopup(`
                <b>${typeNames[incident.type] || 'Случай'}</b><br>
                <strong>Приоритет:</strong> ${priorityNames[incident.priority] || 'Спешен'}<br>
                <strong>Време:</strong> ${incident.time}<br>
                <strong>Локация:</strong> ${incident.location}
                ${incident.comment ? `<br><strong>Коментар:</strong> ${incident.comment}` : ''}
                ${incident.assignedTo ? `<br><strong>Поета от:</strong> ${incident.assignedTo}` : ''}
            `);
        
        incidentMarkers.push(marker);
        
        const priorityClass = `priority-${incident.priority || 'urgent'}`;
        const item = document.createElement('div');
        item.className = `incident-item ${priorityClass}`;

        const assignedHtml = incident.assignedTo ? `<div class="incident-assigned">Поета от: ${incident.assignedTo}</div>` : '';
        let takeButton = '';
        if (user.role === 'ambulance' && !incident.assignedTo) {
            takeButton = `<div class="incident-actions"><button class="btn-take" onclick="takeIncident(${index})">Поемам</button></div>`;
        }

        item.innerHTML = `
            <div class="incident-header">
                <div class="incident-type">${typeNames[incident.type] || 'Случай'}</div>
                <div class="incident-priority priority-${incident.priority || 'urgent'}">${priorityNames[incident.priority] || 'Спешен'}</div>
            </div>
            <div class="incident-time">${incident.time}</div>
            <div class="incident-location">${incident.location}</div>
            ${incident.comment ? `<div class="incident-comment">${incident.comment}</div>` : ''}
            ${assignedHtml}
            ${takeButton}
        `;
        list.appendChild(item);
    });
}

// Обновяване на статистиките
function updateStats() {
    // Зареждане на актуални данни
    hospitals = loadHospitals();
    ambulances = loadAmbulances();
    incidents = loadIncidents();
    
    const user = authDB.getCurrentUser() || {};
    
    // Показваме всички данни за всички роли
    try {
        const elHosp = document.getElementById('totalHospitals');
        const elAmb = document.getElementById('totalAmbulances');
        const elInc = document.getElementById('totalIncidents');
        const elBeds = document.getElementById('totalBeds');

        if (elHosp) elHosp.textContent = hospitals ? hospitals.length : '0';
        if (elAmb) elAmb.textContent = ambulances ? ambulances.length : '0';
        if (elInc) elInc.textContent = incidents ? incidents.length : '0';

        const totalBeds = (Array.isArray(hospitals) ? hospitals.reduce((sum, h) => {
            const intensive = (h && h.departments && h.departments.intensive && typeof h.departments.intensive.available === 'number') ? h.departments.intensive.available : 0;
            const emergency = (h && h.departments && h.departments.emergency && typeof h.departments.emergency.available === 'number') ? h.departments.emergency.available : 0;
            return sum + intensive + emergency;
        }, 0) : 0);

        if (elBeds) elBeds.textContent = totalBeds;
    } catch (err) {
        console.error('updateStats error:', err);
        ['totalHospitals','totalAmbulances','totalIncidents','totalBeds'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = '0';
        });
    }
}

// Обновяване на най-близката болница (само за линейки)
function updateNearestHospital() {
    const user = authDB.getCurrentUser() || {};
    const nearestHospitalDiv = document.getElementById('nearestHospital');
    
    // Показване само за персонал в линейки
    if (user.role !== 'ambulance') {
        nearestHospitalDiv.style.display = 'none';
        return;
    }
    
    nearestHospitalDiv.style.display = 'block';
    
    if (!userLocation) {
        document.getElementById('nearestName').textContent = '-';
        document.getElementById('nearestDistance').textContent = '-';
        return;
    }
    
    const nearest = findNearestHospital(userLocation.lat, userLocation.lng);
    if (nearest.hospital) {
        document.getElementById('nearestName').textContent = nearest.hospital.name;
        document.getElementById('nearestDistance').textContent = 
            `${nearest.distance.toFixed(2)} km`;
    }
}

// Движение на линейки
function moveAmbulances() {
    // Зареждане на актуални данни
    ambulances = loadAmbulances();
    
    const user = authDB.getCurrentUser();
    
    ambulances.forEach((ambulance, index) => {
        if (ambulance.status === 'available') {
            // Малко движение на свободните линейки
            ambulance.lat += (Math.random() - 0.5) * 0.001;
            ambulance.lng += (Math.random() - 0.5) * 0.001;
        }
        
        if (ambulanceMarkers[index]) {
            ambulanceMarkers[index].marker.setLatLng([ambulance.lat, ambulance.lng]);
        }
    });
    
    // Запазване на обновените позиции
    saveAmbulances(ambulances);
}

// Функция за геокодиране на адрес
async function geocodeAddressSync(address) {
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1&countrycodes=bg`);
        const data = await response.json();
        
        if (data && data.length > 0) {
            return {
                lat: parseFloat(data[0].lat),
                lng: parseFloat(data[0].lon)
            };
        }
        return null;
    } catch (error) {
        console.error('Грешка при геокодиране:', error);
        return null;
    }
}

// Функция за обратно геокодиране (координати към адрес)
async function reverseGeocode(lat, lng) {
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
        const data = await response.json();
        
        if (data && data.address) {
            const addressParts = [];
            if (data.address.road) addressParts.push(data.address.road);
            if (data.address.house_number) addressParts.push(data.address.house_number);
            if (data.address.city || data.address.town) addressParts.push(data.address.city || data.address.town);
            
            const address = addressParts.join(', ') || data.display_name;
            document.getElementById('incidentLocation').value = address;
        }
    } catch (error) {
        console.error('Грешка при обратно геокодиране:', error);
    }
}

// Функция за геокодиране от бутон
window.geocodeAddress = async function() {
    const address = document.getElementById('incidentLocation').value;
    if (!address) {
        alert('Моля, въведете адрес!');
        return;
    }
    
    const result = await geocodeAddressSync(address);
    if (result) {
        // Премахване на стар маркер
        if (incidentLocationMarker) {
            map.removeLayer(incidentLocationMarker);
        }
        
        selectedIncidentLocation = result;
        
        // Добавяне на нов маркер
        incidentLocationMarker = L.marker([result.lat, result.lng], {
            icon: L.divIcon({
                className: 'selected-location-marker',
                html: '<div style="background: #667eea; width: 25px; height: 25px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>',
                iconSize: [25, 25],
                iconAnchor: [12, 12]
            })
        })
        .addTo(map)
        .bindPopup('Намерена локация').openPopup();
        
        map.setView([result.lat, result.lng], 15);
        document.getElementById('selectedLocation').style.display = 'block';
    } else {
        alert('Не можахме да намерим адреса. Моля, опитайте с по-подробен адрес или изберете локация на картата.');
    }
};

// Инициализация
document.addEventListener('DOMContentLoaded', function() {
    // Проверка за автентикация
    if (!authDB.isAuthenticated()) {
        return;
    }
    
    // Получаване на локацията на потребителя
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((position) => {
            userLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
            };
            
            map.setView([userLocation.lat, userLocation.lng], 13);
            
            userMarker = L.marker([userLocation.lat, userLocation.lng], {
                icon: L.divIcon({
                    className: 'user-icon',
                    html: '<div style="background: #667eea; width: 25px; height: 25px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>',
                    iconSize: [25, 25],
                    iconAnchor: [12, 12]
                })
            })
            .addTo(map)
            .bindPopup("Вашата позиция").openPopup();
            
            updateNearestHospital();
        }, () => {
            userLocation = { lat: 42.6977, lng: 23.3219 };
            updateNearestHospital();
        });
    } else {
        userLocation = { lat: 42.6977, lng: 23.3219 };
        updateNearestHospital();
    }
    
    // Показване на формата за добавяне на случай за кол център
    const user = authDB.getCurrentUser();
    if (user.role === 'callcenter' || user.role === 'admin') {
        document.getElementById('addIncidentSection').style.display = 'block';
        
        // Обработка на кликване на картата за избор на локация
        map.on('click', function(e) {
            if (user.role === 'callcenter' || user.role === 'admin') {
                selectedIncidentLocation = { lat: e.latlng.lat, lng: e.latlng.lng };
                
                // Премахване на стар маркер
                if (incidentLocationMarker) {
                    map.removeLayer(incidentLocationMarker);
                }
                
                // Добавяне на нов маркер
                incidentLocationMarker = L.marker([e.latlng.lat, e.latlng.lng], {
                    icon: L.divIcon({
                        className: 'selected-location-marker',
                        html: '<div style="background: #667eea; width: 25px; height: 25px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>',
                        iconSize: [25, 25],
                        iconAnchor: [12, 12]
                    })
                })
                .addTo(map)
                .bindPopup('Избрана локация за нов случай').openPopup();
                
                // Обратно геокодиране за адрес
                reverseGeocode(e.latlng.lat, e.latlng.lng);
                
                document.getElementById('selectedLocation').style.display = 'block';
            }
        });
        
        // Обработка на формата за добавяне на случай
        document.getElementById('addIncidentForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            const location = document.getElementById('incidentLocation').value;
            const priority = document.getElementById('incidentPriority').value;
            const type = document.getElementById('incidentType').value;
            const comment = document.getElementById('incidentComment').value;
            
            if (!location && !selectedIncidentLocation) {
                alert('Моля, въведете адрес или изберете локация на картата!');
                return;
            }
            
            if (!type) {
                alert('Моля, изберете тип случай!');
                return;
            }
            
            let lat, lng;
            
            if (selectedIncidentLocation) {
                // Използване на избраната локация от картата
                lat = selectedIncidentLocation.lat;
                lng = selectedIncidentLocation.lng;
            } else if (location) {
                // Геокодиране на адреса
                const geocodeResult = await geocodeAddressSync(location);
                if (!geocodeResult) {
                    alert('Не можахме да намерим адреса. Моля, опитайте отново или изберете локация на картата.');
                    return;
                }
                lat = geocodeResult.lat;
                lng = geocodeResult.lng;
            } else {
                return;
            }
            
            const time = new Date().toLocaleTimeString('bg-BG');
            
            // Зареждане на актуални данни
            incidents = loadIncidents();
            
            incidents.push({ 
                lat, 
                lng, 
                location: location || 'Локация избрана на картата',
                priority,
                type,
                comment: comment || '',
                assignedTo: null,
                time 
            });
            
            // Запазване в localStorage
            saveIncidents(incidents);
            
            renderIncidents();
            updateStats();
            
            // Изчистване на формата
            document.getElementById('incidentLocation').value = '';
            document.getElementById('incidentPriority').value = 'urgent';
            document.getElementById('incidentType').value = '';
            document.getElementById('incidentComment').value = '';
            selectedIncidentLocation = null;
            if (incidentLocationMarker) {
                map.removeLayer(incidentLocationMarker);
                incidentLocationMarker = null;
            }
            document.getElementById('selectedLocation').style.display = 'none';
            
            alert('Случаят е добавен успешно!');
        });
    } else {
        document.getElementById('addIncidentSection').style.display = 'none';
    }
    
    // Рендиране на данните
    renderHospitals();
    renderAmbulances();
    updateStats();
    
    // Движение на линейки (на всеки 5 секунди)
    setInterval(moveAmbulances, 5000);
    
    // Обновяване на най-близката болница (на всеки 2 секунди)
    setInterval(updateNearestHospital, 2000);
    
    // Автоматично обновяване на данните (на всеки 3 секунди)
    setInterval(function() {
        renderHospitals();
        renderAmbulances();
        renderIncidents();
        updateStats();
    }, 3000);
    
    // Temporary debug panel to help diagnose paramedic view issues
    if (typeof createDebugPanel === 'function') createDebugPanel();
    if (typeof updateDebugPanel === 'function') updateDebugPanel();
    setInterval(function(){ if (typeof updateDebugPanel === 'function') updateDebugPanel(); }, 2000);
});

// Debug panel functions (global)
function createDebugPanel() {
    if (document.getElementById('debugPanel')) return;
    const panel = document.createElement('div');
    panel.id = 'debugPanel';
    panel.style.position = 'fixed';
    panel.style.right = '10px';
    panel.style.bottom = '10px';
    panel.style.zIndex = 99999;
    panel.style.background = 'rgba(0,0,0,0.7)';
    panel.style.color = '#fff';
    panel.style.fontSize = '12px';
    panel.style.padding = '8px';
    panel.style.borderRadius = '6px';
    panel.style.maxWidth = '320px';
    panel.style.maxHeight = '240px';
    panel.style.overflow = 'auto';
    panel.style.boxShadow = '0 2px 8px rgba(0,0,0,0.5)';
    panel.innerHTML = '<strong>Debug</strong><div id="debugContent">initializing...</div><div style="text-align:right;margin-top:6px"><button id="debugClose" style="font-size:11px;padding:4px 6px">Close</button></div>';
    document.body.appendChild(panel);
    document.getElementById('debugClose').addEventListener('click', function(){ panel.style.display = 'none'; });
}

function updateDebugPanel() {
    const el = document.getElementById('debugContent');
    if (!el) return;
    try {
        const user = (typeof authDB !== 'undefined' && authDB.getCurrentUser) ? authDB.getCurrentUser() : null;
        const hs = loadHospitals();
        const am = loadAmbulances();
        const inc = loadIncidents();
        const info = {
            user: user || 'null',
            hospitals: Array.isArray(hs) ? hs.length : String(hs),
            ambulances: Array.isArray(am) ? am.length : String(am),
            incidents: Array.isArray(inc) ? inc.length : String(inc)
        };
        el.innerHTML = '<pre style="white-space:pre-wrap;margin:0;">' + JSON.stringify(info, null, 2) + '</pre>';
    } catch (e) {
        el.textContent = 'debug error: ' + (e && e.message);
    }
}

