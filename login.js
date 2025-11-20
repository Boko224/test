// Управление на логин формата
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const tabButtons = document.querySelectorAll('.tab-btn');
    const roleSelect = document.getElementById('registerRole');
    const hospitalSelectGroup = document.getElementById('hospitalSelectGroup');
    const ambulanceSelectGroup = document.getElementById('ambulanceSelectGroup');
    const hospitalSelect = document.getElementById('registerHospital');
    const ambulanceSelect = document.getElementById('registerAmbulance');

    // Данни за болници и линейки (трябва да съвпадат с тези в app.js)
    const hospitals = [
        { id: 1, name: "УМБАЛ 'Св. Иван Рилски'" },
        { id: 2, name: "УМБАЛ 'Александровска'" },
        { id: 3, name: "УМБАЛ 'Пирогов'" },
        { id: 4, name: "МБАЛ 'Софиямед'" },
        { id: 5, name: "МБАЛ 'Св. София'" }
    ];

    const ambulances = [
        { id: 'AMB-001' },
        { id: 'AMB-002' },
        { id: 'AMB-003' },
        { id: 'AMB-004' },
        { id: 'AMB-005' }
    ];

    // Попълване на списъците
    hospitals.forEach(hospital => {
        const option = document.createElement('option');
        option.value = hospital.id;
        option.textContent = hospital.name;
        hospitalSelect.appendChild(option);
    });

    ambulances.forEach(ambulance => {
        const option = document.createElement('option');
        option.value = ambulance.id;
        option.textContent = ambulance.id;
        ambulanceSelect.appendChild(option);
    });

    // Превключване между табове
    tabButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const tab = this.dataset.tab;
            
            // Премахване на активен клас от всички табове и форми
            tabButtons.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
            
            // Добавяне на активен клас към избрания таб и форма
            this.classList.add('active');
            document.getElementById(tab === 'login' ? 'loginForm' : 'registerForm').classList.add('active');
            
            // Изчистване на съобщенията за грешка
            document.getElementById('loginError').classList.remove('show');
            document.getElementById('registerError').classList.remove('show');
        });
    });

    // Показване/скриване на полета според ролята
    roleSelect.addEventListener('change', function() {
        const role = this.value;
        
        hospitalSelectGroup.style.display = role === 'hospital' ? 'block' : 'none';
        ambulanceSelectGroup.style.display = role === 'ambulance' ? 'block' : 'none';
        
        if (role === 'hospital') {
            hospitalSelect.required = true;
            ambulanceSelect.required = false;
        } else if (role === 'ambulance') {
            ambulanceSelect.required = true;
            hospitalSelect.required = false;
        } else {
            hospitalSelect.required = false;
            ambulanceSelect.required = false;
        }
    });

    // Обработка на логин формата
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        const errorDiv = document.getElementById('loginError');
        
        const result = await authDB.login(email, password);
        
        if (result && result.success) {
            // Пренасочване към dashboard
            window.location.href = 'dashboard.html';
        } else {
            errorDiv.textContent = (result && result.message) ? result.message : 'Грешка при вход';
            errorDiv.classList.add('show');
        }
    });

    // Обработка на регистрационна форма
    registerForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const name = document.getElementById('registerName').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const role = document.getElementById('registerRole').value;
        const hospitalId = hospitalSelect.value ? parseInt(hospitalSelect.value) : null;
        const ambulanceId = ambulanceSelect.value || null;
        const errorDiv = document.getElementById('registerError');
        
        // Валидация
        if (password.length < 6) {
            errorDiv.textContent = 'Паролата трябва да е поне 6 символа';
            errorDiv.classList.add('show');
            return;
        }
        
        if (role === 'hospital' && !hospitalId) {
            errorDiv.textContent = 'Моля, изберете болница';
            errorDiv.classList.add('show');
            return;
        }
        
        if (role === 'ambulance' && !ambulanceId) {
            errorDiv.textContent = 'Моля, изберете линейка';
            errorDiv.classList.add('show');
            return;
        }
        
        const userData = {
            name,
            email,
            password,
            role,
            hospitalId,
            ambulanceId
        };
        
        const result = await authDB.register(userData);
        
        if (result && result.success) {
            // Автоматичен логин след регистрация
            await authDB.login(email, password);
            window.location.href = 'dashboard.html';
        } else {
            errorDiv.textContent = (result && result.message) ? result.message : 'Грешка при регистрация';
            errorDiv.classList.add('show');
        }
    });

    // Проверка дали потребителят вече е логнат
    if (authDB.isAuthenticated()) {
        window.location.href = 'dashboard.html';
    }
});

