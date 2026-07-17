document.addEventListener('DOMContentLoaded', () => {
 
    // --- STICKY NAV SCROLL STYLING ---
    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });
 
    // --- HAMBURGER MENU TOGGLE ---
    const hamburgerBtn = document.getElementById('hamburgerBtn');
    const navLinksWrapper = document.getElementById('navLinks');
 
    hamburgerBtn.addEventListener('click', () => {
        const isExpanded = hamburgerBtn.getAttribute('aria-expanded') === 'true';
        hamburgerBtn.setAttribute('aria-expanded', !isExpanded);
        hamburgerBtn.classList.toggle('active');
        navLinksWrapper.classList.toggle('active');
    });
 
    // Close mobile menu on clicking any navigation link
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            hamburgerBtn.setAttribute('aria-expanded', 'false');
            hamburgerBtn.classList.remove('active');
            navLinksWrapper.classList.remove('active');
        });
    });
 
    // --- INTERACTIVE FEATURE SWITCHER (HOW IT WORKS) ---
    const stepCards = document.querySelectorAll('.step-toggle-card');
    const screenPanels = document.querySelectorAll('.screen-content');
 
    stepCards.forEach(card => {
        card.addEventListener('click', () => {
            const stepNum = card.getAttribute('data-step');
 
            // Deactivate all step toggles
            stepCards.forEach(c => c.classList.remove('active'));
            // Activate clicked toggle
            card.classList.add('active');
 
            // Hide all mock screen panels
            screenPanels.forEach(panel => panel.classList.remove('active'));
            // Show matched panel
            const targetPanel = document.getElementById(`screen-panel-${stepNum}`);
            if (targetPanel) {
                targetPanel.classList.add('active');
            }
        });
    });
 
    // --- NAVBAR ACTIVE STATES ON SCROLL ---
    const sections = document.querySelectorAll('section[id]');
    const navScrollObserverOptions = {
        root: null,
        rootMargin: '-30% 0px -60% 0px',
        threshold: 0
    };
 
    const navScrollObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const targetId = entry.target.getAttribute('id');
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${targetId}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }, navScrollObserverOptions);
 
    sections.forEach(section => {
        navScrollObserver.observe(section);
    });
 
    // --- FADE-IN SCROLL ANIMATIONS OBSERVER ---
    const fadeObserverOptions = {
        root: null,
        rootMargin: '0px 0px -100px 0px',
        threshold: 0.15
    };
 
    const fadeObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                fadeObserver.unobserve(entry.target);
            }
        });
    }, fadeObserverOptions);
 
    // Apply observer to problem cards, switcher elements, pricing, and contact panels
    const animElements = document.querySelectorAll(
        '.problem-card, .step-toggle-card, .screen-frame, .audience-box, .price-tier-card, .sdg-card-item, .faq-item, .contact-left-panel, .form-card'
    );
    animElements.forEach(el => {
        // Add style properties dynamically
        el.classList.add('fade-in-up');
        fadeObserver.observe(el);
    });
 
    // --- CONTACT FORM VALIDATION ---
    const contactForm = document.getElementById('contactForm');
    const formSuccessAlert = document.getElementById('formSuccess');
 
    if (contactForm) {
        contactForm.addEventListener('submit', (event) => {
            event.preventDefault();
 
            let isFormValid = true;
 
            const nameInput = document.getElementById('formName');
            const emailInput = document.getElementById('formEmail');
            const messageInput = document.getElementById('formMessage');
 
            // Reset field states
            [nameInput, emailInput, messageInput].forEach(input => {
                input.parentElement.classList.remove('invalid');
            });
 
            // Validate Name
            if (nameInput.value.trim() === '') {
                nameInput.parentElement.classList.add('invalid');
                isFormValid = false;
            }
 
            // Validate Email
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(emailInput.value.trim())) {
                emailInput.parentElement.classList.add('invalid');
                isFormValid = false;
            }
 
            // Validate Message
            if (messageInput.value.trim() === '') {
                messageInput.parentElement.classList.add('invalid');
                isFormValid = false;
            }
 
            if (isFormValid) {
                const submitBtn = contactForm.querySelector('button[type="submit"]');
                const originalBtnText = submitBtn.innerText;
                submitBtn.innerText = 'Sending...';
                submitBtn.disabled = true;
 
                const formData = new FormData();
                formData.append('access_key', contactForm.querySelector('input[name="access_key"]').value);
                formData.append('subject', contactForm.querySelector('input[name="subject"]').value);
                formData.append('name', nameInput.value.trim());
                formData.append('email', emailInput.value.trim());
                formData.append('message', messageInput.value.trim());
 
                // Perform direct API POST to Web3Forms
                fetch('https://api.web3forms.com/submit', {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json'
                    },
                    body: formData
                })
                .then(async (response) => {
                    let jsonRes = await response.json();
                    if (response.status == 200) {
                        if (formSuccessAlert) {
                            formSuccessAlert.style.display = 'block';
                            formSuccessAlert.querySelector('h4').innerText = 'Message Sent Successfully!';
                            formSuccessAlert.querySelector('p').innerText = 'Thank you for reaching out to the Edulink team. We will get back to you shortly.';
                        }
                        contactForm.reset();
                    } else {
                        console.log(response);
                        alert(jsonRes.message || 'Something went wrong. Please try again.');
                    }
                })
                .catch(error => {
                    console.log(error);
                    alert('Network error. Please check your internet connection and try again.');
                })
                .finally(() => {
                    submitBtn.innerText = originalBtnText;
                    submitBtn.disabled = false;
                    setTimeout(() => {
                        if (formSuccessAlert) {
                            formSuccessAlert.style.display = 'none';
                        }
                    }, 5000);
                });
            }
        });
    }
 
    // --- AUTH: SIGN UP / LOG IN MODAL ---
    initAuth();
});
 
// =====================================================================
// AUTH: Sign Up / Log In modal
//
// Frontend-only demo: accounts are stored in localStorage under the key
// 'edulink_users' and the active session under 'edulink_session'.
// Swap createAccount(), logIn(), and getSession() for real API calls
// once a backend is available — the UI/flow stays the same.
// =====================================================================
function initAuth() {
    const overlay = document.getElementById('authOverlay');
    const modal = overlay ? overlay.querySelector('.auth-modal') : null;
    const closeBtn = document.getElementById('authClose');
    const tabSignup = document.getElementById('tabSignup');
    const tabLogin = document.getElementById('tabLogin');
    const panelSignup = document.getElementById('panel-signup');
    const panelLogin = document.getElementById('panel-login');
    const panelSuccess = document.getElementById('panel-success');
    const roleToggle = document.getElementById('signupRoleToggle');
    const signupForm = document.getElementById('signupForm');
    const loginForm = document.getElementById('loginForm');
    const signupAlert = document.getElementById('signupAlert');
    const loginAlert = document.getElementById('loginAlert');
    const navActions = document.getElementById('navActions');
 
    if (!overlay || !modal) return;
 
    let selectedRole = 'student';
 
    // ---- open / close ----
    document.querySelectorAll('[data-auth-open]').forEach(trigger => {
        trigger.addEventListener('click', () => {
            openAuth(trigger.getAttribute('data-auth-open'));
        });
    });
 
    closeBtn.addEventListener('click', closeAuth);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeAuth();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && overlay.classList.contains('active')) closeAuth();
    });
 
    function openAuth(tab) {
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
        switchTab(tab === 'login' ? 'login' : 'signup');
    }
 
    function closeAuth() {
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    }
 
    // ---- tabs ----
    tabSignup.addEventListener('click', () => switchTab('signup'));
    tabLogin.addEventListener('click', () => switchTab('login'));
 
    document.querySelectorAll('[data-switch]').forEach(link => {
        link.addEventListener('click', () => switchTab(link.getAttribute('data-switch')));
    });
 
    function switchTab(tab) {
        const isSignup = tab === 'signup';
        tabSignup.classList.toggle('active', isSignup);
        tabLogin.classList.toggle('active', !isSignup);
        panelSignup.classList.toggle('active', isSignup);
        panelLogin.classList.toggle('active', !isSignup);
        panelSuccess.classList.remove('active');
        hideAuthAlert(signupAlert);
        hideAuthAlert(loginAlert);
    }
 
    // ---- role toggle (student / tutor) ----
    if (roleToggle) {
        roleToggle.querySelectorAll('.role-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                roleToggle.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedRole = btn.getAttribute('data-role');
            });
        });
    }
 
    // ---- sign up ----
    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        hideAuthAlert(signupAlert);
 
        const name = document.getElementById('suName');
        const email = document.getElementById('suEmail');
        const school = document.getElementById('suSchool');
        const password = document.getElementById('suPassword');
        const confirm = document.getElementById('suPasswordConfirm');
 
        let valid = true;
        valid = validateAuthField(name, name.value.trim().length > 1) && valid;
        valid = validateAuthField(email, isValidAuthEmail(email.value.trim())) && valid;
        valid = validateAuthField(school, school.value.trim().length > 1) && valid;
        valid = validateAuthField(password, password.value.length >= 8) && valid;
        valid = validateAuthField(confirm, confirm.value === password.value && confirm.value.length > 0) && valid;
 
        if (!valid) return;
 
        const result = createAccount({
            name: name.value.trim(),
            email: email.value.trim().toLowerCase(),
            school: school.value.trim(),
            password: password.value,
            role: selectedRole,
        });
 
        if (!result.ok) {
            showAuthAlert(signupAlert, result.message);
            return;
        }
 
        showAuthSuccess(panelSignup, panelLogin, panelSuccess,
            'Welcome to Edulink!',
            `You're signed up as a ${selectedRole === 'teacher' ? 'tutor/teacher' : 'student'}, ${result.user.name.split(' ')[0]}.`);
        signupForm.reset();
        updateNavForSession(result.user, navActions);
        setTimeout(() => { window.location.href = 'dashboard.html'; }, 1200);
    });
 
    // ---- log in ----
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        hideAuthAlert(loginAlert);
 
        const email = document.getElementById('liEmail');
        const password = document.getElementById('liPassword');
 
        let valid = true;
        valid = validateAuthField(email, isValidAuthEmail(email.value.trim())) && valid;
        valid = validateAuthField(password, password.value.length > 0) && valid;
 
        if (!valid) return;
 
        const result = logIn(email.value.trim().toLowerCase(), password.value);
 
        if (!result.ok) {
            showAuthAlert(loginAlert, result.message);
            return;
        }
 
        showAuthSuccess(panelSignup, panelLogin, panelSuccess,
            'Welcome back!',
            `Good to see you again, ${result.user.name.split(' ')[0]}.`);
        loginForm.reset();
        updateNavForSession(result.user, navActions);
        setTimeout(() => { window.location.href = 'dashboard.html'; }, 1200);
    });
 
    // ---- restore existing session on page load ----
    const existingSession = getSession();
    if (existingSession) {
        updateNavForSession(existingSession, navActions);
    }
 
    // ---- auto-open modal if redirected here needing to log in ----
    const requestedAuth = new URLSearchParams(window.location.search).get('auth');
    if (requestedAuth === 'login' || requestedAuth === 'signup') {
        openAuth(requestedAuth);
    }
}
 
function showAuthSuccess(panelSignup, panelLogin, panelSuccess, title, text) {
    panelSignup.classList.remove('active');
    panelLogin.classList.remove('active');
    panelSuccess.classList.add('active');
    document.getElementById('authSuccessTitle').textContent = title;
    document.getElementById('authSuccessText').textContent = text;
}
 
function showAuthAlert(el, message) {
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
}
 
function hideAuthAlert(el) {
    if (!el) return;
    el.textContent = '';
    el.classList.remove('show');
}
 
function validateAuthField(input, isValid) {
    const group = input.closest('.form-group');
    if (!group) return isValid;
    group.classList.toggle('invalid', !isValid);
    return isValid;
}
 
function isValidAuthEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
 
// =====================================================================
// EDUPOINTS DATA LAYER
// Frontend-only demo: everything below lives in localStorage. Swap for
// real API calls once a backend exists — the shape of each function's
// return value is designed to map directly onto REST responses / DB rows.
//
// Storage keys:
//   edulink_users              — user records (now includes points/badges)
//   edulink_session            — active session
//   edulink_catalog            — shared document catalog
//   edulink_points_<email>     — per-user points balance + history
//   edulink_redemptions_<email>— per-user redemption history
//   edulink_rewards            — reward catalog
// =====================================================================
 
// A single dedicated admin account — not a regular signup. Change this
// password before deploying for real; in production this belongs in a
// secure backend, never in client-side code.
const ADMIN_ACCOUNT = {
    email: 'admin@edulink.tn',
    password: 'EduAdmin#2026',
    name: 'Edulink Admin',
};
 
const POINTS = {
    UPLOAD_APPROVED: 20,
    UNIQUE_DOWNLOAD: 2,
    POSITIVE_RATING: 5,
    FEATURED_BONUS: 30,
    VERIFIED_BONUS: 15,
    STREAK_MILESTONE: 25,   // awarded every 7-day streak milestone
    ACHIEVEMENT_BONUS: 10,
    SPAM_PENALTY: -20,
};
 
const LEVELS = [
    { id: 'bronze', name: 'Bronze', min: 0, icon: '🥉' },
    { id: 'silver', name: 'Silver', min: 100, icon: '🥈' },
    { id: 'gold', name: 'Gold', min: 300, icon: '🥇' },
    { id: 'platinum', name: 'Platinum', min: 700, icon: '💎' },
];
 
const ACHIEVEMENTS = [
    { id: 'first-upload', label: 'First Upload', icon: '🌱', desc: 'Publish your first approved resource.',
      check: (stats) => stats.approvedUploads >= 1 },
    { id: 'five-uploads', label: 'Prolific Contributor', icon: '📚', desc: 'Publish 5 approved resources.',
      check: (stats) => stats.approvedUploads >= 5 },
    { id: 'ten-downloads', label: 'Community Favorite', icon: '⭐', desc: 'Reach 10 unique downloads across your resources.',
      check: (stats) => stats.uniqueDownloadsReceived >= 10 },
    { id: 'top-rated', label: 'Top Rated', icon: '🌟', desc: 'Earn a 4.5+ average rating with at least 3 ratings on one resource.',
      check: (stats) => stats.hasTopRatedDoc },
    { id: 'streak-7', label: 'Week Streak', icon: '🔥', desc: 'Upload on 7 consecutive days.',
      check: (stats) => stats.longestStreak >= 7 },
    { id: 'first-redemption', label: 'First Redemption', icon: '🎁', desc: 'Redeem your first reward.',
      check: (stats) => stats.redemptions >= 1 },
    { id: 'community-champion', label: 'Community Champion', icon: '🏆', desc: 'Earn 500 lifetime EduPoints.',
      check: (stats) => stats.totalPointsEarned >= 500 },
];
 
function isAdmin(email) {
    return (email || '').toLowerCase() === ADMIN_ACCOUNT.email;
}
 
function getLevel(totalPointsEarned) {
    let current = LEVELS[0];
    for (const lvl of LEVELS) {
        if (totalPointsEarned >= lvl.min) current = lvl;
    }
    const nextIndex = LEVELS.indexOf(current) + 1;
    const next = LEVELS[nextIndex] || null;
    const progress = next
        ? Math.round(((totalPointsEarned - current.min) / (next.min - current.min)) * 100)
        : 100;
    return { ...current, next, progress: Math.min(100, Math.max(0, progress)) };
}
 
// ---------------------------------------------------------------------
// Users — extended with points, badges, achievements, streak
// (createAccount / logIn / getSession / clearSession already defined above)
// ---------------------------------------------------------------------
function getUserByEmail(email) {
    return getUsers().find(u => u.email === email) || null;
}
 
function updateUserRecord(email, updates) {
    const users = getUsers();
    const idx = users.findIndex(u => u.email === email);
    if (idx === -1) return null;
    users[idx] = { ...users[idx], ...updates };
    saveUsers(users);
    return users[idx];
}
 
 
// ---------------------------------------------------------------------
// Local "backend" — accounts & session
// Swap for real API calls once a backend is available.
// ---------------------------------------------------------------------
function getUsers() {
    try {
        return JSON.parse(localStorage.getItem('edulink_users')) || [];
    } catch {
        return [];
    }
}
 
function saveUsers(users) {
    localStorage.setItem('edulink_users', JSON.stringify(users));
}
 
function createAccount({ name, email, school, password, role }) {
    if (email === ADMIN_ACCOUNT.email || findInstitutionByEmail(email) || findRecruiterByEmail(email)) {
        return { ok: false, message: 'This email is reserved.' };
    }
    const users = getUsers();
    if (users.some(u => u.email === email)) {
        return { ok: false, message: 'An account with this email already exists.' };
    }
    const user = {
        name, email, school, password, role,
        joined: new Date().toISOString(),
        totalPointsEarned: 0,
        pointsBalance: 0,
        badges: [],
        achievements: [],
        streak: { current: 0, longest: 0, lastUploadDate: null },
    };
    users.push(user);
    saveUsers(users);
    setSession(user);
    return { ok: true, user };
}
 
function logIn(email, password) {
    if (email === ADMIN_ACCOUNT.email) {
        if (password !== ADMIN_ACCOUNT.password) {
            return { ok: false, message: 'Incorrect email or password.' };
        }
        const adminUser = { name: ADMIN_ACCOUNT.name, email: ADMIN_ACCOUNT.email, role: 'admin', school: '' };
        setSession(adminUser);
        return { ok: true, user: adminUser };
    }
 
    const institution = findInstitutionByEmail(email);
    if (institution) {
        if (password !== institution.password) {
            return { ok: false, message: 'Incorrect email or password.' };
        }
        const instUser = { name: institution.name, email: institution.email, role: 'institution', institutionId: institution.id, school: '' };
        setSession(instUser);
        return { ok: true, user: instUser };
    }
 
    const recruiter = findRecruiterByEmail(email);
    if (recruiter) {
        if (password !== recruiter.password) {
            return { ok: false, message: 'Incorrect email or password.' };
        }
        const recUser = { name: recruiter.company, email: recruiter.email, role: 'recruiter', recruiterId: recruiter.id, school: '' };
        setSession(recUser);
        return { ok: true, user: recUser };
    }
 
    const users = getUsers();
    const user = users.find(u => u.email === email);
    if (!user || user.password !== password) {
        return { ok: false, message: 'Incorrect email or password.' };
    }
    setSession(user);
    return { ok: true, user };
}
 
function setSession(user) {
    localStorage.setItem('edulink_session', JSON.stringify({
        name: user.name, email: user.email, role: user.role, school: user.school,
        institutionId: user.institutionId || null, recruiterId: user.recruiterId || null,
    }));
}
 
function getSession() {
    try {
        return JSON.parse(localStorage.getItem('edulink_session'));
    } catch {
        return null;
    }
}
 
function clearSession() {
    localStorage.removeItem('edulink_session');
}
 
// ---------------------------------------------------------------------
// Swap the nav "Log In / Get Started" buttons for a signed-in user chip
// ---------------------------------------------------------------------
function updateNavForSession(user, navActions) {
    if (!navActions) return;
 
    let chip = document.getElementById('userChip');
    const authButtons = navActions.querySelectorAll('[data-auth-open]');
    authButtons.forEach(btn => { btn.style.display = 'none'; });
 
    const record = getUserByEmail(user.email) || user;
    const badge = isAdmin(user.email) ? '🛡️' : getLevel(record.totalPointsEarned || 0).icon;
 
    if (!chip) {
        chip = document.createElement('div');
        chip.id = 'userChip';
        chip.className = 'user-chip show';
        chip.innerHTML = `
            <a href="dashboard.html" class="user-chip-link">
                <span class="user-chip-avatar">${user.name.charAt(0).toUpperCase()}</span>
                <span class="user-chip-name">${user.name.split(' ')[0]} <span class="user-chip-level">${badge}</span></span>
            </a>
            <button type="button" class="user-chip-logout">Log out</button>
        `;
        navActions.appendChild(chip);
 
        chip.querySelector('.user-chip-logout').addEventListener('click', () => {
            clearSession();
            chip.classList.remove('show');
            chip.remove();
            authButtons.forEach(btn => { btn.style.display = ''; });
            if (window.location.pathname.endsWith('dashboard.html')) {
                window.location.href = 'index.html';
            }
        });
    } else {
        chip.querySelector('.user-chip-avatar').textContent = user.name.charAt(0).toUpperCase();
        chip.querySelector('.user-chip-name').innerHTML = `${user.name.split(' ')[0]} <span class="user-chip-level">${badge}</span>`;
        chip.classList.add('show');
    }
}
 
// =====================================================================
// CATALOG — documents, moderation, duplicates, downloads, ratings
// =====================================================================
function getCatalog() {
    try {
        const data = JSON.parse(localStorage.getItem('edulink_catalog'));
        if (data && data.length) return data;
    } catch {}
    return seedCatalog();
}
 
function saveCatalog(catalog) {
    localStorage.setItem('edulink_catalog', JSON.stringify(catalog));
}
 
function seedCatalog() {
    const base = {
        status: 'approved', downloads: [], ratings: [], featured: false, verified: true, duplicate: false,
    };
    const seed = [
        { ...base, id: 'seed-1', title: 'Physique Quantique - Tome 1', subject: 'Physique', type: 'PDF',
          authorEmail: 'demo@edulink.tn', authorName: 'Elaa Azouzi', school: 'Université de Tunis',
          uploadedAt: new Date().toISOString(), fileName: 'physique-quantique-tome1.pdf', featured: true },
        { ...base, id: 'seed-2', title: 'Algorithmique Avancée', subject: 'Informatique', type: 'Fiche de révision',
          authorEmail: 'demo@edulink.tn', authorName: 'Elaa Azouzi', school: 'INSAT',
          uploadedAt: new Date().toISOString(), fileName: 'algo-avancee.pdf' },
        { ...base, id: 'seed-3', title: 'Résumé Thermodynamique', subject: 'Physique', type: 'Résumé',
          authorEmail: 'demo2@edulink.tn', authorName: 'Nouha Boukhris', school: 'IPEIT',
          uploadedAt: new Date().toISOString(), fileName: 'thermo-resume.pdf' },
        { ...base, id: 'seed-4', title: 'Correction Algèbre 2025', subject: 'Mathématiques', type: 'Correction',
          authorEmail: 'demo3@edulink.tn', authorName: 'Mariem Chammem', school: 'IPEIT',
          uploadedAt: new Date().toISOString(), fileName: 'correction-algebre-2025.pdf', verified: true },
    ];
    saveCatalog(seed);
    return seed;
}
 
function isDuplicateUpload(authorEmail, title, subject) {
    const t = title.trim().toLowerCase();
    const s = subject.trim().toLowerCase();
    return getCatalog().some(d =>
        d.authorEmail === authorEmail &&
        d.title.trim().toLowerCase() === t &&
        d.subject.trim().toLowerCase() === s
    );
}
 
// Submit a new document — starts as 'pending' until a moderator approves it.
// No points are awarded at this stage (points are only earned on approval).
function submitDocument(doc) {
    const duplicate = isDuplicateUpload(doc.authorEmail, doc.title, doc.subject);
    const catalog = getCatalog();
    const record = {
        id: 'doc-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        status: duplicate ? 'rejected' : 'pending',
        downloads: [],
        ratings: [],
        featured: false,
        verified: false,
        duplicate,
        ...doc,
    };
    catalog.unshift(record);
    saveCatalog(catalog);
    return record;
}
 
function removeFromCatalog(id) {
    const catalog = getCatalog().filter(d => d.id !== id);
    saveCatalog(catalog);
    return catalog;
}
 
function getDocument(id) {
    return getCatalog().find(d => d.id === id) || null;
}
 
function updateDocument(id, updates) {
    const catalog = getCatalog();
    const idx = catalog.findIndex(d => d.id === id);
    if (idx === -1) return null;
    catalog[idx] = { ...catalog[idx], ...updates };
    saveCatalog(catalog);
    return catalog[idx];
}
 
// ---- Admin review & catalog control ----
// (Only the dedicated admin account — see isAdmin() — should ever call these;
// dashboard.js hides the controls from everyone else.)
function getPendingDocuments() {
    return getCatalog().filter(d => d.status === 'pending');
}
 
// pointsAwarded lets the admin set how many EduPoints this specific upload
// earns based on their review of its quality (defaults to the standard rate).
function approveDocument(id, pointsAwarded) {
    const amount = Number.isFinite(pointsAwarded) ? pointsAwarded : POINTS.UPLOAD_APPROVED;
    const doc = updateDocument(id, { status: 'approved', pointsAwarded: amount });
    if (!doc) return null;
    addPoints(doc.authorEmail, {
        label: `Upload approved: "${doc.title}" (reviewed: ${amount} pts)`,
        amount,
        type: 'upload',
        lifetime: true,
    });
    addNotification(doc.authorEmail, {
        message: `"${doc.title}" was approved — you earned ${amount} pts!`,
        type: 'upload',
    });
    recordUploadForStreak(doc.authorEmail);
    refreshUserProgress(doc.authorEmail);
    return doc;
}
 
function rejectDocument(id, reason) {
    return updateDocument(id, { status: 'rejected', rejectionReason: reason || 'Did not meet quality guidelines.' });
}
 
// Remove fraudulent/spam content that was already approved, and claw back
// the points it earned its author (skipped for admin-added catalog items).
function moderatorRemoveDocument(id) {
    const doc = getDocument(id);
    if (!doc) return null;
    if (doc.status === 'approved' && !isAdmin(doc.authorEmail)) {
        const penalty = Number.isFinite(doc.pointsAwarded) ? -doc.pointsAwarded : POINTS.SPAM_PENALTY;
        addPoints(doc.authorEmail, {
            label: `Spam penalty: "${doc.title}" removed by admin`,
            amount: penalty,
            type: 'penalty',
            lifetime: true,
        });
    }
    removeFromCatalog(id);
    refreshUserProgress(doc.authorEmail);
    return doc;
}
 
// Admin adds a resource directly to the live catalog — bypasses the pending
// queue entirely and earns no EduPoints (it's platform-published content).
function adminAddDocument(doc) {
    const catalog = getCatalog();
    const record = {
        id: 'doc-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        status: 'approved',
        downloads: [],
        ratings: [],
        featured: false,
        verified: true,
        duplicate: false,
        authorEmail: ADMIN_ACCOUNT.email,
        authorName: 'Edulink Team',
        school: '',
        uploadedAt: new Date().toISOString(),
        ...doc,
    };
    catalog.unshift(record);
    saveCatalog(catalog);
    return record;
}
 
// Admin can remove any catalog item outright — no penalty if it's their own
// admin-added item; falls back to the same clawback logic for user uploads.
function adminRemoveAnyDocument(id) {
    return moderatorRemoveDocument(id);
}
 
function toggleFeatured(id) {
    const doc = getDocument(id);
    if (!doc) return null;
    const willFeature = !doc.featured;
    const updated = updateDocument(id, { featured: willFeature });
    if (willFeature) {
        addPoints(doc.authorEmail, {
            label: `Resource featured: "${doc.title}"`,
            amount: POINTS.FEATURED_BONUS,
            type: 'featured',
            lifetime: true,
        });
        refreshUserProgress(doc.authorEmail);
    }
    return updated;
}
 
function toggleVerified(id) {
    const doc = getDocument(id);
    if (!doc) return null;
    const willVerify = !doc.verified;
    const updated = updateDocument(id, { verified: willVerify });
    if (willVerify) {
        addPoints(doc.authorEmail, {
            label: `Resource verified: "${doc.title}"`,
            amount: POINTS.VERIFIED_BONUS,
            type: 'verified',
            lifetime: true,
        });
        refreshUserProgress(doc.authorEmail);
    }
    return updated;
}
 
// ---- Downloads (unique-only, uploader's own downloads don't count) ----
function recordDownload(docId, downloaderEmail) {
    const doc = getDocument(docId);
    if (!doc) return { counted: false, doc: null };
    if (doc.authorEmail === downloaderEmail) return { counted: false, doc };
    if (doc.downloads.includes(downloaderEmail)) return { counted: false, doc };
 
    doc.downloads.push(downloaderEmail);
    updateDocument(docId, { downloads: doc.downloads });
 
    addPoints(doc.authorEmail, {
        label: `Unique download: "${doc.title}"`,
        amount: POINTS.UNIQUE_DOWNLOAD,
        type: 'download',
        lifetime: true,
    });
    refreshUserProgress(doc.authorEmail);
 
    return { counted: true, doc };
}
 
// ---- Ratings (one rating per user per doc; can't rate your own) ----
function rateDocument(docId, raterEmail, stars) {
    const doc = getDocument(docId);
    if (!doc) return { ok: false, message: 'Resource not found.' };
    if (doc.authorEmail === raterEmail) return { ok: false, message: "You can't rate your own resource." };
    if (doc.ratings.some(r => r.email === raterEmail)) return { ok: false, message: 'You already rated this resource.' };
 
    const ratings = [...doc.ratings, { email: raterEmail, stars, date: new Date().toISOString() }];
    updateDocument(docId, { ratings });
 
    if (stars >= 4) {
        addPoints(doc.authorEmail, {
            label: `Positive rating on "${doc.title}"`,
            amount: POINTS.POSITIVE_RATING,
            type: 'rating',
            lifetime: true,
        });
        refreshUserProgress(doc.authorEmail);
    }
 
    return { ok: true, doc: getDocument(docId) };
}
 
function averageRating(doc) {
    if (!doc.ratings || !doc.ratings.length) return null;
    const sum = doc.ratings.reduce((s, r) => s + r.stars, 0);
    return sum / doc.ratings.length;
}
 
// =====================================================================
// POINTS LEDGER (per user)
// ---------------------------------------------------------------------
// "lifetime: true" transactions add to totalPointsEarned (drives level
// and leaderboard, never decreases except moderation penalties).
// Redemptions only touch the spendable balance.
// =====================================================================
function getPoints(email) {
    try {
        const data = JSON.parse(localStorage.getItem(`edulink_points_${email}`));
        if (data) return data;
    } catch {}
    return { balance: 0, history: [] };
}
 
function savePoints(email, data) {
    localStorage.setItem(`edulink_points_${email}`, JSON.stringify(data));
}
 
function addPoints(email, { label, amount, type, lifetime }) {
    const points = getPoints(email);
    points.balance = Math.max(0, points.balance + amount);
    points.history.unshift({
        id: 'pt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        label, amount, type,
        date: new Date().toISOString(),
    });
    savePoints(email, points);
 
    if (lifetime) {
        const user = getUserByEmail(email);
        if (user) {
            const newTotal = Math.max(0, (user.totalPointsEarned || 0) + amount);
            updateUserRecord(email, { totalPointsEarned: newTotal, pointsBalance: points.balance });
        }
    } else {
        updateUserRecord(email, { pointsBalance: points.balance });
    }
 
    return points;
}
 
// ---- Streaks ----
function dayString(date) {
    return date.toISOString().slice(0, 10);
}
 
function recordUploadForStreak(email) {
    const user = getUserByEmail(email);
    if (!user) return;
    const today = dayString(new Date());
    const streak = user.streak || { current: 0, longest: 0, lastUploadDate: null };
 
    if (streak.lastUploadDate === today) {
        // already logged today, no change
        return;
    }
 
    const yesterday = dayString(new Date(Date.now() - 86400000));
    if (streak.lastUploadDate === yesterday) {
        streak.current += 1;
    } else {
        streak.current = 1;
    }
    streak.longest = Math.max(streak.longest, streak.current);
    streak.lastUploadDate = today;
 
    updateUserRecord(email, { streak });
 
    if (streak.current > 0 && streak.current % 7 === 0) {
        addPoints(email, {
            label: `${streak.current}-day upload streak bonus`,
            amount: POINTS.STREAK_MILESTONE,
            type: 'streak',
            lifetime: true,
        });
        addNotification(email, {
            message: `🔥 ${streak.current}-day upload streak! +${POINTS.STREAK_MILESTONE} pts bonus.`,
            type: 'streak',
        });
    }
}
 
// ---- Achievements & level refresh ----
function computeUserStats(email) {
    const user = getUserByEmail(email);
    const catalog = getCatalog();
    const myDocs = catalog.filter(d => d.authorEmail === email && d.status === 'approved');
    const uniqueDownloadsReceived = myDocs.reduce((sum, d) => sum + d.downloads.length, 0);
    const hasTopRatedDoc = myDocs.some(d => d.ratings.length >= 3 && averageRating(d) >= 4.5);
    const redemptions = getRedemptions(email).length;
 
    return {
        approvedUploads: myDocs.length,
        uniqueDownloadsReceived,
        hasTopRatedDoc,
        redemptions,
        longestStreak: (user && user.streak && user.streak.longest) || 0,
        totalPointsEarned: (user && user.totalPointsEarned) || 0,
    };
}
 
function refreshUserProgress(email) {
    const user = getUserByEmail(email);
    if (!user) return;
 
    const stats = computeUserStats(email);
    const level = getLevel(stats.totalPointsEarned);
    const existingAchievements = user.achievements || [];
    const newlyUnlocked = [];
 
    ACHIEVEMENTS.forEach(a => {
        const already = existingAchievements.some(e => e.id === a.id);
        if (!already && a.check(stats)) {
            newlyUnlocked.push({ id: a.id, unlockedAt: new Date().toISOString() });
        }
    });
 
    if (newlyUnlocked.length) {
        updateUserRecord(email, { achievements: [...existingAchievements, ...newlyUnlocked] });
        newlyUnlocked.forEach(a => {
            const def = ACHIEVEMENTS.find(d => d.id === a.id);
            addPoints(email, {
                label: `Achievement unlocked: ${def ? def.label : a.id}`,
                amount: POINTS.ACHIEVEMENT_BONUS,
                type: 'achievement',
                lifetime: true,
            });
            addNotification(email, {
                message: `Achievement unlocked: ${def ? def.icon + ' ' + def.label : a.id}!`,
                type: 'achievement',
            });
        });
    }
 
    updateUserRecord(email, { badges: [level.id] });
    return { level, newlyUnlocked };
}
 
// =====================================================================
// REWARD CATALOG & REDEMPTIONS
// =====================================================================
function getRewards() {
    try {
        const data = JSON.parse(localStorage.getItem('edulink_rewards'));
        if (data && data.length) return data;
    } catch {}
    return seedRewards();
}
 
function saveRewards(rewards) {
    localStorage.setItem('edulink_rewards', JSON.stringify(rewards));
}
 
function seedRewards() {
    const rewards = [
        { id: 'r-books', name: 'Book Voucher', icon: '📚', cost: 150, category: 'Books', description: 'Redeemable at partner bookstores across Tunisia.' },
        { id: 'r-supplies', name: 'School Supplies Kit', icon: '✏️', cost: 80, category: 'Supplies', description: 'Notebooks, pens, and essentials.' },
        { id: 'r-usb', name: 'USB Flash Drive (32GB)', icon: '💾', cost: 120, category: 'Tech', description: 'Store and share your study materials.' },
        { id: 'r-calc', name: 'Scientific Calculator', icon: '🧮', cost: 250, category: 'Tech', description: 'Perfect for maths, physics, and engineering courses.' },
        { id: 'r-giftcard', name: '20 DT Gift Card', icon: '🎁', cost: 300, category: 'Gift Cards', description: 'Usable at partner retailers.' },
        { id: 'r-discount', name: 'Partner Bookstore Discount (15%)', icon: '🏷️', cost: 60, category: 'Discounts', description: 'One-time discount code.' },
        { id: 'r-printing', name: '50-Page Printing Voucher', icon: '🖨️', cost: 40, category: 'Vouchers', description: 'Redeemable at campus print shops.' },
        { id: 'r-merch', name: 'Edulink T-Shirt', icon: '👕', cost: 180, category: 'Merchandise', description: 'Show your contributor pride.' },
        { id: 'r-course', name: 'Online Course Access (1 month)', icon: '🎓', cost: 350, category: 'Courses', description: 'Access a partner e-learning platform for a month.' },
    ];
    saveRewards(rewards);
    return rewards;
}
 
// ---- Admin-only reward catalog management ----
function addReward({ name, icon, cost, category, description, sponsorId }) {
    const rewards = getRewards();
    const reward = {
        id: 'r-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        name, icon: icon || '🎁', cost, category: category || 'Other', description: description || '',
        sponsorId: sponsorId || null,
    };
    rewards.push(reward);
    saveRewards(rewards);
    return reward;
}
 
function updateReward(id, updates) {
    const rewards = getRewards();
    const idx = rewards.findIndex(r => r.id === id);
    if (idx === -1) return null;
    rewards[idx] = { ...rewards[idx], ...updates };
    saveRewards(rewards);
    return rewards[idx];
}
 
function removeReward(id) {
    const rewards = getRewards().filter(r => r.id !== id);
    saveRewards(rewards);
    return rewards;
}
 
function getRedemptions(email) {
    try {
        return JSON.parse(localStorage.getItem(`edulink_redemptions_${email}`)) || [];
    } catch {
        return [];
    }
}
 
function saveRedemptions(email, redemptions) {
    localStorage.setItem(`edulink_redemptions_${email}`, JSON.stringify(redemptions));
}
 
// EduPoints can only be spent on rewards — never converted back to money.
function redeemReward(email, rewardId) {
    const reward = getRewards().find(r => r.id === rewardId);
    if (!reward) return { ok: false, message: 'Reward not found.' };
 
    const points = getPoints(email);
    if (points.balance < reward.cost) {
        return { ok: false, message: `You need ${reward.cost} pts but only have ${points.balance} pts.` };
    }
 
    addPoints(email, {
        label: `Redeemed: ${reward.name}`,
        amount: -reward.cost,
        type: 'redemption',
        lifetime: false,
    });
 
    const redemptions = getRedemptions(email);
    redemptions.unshift({
        id: 're-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        rewardId: reward.id,
        rewardName: reward.name,
        icon: reward.icon,
        cost: reward.cost,
        date: new Date().toISOString(),
        status: 'requested',
    });
    saveRedemptions(email, redemptions);
    refreshUserProgress(email);
    addNotification(email, {
        message: `Redeemed ${reward.icon} "${reward.name}" for ${reward.cost} pts.`,
        type: 'redemption',
    });
 
    return { ok: true, reward };
}
 
// =====================================================================
// LEADERBOARD
// =====================================================================
function getLeaderboard(limit) {
    const users = getUsers()
        .map(u => ({
            name: u.name,
            email: u.email,
            school: u.school,
            role: u.role,
            totalPointsEarned: u.totalPointsEarned || 0,
            level: getLevel(u.totalPointsEarned || 0),
        }))
        .sort((a, b) => b.totalPointsEarned - a.totalPointsEarned);
 
    return limit ? users.slice(0, limit) : users;
}
 
// =====================================================================
// LIBRARY — resources a user has downloaded (their own or others')
// Independent of point-earning; just used to populate "My Library".
// =====================================================================
function getLibrary(email) {
    try {
        return JSON.parse(localStorage.getItem(`edulink_library_${email}`)) || [];
    } catch {
        return [];
    }
}
 
function addToLibrary(email, docId) {
    const lib = getLibrary(email);
    if (!lib.includes(docId)) {
        lib.push(docId);
        localStorage.setItem(`edulink_library_${email}`, JSON.stringify(lib));
    }
    return lib;
}
 
// =====================================================================
// PREMIUM SUBSCRIPTION (platform revenue — simulated, no real charges)
// =====================================================================
const PREMIUM_PLANS = [
    { id: 'monthly', name: 'Premium Monthly', price: 12, period: 'month' },
    { id: 'yearly', name: 'Premium Yearly', price: 100, period: 'year', badge: 'Save 30%' },
];
 
const FREE_DAILY_DOWNLOAD_LIMIT = 8;
 
function getPremiumBenefits() {
    return [
        { icon: '⬇️', label: 'Unlimited downloads', free: `${FREE_DAILY_DOWNLOAD_LIMIT}/day`, premium: 'Unlimited' },
        { icon: '🤖', label: 'AI document summaries', free: false, premium: true },
        { icon: '📝', label: 'AI-generated quizzes', free: false, premium: true },
        { icon: '🔍', label: 'Advanced search filters', free: false, premium: true },
        { icon: '🚫', label: 'Ad-free experience', free: false, premium: true },
        { icon: '☁️', label: 'Extra upload size (5 MB vs 2 MB)', free: false, premium: true },
        { icon: '🚀', label: 'Early access to new features', free: false, premium: true },
    ];
}
 
function isUserPremium(email) {
    const user = getUserByEmail(email);
    if (!user || !user.premium) return false;
    if (!user.premium.active) return false;
    if (user.premium.expiresAt && new Date(user.premium.expiresAt) < new Date()) return false;
    return true;
}
 
// Simulated checkout — no real payment gateway, no real charge.
function subscribeToPremium(email, planId) {
    const plan = PREMIUM_PLANS.find(p => p.id === planId);
    if (!plan) return { ok: false, message: 'Invalid plan.' };
 
    const expires = new Date();
    if (plan.period === 'month') expires.setMonth(expires.getMonth() + 1);
    else expires.setFullYear(expires.getFullYear() + 1);
 
    updateUserRecord(email, {
        premium: {
            active: true,
            planId: plan.id,
            planName: plan.name,
            price: plan.price,
            subscribedAt: new Date().toISOString(),
            expiresAt: expires.toISOString(),
        },
    });
 
    return { ok: true, plan, expiresAt: expires.toISOString() };
}
 
function cancelPremium(email) {
    const user = getUserByEmail(email);
    if (!user || !user.premium) return null;
    return updateUserRecord(email, { premium: { ...user.premium, active: false } });
}
 
// ---- Free-tier daily download limit (bypassed by premium & admin) ----
function getDailyDownloadRecord(email) {
    try {
        return JSON.parse(localStorage.getItem(`edulink_daily_dl_${email}`)) || { date: null, count: 0 };
    } catch {
        return { date: null, count: 0 };
    }
}
 
function canDownloadToday(email) {
    if (isAdmin(email) || isUserPremium(email)) return true;
    const rec = getDailyDownloadRecord(email);
    const today = dayString(new Date());
    if (rec.date !== today) return true;
    return rec.count < FREE_DAILY_DOWNLOAD_LIMIT;
}
 
function registerDailyDownload(email) {
    if (isAdmin(email) || isUserPremium(email)) return;
    const rec = getDailyDownloadRecord(email);
    const today = dayString(new Date());
    const updated = rec.date === today ? { date: today, count: rec.count + 1 } : { date: today, count: 1 };
    localStorage.setItem(`edulink_daily_dl_${email}`, JSON.stringify(updated));
}
 
function remainingDownloadsToday(email) {
    if (isAdmin(email) || isUserPremium(email)) return Infinity;
    const rec = getDailyDownloadRecord(email);
    const today = dayString(new Date());
    const used = rec.date === today ? rec.count : 0;
    return Math.max(0, FREE_DAILY_DOWNLOAD_LIMIT - used);
}
 
// ---- Simulated "AI" features (canned/template output, not a real model call) ----
function generateSimulatedSummary(doc) {
    return `This "${doc.type}" on ${doc.subject} covers the core concepts behind "${doc.title}". ` +
        `Key sections typically include definitions, worked examples, and practice problems relevant to ${doc.subject}. ` +
        `(Simulated preview — connect a real summarization API for production use.)`;
}
 
function generateSimulatedQuiz(doc) {
    return [
        { q: `What is the main subject of "${doc.title}"?`, a: doc.subject },
        { q: `What type of resource is this?`, a: doc.type },
        { q: `Who is the original contributor?`, a: doc.authorName },
    ];
}
 
// =====================================================================
// SPONSORS (admin-managed partner directory used by rewards & ads)
// =====================================================================
function getSponsors() {
    try {
        const data = JSON.parse(localStorage.getItem('edulink_sponsors'));
        if (data && data.length) return data;
    } catch {}
    return seedSponsors();
}
 
function saveSponsors(sponsors) {
    localStorage.setItem('edulink_sponsors', JSON.stringify(sponsors));
}
 
function seedSponsors() {
    const sponsors = [
        { id: 'sp-librairie', name: 'Librairie Al Kitab', category: 'Bookstore', icon: '📚' },
        { id: 'sp-print', name: 'PrintExpress Tunis', category: 'Printing Center', icon: '🖨️' },
        { id: 'sp-cafe', name: 'Café Etudiant', category: 'Coffee Shop', icon: '☕' },
    ];
    saveSponsors(sponsors);
    return sponsors;
}
 
function addSponsor({ name, category, icon }) {
    const sponsors = getSponsors();
    const sponsor = { id: 'sp-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), name, category, icon: icon || '🏢' };
    sponsors.push(sponsor);
    saveSponsors(sponsors);
    return sponsor;
}
 
function removeSponsor(id) {
    saveSponsors(getSponsors().filter(s => s.id !== id));
    // Unlink this sponsor from any rewards or ads that referenced it
    const rewards = getRewards().map(r => r.sponsorId === id ? { ...r, sponsorId: null } : r);
    saveRewards(rewards);
    const ads = getAds().map(a => a.sponsorId === id ? { ...a, sponsorId: null } : a);
    saveAds(ads);
}
 
function getSponsorById(id) {
    return getSponsors().find(s => s.id === id) || null;
}
 
const SPONSOR_CATEGORIES = ['Bookstore', 'Printing Center', 'Coffee Shop', 'Computer Store', 'Educational Platform', 'Stationery Shop', 'Other'];
 
// =====================================================================
// EDUCATIONAL ADVERTISING (admin-managed, education-only categories)
// Hidden entirely for premium users (ad-free perk).
// =====================================================================
const AD_CATEGORIES = ['Training Center', 'Scholarship', 'Internship Offer', 'Educational Event', 'Bookstore', 'Language School'];
 
function getAds() {
    try {
        return JSON.parse(localStorage.getItem('edulink_ads')) || [];
    } catch {
        return [];
    }
}
 
function saveAds(ads) {
    localStorage.setItem('edulink_ads', JSON.stringify(ads));
}
 
function addAd({ title, category, description, link, icon }) {
    const ads = getAds();
    const ad = {
        id: 'ad-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        title, category, description: description || '', link: link || '#',
        icon: icon || '📢', active: true, createdAt: new Date().toISOString(),
    };
    ads.push(ad);
    saveAds(ads);
    return ad;
}
 
function toggleAdActive(id) {
    const ads = getAds();
    const idx = ads.findIndex(a => a.id === id);
    if (idx === -1) return null;
    ads[idx].active = !ads[idx].active;
    saveAds(ads);
    return ads[idx];
}
 
function removeAd(id) {
    saveAds(getAds().filter(a => a.id !== id));
}
 
function getActiveAds() {
    return getAds().filter(a => a.active);
}
 
// =====================================================================
// FEATURED CONTENT & ANNOUNCEMENTS (admin/institution-managed)
// Shown at the top of the Catalog for every user, premium or not.
// =====================================================================
function getAnnouncements() {
    try {
        return JSON.parse(localStorage.getItem('edulink_announcements')) || [];
    } catch {
        return [];
    }
}
 
function saveAnnouncements(items) {
    localStorage.setItem('edulink_announcements', JSON.stringify(items));
}
 
function addAnnouncement({ title, message, type, link, icon, sponsorId }) {
    const items = getAnnouncements();
    const item = {
        id: 'an-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        title, message: message || '', type: type || 'announcement',
        link: link || '', icon: icon || '📣', sponsorId: sponsorId || null,
        active: true, createdAt: new Date().toISOString(),
    };
    items.push(item);
    saveAnnouncements(items);
    return item;
}
 
function toggleAnnouncementActive(id) {
    const items = getAnnouncements();
    const idx = items.findIndex(a => a.id === id);
    if (idx === -1) return null;
    items[idx].active = !items[idx].active;
    saveAnnouncements(items);
    return items[idx];
}
 
function removeAnnouncement(id) {
    saveAnnouncements(getAnnouncements().filter(a => a.id !== id));
}
 
function getActiveAnnouncements() {
    return getAnnouncements().filter(a => a.active);
}
 
// =====================================================================
// MARKETPLACE — official Edulink store, redeem with points, cash, or both
// =====================================================================
function getMarketplaceProducts() {
    try {
        const data = JSON.parse(localStorage.getItem('edulink_marketplace'));
        if (data && data.length) return data;
    } catch {}
    return seedMarketplace();
}
 
function saveMarketplaceProducts(products) {
    localStorage.setItem('edulink_marketplace', JSON.stringify(products));
}
 
function seedMarketplace() {
    const products = [
        { id: 'mp-hoodie', name: 'Edulink Hoodie', icon: '🧥', category: 'Merchandise', pointsCost: 400, cashPrice: 60, description: 'Premium embroidered hoodie.' },
        { id: 'mp-backpack', name: 'Student Backpack', icon: '🎒', category: 'Gear', pointsCost: 350, cashPrice: 45, description: 'Durable backpack with laptop sleeve.' },
        { id: 'mp-tablet-stand', name: 'Tablet Stand', icon: '📱', category: 'Tech', pointsCost: 150, cashPrice: 20, description: 'Adjustable stand for studying with tablets.' },
        { id: 'mp-notebook-set', name: 'Premium Notebook Set (3-pack)', icon: '📓', category: 'Supplies', pointsCost: 100, cashPrice: 15, description: 'High-quality notebooks for note-taking.' },
    ];
    saveMarketplaceProducts(products);
    return products;
}
 
function addMarketplaceProduct({ name, icon, category, pointsCost, cashPrice, description }) {
    const products = getMarketplaceProducts();
    const product = {
        id: 'mp-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        name, icon: icon || '🛍️', category: category || 'Other', pointsCost, cashPrice, description: description || '',
    };
    products.push(product);
    saveMarketplaceProducts(products);
    return product;
}
 
function updateMarketplaceProduct(id, updates) {
    const products = getMarketplaceProducts();
    const idx = products.findIndex(p => p.id === id);
    if (idx === -1) return null;
    products[idx] = { ...products[idx], ...updates };
    saveMarketplaceProducts(products);
    return products[idx];
}
 
function removeMarketplaceProduct(id) {
    saveMarketplaceProducts(getMarketplaceProducts().filter(p => p.id !== id));
}
 
function getOrders(email) {
    try {
        return JSON.parse(localStorage.getItem(`edulink_orders_${email}`)) || [];
    } catch {
        return [];
    }
}
 
function saveOrders(email, orders) {
    localStorage.setItem(`edulink_orders_${email}`, JSON.stringify(orders));
}
 
// Points + Cash model: apply however many points the user has (up to the
// product's points cost), then charge the proportional cash remainder.
// pointsToApply lets the user choose to use fewer points and pay more cash.
function purchaseMarketplaceProduct(email, productId, pointsToApply) {
    const product = getMarketplaceProducts().find(p => p.id === productId);
    if (!product) return { ok: false, message: 'Product not found.' };
 
    const points = getPoints(email);
    const maxUsable = Math.min(points.balance, product.pointsCost);
    const usePoints = Number.isFinite(pointsToApply) ? Math.max(0, Math.min(pointsToApply, maxUsable)) : maxUsable;
    const ratePerPoint = product.pointsCost > 0 ? product.cashPrice / product.pointsCost : 0;
    const cashDue = Math.round((product.pointsCost - usePoints) * ratePerPoint * 100) / 100;
 
    if (usePoints > 0) {
        addPoints(email, {
            label: `Marketplace: ${product.name}`,
            amount: -usePoints,
            type: 'marketplace',
            lifetime: false,
        });
    }
 
    const order = {
        id: 'ord-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        productId: product.id,
        productName: product.name,
        icon: product.icon,
        pointsUsed: usePoints,
        cashPaid: cashDue,
        date: new Date().toISOString(),
        status: 'confirmed',
    };
    const orders = getOrders(email);
    orders.unshift(order);
    saveOrders(email, orders);
 
    return { ok: true, order };
}
 
// =====================================================================
// INSTITUTIONAL ACCOUNTS (University & School Partnerships)
// Created by the admin only — not a public signup. Institutions log in
// with their own email/password, like the admin account.
// =====================================================================
function getInstitutions() {
    try {
        return JSON.parse(localStorage.getItem('edulink_institutions')) || [];
    } catch {
        return [];
    }
}
 
function saveInstitutions(institutions) {
    localStorage.setItem('edulink_institutions', JSON.stringify(institutions));
}
 
function addInstitution({ name, type, email, password, plan }) {
    const institutions = getInstitutions();
    if (institutions.some(i => i.email === email) || email === ADMIN_ACCOUNT.email) {
        return { ok: false, message: 'An account with this email already exists.' };
    }
    const institution = {
        id: 'inst-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        name, type: type || 'University', email, password,
        plan: plan || 'Basic', createdAt: new Date().toISOString(),
    };
    institutions.push(institution);
    saveInstitutions(institutions);
    return { ok: true, institution };
}
 
function removeInstitution(id) {
    saveInstitutions(getInstitutions().filter(i => i.id !== id));
}
 
function findInstitutionByEmail(email) {
    return getInstitutions().find(i => i.email === email) || null;
}
 
// Students self-report their school as free text at signup; we match on
// that to approximate "this student belongs to this institution."
function computeInstitutionStats(institutionName) {
    const nameLower = (institutionName || '').trim().toLowerCase();
    const students = getUsers().filter(u => (u.school || '').trim().toLowerCase() === nameLower);
    const studentEmails = new Set(students.map(s => s.email));
    const catalog = getCatalog();
    const uploads = catalog.filter(d => studentEmails.has(d.authorEmail) && d.status === 'approved');
    const totalDownloads = uploads.reduce((sum, d) => sum + d.downloads.length, 0);
    const totalPoints = students.reduce((sum, s) => sum + (s.totalPointsEarned || 0), 0);
    const topContributors = students
        .map(s => ({ name: s.name, email: s.email, points: s.totalPointsEarned || 0, level: getLevel(s.totalPointsEarned || 0) }))
        .sort((a, b) => b.points - a.points)
        .slice(0, 5);
 
    return { studentCount: students.length, uploadCount: uploads.length, totalDownloads, totalPoints, topContributors };
}
 
// Institution publishes official/verified material directly — bypasses
// review, auto-verified, tagged with the institution's name.
function institutionAddDocument(institution, doc) {
    const catalog = getCatalog();
    const record = {
        id: 'doc-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        status: 'approved',
        downloads: [],
        ratings: [],
        featured: false,
        verified: true,
        duplicate: false,
        authorEmail: institution.email,
        authorName: institution.name,
        school: institution.name,
        institutionId: institution.id,
        uploadedAt: new Date().toISOString(),
        ...doc,
    };
    catalog.unshift(record);
    saveCatalog(catalog);
    return record;
}
 
// =====================================================================
// RECRUITMENT SERVICES
// Recruiter accounts are also admin-created (B2B, paid access simulated
// via the `planActive` flag the admin toggles).
// =====================================================================
function getRecruiters() {
    try {
        return JSON.parse(localStorage.getItem('edulink_recruiters')) || [];
    } catch {
        return [];
    }
}
 
function saveRecruiters(recruiters) {
    localStorage.setItem('edulink_recruiters', JSON.stringify(recruiters));
}
 
function addRecruiter({ company, email, password }) {
    const recruiters = getRecruiters();
    if (recruiters.some(r => r.email === email) || email === ADMIN_ACCOUNT.email) {
        return { ok: false, message: 'An account with this email already exists.' };
    }
    const recruiter = {
        id: 'rec-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        company, email, password, planActive: true, createdAt: new Date().toISOString(),
    };
    recruiters.push(recruiter);
    saveRecruiters(recruiters);
    return { ok: true, recruiter };
}
 
function removeRecruiter(id) {
    saveRecruiters(getRecruiters().filter(r => r.id !== id));
}
 
function toggleRecruiterPlan(id) {
    const recruiters = getRecruiters();
    const idx = recruiters.findIndex(r => r.id === id);
    if (idx === -1) return null;
    recruiters[idx].planActive = !recruiters[idx].planActive;
    saveRecruiters(recruiters);
    return recruiters[idx];
}
 
function findRecruiterByEmail(email) {
    return getRecruiters().find(r => r.email === email) || null;
}
 
// Directory of contributors a recruiter can browse, ranked by reputation.
function getContributorDirectory(limit) {
    const users = getUsers()
        .filter(u => !u.school || true) // all real users are contributors
        .map(u => ({
            name: u.name, email: u.email, school: u.school, role: u.role,
            totalPointsEarned: u.totalPointsEarned || 0,
            level: getLevel(u.totalPointsEarned || 0),
            achievementCount: (u.achievements || []).length,
            joined: u.joined,
        }))
        .sort((a, b) => b.totalPointsEarned - a.totalPointsEarned);
    return limit ? users.slice(0, limit) : users;
}
 
function getPublicProfile(email) {
    const user = getUserByEmail(email);
    if (!user) return null;
    const catalog = getCatalog().filter(d => d.authorEmail === email && d.status === 'approved');
    const topDocs = [...catalog].sort((a, b) => b.downloads.length - a.downloads.length).slice(0, 3);
    const stats = computeUserStats(email);
    return {
        name: user.name, email: user.email, school: user.school, role: user.role,
        joined: user.joined, totalPointsEarned: user.totalPointsEarned || 0,
        level: getLevel(user.totalPointsEarned || 0),
        achievements: (user.achievements || []).map(a => ACHIEVEMENTS.find(d => d.id === a.id)).filter(Boolean),
        topDocs, stats,
    };
}
 
// =====================================================================
// NOTIFICATIONS
// =====================================================================
function getNotifications(email) {
    try {
        return JSON.parse(localStorage.getItem(`edulink_notifications_${email}`)) || [];
    } catch {
        return [];
    }
}
 
function saveNotifications(email, items) {
    localStorage.setItem(`edulink_notifications_${email}`, JSON.stringify(items));
}
 
function addNotification(email, { message, type }) {
    const items = getNotifications(email);
    items.unshift({
        id: 'nt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        message, type: type || 'info', date: new Date().toISOString(), read: false,
    });
    saveNotifications(email, items.slice(0, 50)); // cap history
}
 
function unreadNotificationCount(email) {
    return getNotifications(email).filter(n => !n.read).length;
}
 
function markAllNotificationsRead(email) {
    const items = getNotifications(email).map(n => ({ ...n, read: true }));
    saveNotifications(email, items);
}
 