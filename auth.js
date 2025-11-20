// Клиентски AuthDB, който използва API-то на сървъра, но пази текущия потребител в localStorage
class AuthDB {
    constructor() {
        this.storageKey = 'hospital_monitoring_users';
        this.currentUserKey = 'current_user';
        // Опитваме се да асинхронно синхронизираме потребителите от сървъра
        this.syncUsersFromServer();
    }

    async syncUsersFromServer() {
        try {
            const res = await fetch('/api/users');
            if (res.ok) {
                const users = await res.json();
                // Запазваме локално като cache
                localStorage.setItem(this.storageKey, JSON.stringify(users));
            }
        } catch (e) {
            // ако няма сървър, оставяме локалния кеш
            console.warn('Неуспешна синхронизация на потребителите:', e);
        }
    }

    getUsers() {
        const users = localStorage.getItem(this.storageKey);
        return users ? JSON.parse(users) : [];
    }

    saveUsers(users) {
        localStorage.setItem(this.storageKey, JSON.stringify(users));
    }

    findUserByEmail(email) {
        const users = this.getUsers();
        return users.find(user => user.email === email);
    }

    findUserById(id) {
        const users = this.getUsers();
        return users.find(user => user.id === id);
    }

    async register(userData) {
        try {
            const res = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
            const result = await res.json();
            if (res.ok && result.success) {
                // Актуализираме локалния кеш
                this.syncUsersFromServer();
                return { success: true, user: result.user };
            }
            return { success: false, message: result.message || 'Registration failed' };
        } catch (e) {
            return { success: false, message: e.message };
        }
    }

    async login(email, password) {
        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const result = await res.json();
            if (res.ok && result.success) {
                const userSession = result.user;
                localStorage.setItem(this.currentUserKey, JSON.stringify(userSession));
                return { success: true, user: userSession };
            }
            return { success: false, message: result.message || 'Невалиден имейл или парола' };
        } catch (e) {
            return { success: false, message: e.message };
        }
    }

    logout() {
        localStorage.removeItem(this.currentUserKey);
    }

    getCurrentUser() {
        const userStr = localStorage.getItem(this.currentUserKey);
        return userStr ? JSON.parse(userStr) : null;
    }

    isAuthenticated() {
        return this.getCurrentUser() !== null;
    }

    hasRole(role) {
        const user = this.getCurrentUser();
        return user && user.role === role;
    }

    canAccess(requiredRole) {
        const user = this.getCurrentUser();
        if (!user) return false;
        if (user.role === 'admin') return true;
        if (Array.isArray(requiredRole)) return requiredRole.includes(user.role);
        return user.role === requiredRole;
    }
}

// Глобална инстанция
const authDB = new AuthDB();

