/**
 * Bliss IT Application - Core Logic
 */

// --- STATE MANAGEMENT ---
const Store = {
    getKey: (key) => JSON.parse(localStorage.getItem(`bliss_${key}`)) || [],
    setKey: (key, val) => localStorage.setItem(`bliss_${key}`, JSON.stringify(val)),

    init: () => {
        if (!localStorage.getItem('bliss_users')) {
            const defaultUsers = [
                { id: 1, username: 'admin', password: '123', role: 'admin', name: 'System Admin' },
                { id: 2, username: 'it', password: '123', role: 'it', name: 'IT Support' },
                { id: 3, username: 'agent', password: '123', role: 'agent', name: 'Support Agent' }
            ];
            Store.setKey('users', defaultUsers);
            Store.setKey('links', []);
            Store.setKey('errors', []);
            Store.setKey('currentUser', null);
        }
    },

    getCurrentUser: () => JSON.parse(localStorage.getItem('bliss_currentUser')),
    login: (username, password) => {
        const users = Store.getKey('users');
        const user = users.find(u => u.username === username && u.password === password);
        if (user) {
            localStorage.setItem('bliss_currentUser', JSON.stringify(user));
            return user;
        }
        return null;
    },
    logout: () => {
        localStorage.removeItem('bliss_currentUser');
        window.location.hash = '';
        render();
    },

    // CRUD
    getLinks: () => Store.getKey('links'),
    addLink: (link) => {
        const links = Store.getKey('links');
        links.push({ ...link, id: Date.now() });
        Store.setKey('links', links);
    },
    deleteLink: (id) => {
        const links = Store.getKey('links').filter(l => String(l.id) !== String(id));
        Store.setKey('links', links);
    },

    getErrors: () => Store.getKey('errors'),
    addError: (err) => {
        const errors = Store.getKey('errors');
        errors.push({ ...err, id: Date.now(), date: new Date().toLocaleString(), status: 'New' });
        Store.setKey('errors', errors);
    },
    deleteError: (id) => {
        const errors = Store.getKey('errors').filter(e => String(e.id) !== String(id));
        Store.setKey('errors', errors);
    },

    getUsers: () => Store.getKey('users'),
    getAgents: () => Store.getKey('users').filter(u => u.role === 'agent'),

    addAgent: (username, password) => {
        const users = Store.getKey('users');
        users.push({ id: Date.now(), username, password, role: 'agent', name: username });
        Store.setKey('users', users);
    },
    removeAgent: (id) => {
        const users = Store.getKey('users').filter(u => String(u.id) !== String(id));
        Store.setKey('users', users);
    },
    updateUserRole: (id, newRole) => {
        const users = Store.getKey('users');
        const user = users.find(u => String(u.id) === String(id));
        if (user) {
            user.role = newRole;
            Store.setKey('users', users);
        }
    },

    // ATTENDANCE
    getAttendance: () => Store.getKey('attendance'),
    clockIn: (user) => {
        const attendance = Store.getKey('attendance');
        attendance.push({
            id: Date.now(),
            userId: user.id,
            username: user.username,
            date: new Date().toLocaleDateString(),
            checkInTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
            checkOutTime: null,
            status: 'Checked In'
        });
        Store.setKey('attendance', attendance);
    },
    clockOut: (user) => {
        const attendance = Store.getKey('attendance');
        // Find the active session for this user
        const record = attendance.find(a => String(a.userId) === String(user.id) && a.status === 'Checked In');
        if (record) {
            record.checkOutTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
                record.status = 'Checked Out';
            Store.setKey('attendance', attendance);
        }
    },
    getAgentStatus: (userId) => {
        const attendance = Store.getKey('attendance');
        const record = attendance.find(a => String(a.userId) === String(userId) && a.status === 'Checked In');
        return record ? record : null;
    },

    // DAILY DOLLARS
    getDollars: () => Store.getKey('dollars'),
    addDollar: (amount, user) => {
        const dollars = Store.getKey('dollars');
        dollars.push({
            id: Date.now(),
            userId: user.id,
            username: user.username,
            amount: parseFloat(amount),
            date: new Date().toLocaleDateString(),
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
            timestamp: new Date().toLocaleString()
        });
        Store.setKey('dollars', dollars);
    },
    getTotalDollars: () => {
        const dollars = Store.getKey('dollars');
        return dollars.reduce((sum, d) => sum + d.amount, 0).toFixed(2);
    },
    getTotalPositiveDollars: () => {
        const dollars = Store.getKey('dollars');
        return dollars.filter(d => d.amount > 0).reduce((sum, d) => sum + d.amount, 0).toFixed(2);
    },
    getTotalRejectionDollars: () => {
        const dollars = Store.getKey('dollars');
        return Math.abs(dollars.filter(d => d.amount < 0).reduce((sum, d) => sum + d.amount, 0)).toFixed(2);
    },
    getAgentDollars: (userId) => {
        const dollars = Store.getKey('dollars');
        return dollars.filter(d => String(d.userId) === String(userId));
    },
    getAgentTotalDollars: (userId) => {
        const dollars = Store.getAgentDollars(userId);
        return dollars.reduce((sum, d) => sum + d.amount, 0).toFixed(2);
    },
    deleteDollar: (id) => {
        const dollars = Store.getKey('dollars').filter(d => String(d.id) !== String(id));
        Store.setKey('dollars', dollars);
    },
    addRejection: (userId, username, amount) => {
        const dollars = Store.getKey('dollars');
        dollars.push({
            id: Date.now(),
            userId: userId,
            username: username,
            amount: -parseFloat(amount),
            date: new Date().toLocaleDateString(),
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
            timestamp: new Date().toLocaleString(),
            isRejection: true
        });
        Store.setKey('dollars', dollars);
    },
    addAttendanceException: (userId, type, fromTime, toTime, customDate) => {
        const users = Store.getKey('users');
        const user = users.find(u => String(u.id) === String(userId));
        if (user) {
            const attendance = Store.getKey('attendance');
            const timingLabel = (type === 'Permission' && fromTime && toTime) ? `${fromTime} - ${toTime}` : 'Full Day';
            attendance.push({
                id: Date.now(),
                userId: user.id,
                username: user.username,
                date: customDate ? new Date(customDate).toLocaleDateString() : new Date().toLocaleDateString(),
                checkInTime: type === 'Permission' ? `PERMITTED (${timingLabel})` : 'ON LEAVE',
                checkOutTime: '-',
                status: type,
            });
            Store.setKey('attendance', attendance);
        }
    }
};

let currentTab = 'dashboard';
let fiscalFilterStartDate = '';
let fiscalFilterEndDate = '';

// --- COMPONENTS ---
const Icons = {
    link: `<i data-lucide="link"></i>`,
    alert: `<i data-lucide="alert-triangle"></i>`,
    user: `<i data-lucide="user"></i>`,
    trash: `<i data-lucide="trash-2"></i>`,
    logOut: `<i data-lucide="log-out"></i>`,
    shield: `<i data-lucide="shield"></i>`,
    clock: `<i data-lucide="clock"></i>`,
    check: `<i data-lucide="check-circle"></i>`,
    layout: `<i data-lucide="layout"></i>`,
    download: `<i data-lucide="download"></i>`,
    fileText: `<i data-lucide="file-text"></i>`,
    dollar: `<i data-lucide="dollar-sign"></i>`,
    activity: `<i data-lucide="activity"></i>`,
    calendar: `<i data-lucide="calendar"></i>`,
    plus: `<i data-lucide="plus"></i>`,
    externalLink: `<i data-lucide="external-link"></i>`,
    users: `<i data-lucide="users"></i>`,
    briefcase: `<i data-lucide="briefcase"></i>`,
    info: `<i data-lucide="info"></i>`,
};

function renderLogin() {
    return `
        <div class="mesh-bg">
            <div class="blob blob-1"></div>
            <div class="blob blob-2"></div>
            <div class="blob blob-3"></div>
        </div>
        <div style="display: flex; justify-content: center; align-items: center; min-height: 100vh; position: relative; z-index: 1;">
            <div class="card" style="width: 90%; max-width: 440px; text-align: center; padding: 4rem 3rem; animation: reveal 1s cubic-bezier(0.23, 1, 0.32, 1); border-radius: 40px; background: rgba(255, 255, 255, 0.6);">
                <div class="float-anim logo-pulse" style="background: linear-gradient(135deg, var(--primary), var(--primary-alt)); width: 85px; height: 85px; border-radius: 24px; display: flex; align-items: center; justify-content: center; margin: 0 auto 2.5rem; box-shadow: 0 15px 35px rgba(99, 102, 241, 0.3);">
                    <img src="assets/logo.jpg" alt="Bliss Logo" style="width: 60px; height: 60px; border-radius: 12px; filter: contrast(1.1);">
                </div>
                
                <h2 class="logo-text text-glow" style="margin-bottom: 0.75rem; color: var(--text-main); font-size: 2.2rem;">BLISS</h2>
                <div style="margin-bottom: 3.5rem;">
                    <p class="subtitle-text" style="color: var(--text-muted); font-size: 0.85rem; font-weight: 700;">OPERATIONS TERMINAL</p>
                </div>
                
                <form onsubmit="handleLogin(event)" style="text-align: left;">
                    <div class="input-group">
                        <label>Personnel Identifier</label>
                        <input type="text" name="username" placeholder="ID-0000" required autocomplete="username">
                    </div>
                    <div class="input-group">
                        <label>Authorization Token</label>
                        <input type="password" name="password" placeholder="••••••••" required autocomplete="current-password">
                    </div>
                    <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem; padding: 1.25rem;">
                        Establish Link
                    </button>
                </form>
            </div>
        </div>
    `;
}

function Sidebar(user) {
    return `
        <aside>
            <div style="display: flex; align-items: center; gap: 0.85rem; margin-bottom: 4.5rem;">
                <div style="background: linear-gradient(135deg, var(--primary), var(--primary-alt)); width: 42px; height: 42px; border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 16px rgba(99, 102, 241, 0.2);">
                    <img src="assets/logo.jpg" style="width: 30px; height: 30px; border-radius: 8px;">
                </div>
                <h3 style="font-weight: 900; color: var(--text-main); font-size: 1.25rem;">BCS</h3>
            </div>
            
            <nav style="flex: 1; display: flex; flex-direction: column; gap: 0.6rem;">
                <div class="sidebar-link ${currentTab === 'dashboard' ? 'active' : ''}" onclick="handleNavigate('dashboard')">
                    ${Icons.layout} Dashboard
                </div>
                ${user.role === 'admin' ? `
                    <div class="sidebar-link ${currentTab === 'attendance' ? 'active' : ''}" onclick="handleNavigate('attendance')">
                        ${Icons.calendar} Attendance Monitor
                    </div>
                ` : ''}
                <div class="sidebar-link ${currentTab === 'timeline' ? 'active' : ''}" onclick="handleNavigate('timeline')">
                    ${Icons.activity} Operations Timeline
                </div>
                <div class="sidebar-link ${currentTab === 'workspace' ? 'active' : ''}" onclick="handleNavigate('workspace')">
                    ${Icons.link} Global Workspace
                </div>
                <div class="sidebar-link ${currentTab === 'profile' ? 'active' : ''}" onclick="handleNavigate('profile')">
                    ${Icons.briefcase} Corporate Identity
                </div>
                
                <div style="margin-top: auto; padding-top: 2rem;">
                    <p style="font-size: 0.7rem; font-weight: 800; color: var(--text-light); text-transform: uppercase; margin-bottom: 1rem; letter-spacing: 0.1em;">Authority Status</p>
                    <div style="padding: 1.5rem; background: rgba(255,255,255,0.6); border: 1px solid var(--glass-border); border-radius: 20px; box-shadow: var(--shadow-soft);">
                        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.25rem;">
                            <div style="width: 42px; height: 42px; border-radius: 12px; background: white; color: var(--primary); display: flex; align-items: center; justify-content: center; font-size: 1.1rem; font-weight: 900; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
                                ${user.username.charAt(0).toUpperCase()}
                            </div>
                            <div style="min-width: 0;">
                                <div style="font-size: 0.95rem; font-weight: 800; color: var(--text-main); line-height: 1.2; text-transform: capitalize; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${user.username}</div>
                                <div style="font-size: 0.65rem; color: var(--text-muted); margin-top: 4px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">${user.role}</div>
                            </div>
                        </div>
                        <button onclick="handleLogout()" class="btn btn-danger" style="width: 100%; font-size: 0.75rem; padding: 0.6rem; border-radius: 12px;">
                            ${Icons.logOut} Terminate Session
                        </button>
                    </div>
                </div>
            </nav>
        </aside>
    `;
}

function PageHeader(title, subtitle) {
    return `
        <div style="margin-bottom: 4rem; display: flex; justify-content: space-between; align-items: flex-end;">
            <div>
                <h1 style="font-size: 3.5rem; font-weight: 900; color: var(--text-main); letter-spacing: -0.05em; margin-bottom: 0.75rem; line-height: 1;">${title}</h1>
                <p style="color: var(--text-muted); font-size: 1.1rem; font-weight: 500; max-width: 600px;">${subtitle}</p>
            </div>
            <div style="padding-bottom: 0.5rem;">
                <div style="background: white; border: 1px solid var(--glass-border); padding: 0.85rem 1.5rem; border-radius: 20px; font-size: 0.75rem; font-weight: 800; display: flex; align-items: center; gap: 0.75rem; color: var(--success); box-shadow: var(--shadow-soft);">
                    <span style="width: 10px; height: 10px; border-radius: 50%; background: var(--success); box-shadow: 0 0 12px var(--success); animation: pulse 2s infinite;"></span> SYSTEM INTEGRITY: ACTIVE
                </div>
            </div>
        </div>
    `;
}

// --- VIEWS ---

function AgentView() {
    const links = Store.getLinks();
    const user = Store.getCurrentUser();
    const status = Store.getAgentStatus(user.id);

    return `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2.5rem;">
            <!-- Attendance Card -->
            <div class="card stagger-1" style="grid-column: 1 / -1; border-left: 5px solid ${status ? 'var(--success)' : 'var(--danger)'};">
                <div class="scan-line" style="opacity: 0.3;"></div>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div style="display: flex; align-items: center; gap: 2rem;">
                        <div class="status-icon" style="background: ${status ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)'}; color: ${status ? 'var(--success)' : 'var(--danger)'}; width: 60px; height: 60px; font-size: 2rem;">
                            ${Icons.clock}
                        </div>
                        <div>
                            <h3 style="font-size: 1.5rem; font-weight: 800; letter-spacing: -0.02em;">Shift Synchronization</h3>
                            <p style="color: var(--text-muted); margin-top: 0.4rem; font-weight: 500;">
                                Status Index: <span class="badge ${status ? 'badge-success' : 'badge-danger'}" style="margin-left: 0.5rem; padding: 0.4rem 1rem;">${status ? 'PROTOCOL ACTIVE' : 'SYSTEM OFFLINE'}</span>
                                ${status ? `<span style="margin-left: 1rem; color: var(--accent); font-weight: 700;">// COMMENCED AT ${status.checkInTime}</span>` : ''}
                            </p>
                        </div>
                    </div>
                    <div>
                        ${!status ? `
                            <button class="btn btn-primary" style="padding: 1rem 2.5rem;" onclick="handleClockIn()">${Icons.clock} Start Shift</button>
                        ` : `
                            <button class="btn btn-danger" style="padding: 1rem 2.5rem;" onclick="handleClockOut()">${Icons.logOut} End Shift</button>
                        `}
                    </div>
                </div>
            </div>

            <!-- Fiscal Reporting Terminals -->
            <div style="grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 2rem;">
                <!-- Daily Dollar Report -->
                <div class="card stagger-2" style="border-top: 1px solid #10b981;">
                    <div class="scan-line" style="animation-duration: 8s; opacity: 0.1;"></div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                        <div style="display: flex; align-items: center; gap: 1rem;">
                            <div class="status-icon" style="background: rgba(16, 185, 129, 0.1); color: #10b981; width: 45px; height: 45px; font-size: 1.3rem;">
                                ${Icons.dollar}
                            </div>
                            <div>
                                <h3 style="font-size: 1.25rem; font-weight: 800; letter-spacing: -0.02em;">Daily Dollars</h3>
                                <p style="color: var(--text-muted); font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">Positive Mission Credits</p>
                            </div>
                        </div>
                    </div>
                    <form onsubmit="handleReportDollar(event)" style="display: flex; gap: 1rem; align-items: flex-end;">
                        <div class="input-group" style="flex: 1; margin-bottom: 0;">
                            <label style="font-size: 0.65rem; color: var(--text-muted); font-weight: 800; text-transform: uppercase;">Amount (USD)</label>
                            <input type="number" name="amount" step="0.01" required placeholder="0.00" style="width: 100%; border-radius: 12px; border-color: rgba(16, 185, 129, 0.2);">
                        </div>
                        <button class="btn" style="height: 48px; min-width: 140px; background: #10b981; color: white; border-radius: 12px; font-weight: 800; font-size: 0.85rem; box-shadow: 0 5px 15px rgba(16, 185, 129, 0.2);">Transmit Credit</button>
                    </form>
                </div>

                <!-- Future Dollar Report -->
                <div class="card stagger-3" style="border-top: 1px solid #f59e0b;">
                    <div class="scan-line" style="animation-duration: 10s; opacity: 0.1; transform: scaleX(-1);"></div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                        <div style="display: flex; align-items: center; gap: 1rem;">
                            <div class="status-icon" style="background: rgba(245, 158, 11, 0.1); color: #f59e0b; width: 45px; height: 45px; font-size: 1.3rem;">
                                ${Icons.dollar}
                            </div>
                            <div>
                                <h3 style="font-size: 1.25rem; font-weight: 800; letter-spacing: -0.02em;">Future Dollars</h3>
                                <p style="color: var(--text-muted); font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">Adjustment / Negative Entry</p>
                            </div>
                        </div>
                    </div>
                    <form onsubmit="handleLogFutureManual(event)" style="display: flex; gap: 1rem; align-items: flex-end;">
                        <div class="input-group" style="flex: 1; margin-bottom: 0;">
                            <label style="font-size: 0.65rem; color: var(--text-muted); font-weight: 800; text-transform: uppercase;">Amount (USD)</label>
                            <input type="number" name="amount" step="0.01" required placeholder="0.00" style="width: 100%; border-radius: 12px; border-color: rgba(245, 158, 11, 0.2);">
                        </div>
                        <button class="btn" style="height: 48px; min-width: 140px; background: #f59e0b; color: white; border-radius: 12px; font-weight: 800; font-size: 0.85rem; box-shadow: 0 5px 15px rgba(245, 158, 11, 0.2);">Transmit Future</button>
                    </form>
                </div>
            </div>

            <!-- Personal Fiscal History -->
            <div class="card stagger-4" style="grid-column: 1 / -1;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <div style="display: flex; align-items: center; gap: 1.5rem;">
                        <div class="status-icon" style="background: rgba(99, 102, 241, 0.1); color: var(--primary); width: 45px; height: 45px; font-size: 1.3rem;">
                            ${Icons.activity}
                        </div>
                        <div>
                            <h3 style="font-size: 1.25rem; font-weight: 800; letter-spacing: -0.02em;">Personal Fiscal History</h3>
                            <p style="color: var(--text-muted); font-size: 0.75rem; font-weight: 700; text-transform: uppercase;">Your Mission Contribution Register</p>
                        </div>
                    </div>
                    
                    <div style="display: flex; align-items: center; gap: 1.5rem;">
                        <!-- Comprehensive Date Range Filter -->
                        <div style="display: flex; align-items: center; gap: 0.75rem; background: rgba(255,255,255,0.4); padding: 0.5rem 1rem; border-radius: 12px; border: 1px solid var(--glass-border);">
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <span style="font-size: 0.65rem; font-weight: 800; color: var(--text-muted); text-transform: uppercase;">From:</span>
                                <input type="date" value="${fiscalFilterStartDate}" onchange="handleFilterFiscalStart(event)" style="border: none; background: transparent; font-size: 0.85rem; font-weight: 700; color: var(--text-main); outline: none;">
                            </div>
                            <div style="width: 1px; height: 14px; background: var(--glass-border);"></div>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <span style="font-size: 0.65rem; font-weight: 800; color: var(--text-muted); text-transform: uppercase;">To:</span>
                                <input type="date" value="${fiscalFilterEndDate}" onchange="handleFilterFiscalEnd(event)" style="border: none; background: transparent; font-size: 0.85rem; font-weight: 700; color: var(--text-main); outline: none;">
                            </div>
                            ${(fiscalFilterStartDate || fiscalFilterEndDate) ? `<button onclick="fiscalFilterStartDate=''; fiscalFilterEndDate=''; render();" style="border: none; background: rgba(239, 68, 68, 0.1); color: var(--danger); cursor: pointer; border-radius: 6px; padding: 2px 10px; font-size: 0.7rem; font-weight: 800; margin-left: 0.5rem;">CLEAR RANGE</button>` : ''}
                        </div>

                        <div style="text-align: right; padding-left: 1.5rem; border-left: 1px solid var(--glass-border); display: flex; align-items: center; gap: 1.5rem;">
                            <div style="display: flex; gap: 0.5rem;">
                                <button onclick="handleExportExcel('personal_fiscal')" class="btn" style="padding: 0.5rem 1rem; font-size: 0.7rem; background: #10b981; color: white;">${Icons.download} EXCEL</button>
                                <button onclick="handleExportPDF('personal_fiscal')" class="btn" style="padding: 0.5rem 1rem; font-size: 0.7rem; background: #ef4444; color: white;">${Icons.fileText} PDF</button>
                            </div>
                            <div>
                                <span style="font-size: 0.65rem; color: var(--text-muted); text-transform: uppercase; font-weight: 800; letter-spacing: 0.05em;">Personal Total</span>
                                <div style="font-size: 1.5rem; font-weight: 900; color: var(--text-main);">$${Store.getAgentTotalDollars(user.id)}</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="table-container" style="max-height: 250px; overflow-y: auto;">
                    <table>
                        <thead>
                            <tr>
                                <th>Date Index</th>
                                <th>Time Index</th>
                                <th>Credits</th>
                                <th>Adjustments</th>
                                <th style="text-align: right;">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${(() => {
            let filtered = Store.getAgentDollars(user.id);
            if (fiscalFilterStartDate || fiscalFilterEndDate) {
                const start = fiscalFilterStartDate ? new Date(fiscalFilterStartDate) : new Date('1970-01-01');
                const end = fiscalFilterEndDate ? new Date(fiscalFilterEndDate) : new Date('2099-12-31');

                // Set times to start/end of day for accurate comparison
                start.setHours(0, 0, 0, 0);
                end.setHours(23, 59, 59, 999);

                filtered = filtered.filter(f => {
                    const entryDateParts = f.date.split('/'); // Assumes DD/MM/YYYY or MM/DD/YYYY based on locale
                    // Since locale varies, let's try to parse safely. 
                    // Better approach: Store timestamp in dollar record. 
                    // For now, let's parse the date string.
                    const [d, m, y] = entryDateParts;
                    const entryDate = new Date(y, m - 1, d);
                    return entryDate >= start && entryDate <= end;
                });
            }
            if (filtered.length === 0) return '<tr><td colspan="5" style="text-align: center; padding: 2rem; color: var(--text-muted);">No logs detected for the specified parameters.</td></tr>';

            return filtered.slice().reverse().map(d => {
                const amt = parseFloat(d.amount);
                return `
                                <tr>
                                    <td style="font-weight: 700;">${d.date}</td>
                                    <td style="color: var(--primary); font-weight: 600;">${d.time || 'N/A'}</td>
                                    <td style="color: #166534; font-weight: 800;">
                                        ${amt >= 0 ? `$${amt.toFixed(2)}` : '-'}
                                    </td>
                                    <td style="color: var(--danger); font-weight: 800;">
                                        ${amt < 0 ? `-$${Math.abs(amt).toFixed(2)}` : '-'}
                                    </td>
                                    <td style="text-align: right;">
                                        <span class="badge ${d.isRejection ? 'badge-warning' : 'badge-success'}" style="font-size: 0.6rem; ${d.isRejection ? 'background: rgba(245,158,11,0.1); color: #f59e0b;' : ''}">
                                            ${d.isRejection ? 'FUTURE ENTRY' : 'AUTHORIZED'}
                                        </span>
                                    </td>
                                </tr>
                            `;
            }).join('');
        })()}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Add Link -->
            <div class="card stagger-5" style="border-top: 1px solid var(--accent);">
                <div style="display: flex; align-items: center; gap: 1.25rem; margin-bottom: 2rem;">
                    <div class="status-icon" style="background: rgba(34, 211, 238, 0.1); color: var(--accent); width: 45px; height: 45px; font-size: 1.3rem; box-shadow: 0 0 15px rgba(34, 211, 238, 0.2);">${Icons.link}</div>
                    <h3 style="font-size: 1.3rem; font-weight: 800; letter-spacing: -0.02em;">Qualification Link Deploy</h3>
                </div>
                <form onsubmit="handleAddLink(event)">
                    <div class="input-group">
                        <label>Hit Name</label>
                        <input type="text" name="title" required placeholder="ENTER HIT NAME / PROJECT" style="border-color: rgba(34, 211, 238, 0.1);">
                    </div>
                    <div class="input-group">
                        <label>Hit Link</label>
                        <input type="url" name="url" required placeholder="ENTER HIT LINK / URL" style="border-color: rgba(34, 211, 238, 0.1);">
                    </div>
                    <button class="btn btn-primary" style="width: 100%; margin-top: 0.5rem; background: var(--accent); box-shadow: 0 5px 15px rgba(34, 211, 238, 0.3);">Initialize Connection</button>
                </form>
            </div>

            <!-- Report Error -->
            <div class="card stagger-5" style="border-top: 1px solid var(--danger);">
                <div style="display: flex; align-items: center; gap: 1.25rem; margin-bottom: 2rem;">
                    <div class="status-icon" style="background: rgba(239, 68, 68, 0.1); color: var(--danger); width: 45px; height: 45px; font-size: 1.3rem; box-shadow: 0 0 15px rgba(239, 68, 68, 0.2);">${Icons.alert}</div>
                    <h3 style="font-size: 1.3rem; font-weight: 800; letter-spacing: -0.02em;">Priority Alert</h3>
                </div>
                <form onsubmit="handleReportError(event)">
                    <div class="input-group">
                        <label>Intelligence Payload</label>
                        <textarea name="desc" rows="4" required placeholder="Detail the system discrepancy..." style="border-color: rgba(239, 68, 68, 0.1);"></textarea>
                    </div>
                    <button class="btn btn-danger" style="width: 100%; margin-top: 0.5rem; background: rgba(239, 68, 68, 0.1);">Transmit Protocol</button>
                </form>
            </div>
        </div>

        <div style="margin-top: 4rem;" class="stagger-5">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                <h3 style="font-size: 1.75rem; font-weight: 900; letter-spacing: -0.03em;">Asset Integrity Stream</h3>
                <span class="badge badge-info" style="padding: 0.5rem 1.25rem; border-radius: 30px;">${links.length} SECURE NODES ACTIVATED</span>
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 2rem;">
                ${links.length === 0 ? '<div class="card" style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 4rem; border-style: dashed; background: transparent;">NO ACTIVE ASSETS DETECTED IN STREAM</div>' : ''}
                ${links.map(l => `
                    <div class="card" style="padding: 1.5rem; border-left: 3px solid var(--primary); background: rgba(255,255,255,0.02);">
                        <div style="font-weight: 800; font-size: 1.2rem; margin-bottom: 0.5rem; color: var(--text-main);">${l.title}</div>
                        <a href="${l.url}" target="_blank" style="color: var(--accent); text-decoration: none; font-size: 0.85rem; word-break: break-all; display: flex; align-items: center; gap: 0.6rem; font-weight: 700;">
                            ${Icons.link} ACCESS NODE
                        </a>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function AdminView() {
    const users = Store.getUsers();
    const links = Store.getLinks();

    return `
        <div style="display: grid; gap: 2.5rem;">
            <!-- Daily Dollars Management -->
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <div class="status-icon" style="background: #fef9c3; color: #854d0e; width: 40px; height: 40px; font-size: 1.2rem;">${Icons.dollar}</div>
                        <h3 style="font-size: 1.25rem; font-weight: 700;">Daily Dollars Overview</h3>
                    </div>
                    <div style="display: flex; gap: 0.5rem; align-items: center;">
                        <button class="btn" style="background: #22c55e; color: white; padding: 0.5rem 1rem; font-size: 0.8rem;" onclick="handleExportExcel('dollars')">
                            ${Icons.download} Excel
                        </button>
                        <button class="btn" style="background: #ef4444; color: white; padding: 0.5rem 1rem; font-size: 0.8rem;" onclick="handleExportPDF('dollars')">
                            ${Icons.fileText} PDF
                        </button>
                        <div style="text-align: right; margin-left: 1rem; border-left: 1px solid var(--border); padding-left: 1rem;">
                            <span style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; font-weight: 700;">Global Total</span>
                            <div style="font-size: 1.5rem; font-weight: 800; color: #166534;">$${Store.getTotalDollars()}</div>
                        </div>
                    </div>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 2rem;">
                    <div style="background: #f0fdf4; border: 1px solid #dcfce7; padding: 1.25rem; border-radius: 16px; display: flex; align-items: center; gap: 1rem;">
                        <div style="background: #22c55e; color: white; width: 45px; height: 45px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.25rem;">$</div>
                        <div>
                            <div style="font-size: 0.7rem; font-weight: 800; color: #166534; text-transform: uppercase;">Daily Dollars</div>
                            <div style="font-size: 1.5rem; font-weight: 900; color: #14532d;">$${Store.getTotalPositiveDollars()}</div>
                        </div>
                    </div>
                    <div style="background: #fffbeb; border: 1px solid #fef3c7; padding: 1.25rem; border-radius: 16px; display: flex; align-items: center; gap: 1rem;">
                        <div style="background: #f59e0b; color: white; width: 45px; height: 45px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.25rem;">$</div>
                        <div>
                            <div style="font-size: 0.7rem; font-weight: 800; color: #92400e; text-transform: uppercase;">Future Dollars</div>
                            <div style="font-size: 1.5rem; font-weight: 900; color: #78350f;">$${Store.getTotalRejectionDollars()}</div>
                        </div>
                    </div>
                </div>
                <div class="table-container" style="max-height: 300px; overflow-y: auto;">
                    <table>
                        <thead>
                            <tr>
                                <th>Agent</th>
                                <th>Date Index</th>
                                <th>Time Index</th>
                                <th>Dollars</th>
                                <th>Future</th>
                                <th style="text-align: right;">Personal Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${Store.getDollars().length === 0 ? '<tr><td colspan="6" style="text-align: center; padding: 2rem; color: var(--text-muted);">No dollar reports recorded.</td></tr>' : ''}
                            ${Store.getDollars().slice().reverse().map(d => `
                                <tr>
                                    <td style="font-weight: 700;">${d.username}</td>
                                    <td>${d.date}</td>
                                    <td style="color: var(--primary); font-weight: 600;">${d.time || 'N/A'}</td>
                                    <td style="color: #166534; font-weight: 800;">
                                        ${d.amount >= 0 ? `$${d.amount.toFixed(2)}` : '-'}
                                    </td>
                                    <td style="color: var(--danger); font-weight: 800;">
                                        ${d.amount < 0 ? `-$${Math.abs(d.amount).toFixed(2)}` : '-'}
                                    </td>
                                    <td style="font-weight: 700; text-align: right;">$${Store.getAgentTotalDollars(d.userId)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Agents Management -->
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <div class="status-icon" style="background: #eff6ff; color: #2563eb; width: 40px; height: 40px; font-size: 1.2rem;">${Icons.user}</div>
                        <h3 style="font-size: 1.25rem; font-weight: 700;">Talent Management</h3>
                    </div>
                    <form onsubmit="handleAddAgent(event)" style="display: flex; gap: 0.75rem;">
                        <input type="text" name="username" placeholder="Username" required style="width: 180px; padding: 0.6rem; border: 1px solid var(--border); border-radius: var(--radius-sm);">
                        <input type="password" name="password" placeholder="Key" required style="width: 120px; padding: 0.6rem; border: 1px solid var(--border); border-radius: var(--radius-sm);">
                        <button class="btn btn-primary" style="padding: 0.6rem 1.2rem;">${Icons.user} New Agent</button>
                    </form>
                </div>
                
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Personnel ID</th>
                                <th>Access Clearance</th>
                                <th>Operational Role</th>
                                <th style="text-align: right;">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${users.filter(u => u.role !== 'it').length === 0 ? '<tr><td colspan="4" style="text-align: center; padding: 2rem; color: var(--text-muted);">No managed personnel registered.</td></tr>' : ''}
                            ${users.filter(u => u.role !== 'it').map(u => `
                                <tr>
                                    <td style="font-weight: 700; color: var(--text-main);">${u.username}</td>
                                    <td>
                                        <select onchange="handleUpdateRole('${u.id}', this.value)" style="padding: 0.4rem; border-radius: 8px; border: 1px solid var(--glass-border); background: white; font-size: 0.75rem; font-weight: 700; color: var(--primary); cursor: pointer;">
                                            <option value="agent" ${u.role === 'agent' ? 'selected' : ''}>Standard Agent</option>
                                            <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Strategic Oversight (Admin)</option>
                                        </select>
                                    </td>
                                    <td style="color: var(--text-muted); font-size: 0.8rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;">
                                        ${u.role === 'admin' ? 'Command Authority' : 'Field Operations'}
                                    </td>
                                    <td style="text-align: right;">
                                        ${u.id !== Store.getCurrentUser().id ? `
                                            <button type="button" class="btn btn-danger" style="padding: 0.4rem 0.8rem; font-size: 0.75rem;" onclick="handleRemoveAgent('${u.id}')">
                                                Revoke
                                            </button>
                                        ` : '<span style="font-size: 0.7rem; color: var(--success); font-weight: 800;">CURRENT SESSION</span>'}
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    `;
}

function AttendanceView() {
    const users = Store.getUsers();
    return `
        <div style="display: grid; gap: 2.5rem;">
            <!-- Attendance Oversight -->
            <div class="card" style="margin-bottom: 2.5rem; overflow: visible;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <div class="status-icon" style="background: #ecfdf5; color: #059669; width: 40px; height: 40px; font-size: 1.2rem;">${Icons.calendar}</div>
                        <h3 style="font-size: 1.25rem; font-weight: 700;">Operational Attendance Oversight</h3>
                    </div>
                    <form onsubmit="handleLogException(event)" style="display: flex; gap: 1rem; align-items: center;">
                         <div style="position: relative;">
                            <input type="date" name="date" required style="width: 160px; padding: 0.8rem 1.2rem; border: none; border-radius: 16px; font-size: 0.9rem; font-weight: 600; background: white; box-shadow: 0 4px 20px rgba(0,0,0,0.06); color: var(--text-main); font-family: inherit;">
                        </div>
                        <div style="position: relative;">
                            <select name="userId" required style="width: 200px; padding: 0.8rem 1.2rem; border: none; border-radius: 16px; font-size: 0.9rem; font-weight: 600; background: white; box-shadow: 0 4px 20px rgba(0,0,0,0.06); cursor: pointer; color: var(--text-main); appearance: none;">
                                <option value="">Select Personnel</option>
                                ${users.filter(u => u.role !== 'it').map(u => `<option value="${u.id}">${u.username}</option>`).join('')}
                            </select>
                        </div>
                        <div style="position: relative;">
                            <select name="status" required onchange="const t = document.getElementById('permTimingInputs'); t.style.display = this.value === 'Permission' ? 'flex' : 'none';" style="width: 160px; padding: 0.8rem 1.2rem; border: none; border-radius: 16px; font-size: 0.9rem; font-weight: 600; background: white; box-shadow: 0 4px 20px rgba(0,0,0,0.06); cursor: pointer; color: var(--text-main); appearance: none;">
                                <option value="Leave">Leave</option>
                                <option value="Permission">Permission</option>
                            </select>
                        </div>
                        <div id="permTimingInputs" style="display: none; align-items: center; gap: 0.5rem;">
                            <input type="time" name="fromTime" style="width: 130px; padding: 0.8rem 1rem; border: none; border-radius: 16px; font-size: 0.85rem; font-weight: 600; background: white; box-shadow: 0 4px 20px rgba(0,0,0,0.06); color: var(--text-main);">
                            <span style="font-weight: 800; color: var(--text-muted); font-size: 0.8rem;">TO</span>
                            <input type="time" name="toTime" style="width: 130px; padding: 0.8rem 1rem; border: none; border-radius: 16px; font-size: 0.85rem; font-weight: 600; background: white; box-shadow: 0 4px 20px rgba(0,0,0,0.06); color: var(--text-main);">
                        </div>
                        <button class="btn" style="padding: 0.85rem 2rem; background: #00966b; color: white; border-radius: 16px; border: none; font-weight: 800; font-size: 0.95rem; box-shadow: 0 10px 25px rgba(0, 150, 107, 0.3); transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); white-space: nowrap;">
                           Record Exception
                        </button>
                    </form>
                </div>
                <p style="color: var(--text-muted); font-size: 0.85rem; font-weight: 500; margin-bottom: 0;">Log administrative exceptions for personnel who are unable to synchronize with the mission terminal.</p>
            </div>
        </div>
    `;
}

function ITView() {
    const errors = Store.getErrors();
    const links = Store.getLinks();
    const agents = Store.getAgents();

    return `
        <div style="display: grid; gap: 2.5rem;">
            <!-- System Status Cards -->
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 2rem;">
                 <div class="card status-card">
                    <div class="status-icon" style="background: #e0f2fe; color: #0369a1;">${Icons.link}</div>
                    <div>
                        <p style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">Resource Net</p>
                        <h4 style="font-size: 1.75rem; font-weight: 800;">${links.length}</h4>
                    </div>
                </div>
                 <div class="card status-card">
                    <div class="status-icon" style="background: #fef2f2; color: #b91c1c;">${Icons.alert}</div>
                    <div>
                        <p style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">Open Alert Segments</p>
                        <h4 style="font-size: 1.75rem; font-weight: 800;">${errors.length}</h4>
                    </div>
                </div>
                 <div class="card status-card">
                    <div class="status-icon" style="background: #f0fdf4; color: #15803d;">${Icons.user}</div>
                    <div>
                        <p style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">Active Personnel</p>
                        <h4 style="font-size: 1.75rem; font-weight: 800;">${agents.length}</h4>
                    </div>
                </div>
                <div class="card status-card" style="background: #f0fdf4; border: 1px solid #dcfce7;">
                    <div class="status-icon" style="background: #22c55e; color: white;">$</div>
                    <div>
                        <p style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: #166534; letter-spacing: 0.05em;">Daily Dollars</p>
                        <h4 style="font-size: 1.75rem; font-weight: 800; color: #14532d;">$${Store.getTotalPositiveDollars()}</h4>
                    </div>
                </div>
                <div class="card status-card" style="background: #fffbeb; border: 1px solid #fef3c7;">
                    <div class="status-icon" style="background: #f59e0b; color: white;">$</div>
                    <div>
                        <p style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: #92400e; letter-spacing: 0.05em;">Future Dollars</p>
                        <h4 style="font-size: 1.75rem; font-weight: 800; color: #78350f;">$${Store.getTotalRejectionDollars()}</h4>
                    </div>
                </div>
            </div>

            <!-- Daily Dollars Table for IT -->
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <div class="status-icon" style="background: #fef9c3; color: #854d0e; width: 40px; height: 40px; font-size: 1.2rem;">${Icons.dollar}</div>
                        <h3 style="font-size: 1.25rem; font-weight: 700;">Daily Dollars Intelligence</h3>
                    </div>
                    <div style="display: flex; gap: 0.5rem;">
                        <button class="btn" style="background: #22c55e; color: white; padding: 0.5rem 1rem; font-size: 0.8rem;" onclick="handleExportExcel('dollars')">
                            ${Icons.download} Excel
                        </button>
                        <button class="btn" style="background: #ef4444; color: white; padding: 0.5rem 1rem; font-size: 0.8rem;" onclick="handleExportPDF('dollars')">
                            ${Icons.fileText} PDF
                        </button>
                    </div>
                </div>
                <div class="table-container" style="max-height: 300px; overflow-y: auto;">
                    <table>
                        <thead>
                            <tr>
                                <th>Agent</th>
                                <th>Date Index</th>
                                <th>Time Index</th>
                                <th>Dollars</th>
                                <th>Future</th>
                                <th style="text-align: right;">Session Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${Store.getDollars().length === 0 ? '<tr><td colspan="6" style="text-align: center; padding: 2rem; color: var(--text-muted);">No fiscal data.</td></tr>' : ''}
                            ${Store.getDollars().slice().reverse().map(d => `
                                <tr>
                                    <td style="font-weight: 700;">${d.username}</td>
                                    <td>${d.date}</td>
                                    <td style="color: var(--primary); font-weight: 600;">${d.time || 'N/A'}</td>
                                    <td style="color: #166534; font-weight: 800;">
                                        ${d.amount >= 0 ? `$${d.amount.toFixed(2)}` : '-'}
                                    </td>
                                    <td style="color: var(--danger); font-weight: 800;">
                                        ${d.amount < 0 ? `-$${Math.abs(d.amount).toFixed(2)}` : '-'}
                                    </td>
                                    <td style="font-weight: 700; text-align: right;">$${Store.getAgentTotalDollars(d.userId)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <div style="display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 2.5rem;">
                
                <!-- Error Logs (With Delete) -->
                <div class="card">
                    <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 2rem;">
                        <div class="status-icon" style="background: #fef2f2; color: #b91c1c; width: 40px; height: 40px; font-size: 1.2rem;">${Icons.alert}</div>
                        <h3 style="font-size: 1.25rem; font-weight: 700;">Critical Error Command</h3>
                    </div>
                    ${errors.length === 0 ? '<div style="background: var(--bg-main); border-radius: var(--radius-sm); padding: 3rem; text-align: center; color: var(--text-muted);">No active system discrepancies.</div>' : ''}
                    <div style="display: flex; flex-direction: column; gap: 1.25rem; max-height: 500px; overflow-y: auto; padding-right: 0.5rem;">
                        ${errors.map(e => `
                            <div style="border: 1px solid var(--border); border-left: 4px solid var(--danger); padding: 1.25rem; border-radius: var(--radius-sm); background: #fff; display: flex; justify-content: space-between; align-items: center; gap: 1rem; transition: all 0.2s;">
                                <div style="flex: 1;">
                                    <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.5rem;">
                                        <span class="badge badge-danger">Priority High</span>
                                        <span style="font-size: 0.75rem; color: var(--text-light);">${e.date}</span>
                                    </div>
                                    <div style="font-weight: 700; color: var(--text-main); margin-bottom: 0.25rem;">${e.description}</div>
                                    <div style="font-size: 0.75rem; color: var(--text-muted);">Reported By: <span style="font-weight: 600; color: var(--primary);">${e.reportedBy}</span></div>
                                </div>
                                <button type="button" class="btn btn-primary" style="padding: 0.5rem 1rem; font-size: 0.8rem; background: #22c55e; box-shadow: 0 4px 10px rgba(34, 197, 94, 0.2); border: none;" onclick="handleDeleteError('${e.id}')">
                                    ${Icons.check} Clear
                                </button>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 2.5rem;">
                    
                    <!-- Link Management Reused -->
                    <div class="card">
                        <h4 style="font-size: 1rem; font-weight: 800; margin-bottom: 1.5rem; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">Asset Terminal</h4>
                         <div style="max-height: 250px; overflow-y: auto; margin-bottom: 1.5rem;">
                            <table style="font-size: 0.85rem;">
                                <tbody>
                                    ${links.map(l => `
                                        <tr>
                                            <td style="padding: 0.75rem 0.5rem;">
                                                <div style="font-weight: 700;">${l.title}</div>
                                                <div style="font-size: 0.75rem; color: var(--text-light); text-overflow: ellipsis; overflow: hidden; white-space: nowrap; max-width: 200px;">${l.url}</div>
                                            </td>
                                            <td style="text-align: right; padding: 0.75rem 0.5rem;">
                                                <button type="button" class="btn btn-danger" style="padding: 0.3rem 0.6rem; font-size: 0.7rem;" onclick="handleDeleteLink('${l.id}')">${Icons.trash}</button>
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                        <form onsubmit="handleAddLink(event)" style="display: flex; flex-direction: column; gap: 0.75rem; padding-top: 1rem; border-top: 1px dotted var(--border);">
                            <input type="text" name="title" placeholder="Resource Label" required style="padding: 0.6rem; border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 0.85rem;">
                            <input type="url" name="url" placeholder="Source Endpoint" required style="padding: 0.6rem; border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 0.85rem;">
                            <button class="btn btn-primary" style="padding: 0.6rem;">${Icons.link} Deploy Asset</button>
                        </form>
                    </div>

                    <!-- Agent Management Reused -->
                     <div class="card">
                        <h4 style="font-size: 1rem; font-weight: 800; margin-bottom: 1.5rem; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em;">Access Control</h4>
                        <div style="max-height: 250px; overflow-y: auto; margin-bottom: 1.5rem;">
                            <table style="font-size: 0.85rem;">
                                <tbody>
                                    ${agents.map(a => `
                                        <tr>
                                            <td style="padding: 0.75rem 0.5rem; font-weight: 700;">${a.username}</td>
                                            <td style="text-align: right; padding: 0.75rem 0.5rem;">
                                                <button type="button" class="btn btn-danger" style="padding: 0.3rem 0.6rem; font-size: 0.7rem;" onclick="handleRemoveAgent('${a.id}')">${Icons.trash}</button>
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                        <form onsubmit="handleAddAgent(event)" style="display: flex; gap: 0.5rem; padding-top: 1rem; border-top: 1px dotted var(--border);">
                            <input type="text" name="username" placeholder="ID" required style="flex: 1; padding: 0.6rem; border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 0.85rem;">
                            <input type="password" name="password" placeholder="Key" required style="width: 80px; padding: 0.6rem; border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 0.85rem;">
                            <button class="btn btn-primary" style="padding: 0.6rem; width: 42px;">+</button>
                        </form>
                    </div>
                </div>
            </div>
            
        </div>
    `;
}

function WorkspaceView() {
    const links = Store.getLinks();
    const user = Store.getCurrentUser();

    return `
        <div class="card stagger-1" style="margin-bottom: 3rem; border-left: 5px solid var(--accent);">
            <div class="scan-line" style="opacity: 0.2;"></div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div style="display: flex; align-items: center; gap: 2rem;">
                    <div class="status-icon" style="background: rgba(6, 182, 212, 0.1); color: var(--accent); width: 60px; height: 60px; font-size: 2rem;">
                        ${Icons.link}
                    </div>
                    <div>
                        <h3 style="font-size: 1.5rem; font-weight: 800;">Global Asset Workspace</h3>
                        <p style="color: var(--text-muted); margin-top: 0.4rem; font-weight: 500;">Direct access to all encrypted network resources and operational nodes.</p>
                    </div>
                </div>
                <button class="btn btn-primary" onclick="handleNavigate('dashboard')" style="background: var(--accent);">
                    ${Icons.plus} Register Asset
                </button>
            </div>
        </div>

        <div class="stagger-2">
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 2.5rem;">
                ${links.length === 0 ? `
                    <div class="card" style="grid-column: 1 / -1; text-align: center; padding: 6rem; border: 2px dashed var(--glass-border); background: transparent;">
                        <h4 style="color: var(--text-light); font-size: 1.25rem;">NO ACTIVE NODES IN WORKSPACE</h4>
                        <p style="color: var(--text-muted); margin-top: 1rem;">Use the Command Terminal to deploy new resources.</p>
                    </div>
                ` : links.map(l => `
                    <div class="card perspective-card" style="padding: 2rem; border-bottom: 3px solid var(--accent);">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem;">
                            <div style="font-weight: 900; font-size: 1.3rem; color: var(--text-main); letter-spacing: -0.02em;">${l.title}</div>
                            <div class="badge badge-info" style="font-size: 0.6rem;">SECURE NODE</div>
                        </div>
                        <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 2rem; word-break: break-all; opacity: 0.8;">${l.url}</p>
                        <div style="display: flex; gap: 1rem;">
                            <a href="${l.url}" target="_blank" class="btn btn-primary" style="flex: 1; font-size: 0.8rem; background: var(--accent); border-radius: 12px;">
                                ${Icons.externalLink} Access Asset
                            </a>
                            ${user.role !== 'agent' ? `
                                <button class="btn btn-danger" onclick="handleDeleteLink(${l.id})" style="padding: 0.75rem; border-radius: 12px;">
                                    ${Icons.trash}
                                </button>
                            ` : ''}
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function TimelineView() {
    const attendance = Store.getAttendance();
    const user = Store.getCurrentUser();

    return `
        <div class="card stagger-1" style="margin-bottom: 3rem; border-left: 5px solid var(--primary);">
            <div class="scan-line" style="opacity: 0.2;"></div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div style="display: flex; align-items: center; gap: 2rem;">
                    <div class="status-icon" style="background: rgba(99, 102, 241, 0.1); color: var(--primary); width: 60px; height: 60px; font-size: 2rem;">
                        ${Icons.clock}
                    </div>
                    <div>
                        <h3 style="font-size: 1.5rem; font-weight: 800;">Operations Timeline</h3>
                        <p style="color: var(--text-muted); margin-top: 0.4rem; font-weight: 500;">Chronological register of personnel activity and mission synchronization.</p>
                    </div>
                </div>
                <div style="display: flex; gap: 0.75rem;">
                    <button class="btn" style="background: #22c55e; color: white; padding: 0.75rem 1.25rem; font-size: 0.85rem; border-radius: 12px; display: flex; align-items: center; gap: 0.5rem;" onclick="handleExportExcel('attendance')">
                        ${Icons.download} Excel
                    </button>
                    <button class="btn" style="background: #ef4444; color: white; padding: 0.75rem 1.25rem; font-size: 0.85rem; border-radius: 12px; display: flex; align-items: center; gap: 0.5rem;" onclick="handleExportPDF('attendance')">
                        ${Icons.fileText} PDF
                    </button>
                </div>
            </div>
        </div>

        <div class="table-container stagger-2">
            <table>
                <thead>
                    <tr>
                        <th>Personnel</th>
                        <th>Date Index</th>
                        <th>Commenced</th>
                        <th>Closed</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${attendance.length === 0 ? `
                        <tr><td colspan="5" style="text-align: center; padding: 4rem; color: var(--text-light); font-weight: 700;">NO OPERATIONAL ACTIVITY LOGGED</td></tr>
                    ` : attendance.slice().reverse().map((l, index) => `
                        <tr style="animation: reveal 0.5s ease-out forwards ${index * 0.05}s; opacity: 0;">
                            <td style="font-weight: 800; color: var(--text-main);">${l.username}</td>
                            <td style="font-weight: 600; color: var(--text-muted);">${l.date}</td>
                            <td style="color: var(--primary); font-weight: 800;">${l.checkInTime}</td>
                            <td style="font-weight: 600;">${l.checkOutTime || '<span style="color: var(--text-light);">ACTIVE</span>'}</td>
                            <td>
                                <span class="badge ${l.status === 'Checked In' ? 'badge-success' : 'badge-info'}" style="padding: 0.5rem 1rem; border-radius: 10px;">
                                    ${l.status.toUpperCase()}
                                </span>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function CompanyProfileView() {
    return `
        <div style="display: grid; grid-template-columns: 2fr 1.2fr; gap: 2.5rem;">
            <!-- Main Corporate Info -->
            <div style="display: flex; flex-direction: column; gap: 2.5rem;">
                <div class="card stagger-1" style="border-left: 5px solid var(--primary);">
                    <div style="display: flex; align-items: flex-start; gap: 2rem;">
                        <div style="background: linear-gradient(135deg, var(--primary), var(--primary-alt)); width: 100px; height: 100px; border-radius: 24px; display: flex; align-items: center; justify-content: center; box-shadow: 0 15px 35px rgba(99, 102, 241, 0.2);">
                            <img src="assets/logo.jpg" style="width: 70px; height: 70px; border-radius: 12px;">
                        </div>
                        <div style="flex: 1;">
                            <h2 style="font-size: 2.25rem; font-weight: 900; color: var(--text-main); line-height: 1.1; margin-bottom: 0.5rem;">Bliss Consultancy & Services (BCS)</h2>
                            <p style="color: var(--accent); font-weight: 800; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 1.5rem;">Business Consulting and Services | Est. 2023</p>
                            <div style="display: flex; gap: 1rem;">
                                <span class="badge badge-info" style="padding: 0.5rem 1.25rem; font-size: 0.75rem;">${Icons.users} 201-500 EMPLOYEES</span>
                                <span class="badge badge-success" style="padding: 0.5rem 1.25rem; font-size: 0.75rem;">${Icons.shield} SELF-OWNED</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="card stagger-2">
                    <h3 style="font-size: 1.5rem; font-weight: 800; margin-bottom: 1.5rem; display: flex; align-items: center; gap: 1rem;">
                        ${Icons.info} Strategic Narrative
                    </h3>
                    <p style="color: var(--text-main); font-size: 1.1rem; line-height: 1.7; font-weight: 500;">
                        At Bliss Consultancy Services (BCS), we are dedicated to turning your bold ambitions into reality. With our comprehensive BPO voice and non-voice projects, we empower businesses to flourish and prosper. Join hands with us today and embark on a transformational journey.
                    </p>
                    <div style="margin-top: 2rem; display: grid; grid-template-columns: repeat(2, 1fr); gap: 1.5rem;">
                        <div style="background: rgba(99, 102, 241, 0.05); padding: 1.5rem; border-radius: 20px; border: 1px solid rgba(99, 102, 241, 0.1);">
                            <div style="color: var(--primary); font-weight: 900; font-size: 1.25rem; margin-bottom: 0.5rem;">#BoldAmbitions</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase;">Core Mission</div>
                        </div>
                        <div style="background: rgba(34, 211, 238, 0.05); padding: 1.5rem; border-radius: 20px; border: 1px solid rgba(34, 211, 238, 0.1);">
                            <div style="color: var(--accent); font-weight: 900; font-size: 1.25rem; margin-bottom: 0.5rem;">#BCS</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase;">Global Identity</div>
                        </div>
                    </div>
                </div>

                <div class="card stagger-3">
                    <h3 style="font-size: 1.25rem; font-weight: 800; margin-bottom: 2rem;">Operational Specialties</h3>
                    <div style="display: flex; flex-wrap: wrap; gap: 1rem;">
                        ${['BPO', 'VOICE', 'NON VOICE', 'DIGITAL MARKETING', 'WEB DEVELOPMENT'].map(s => `
                            <div style="background: white; border: 1px solid var(--glass-border); padding: 0.75rem 1.5rem; border-radius: 12px; font-weight: 800; color: var(--text-main); font-size: 0.85rem; box-shadow: var(--shadow-soft);">
                                ${s}
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>

            <!-- Side Info -->
            <div style="display: flex; flex-direction: column; gap: 2rem;">
                <div class="card stagger-4" style="background: var(--primary); color: white;">
                    <h4 style="font-size: 0.75rem; font-weight: 800; text-transform: uppercase; margin-bottom: 1.5rem; opacity: 0.8;">Primary Command Center</h4>
                    <div style="display: flex; flex-direction: column; gap: 1rem;">
                        <div style="display: flex; gap: 1rem;">
                            <div style="background: rgba(255,255,255,0.1); width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center;">
                                ${Icons.link}
                            </div>
                            <div style="font-weight: 600; font-size: 0.95rem;">
                                NO:312/4, Saravana Bhavan santhu,<br>
                                Anna Salai,<br>
                                Ponnamaravthy, Pudukkottai District,<br>
                                TAMILNADU 622407, IN
                            </div>
                        </div>
                    </div>
                </div>

                <div class="card stagger-5">
                    <h4 style="font-size: 0.75rem; font-weight: 800; text-transform: uppercase; margin-bottom: 1.5rem; color: var(--text-muted);">Web Presence</h4>
                    <a href="https://blissconsultancyservices.com" target="_blank" style="display: flex; align-items: center; justify-content: space-between; text-decoration: none; background: var(--bg-main); padding: 1.25rem; border-radius: 16px; border: 1px solid var(--glass-border); margin-bottom: 1rem;">
                        <div style="display: flex; align-items: center; gap: 1rem;">
                            <div style="color: var(--primary); font-size: 1.5rem;">${Icons.link}</div>
                            <div style="font-weight: 700; color: var(--text-main);">Official Website</div>
                        </div>
                        <div style="color: var(--text-light);">${Icons.externalLink}</div>
                    </a>
                </div>
            </div>
        </div>
    `;
}

// --- MAIN RENDER ---

function render() {
    const app = document.getElementById('app');
    const user = Store.getCurrentUser();

    if (!user) {
        app.innerHTML = renderLogin();
    } else {
        let content = '';
        if (currentTab === 'workspace') {
            content = WorkspaceView();
        } else if (currentTab === 'timeline') {
            content = TimelineView();
        } else if (currentTab === 'attendance') {
            content = AttendanceView();
        } else if (currentTab === 'profile') {
            content = CompanyProfileView();
        } else {
            if (user.role === 'agent') content = AgentView();
            else if (user.role === 'admin') content = AdminView();
            else if (user.role === 'it') content = ITView();
        }

        app.innerHTML = `
            <div class="mesh-bg">
                <div class="blob blob-1"></div>
                <div class="blob blob-2"></div>
                <div class="blob blob-3"></div>
            </div>
            <div class="app-container" style="position: relative; z-index: 1;">
                ${Sidebar(user)}
                <main>
                    ${PageHeader(
            currentTab === 'workspace' ? 'Operational Workspace' : (currentTab === 'timeline' ? 'Operations Timeline' : (currentTab === 'attendance' ? 'Attendance Monitor' : (currentTab === 'profile' ? 'Corporate Profile' : (user.role === 'agent' ? 'Command Terminal' : user.role === 'admin' ? 'Strategic oversight' : 'System Intelligence')))),
            currentTab === 'workspace' ? 'Full access to the distributed asset network and node management.' : (currentTab === 'timeline' ? 'Comprehensive log of all system events and reported discrepancies.' : (currentTab === 'attendance' ? 'Precision management of personnel availability and administrative synchronization.' : (currentTab === 'profile' ? 'Official credentials and strategic vision of Bliss Consultancy & Services.' : (user.role === 'agent' ? 'Monitor resources and transmit operational alerts.' : user.role === 'admin' ? 'Complete control over personnel and global logistics.' : 'Advanced system integrity and discrepancy management.'))))
        )}
                    ${content}
                </main>
            </div>
        `;
    }
    if (window.lucide) {
        lucide.createIcons();
    }
}


// --- HANDLERS ---

window.handleLogin = (e) => {
    e.preventDefault();
    const username = e.target.username.value;
    const password = e.target.password.value;
    const user = Store.login(username, password);
    if (user) {
        render();
    } else {
        alert('Invalid credentials');
    }
};

window.handleLogout = () => {
    Store.logout();
};

window.handleNavigate = (tab) => {
    currentTab = tab;
    render();
};

window.handleAddLink = (e) => {
    e.preventDefault();
    const title = e.target.title.value;
    const url = e.target.url.value;
    Store.addLink({ title, url, addedBy: Store.getCurrentUser().username });
    render();
};

window.handleReportError = (e) => {
    e.preventDefault();
    const desc = e.target.desc.value;
    Store.addError({ description: desc, reportedBy: Store.getCurrentUser().username });
    render();
};

window.handleReportDollar = (e) => {
    e.preventDefault();
    const amount = e.target.amount.value;
    Store.addDollar(amount, Store.getCurrentUser());
    e.target.reset();
    render();
    setTimeout(() => alert(`Positive credit transmission synchronized.`), 100);
};

window.handleAddAgent = (e) => {
    e.preventDefault();
    const username = e.target.username.value;
    const password = e.target.password.value;
    Store.addAgent(username, password);
    render();
};

window.handleRemoveAgent = (id) => {
    console.log('handleRemoveAgent called for ID:', id);
    if (confirm('Are you sure you want to revoke access for this personnel?')) {
        Store.removeAgent(id);
        render();
    }
};

window.handleUpdateRole = (id, role) => {
    Store.updateUserRole(id, role);
    render();
};

window.handleLogException = (e) => {
    e.preventDefault();
    const date = e.target.date.value;
    const userId = e.target.userId.value;
    const type = e.target.status.value;
    const fromTime = e.target.fromTime.value;
    const toTime = e.target.toTime.value;

    if (userId) {
        Store.addAttendanceException(userId, type, fromTime, toTime, date);
        alert(`${type} synchronized for personnel.`);
        render();
    }
};

window.handleDeleteLink = (id) => {
    console.log('handleDeleteLink called for ID:', id);
    if (confirm('Permanently purge this link from the resource net?')) {
        Store.deleteLink(id);
        render();
    }
};

window.handleDeleteDollar = (id) => {
    if (confirm('Permanently reject this dollar report? This will adjust all totals.')) {
        Store.deleteDollar(id);
        render();
    }
};

window.handleLogFuture = (userId, username, amount) => {
    if (confirm(`Authorize formal designating of $${amount.toFixed(2)} for ${username} as Future? This will add a negative entry to the log.`)) {
        Store.addRejection(userId, username, amount);
        render();
    }
};

window.handleLogFutureManual = (e) => {
    e.preventDefault();
    const form = e.target;
    const amountVal = form.amount.value;
    const user = Store.getCurrentUser();

    if (amountVal && user) {
        const amount = parseFloat(amountVal);
        if (!isNaN(amount)) {
            Store.addRejection(user.id, user.username, amount);
            form.reset();
            render();
            setTimeout(() => alert(`Future designation of $${amount.toFixed(2)} synchronized.`), 50);
        }
    }
};

window.handleDeleteError = (id) => {
    console.log('handleDeleteError called for ID:', id);
    if (confirm('Mark this discrepancy as resolved and clear from logs?')) {
        Store.deleteError(id);
        render();
    }
};

window.handleFilterFiscalStart = (e) => {
    fiscalFilterStartDate = e.target.value;
    render();
};

window.handleFilterFiscalEnd = (e) => {
    fiscalFilterEndDate = e.target.value;
    render();
};

window.handleClockIn = () => {
    const user = Store.getCurrentUser();
    Store.clockIn(user);
    render();
};

window.handleClockOut = () => {
    const user = Store.getCurrentUser();
    Store.clockOut(user);
    render();
};

// --- EXPORT LOGIC ---

window.handleExportExcel = (type) => {
    let data = [];
    let headers = [];
    let filename = "";

    if (type === 'attendance') {
        const attendance = Store.getAttendance();
        headers = ["Agent", "Date", "Check In", "Check Out", "Status"];
        data = attendance.map(a => [a.username, a.date, a.checkInTime, a.checkOutTime || '-', a.status]);
        filename = `Bliss_Attendance_${new Date().toLocaleDateString().replace(/\//g, '-')}.csv`;
    } else if (type === 'dollars') {
        const dollars = Store.getDollars();
        headers = ["Agent", "Date", "Amount", "Total Contribution"];
        data = dollars.map(d => [d.username, d.date, d.amount.toFixed(2), Store.getAgentTotalDollars(d.userId)]);
        filename = `Bliss_Dollars_${new Date().toLocaleDateString().replace(/\//g, '-')}.csv`;
    } else if (type === 'personal_fiscal') {
        const user = Store.getCurrentUser();
        let filtered = Store.getAgentDollars(user.id);
        if (fiscalFilterStartDate || fiscalFilterEndDate) {
            const start = fiscalFilterStartDate ? new Date(fiscalFilterStartDate) : new Date('1970-01-01');
            const end = fiscalFilterEndDate ? new Date(fiscalFilterEndDate) : new Date('2099-12-31');
            start.setHours(0, 0, 0, 0);
            end.setHours(23, 59, 59, 999);
            filtered = filtered.filter(f => {
                const [d, m, y] = f.date.split('/');
                const entryDate = new Date(y, m - 1, d);
                return entryDate >= start && entryDate <= end;
            });
        }
        headers = ["Date", "Time", "Amount", "Type"];
        data = filtered.map(d => [d.date, d.time || 'N/A', d.amount.toFixed(2), d.isRejection ? 'ADJUSTMENT' : 'AUTHORIZED']);
        filename = `Personal_Fiscal_${user.username}_${new Date().toLocaleDateString().replace(/\//g, '-')}.csv`;
    }

    if (data.length === 0) return alert("No data to export");

    let csvContent = "data:text/csv;charset=utf-8," + headers.join(",") + "\n"
        + data.map(row => row.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

window.handleExportPDF = (type) => {
    if (!window.jspdf) return alert("PDF library not loaded. Check internet connection.");

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    let tableData = [];
    let headers = [];
    let title = "";

    if (type === 'attendance') {
        const attendance = Store.getAttendance();
        headers = [["Agent", "Date", "Check In", "Check Out", "Status"]];
        tableData = attendance.map(a => [a.username, a.date, a.checkInTime, a.checkOutTime || '-', a.status]);
        title = "Bliss System - Attendance Logs";
    } else if (type === 'dollars') {
        const dollars = Store.getDollars();
        headers = [["Agent", "Date", "Amount", "Total Contribution"]];
        tableData = dollars.map(d => [d.username, d.date, `$${d.amount.toFixed(2)}`, `$${Store.getAgentTotalDollars(d.userId)}`]);
        title = "Bliss System - Daily Dollars Report";
    } else if (type === 'personal_fiscal') {
        const user = Store.getCurrentUser();
        let filtered = Store.getAgentDollars(user.id);
        if (fiscalFilterStartDate || fiscalFilterEndDate) {
            const start = fiscalFilterStartDate ? new Date(fiscalFilterStartDate) : new Date('1970-01-01');
            const end = fiscalFilterEndDate ? new Date(fiscalFilterEndDate) : new Date('2099-12-31');
            start.setHours(0, 0, 0, 0);
            end.setHours(23, 59, 59, 999);
            filtered = filtered.filter(f => {
                const [d, m, y] = f.date.split('/');
                const entryDate = new Date(y, m - 1, d);
                return entryDate >= start && entryDate <= end;
            });
        }
        headers = [["Date", "Time", "Amount", "Status"]];
        tableData = filtered.map(d => [d.date, d.time || 'N/A', `$${d.amount.toFixed(2)}`, d.isRejection ? 'ADJUSTMENT' : 'AUTHORIZED']);
        title = `Fiscal History - ${user.username}`;
    }

    if (tableData.length === 0) return alert("No data to export");

    doc.text(title, 14, 15);
    doc.autoTable({
        head: headers,
        body: tableData,
        startY: 20,
    });

    doc.save(`${title.replace(/\s+/g, '_')}_${Date.now()}.pdf`);
};

// --- INIT ---
Store.init();
if (!localStorage.getItem('bliss_attendance')) {
    Store.setKey('attendance', []);
}
if (!localStorage.getItem('bliss_dollars')) {
    Store.setKey('dollars', []);
}
render();
