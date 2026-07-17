// =====================================================================
// EDULINK — dashboard.js (EduPoints edition)
// Relies on shared helpers defined in script.js.
// =====================================================================
 
document.addEventListener('DOMContentLoaded', () => {
    const session = typeof getSession === 'function' ? getSession() : null;
 
    const guard = document.getElementById('dashGuard');
    const app = document.getElementById('dashApp');
 
    if (!session) {
        guard.style.display = 'block';
        app.style.display = 'none';
        return;
    }
 
    guard.style.display = 'none';
    app.style.display = 'block';
 
    refreshUserProgress(session.email); // catch up on any missed achievement/level checks
 
    initDashboardHeader(session);
    initDashboardTabs(session);
    initNotifications(session);
 
    if (session.role === 'institution') {
        initInstitutionPanel(session);
    } else if (session.role === 'recruiter') {
        initRecruiterPanel(session);
    } else if (session.role === 'admin') {
        initModerationPanel(session);
    } else {
        initCatalogPanel(session);
        initDocumentsPanel(session);
        initRewardsPanel(session);
        initMarketplacePanel(session);
        initAchievementsPanel(session);
        initLeaderboardPanel(session);
        initPremiumPanel(session);
    }
 
});
 
// ---------------------------------------------------------------------
// Header: avatar, welcome text, level badge, points mini chip
// ---------------------------------------------------------------------
function initDashboardHeader(session) {
    const user = getUserByEmail(session.email);
    document.getElementById('dashAvatar').textContent = session.name.charAt(0).toUpperCase();
    document.getElementById('dashWelcome').textContent = `Welcome back, ${session.name.split(' ')[0]}`;
 
    const roleLabel = document.getElementById('dashRoleSchool');
    if (session.role === 'admin') {
        roleLabel.textContent = 'Administrator';
    } else if (session.role === 'institution') {
        const inst = getInstitutions().find(i => i.id === session.institutionId);
        roleLabel.textContent = `Institution Partner${inst ? ' • ' + inst.type : ''}`;
    } else if (session.role === 'recruiter') {
        roleLabel.textContent = 'Recruiter';
    } else {
        roleLabel.textContent =
            (session.role === 'teacher' ? 'Tutor / Teacher' : 'Student') + (user && user.school ? ` • ${user.school}` : '');
    }
 
    refreshPointsMini(session);
}
 
function refreshPointsMini(session) {
    const chip = document.getElementById('dashPointsChip');
    const mini = document.getElementById('dashWalletMini');
    const levelBadge = document.getElementById('dashLevelBadge');
 
    if (session.role === 'admin' || session.role === 'institution' || session.role === 'recruiter') {
        if (chip) chip.style.display = 'none';
        return;
    }
 
    if (chip) chip.style.display = '';
    const user = getUserByEmail(session.email);
    const level = getLevel(user ? user.totalPointsEarned : 0);
    if (mini) mini.textContent = `${user ? user.pointsBalance : 0} pts`;
    if (levelBadge) levelBadge.textContent = `${level.icon} ${level.name}`;
}
 
// ---------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------
function initDashboardTabs(session) {
    const tabs = document.querySelectorAll('.dash-tab');
    const panels = document.querySelectorAll('.dash-panel');
 
    const ROLE_ONLY_TABS = {
        moderation: 'admin',
        institution: 'institution',
        recruiting: 'recruiter',
    };
    const STUDENT_TABS = ['catalog', 'documents', 'rewards', 'marketplace', 'achievements', 'leaderboard', 'premium'];
 
    // Hide role-restricted tabs from everyone except the matching role
    Object.entries(ROLE_ONLY_TABS).forEach(([name, role]) => {
        const t = document.querySelector(`[data-dashtab="${name}"]`);
        if (t && session.role !== role) t.style.display = 'none';
    });
 
    // Non-student roles (admin/institution/recruiter) don't earn points, so
    // hide the earner-only tabs and land them on their own dedicated tab.
    if (session.role === 'admin' || session.role === 'institution' || session.role === 'recruiter') {
        STUDENT_TABS.forEach(name => {
            const t = document.querySelector(`[data-dashtab="${name}"]`);
            if (t) t.style.display = 'none';
        });
        const landTabName = session.role === 'admin' ? 'moderation' : session.role === 'institution' ? 'institution' : 'recruiting';
        const landTab = document.querySelector(`[data-dashtab="${landTabName}"]`);
        const landPanel = document.getElementById(`dashPanel-${landTabName}`);
        tabs.forEach(t => t.classList.remove('active'));
        panels.forEach(p => p.classList.remove('active'));
        if (landTab) landTab.classList.add('active');
        if (landPanel) landPanel.classList.add('active');
    }
 
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            if (tab.style.display === 'none') return;
            const target = tab.getAttribute('data-dashtab');
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            panels.forEach(p => p.classList.toggle('active', p.id === `dashPanel-${target}`));
        });
    });
}
 
// ---------------------------------------------------------------------
// Catalog panel — browse & download approved resources, rate them
// ---------------------------------------------------------------------
function initCatalogPanel(session) {
    const grid = document.getElementById('catalogGrid');
    const empty = document.getElementById('catalogEmpty');
    const search = document.getElementById('catalogSearch');
    const announceBar = document.getElementById('catalogAnnouncements');
    const adBar = document.getElementById('catalogAdBanner');
    const limitBar = document.getElementById('catalogLimitBar');
    const subjectFilter = document.getElementById('catalogSubjectFilter');
    const typeFilter = document.getElementById('catalogTypeFilter');
    const sortSelect = document.getElementById('catalogSort');
 
    function renderAnnouncements() {
        if (!announceBar) return;
        const items = getActiveAnnouncements();
        announceBar.innerHTML = '';
        items.forEach(item => {
            const sponsor = item.sponsorId ? getSponsorById(item.sponsorId) : null;
            const card = document.createElement('div');
            card.className = 'announce-card announce-' + item.type;
            card.innerHTML = `
                <span class="announce-icon">${item.icon}</span>
                <div class="announce-body">
                    <strong>${escapeHtml(item.title)}</strong>
                    <p>${escapeHtml(item.message)}</p>
                    ${sponsor ? `<span class="sponsor-tag">${sponsor.icon} Sponsored by ${escapeHtml(sponsor.name)}</span>` : ''}
                </div>
                ${item.link ? `<a href="${item.link}" target="_blank" rel="noopener" class="btn btn-outline announce-link">Learn more</a>` : ''}
            `;
            announceBar.appendChild(card);
        });
    }
 
    function renderAdBanner() {
        if (!adBar) return;
        if (isUserPremium(session.email) || isAdmin(session.email)) {
            adBar.innerHTML = '';
            adBar.style.display = 'none';
            return;
        }
        const ads = getActiveAds();
        if (!ads.length) {
            adBar.style.display = 'none';
            return;
        }
        const ad = ads[Math.floor(Date.now() / 60000) % ads.length]; // rotate roughly every minute
        adBar.style.display = 'flex';
        adBar.innerHTML = `
            <span class="ad-badge">Ad</span>
            <span class="ad-icon">${ad.icon}</span>
            <div class="ad-body">
                <strong>${escapeHtml(ad.title)}</strong>
                <span>${escapeHtml(ad.category)} • ${escapeHtml(ad.description)}</span>
            </div>
            <a href="${ad.link}" target="_blank" rel="noopener" class="btn btn-text">View</a>
        `;
    }
 
    function renderLimitBar() {
        if (!limitBar) return;
        if (isAdmin(session.email)) { limitBar.style.display = 'none'; return; }
        if (isUserPremium(session.email)) {
            limitBar.style.display = 'block';
            limitBar.innerHTML = `<span class="premium-pill">💎 Premium — unlimited downloads</span>`;
            return;
        }
        const remaining = remainingDownloadsToday(session.email);
        limitBar.style.display = 'block';
        limitBar.innerHTML = `${remaining} of ${FREE_DAILY_DOWNLOAD_LIMIT} free downloads left today — <a href="#" class="upgrade-link">upgrade to Premium</a> for unlimited.`;
        const link = limitBar.querySelector('.upgrade-link');
        if (link) link.addEventListener('click', (e) => { e.preventDefault(); document.querySelector('[data-dashtab="premium"]')?.click(); });
    }
 
    function populateFilters() {
        if (!subjectFilter || !typeFilter) return;
        const catalog = getCatalog().filter(d => d.status === 'approved');
        const subjects = [...new Set(catalog.map(d => d.subject))].sort();
        const types = [...new Set(catalog.map(d => d.type))].sort();
        subjectFilter.innerHTML = '<option value="">All subjects</option>' + subjects.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
        typeFilter.innerHTML = '<option value="">All types</option>' + types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
 
        const premium = isUserPremium(session.email) || isAdmin(session.email);
        [subjectFilter, typeFilter].forEach(el => { el.disabled = !premium; });
        const filterHint = document.getElementById('catalogFilterHint');
        if (filterHint) filterHint.style.display = premium ? 'none' : 'inline';
    }
 
    function render(filterText) {
        const catalog = getCatalog().filter(d => d.status === 'approved');
        const q = (filterText || '').trim().toLowerCase();
        const premium = isUserPremium(session.email) || isAdmin(session.email);
        const subjectVal = premium && subjectFilter ? subjectFilter.value : '';
        const typeVal = premium && typeFilter ? typeFilter.value : '';
 
        const filtered = catalog.filter(doc => {
            if (subjectVal && doc.subject !== subjectVal) return false;
            if (typeVal && doc.type !== typeVal) return false;
            if (!q) return true;
            return (
                doc.title.toLowerCase().includes(q) ||
                doc.subject.toLowerCase().includes(q) ||
                doc.authorName.toLowerCase().includes(q)
            );
        });
 
        grid.innerHTML = '';
        empty.style.display = filtered.length ? 'none' : 'block';
 
        const sortMode = sortSelect ? sortSelect.value : 'newest';
        filtered.sort((a, b) => {
            if (sortMode === 'downloads') return b.downloads.length - a.downloads.length;
            if (sortMode === 'rating') return (averageRating(b) || 0) - (averageRating(a) || 0);
            return new Date(b.uploadedAt) - new Date(a.uploadedAt); // newest
        });
 
        filtered.forEach(doc => {
            grid.appendChild(buildDocCard(doc, session, {
                context: 'catalog',
                onDownload: () => {
                    handleDownload(doc, session);
                    render(search.value);
                    renderLimitBar();
                },
                onRate: (stars) => {
                    const result = rateDocument(doc.id, session.email, stars);
                    if (!result.ok) alert(result.message);
                    render(search.value);
                },
                onAiSummary: () => showAiPanel(doc, 'summary', session),
                onAiQuiz: () => showAiPanel(doc, 'quiz', session),
            }));
        });
    }
 
    search.addEventListener('input', () => render(search.value));
    if (subjectFilter) subjectFilter.addEventListener('change', () => render(search.value));
    if (sortSelect) sortSelect.addEventListener('change', () => render(search.value));
    if (typeFilter) typeFilter.addEventListener('change', () => render(search.value));
 
    renderAnnouncements();
    renderAdBanner();
    renderLimitBar();
    populateFilters();
    render('');
 
    window.__renderCatalog = () => { render(search.value); renderLimitBar(); };
    window.__renderAnnouncements = renderAnnouncements;
    window.__renderAds = renderAdBanner;
    window.__renderFilters = populateFilters;
}
 
function showAiPanel(doc, kind, session) {
    if (!(isUserPremium(session.email) || isAdmin(session.email))) {
        if (confirm('AI summaries and quizzes are a Premium feature. Go to the Premium tab now?')) {
            document.querySelector('[data-dashtab="premium"]')?.click();
        }
        return;
    }
    if (kind === 'summary') {
        alert(`AI Summary (simulated)\n\n${generateSimulatedSummary(doc)}`);
    } else {
        const quiz = generateSimulatedQuiz(doc);
        const text = quiz.map((item, i) => `${i + 1}. ${item.q}\n   → ${item.a}`).join('\n\n');
        alert(`AI-Generated Quiz (simulated)\n\n${text}`);
    }
}
 
function handleDownload(doc, session) {
    if (!canDownloadToday(session.email)) {
        if (confirm(`You've hit your ${FREE_DAILY_DOWNLOAD_LIMIT} free downloads for today. Upgrade to Premium for unlimited downloads?`)) {
            document.querySelector('[data-dashtab="premium"]')?.click();
        }
        return;
    }
    const result = recordDownload(doc.id, session.email);
    registerDailyDownload(session.email);
    addToLibrary(session.email, doc.id);
    triggerFileDownload(doc);
    refreshPointsMini(session);
    if (window.__renderLeaderboard) window.__renderLeaderboard();
    if (window.__renderAchievements) window.__renderAchievements();
}
 
function triggerFileDownload(doc) {
    if (doc.fileDataUrl) {
        const a = document.createElement('a');
        a.href = doc.fileDataUrl;
        a.download = doc.fileName || doc.title;
        document.body.appendChild(a);
        a.click();
        a.remove();
    } else {
        alert(`"${doc.fileName || doc.title}" would download here. (Demo file — no content stored, since it was over the 2 MB demo limit or is a seed example.)`);
    }
}
 
// ---------------------------------------------------------------------
// My Documents panel: upload form, my uploads (with status), my library
// ---------------------------------------------------------------------
function initDocumentsPanel(session) {
    const uploadForm = document.getElementById('uploadForm');
    const uploadAlert = document.getElementById('uploadAlert');
    const uploadsGrid = document.getElementById('myUploadsGrid');
    const uploadsEmpty = document.getElementById('myUploadsEmpty');
    const libraryGrid = document.getElementById('myLibraryGrid');
    const libraryEmpty = document.getElementById('myLibraryEmpty');
 
    const MAX_STORED_BYTES = 2 * 1024 * 1024; // 2MB
 
    function renderMyUploads() {
        const mine = getCatalog().filter(d => d.authorEmail === session.email);
        uploadsGrid.innerHTML = '';
        uploadsEmpty.style.display = mine.length ? 'none' : 'block';
 
        mine.forEach(doc => {
            uploadsGrid.appendChild(buildDocCard(doc, session, {
                context: 'mine',
                onDownload: () => triggerFileDownload(doc),
                onDelete: () => {
                    if (!confirm(`Remove "${doc.title}" from the catalog?`)) return;
                    removeFromCatalog(doc.id);
                    renderMyUploads();
                    if (window.__renderCatalog) window.__renderCatalog();
                },
            }));
        });
    }
 
    function renderMyLibrary() {
        const libIds = getLibrary(session.email);
        const catalog = getCatalog();
        const owned = catalog.filter(d => libIds.includes(d.id) && d.authorEmail !== session.email);
 
        libraryGrid.innerHTML = '';
        libraryEmpty.style.display = owned.length ? 'none' : 'block';
 
        owned.forEach(doc => {
            libraryGrid.appendChild(buildDocCard(doc, session, {
                context: 'library',
                onDownload: () => triggerFileDownload(doc),
            }));
        });
    }
 
    uploadForm.addEventListener('submit', (e) => {
        e.preventDefault();
        uploadAlert.classList.remove('show', 'success-alert');
 
        const title = document.getElementById('upTitle');
        const subject = document.getElementById('upSubject');
        const type = document.getElementById('upType');
        const fileInput = document.getElementById('upFile');
 
        let valid = true;
        valid = validateAuthField(title, title.value.trim().length > 1) && valid;
        valid = validateAuthField(subject, subject.value.trim().length > 1) && valid;
        valid = validateAuthField(type, type.value !== '') && valid;
        valid = validateAuthField(fileInput, fileInput.files && fileInput.files.length > 0) && valid;
 
        if (!valid) return;
 
        if (isDuplicateUpload(session.email, title.value.trim(), subject.value.trim())) {
            uploadAlert.textContent = "This looks like a duplicate of a resource you've already uploaded — it won't earn EduPoints.";
            uploadAlert.classList.add('show');
        }
 
        const file = fileInput.files[0];
        const publish = (fileDataUrl) => {
            const doc = submitDocument({
                title: title.value.trim(),
                subject: subject.value.trim(),
                type: type.value,
                authorEmail: session.email,
                authorName: session.name,
                school: session.school || '',
                uploadedAt: new Date().toISOString(),
                fileName: file.name,
                fileDataUrl: fileDataUrl || null,
            });
 
            uploadForm.reset();
 
            if (doc.status === 'rejected' && doc.duplicate) {
                uploadAlert.textContent = 'Duplicate detected — this upload was not published and earns no EduPoints.';
                uploadAlert.classList.add('show');
            } else {
                uploadAlert.textContent = `Submitted! Your resource is pending moderator approval. You'll earn ${POINTS.UPLOAD_APPROVED} pts once it's approved.`;
                uploadAlert.classList.add('show', 'success-alert');
                setTimeout(() => uploadAlert.classList.remove('show', 'success-alert'), 4000);
            }
 
            renderMyUploads();
            if (window.__renderModeration) window.__renderModeration();
        };
 
        if (file.size <= MAX_STORED_BYTES) {
            const reader = new FileReader();
            reader.onload = () => publish(reader.result);
            reader.onerror = () => publish(null);
            reader.readAsDataURL(file);
        } else {
            publish(null);
        }
    });
 
    renderMyUploads();
    renderMyLibrary();
    window.__renderMyDocuments = () => { renderMyUploads(); renderMyLibrary(); };
}
 
// ---------------------------------------------------------------------
// Rewards panel — reward catalog + redemption + redemption history
// ---------------------------------------------------------------------
function initRewardsPanel(session) {
    const grid = document.getElementById('rewardsGrid');
    const balanceEl = document.getElementById('rewardsBalance');
    const historyList = document.getElementById('redemptionHistory');
    const historyEmpty = document.getElementById('redemptionEmpty');
 
    function render() {
        const user = getUserByEmail(session.email);
        const balance = user ? user.pointsBalance : 0;
        balanceEl.textContent = `${balance} pts`;
 
        const rewards = getRewards();
        grid.innerHTML = '';
        rewards.forEach(reward => {
            const canAfford = balance >= reward.cost;
            const sponsor = reward.sponsorId ? getSponsorById(reward.sponsorId) : null;
            const card = document.createElement('div');
            card.className = 'reward-card' + (canAfford ? '' : ' reward-card-locked');
            card.innerHTML = `
                <div class="reward-icon">${reward.icon}</div>
                <h4>${escapeHtml(reward.name)}</h4>
                <p class="reward-desc">${escapeHtml(reward.description)}</p>
                ${sponsor ? `<span class="sponsor-tag">${sponsor.icon} Sponsored by ${escapeHtml(sponsor.name)}</span>` : ''}
                <span class="reward-cost">${reward.cost} pts</span>
                <button type="button" class="btn ${canAfford ? 'btn-primary' : 'btn-outline'} btn-block reward-redeem-btn" ${canAfford ? '' : 'disabled'}>
                    ${canAfford ? 'Redeem' : 'Not enough points'}
                </button>
            `;
            card.querySelector('.reward-redeem-btn').addEventListener('click', () => {
                if (!canAfford) return;
                if (!confirm(`Redeem "${reward.name}" for ${reward.cost} pts?`)) return;
                const result = redeemReward(session.email, reward.id);
                if (!result.ok) {
                    alert(result.message);
                    return;
                }
                alert(`Redeemed! "${reward.name}" has been requested. (Demo — no real fulfillment occurs.)`);
                render();
                refreshPointsMini(session);
                if (window.__renderAchievements) window.__renderAchievements();
            });
            grid.appendChild(card);
        });
 
        const redemptions = getRedemptions(session.email);
        historyList.innerHTML = '';
        historyEmpty.style.display = redemptions.length ? 'none' : 'block';
        redemptions.forEach(r => {
            const row = document.createElement('div');
            row.className = 'transaction-item dash-tx-row';
            const date = new Date(r.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            row.innerHTML = `
                <span>${r.icon} ${escapeHtml(r.rewardName)} <span class="dash-tx-date">${date}</span></span>
                <strong class="dash-tx-negative">-${r.cost} pts</strong>
            `;
            historyList.appendChild(row);
        });
    }
 
    render();
    window.__renderRewards = render;
}
 
// ---------------------------------------------------------------------
// Achievements & Badges panel
// ---------------------------------------------------------------------
function initAchievementsPanel(session) {
    const levelTrack = document.getElementById('levelTrack');
    const achievementsGrid = document.getElementById('achievementsGrid');
 
    function render() {
        const user = getUserByEmail(session.email);
        if (!user) return;
        const level = getLevel(user.totalPointsEarned);
 
        levelTrack.innerHTML = `
            <div class="level-track-header">
                <span class="level-current">${level.icon} ${level.name}</span>
                ${level.next ? `<span class="level-next">${level.next.icon} ${level.next.name} at ${level.next.min} pts</span>` : '<span class="level-next">Max level reached!</span>'}
            </div>
            <div class="level-progress-bar">
                <div class="level-progress-fill" style="width:${level.progress}%"></div>
            </div>
            <p class="dash-subtitle">${user.totalPointsEarned} lifetime EduPoints earned</p>
        `;
 
        const unlockedIds = (user.achievements || []).map(a => a.id);
        achievementsGrid.innerHTML = '';
        ACHIEVEMENTS.forEach(a => {
            const unlocked = unlockedIds.includes(a.id);
            const card = document.createElement('div');
            card.className = 'achievement-card' + (unlocked ? ' achievement-unlocked' : ' achievement-locked');
            card.innerHTML = `
                <div class="achievement-icon">${unlocked ? a.icon : '🔒'}</div>
                <h4>${escapeHtml(a.label)}</h4>
                <p>${escapeHtml(a.desc)}</p>
            `;
            achievementsGrid.appendChild(card);
        });
    }
 
    render();
    window.__renderAchievements = render;
}
 
// ---------------------------------------------------------------------
// Leaderboard panel
// ---------------------------------------------------------------------
function initLeaderboardPanel(session) {
    const list = document.getElementById('leaderboardList');
 
    function render() {
        const top = getLeaderboard(20);
        list.innerHTML = '';
 
        top.forEach((entry, index) => {
            const row = document.createElement('div');
            const isMe = entry.email === session.email;
            row.className = 'leaderboard-row' + (isMe ? ' leaderboard-row-me' : '');
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;
            row.innerHTML = `
                <span class="leaderboard-rank">${medal}</span>
                <span class="leaderboard-avatar">${entry.name.charAt(0).toUpperCase()}</span>
                <span class="leaderboard-name">${escapeHtml(entry.name)}${isMe ? ' (you)' : ''}<br>
                    <span class="leaderboard-school">${escapeHtml(entry.school || '')}</span>
                </span>
                <span class="leaderboard-level">${entry.level.icon}</span>
                <strong class="leaderboard-points">${entry.totalPointsEarned} pts</strong>
            `;
            row.style.cursor = 'pointer';
            row.addEventListener('click', () => openProfileModal(entry.email));
            list.appendChild(row);
        });
    }
 
    render();
    window.__renderLeaderboard = render;
}
 
// ---------------------------------------------------------------------
// Admin Panel (visible only to the dedicated admin account — isAdmin())
// Only the admin can: approve uploads and set the points they earn based
// on review, add resources directly to the catalog, and remove any item.
// ---------------------------------------------------------------------
// ---------------------------------------------------------------------
// Premium subscription panel (simulated checkout — no real charges)
// ---------------------------------------------------------------------
function initPremiumPanel(session) {
    const panel = document.getElementById('dashPanel-premium');
    if (!panel || isAdmin(session.email)) return;
 
    const statusBox = document.getElementById('premiumStatus');
    const plansGrid = document.getElementById('premiumPlansGrid');
    const benefitsTable = document.getElementById('premiumBenefitsTable');
 
    function renderStatus() {
        const premium = isUserPremium(session.email);
        const user = getUserByEmail(session.email);
        if (premium && user.premium) {
            const expires = new Date(user.premium.expiresAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            statusBox.innerHTML = `
                <div class="premium-active-banner">
                    <span>💎 You're on <strong>${escapeHtml(user.premium.planName)}</strong> — renews ${expires}</span>
                    <button type="button" class="btn btn-outline" id="cancelPremiumBtn">Cancel</button>
                </div>
            `;
            document.getElementById('cancelPremiumBtn').addEventListener('click', () => {
                if (!confirm('Cancel your Premium subscription? You\'ll keep access until it expires.')) return;
                cancelPremium(session.email);
                renderStatus();
                if (window.__renderCatalog) window.__renderCatalog();
                if (window.__renderFilters) window.__renderFilters();
                if (window.__renderAds) window.__renderAds();
                refreshPointsMini(session);
            });
        } else {
            statusBox.innerHTML = `<div class="premium-inactive-banner">You're on the Free plan — ${FREE_DAILY_DOWNLOAD_LIMIT} downloads/day, no AI tools, ads shown.</div>`;
        }
    }
 
    function renderPlans() {
        plansGrid.innerHTML = '';
        PREMIUM_PLANS.forEach(plan => {
            const card = document.createElement('div');
            card.className = 'premium-plan-card';
            card.innerHTML = `
                ${plan.badge ? `<span class="tier-badge">${plan.badge}</span>` : ''}
                <h3>${plan.name}</h3>
                <div class="tier-number">${plan.price} DT</div>
                <p class="tier-desc">per ${plan.period}</p>
                <button type="button" class="btn btn-primary btn-block plan-subscribe-btn">Subscribe (Demo)</button>
            `;
            card.querySelector('.plan-subscribe-btn').addEventListener('click', () => {
                if (!confirm(`Subscribe to ${plan.name} for ${plan.price} DT/${plan.period}? (Demo checkout — no real charge.)`)) return;
                subscribeToPremium(session.email, plan.id);
                alert('Subscribed! (Simulated — no real payment was processed.)');
                renderStatus();
                if (window.__renderCatalog) window.__renderCatalog();
                if (window.__renderFilters) window.__renderFilters();
                if (window.__renderAds) window.__renderAds();
                refreshPointsMini(session);
            });
            plansGrid.appendChild(card);
        });
    }
 
    function renderBenefits() {
        const benefits = getPremiumBenefits();
        benefitsTable.innerHTML = benefits.map(b => `
            <div class="benefit-row">
                <span class="benefit-label">${b.icon} ${escapeHtml(b.label)}</span>
                <span class="benefit-free">${b.free === true ? '✓' : (b.free === false ? '—' : escapeHtml(String(b.free)))}</span>
                <span class="benefit-premium">${b.premium === true ? '✓' : escapeHtml(String(b.premium))}</span>
            </div>
        `).join('');
    }
 
    renderStatus();
    renderPlans();
    renderBenefits();
}
 
function initModerationPanel(session) {
    const panel = document.getElementById('dashPanel-moderation');
    if (!panel) return;
 
    if (!isAdmin(session.email)) {
        panel.innerHTML = '';
        return;
    }
 
    const addForm = document.getElementById('adminAddForm');
    const addAlert = document.getElementById('adminAddAlert');
    const pendingGrid = document.getElementById('moderationPendingGrid');
    const pendingEmpty = document.getElementById('moderationPendingEmpty');
    const liveGrid = document.getElementById('moderationLiveGrid');
 
    const MAX_STORED_BYTES = 2 * 1024 * 1024;
 
    function render() {
        const pending = getPendingDocuments();
        pendingGrid.innerHTML = '';
        pendingEmpty.style.display = pending.length ? 'none' : 'block';
 
        pending.forEach(doc => {
            const card = document.createElement('div');
            card.className = 'dash-doc-card';
            card.innerHTML = `
                <div class="dash-doc-top">
                    <span class="dash-doc-type">${escapeHtml(doc.type)}</span>
                    <span class="dash-doc-status status-pending">Pending</span>
                </div>
                <h4 class="dash-doc-title">${escapeHtml(doc.title)}</h4>
                <p class="dash-doc-meta">${escapeHtml(doc.subject)} • ${escapeHtml(doc.authorName)}</p>
                <div class="admin-points-row">
                    <label for="pts-${doc.id}">Points to award</label>
                    <input type="number" id="pts-${doc.id}" class="admin-points-input" min="0" step="5" value="${POINTS.UPLOAD_APPROVED}">
                </div>
                <div class="dash-doc-actions">
                    <button type="button" class="btn btn-primary dash-doc-btn mod-approve-btn">Approve</button>
                    <button type="button" class="dash-doc-delete mod-reject-btn" title="Reject">✕</button>
                </div>
            `;
            card.querySelector('.mod-approve-btn').addEventListener('click', () => {
                const input = card.querySelector(`#pts-${doc.id}`);
                const pts = Number(input.value);
                approveDocument(doc.id, Number.isFinite(pts) && pts >= 0 ? pts : POINTS.UPLOAD_APPROVED);
                render();
                if (window.__renderCatalog) window.__renderCatalog();
            });
            card.querySelector('.mod-reject-btn').addEventListener('click', () => {
                rejectDocument(doc.id, 'Rejected by admin review');
                render();
            });
            pendingGrid.appendChild(card);
        });
 
        const live = getCatalog().filter(d => d.status === 'approved');
        liveGrid.innerHTML = '';
        live.forEach(doc => {
            const card = document.createElement('div');
            card.className = 'dash-doc-card';
            card.innerHTML = `
                <div class="dash-doc-top">
                    <span class="dash-doc-type">${escapeHtml(doc.type)}</span>
                    <span class="dash-doc-status status-approved">${doc.featured ? '⭐ Featured' : doc.verified ? '✓ Verified' : 'Approved'}</span>
                </div>
                <h4 class="dash-doc-title">${escapeHtml(doc.title)}</h4>
                <p class="dash-doc-meta">${escapeHtml(doc.authorName)} • ${doc.downloads.length} downloads</p>
                <div class="dash-doc-actions">
                    <button type="button" class="btn btn-outline dash-doc-btn mod-feature-btn">${doc.featured ? 'Unfeature' : 'Feature'}</button>
                    <button type="button" class="btn btn-outline dash-doc-btn mod-verify-btn">${doc.verified ? 'Unverify' : 'Verify'}</button>
                    <button type="button" class="dash-doc-delete mod-remove-btn" title="Remove from catalog">🗑</button>
                </div>
            `;
            card.querySelector('.mod-feature-btn').addEventListener('click', () => { toggleFeatured(doc.id); render(); if (window.__renderCatalog) window.__renderCatalog(); });
            card.querySelector('.mod-verify-btn').addEventListener('click', () => { toggleVerified(doc.id); render(); if (window.__renderCatalog) window.__renderCatalog(); });
            card.querySelector('.mod-remove-btn').addEventListener('click', () => {
                const ownedByAdmin = isAdmin(doc.authorEmail);
                const warning = ownedByAdmin
                    ? `Remove "${doc.title}" from the catalog?`
                    : `Remove "${doc.title}" from the catalog? This penalizes the uploader ${doc.pointsAwarded || Math.abs(POINTS.SPAM_PENALTY)} pts.`;
                if (!confirm(warning)) return;
                adminRemoveAnyDocument(doc.id);
                render();
                if (window.__renderCatalog) window.__renderCatalog();
            });
            liveGrid.appendChild(card);
        });
    }
 
    // Direct catalog additions — go live immediately, no review queue
    addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        addAlert.classList.remove('show', 'success-alert');
 
        const title = document.getElementById('adminTitle');
        const subject = document.getElementById('adminSubject');
        const type = document.getElementById('adminType');
        const fileInput = document.getElementById('adminFile');
 
        let valid = true;
        valid = validateAuthField(title, title.value.trim().length > 1) && valid;
        valid = validateAuthField(subject, subject.value.trim().length > 1) && valid;
        valid = validateAuthField(type, type.value !== '') && valid;
        valid = validateAuthField(fileInput, fileInput.files && fileInput.files.length > 0) && valid;
        if (!valid) return;
 
        const file = fileInput.files[0];
        const publish = (fileDataUrl) => {
            adminAddDocument({
                title: title.value.trim(),
                subject: subject.value.trim(),
                type: type.value,
                fileName: file.name,
                fileDataUrl: fileDataUrl || null,
            });
            addForm.reset();
            addAlert.textContent = 'Resource published directly to the catalog.';
            addAlert.classList.add('show', 'success-alert');
            setTimeout(() => addAlert.classList.remove('show', 'success-alert'), 3000);
            render();
            if (window.__renderCatalog) window.__renderCatalog();
        };
 
        if (file.size <= MAX_STORED_BYTES) {
            const reader = new FileReader();
            reader.onload = () => publish(reader.result);
            reader.onerror = () => publish(null);
            reader.readAsDataURL(file);
        } else {
            publish(null);
        }
    });
 
    // ---- Reward catalog management ----
    const rewardForm = document.getElementById('adminRewardForm');
    const rewardAlert = document.getElementById('adminRewardAlert');
    const adminRewardsGrid = document.getElementById('adminRewardsGrid');
    const rewardSponsorSelect = document.getElementById('rewardSponsor');
 
    function sponsorOptions(selectedId) {
        const sponsors = getSponsors();
        return '<option value="">No sponsor</option>' + sponsors.map(s =>
            `<option value="${s.id}" ${s.id === selectedId ? 'selected' : ''}>${s.icon} ${escapeHtml(s.name)}</option>`
        ).join('');
    }
 
    function renderRewardsAdmin() {
        const rewards = getRewards();
        adminRewardsGrid.innerHTML = '';
        if (rewardSponsorSelect) rewardSponsorSelect.innerHTML = sponsorOptions(null);
 
        rewards.forEach(reward => {
            const sponsor = reward.sponsorId ? getSponsorById(reward.sponsorId) : null;
            const card = document.createElement('div');
            card.className = 'reward-card';
            card.innerHTML = `
                <div class="reward-icon">${reward.icon}</div>
                <h4>${escapeHtml(reward.name)}</h4>
                <p class="reward-desc">${escapeHtml(reward.description || '')}</p>
                <span class="reward-cat-tag">${escapeHtml(reward.category)}</span>
                ${sponsor ? `<span class="sponsor-tag">${sponsor.icon} ${escapeHtml(sponsor.name)}</span>` : ''}
                <div class="admin-points-row">
                    <label for="cost-${reward.id}">Cost</label>
                    <input type="number" id="cost-${reward.id}" class="admin-points-input" min="1" step="5" value="${reward.cost}">
                </div>
                <select class="admin-sponsor-select" id="sponsor-${reward.id}">${sponsorOptions(reward.sponsorId)}</select>
                <div class="dash-doc-actions">
                    <button type="button" class="btn btn-outline dash-doc-btn reward-save-btn">Save</button>
                    <button type="button" class="dash-doc-delete reward-remove-btn" title="Remove reward">🗑</button>
                </div>
            `;
            card.querySelector('.reward-save-btn').addEventListener('click', () => {
                const input = card.querySelector(`#cost-${reward.id}`);
                const cost = Number(input.value);
                if (!Number.isFinite(cost) || cost <= 0) {
                    alert('Enter a valid positive points cost.');
                    return;
                }
                const sponsorId = card.querySelector(`#sponsor-${reward.id}`).value || null;
                updateReward(reward.id, { cost, sponsorId });
                renderRewardsAdmin();
                if (window.__renderRewards) window.__renderRewards();
            });
            card.querySelector('.reward-remove-btn').addEventListener('click', () => {
                if (!confirm(`Remove "${reward.name}" from the reward catalog?`)) return;
                removeReward(reward.id);
                renderRewardsAdmin();
                if (window.__renderRewards) window.__renderRewards();
            });
            adminRewardsGrid.appendChild(card);
        });
    }
 
    rewardForm.addEventListener('submit', (e) => {
        e.preventDefault();
        rewardAlert.classList.remove('show', 'success-alert');
 
        const name = document.getElementById('rewardName');
        const icon = document.getElementById('rewardIcon');
        const category = document.getElementById('rewardCategory');
        const cost = document.getElementById('rewardCost');
        const description = document.getElementById('rewardDescription');
 
        let valid = true;
        valid = validateAuthField(name, name.value.trim().length > 1) && valid;
        valid = validateAuthField(category, category.value.trim().length > 1) && valid;
        valid = validateAuthField(cost, cost.value !== '' && Number(cost.value) > 0) && valid;
        if (!valid) return;
 
        addReward({
            name: name.value.trim(),
            icon: icon.value.trim() || '🎁',
            category: category.value.trim(),
            cost: Number(cost.value),
            description: description.value.trim(),
            sponsorId: rewardSponsorSelect ? (rewardSponsorSelect.value || null) : null,
        });
 
        rewardForm.reset();
        document.getElementById('rewardCost').value = 100;
        rewardAlert.textContent = 'Reward added to the catalog.';
        rewardAlert.classList.add('show', 'success-alert');
        setTimeout(() => rewardAlert.classList.remove('show', 'success-alert'), 3000);
 
        renderRewardsAdmin();
        if (window.__renderRewards) window.__renderRewards();
    });
 
    // ---- Sponsor management ----
    const sponsorForm = document.getElementById('adminSponsorForm');
    const sponsorAlert = document.getElementById('adminSponsorAlert');
    const sponsorsGrid = document.getElementById('adminSponsorsGrid');
 
    function renderSponsors() {
        const sponsors = getSponsors();
        sponsorsGrid.innerHTML = '';
        sponsors.forEach(sp => {
            const card = document.createElement('div');
            card.className = 'reward-card';
            card.innerHTML = `
                <div class="reward-icon">${sp.icon}</div>
                <h4>${escapeHtml(sp.name)}</h4>
                <span class="reward-cat-tag">${escapeHtml(sp.category)}</span>
                <div class="dash-doc-actions">
                    <button type="button" class="dash-doc-delete sponsor-remove-btn" title="Remove sponsor">🗑</button>
                </div>
            `;
            card.querySelector('.sponsor-remove-btn').addEventListener('click', () => {
                if (!confirm(`Remove sponsor "${sp.name}"? This unlinks it from any rewards/ads.`)) return;
                removeSponsor(sp.id);
                renderSponsors();
                renderRewardsAdmin();
                renderAds();
                if (window.__renderRewards) window.__renderRewards();
                if (window.__renderAds) window.__renderAds();
            });
            sponsorsGrid.appendChild(card);
        });
    }
 
    if (sponsorForm) {
        sponsorForm.addEventListener('submit', (e) => {
            e.preventDefault();
            sponsorAlert.classList.remove('show', 'success-alert');
            const name = document.getElementById('sponsorName');
            const category = document.getElementById('sponsorCategory');
            const icon = document.getElementById('sponsorIcon');
 
            let valid = true;
            valid = validateAuthField(name, name.value.trim().length > 1) && valid;
            if (!valid) return;
 
            addSponsor({ name: name.value.trim(), category: category.value, icon: icon.value.trim() || '🏢' });
            sponsorForm.reset();
            sponsorAlert.textContent = 'Sponsor added.';
            sponsorAlert.classList.add('show', 'success-alert');
            setTimeout(() => sponsorAlert.classList.remove('show', 'success-alert'), 3000);
            renderSponsors();
            renderRewardsAdmin();
        });
    }
 
    // ---- Advertisement management ----
    const adForm = document.getElementById('adminAdForm');
    const adAlert = document.getElementById('adminAdAlert');
    const adsGrid = document.getElementById('adminAdsGrid');
 
    function renderAds() {
        const ads = getAds();
        adsGrid.innerHTML = '';
        ads.forEach(ad => {
            const card = document.createElement('div');
            card.className = 'reward-card' + (ad.active ? '' : ' reward-card-locked');
            card.innerHTML = `
                <div class="reward-icon">${ad.icon}</div>
                <h4>${escapeHtml(ad.title)}</h4>
                <span class="reward-cat-tag">${escapeHtml(ad.category)}</span>
                <p class="reward-desc">${escapeHtml(ad.description)}</p>
                <span class="dash-doc-status ${ad.active ? 'status-approved' : 'status-rejected'}">${ad.active ? 'Active' : 'Paused'}</span>
                <div class="dash-doc-actions">
                    <button type="button" class="btn btn-outline dash-doc-btn ad-toggle-btn">${ad.active ? 'Pause' : 'Activate'}</button>
                    <button type="button" class="dash-doc-delete ad-remove-btn" title="Remove ad">🗑</button>
                </div>
            `;
            card.querySelector('.ad-toggle-btn').addEventListener('click', () => {
                toggleAdActive(ad.id);
                renderAds();
                if (window.__renderAds) window.__renderAds();
            });
            card.querySelector('.ad-remove-btn').addEventListener('click', () => {
                if (!confirm(`Remove ad "${ad.title}"?`)) return;
                removeAd(ad.id);
                renderAds();
                if (window.__renderAds) window.__renderAds();
            });
            adsGrid.appendChild(card);
        });
    }
 
    if (adForm) {
        adForm.addEventListener('submit', (e) => {
            e.preventDefault();
            adAlert.classList.remove('show', 'success-alert');
            const title = document.getElementById('adTitle');
            const category = document.getElementById('adCategory');
            const description = document.getElementById('adDescription');
            const link = document.getElementById('adLink');
            const icon = document.getElementById('adIcon');
 
            let valid = true;
            valid = validateAuthField(title, title.value.trim().length > 1) && valid;
            valid = validateAuthField(category, category.value !== '') && valid;
            if (!valid) return;
 
            addAd({
                title: title.value.trim(),
                category: category.value,
                description: description.value.trim(),
                link: link.value.trim() || '#',
                icon: icon.value.trim() || '📢',
            });
            adForm.reset();
            adAlert.textContent = 'Ad published.';
            adAlert.classList.add('show', 'success-alert');
            setTimeout(() => adAlert.classList.remove('show', 'success-alert'), 3000);
            renderAds();
            if (window.__renderAds) window.__renderAds();
        });
    }
 
    // ---- Featured content / announcements management ----
    const announceForm = document.getElementById('adminAnnounceForm');
    const announceAlert = document.getElementById('adminAnnounceAlert');
    const announceGrid = document.getElementById('adminAnnounceGrid');
    const announceSponsorSelect = document.getElementById('announceSponsor');
 
    function renderAnnouncementsAdmin() {
        const items = getAnnouncements();
        announceGrid.innerHTML = '';
        if (announceSponsorSelect) announceSponsorSelect.innerHTML = sponsorOptions(null);
 
        items.forEach(item => {
            const sponsor = item.sponsorId ? getSponsorById(item.sponsorId) : null;
            const card = document.createElement('div');
            card.className = 'reward-card' + (item.active ? '' : ' reward-card-locked');
            card.innerHTML = `
                <div class="reward-icon">${item.icon}</div>
                <h4>${escapeHtml(item.title)}</h4>
                <span class="reward-cat-tag">${escapeHtml(item.type)}</span>
                <p class="reward-desc">${escapeHtml(item.message)}</p>
                ${sponsor ? `<span class="sponsor-tag">${sponsor.icon} ${escapeHtml(sponsor.name)}</span>` : ''}
                <div class="dash-doc-actions">
                    <button type="button" class="btn btn-outline dash-doc-btn announce-toggle-btn">${item.active ? 'Hide' : 'Show'}</button>
                    <button type="button" class="dash-doc-delete announce-remove-btn" title="Remove">🗑</button>
                </div>
            `;
            card.querySelector('.announce-toggle-btn').addEventListener('click', () => {
                toggleAnnouncementActive(item.id);
                renderAnnouncementsAdmin();
                if (window.__renderAnnouncements) window.__renderAnnouncements();
            });
            card.querySelector('.announce-remove-btn').addEventListener('click', () => {
                if (!confirm(`Remove "${item.title}"?`)) return;
                removeAnnouncement(item.id);
                renderAnnouncementsAdmin();
                if (window.__renderAnnouncements) window.__renderAnnouncements();
            });
            announceGrid.appendChild(card);
        });
    }
 
    if (announceForm) {
        announceForm.addEventListener('submit', (e) => {
            e.preventDefault();
            announceAlert.classList.remove('show', 'success-alert');
            const title = document.getElementById('announceTitle');
            const type = document.getElementById('announceType');
            const message = document.getElementById('announceMessage');
            const link = document.getElementById('announceLink');
            const icon = document.getElementById('announceIcon');
 
            let valid = true;
            valid = validateAuthField(title, title.value.trim().length > 1) && valid;
            if (!valid) return;
 
            addAnnouncement({
                title: title.value.trim(),
                type: type.value,
                message: message.value.trim(),
                link: link.value.trim(),
                icon: icon.value.trim() || '📣',
                sponsorId: announceSponsorSelect ? (announceSponsorSelect.value || null) : null,
            });
            announceForm.reset();
            announceAlert.textContent = 'Published to the catalog banner.';
            announceAlert.classList.add('show', 'success-alert');
            setTimeout(() => announceAlert.classList.remove('show', 'success-alert'), 3000);
            renderAnnouncementsAdmin();
            if (window.__renderAnnouncements) window.__renderAnnouncements();
        });
    }
 
    // ---- Institution partner management ----
    const instForm = document.getElementById('adminInstForm');
    const instAlert = document.getElementById('adminInstAlert');
    const instGrid = document.getElementById('adminInstGrid');
 
    function renderInstitutions() {
        const institutions = getInstitutions();
        instGrid.innerHTML = '';
        institutions.forEach(inst => {
            const stats = computeInstitutionStats(inst.name);
            const card = document.createElement('div');
            card.className = 'reward-card';
            card.innerHTML = `
                <div class="reward-icon">🏫</div>
                <h4>${escapeHtml(inst.name)}</h4>
                <span class="reward-cat-tag">${escapeHtml(inst.type)} • ${escapeHtml(inst.plan)}</span>
                <p class="reward-desc">${inst.email}</p>
                <p class="reward-desc">${stats.studentCount} matched students</p>
                <div class="dash-doc-actions">
                    <button type="button" class="dash-doc-delete inst-admin-remove-btn" title="Remove">🗑</button>
                </div>
            `;
            card.querySelector('.inst-admin-remove-btn').addEventListener('click', () => {
                if (!confirm(`Remove institution "${inst.name}"? This revokes their login.`)) return;
                removeInstitution(inst.id);
                renderInstitutions();
            });
            instGrid.appendChild(card);
        });
    }
 
    if (instForm) {
        instForm.addEventListener('submit', (e) => {
            e.preventDefault();
            instAlert.classList.remove('show', 'success-alert');
            const name = document.getElementById('instName');
            const type = document.getElementById('instTypeSelect');
            const email = document.getElementById('instEmail');
            const password = document.getElementById('instPassword');
 
            let valid = true;
            valid = validateAuthField(name, name.value.trim().length > 1) && valid;
            valid = validateAuthField(email, isValidAuthEmail(email.value.trim())) && valid;
            valid = validateAuthField(password, password.value.length >= 6) && valid;
            if (!valid) return;
 
            const result = addInstitution({
                name: name.value.trim(), type: type.value,
                email: email.value.trim().toLowerCase(), password: password.value,
            });
            if (!result.ok) { alert(result.message); return; }
 
            instForm.reset();
            instAlert.textContent = 'Institution account created.';
            instAlert.classList.add('show', 'success-alert');
            setTimeout(() => instAlert.classList.remove('show', 'success-alert'), 3000);
            renderInstitutions();
        });
    }
 
    // ---- Recruiter account management ----
    const recForm = document.getElementById('adminRecForm');
    const recAlert = document.getElementById('adminRecAlert');
    const recGrid = document.getElementById('adminRecGrid');
 
    function renderRecruiters() {
        const recruiters = getRecruiters();
        recGrid.innerHTML = '';
        recruiters.forEach(rec => {
            const card = document.createElement('div');
            card.className = 'reward-card' + (rec.planActive ? '' : ' reward-card-locked');
            card.innerHTML = `
                <div class="reward-icon">🧑‍💼</div>
                <h4>${escapeHtml(rec.company)}</h4>
                <p class="reward-desc">${rec.email}</p>
                <span class="dash-doc-status ${rec.planActive ? 'status-approved' : 'status-rejected'}">${rec.planActive ? 'Plan Active' : 'Plan Inactive'}</span>
                <div class="dash-doc-actions">
                    <button type="button" class="btn btn-outline dash-doc-btn rec-toggle-btn">${rec.planActive ? 'Deactivate' : 'Activate'}</button>
                    <button type="button" class="dash-doc-delete rec-remove-btn" title="Remove">🗑</button>
                </div>
            `;
            card.querySelector('.rec-toggle-btn').addEventListener('click', () => {
                toggleRecruiterPlan(rec.id);
                renderRecruiters();
            });
            card.querySelector('.rec-remove-btn').addEventListener('click', () => {
                if (!confirm(`Remove recruiter "${rec.company}"?`)) return;
                removeRecruiter(rec.id);
                renderRecruiters();
            });
            recGrid.appendChild(card);
        });
    }
 
    if (recForm) {
        recForm.addEventListener('submit', (e) => {
            e.preventDefault();
            recAlert.classList.remove('show', 'success-alert');
            const company = document.getElementById('recCompany');
            const email = document.getElementById('recEmail');
            const password = document.getElementById('recPassword');
 
            let valid = true;
            valid = validateAuthField(company, company.value.trim().length > 1) && valid;
            valid = validateAuthField(email, isValidAuthEmail(email.value.trim())) && valid;
            valid = validateAuthField(password, password.value.length >= 6) && valid;
            if (!valid) return;
 
            const result = addRecruiter({
                company: company.value.trim(),
                email: email.value.trim().toLowerCase(), password: password.value,
            });
            if (!result.ok) { alert(result.message); return; }
 
            recForm.reset();
            recAlert.textContent = 'Recruiter account created with an active plan.';
            recAlert.classList.add('show', 'success-alert');
            setTimeout(() => recAlert.classList.remove('show', 'success-alert'), 3000);
            renderRecruiters();
        });
    }
 
    // ---- Marketplace product management ----
    const mpForm = document.getElementById('adminMpForm');
    const mpAlert = document.getElementById('adminMpAlert');
    const mpGrid = document.getElementById('adminMpGrid');
 
    function renderMpAdmin() {
        const products = getMarketplaceProducts();
        mpGrid.innerHTML = '';
        products.forEach(p => {
            const card = document.createElement('div');
            card.className = 'reward-card';
            card.innerHTML = `
                <div class="reward-icon">${p.icon}</div>
                <h4>${escapeHtml(p.name)}</h4>
                <span class="reward-cat-tag">${escapeHtml(p.category)}</span>
                <p class="reward-desc">${escapeHtml(p.description)}</p>
                <div class="mp-price-line"><span>${p.pointsCost} pts</span><span class="mp-or">or</span><span>${p.cashPrice} DT</span></div>
                <div class="dash-doc-actions">
                    <button type="button" class="dash-doc-delete mp-remove-btn" title="Remove">🗑</button>
                </div>
            `;
            card.querySelector('.mp-remove-btn').addEventListener('click', () => {
                if (!confirm(`Remove "${p.name}" from the marketplace?`)) return;
                removeMarketplaceProduct(p.id);
                renderMpAdmin();
                if (window.__renderMarketplace) window.__renderMarketplace();
            });
            mpGrid.appendChild(card);
        });
    }
 
    if (mpForm) {
        mpForm.addEventListener('submit', (e) => {
            e.preventDefault();
            mpAlert.classList.remove('show', 'success-alert');
            const name = document.getElementById('mpName');
            const icon = document.getElementById('mpIcon');
            const category = document.getElementById('mpCategory');
            const pointsCost = document.getElementById('mpPointsCost');
            const cashPrice = document.getElementById('mpCashPrice');
            const description = document.getElementById('mpDescription');
 
            let valid = true;
            valid = validateAuthField(name, name.value.trim().length > 1) && valid;
            valid = validateAuthField(pointsCost, Number(pointsCost.value) > 0) && valid;
            valid = validateAuthField(cashPrice, Number(cashPrice.value) > 0) && valid;
            if (!valid) return;
 
            addMarketplaceProduct({
                name: name.value.trim(), icon: icon.value.trim() || '🛍️',
                category: category.value.trim() || 'Other',
                pointsCost: Number(pointsCost.value), cashPrice: Number(cashPrice.value),
                description: description.value.trim(),
            });
            mpForm.reset();
            mpAlert.textContent = 'Product added to the Marketplace.';
            mpAlert.classList.add('show', 'success-alert');
            setTimeout(() => mpAlert.classList.remove('show', 'success-alert'), 3000);
            renderMpAdmin();
            if (window.__renderMarketplace) window.__renderMarketplace();
        });
    }
 
    render();
    renderRewardsAdmin();
    renderSponsors();
    renderAds();
    renderAnnouncementsAdmin();
    renderInstitutions();
    renderRecruiters();
    renderMpAdmin();
    window.__renderModeration = () => {
        render(); renderRewardsAdmin(); renderSponsors(); renderAds();
        renderAnnouncementsAdmin(); renderInstitutions(); renderRecruiters(); renderMpAdmin();
    };
}
 
// ---------------------------------------------------------------------
// Shared card builder (catalog / my uploads / my library)
// ---------------------------------------------------------------------
function buildDocCard(doc, session, { context, onDownload, onDelete, onRate, onAiSummary, onAiQuiz }) {
    const card = document.createElement('div');
    card.className = 'dash-doc-card';
 
    const avg = averageRating(doc);
    const ratingLabel = avg ? `⭐ ${avg.toFixed(1)} (${doc.ratings.length})` : 'No ratings yet';
    const statusBadge = context === 'mine'
        ? `<span class="dash-doc-status status-${doc.status}">${doc.status}</span>`
        : (doc.featured ? '<span class="dash-doc-status status-approved">⭐ Featured</span>' : (doc.verified ? '<span class="dash-doc-status status-approved">✓ Verified</span>' : ''));
 
    const canRate = context === 'catalog' && onRate && doc.authorEmail !== session.email && !doc.ratings.some(r => r.email === session.email);
    const showAi = context === 'catalog' && onAiSummary && onAiQuiz;
 
    card.innerHTML = `
        <div class="dash-doc-top">
            <span class="dash-doc-type">${escapeHtml(doc.type)}</span>
            ${statusBadge}
        </div>
        <h4 class="dash-doc-title">${escapeHtml(doc.title)}</h4>
        <p class="dash-doc-meta">${escapeHtml(doc.subject)} • ${escapeHtml(doc.authorName)}${doc.school ? ' • ' + escapeHtml(doc.school) : ''}</p>
        <p class="dash-doc-rating">${ratingLabel} • ${doc.downloads ? doc.downloads.length : 0} downloads</p>
        ${canRate ? `
        <div class="dash-doc-rate-row">
            ${[1,2,3,4,5].map(n => `<button type="button" class="star-btn" data-star="${n}">★</button>`).join('')}
        </div>` : ''}
        ${showAi ? `
        <div class="ai-btn-row">
            <button type="button" class="ai-btn ai-summary-btn">🤖 AI Summary</button>
            <button type="button" class="ai-btn ai-quiz-btn">📝 AI Quiz</button>
        </div>` : ''}
        <div class="dash-doc-actions">
            <button type="button" class="btn btn-outline dash-doc-btn">Download</button>
            ${onDelete ? '<button type="button" class="dash-doc-delete" title="Remove">🗑</button>' : ''}
        </div>
    `;
 
    card.querySelector('.dash-doc-btn').addEventListener('click', onDownload);
    if (onDelete) card.querySelector('.dash-doc-delete').addEventListener('click', onDelete);
    if (canRate) {
        card.querySelectorAll('.star-btn').forEach(btn => {
            btn.addEventListener('click', () => onRate(Number(btn.getAttribute('data-star'))));
        });
    }
    if (showAi) {
        card.querySelector('.ai-summary-btn').addEventListener('click', onAiSummary);
        card.querySelector('.ai-quiz-btn').addEventListener('click', onAiQuiz);
    }
 
    return card;
}
 
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
}
 
// =====================================================================
// MARKETPLACE PANEL (points + cash checkout — simulated)
// =====================================================================
function initMarketplacePanel(session) {
    const grid = document.getElementById('marketplaceGrid');
    const ordersList = document.getElementById('marketplaceOrders');
    const ordersEmpty = document.getElementById('marketplaceOrdersEmpty');
    if (!grid) return;
 
    function renderOrders() {
        const orders = getOrders(session.email);
        ordersList.innerHTML = '';
        ordersEmpty.style.display = orders.length ? 'none' : 'block';
        orders.forEach(o => {
            const row = document.createElement('div');
            row.className = 'transaction-item dash-tx-row';
            const date = new Date(o.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            row.innerHTML = `
                <span>${o.icon} ${escapeHtml(o.productName)} <span class="dash-tx-date">${date}</span></span>
                <strong class="dash-tx-negative">${o.pointsUsed} pts${o.cashPaid > 0 ? ' + ' + o.cashPaid + ' DT' : ''}</strong>
            `;
            ordersList.appendChild(row);
        });
    }
 
    function render() {
        const products = getMarketplaceProducts();
        const user = getUserByEmail(session.email);
        const balance = user ? user.pointsBalance : 0;
 
        grid.innerHTML = '';
        products.forEach(product => {
            const usable = Math.min(balance, product.pointsCost);
            const ratePerPoint = product.pointsCost > 0 ? product.cashPrice / product.pointsCost : 0;
            const cashIfMaxPoints = Math.round((product.pointsCost - usable) * ratePerPoint * 100) / 100;
 
            const card = document.createElement('div');
            card.className = 'reward-card';
            card.innerHTML = `
                <div class="reward-icon">${product.icon}</div>
                <h4>${escapeHtml(product.name)}</h4>
                <p class="reward-desc">${escapeHtml(product.description)}</p>
                <span class="reward-cat-tag">${escapeHtml(product.category)}</span>
                <div class="mp-price-line">
                    <span>${product.pointsCost} pts</span>
                    <span class="mp-or">or</span>
                    <span>${product.cashPrice} DT</span>
                </div>
                <p class="mp-mix-hint">Use your ${usable} pts + pay ${cashIfMaxPoints} DT for the rest</p>
                <button type="button" class="btn btn-primary btn-block mp-buy-btn">Get This</button>
            `;
            card.querySelector('.mp-buy-btn').addEventListener('click', () => {
                openMarketplaceCheckout(product, session, () => { render(); renderOrders(); refreshPointsMini(session); });
            });
            grid.appendChild(card);
        });
    }
 
    render();
    renderOrders();
    window.__renderMarketplace = () => { render(); renderOrders(); };
}
 
function openMarketplaceCheckout(product, session, onDone) {
    const user = getUserByEmail(session.email);
    const balance = user ? user.pointsBalance : 0;
    const maxUsable = Math.min(balance, product.pointsCost);
    const input = prompt(
        `"${product.name}"\nFull price: ${product.pointsCost} pts or ${product.cashPrice} DT.\n` +
        `You have ${balance} pts.\n\nHow many points do you want to apply? (0-${maxUsable})`,
        String(maxUsable)
    );
    if (input === null) return;
    const pointsToApply = Math.max(0, Math.min(maxUsable, Number(input) || 0));
    const ratePerPoint = product.pointsCost > 0 ? product.cashPrice / product.pointsCost : 0;
    const cashDue = Math.round((product.pointsCost - pointsToApply) * ratePerPoint * 100) / 100;
 
    if (!confirm(`Confirm: ${pointsToApply} pts + ${cashDue} DT for "${product.name}"? (Demo checkout — no real charge.)`)) return;
 
    const result = purchaseMarketplaceProduct(session.email, product.id, pointsToApply);
    if (!result.ok) {
        alert(result.message);
        return;
    }
    alert(`Order confirmed! ${pointsToApply} pts used${cashDue > 0 ? ` + ${cashDue} DT charged (simulated)` : ''}.`);
    onDone();
}
 
// =====================================================================
// INSTITUTION PANEL (University & School Partnerships)
// =====================================================================
function initInstitutionPanel(session) {
    const panel = document.getElementById('dashPanel-institution');
    if (!panel) return;
 
    const inst = getInstitutions().find(i => i.id === session.institutionId);
    if (!inst) { panel.innerHTML = '<p>Institution record not found.</p>'; return; }
 
    const statsBox = document.getElementById('institutionStats');
    const topGrid = document.getElementById('institutionTopContributors');
    const uploadForm = document.getElementById('institutionUploadForm');
    const uploadAlert = document.getElementById('institutionUploadAlert');
    const materialsGrid = document.getElementById('institutionMaterialsGrid');
    const announceForm = document.getElementById('institutionAnnounceForm');
    const announceAlert = document.getElementById('institutionAnnounceAlert');
 
    const MAX_STORED_BYTES = 2 * 1024 * 1024;
 
    function renderStats() {
        const stats = computeInstitutionStats(inst.name);
        statsBox.innerHTML = `
            <div class="inst-stat-grid">
                <div class="inst-stat-box"><strong>${stats.studentCount}</strong><span>Students Matched</span></div>
                <div class="inst-stat-box"><strong>${stats.uploadCount}</strong><span>Approved Uploads</span></div>
                <div class="inst-stat-box"><strong>${stats.totalDownloads}</strong><span>Total Downloads</span></div>
                <div class="inst-stat-box"><strong>${stats.totalPoints}</strong><span>Combined EduPoints</span></div>
            </div>
            <p class="dash-subtitle" style="margin-top:0.8rem;">Students are matched by their profile's "School" field exactly matching "${escapeHtml(inst.name)}".</p>
        `;
        topGrid.innerHTML = '';
        stats.topContributors.forEach((c, i) => {
            const row = document.createElement('div');
            row.className = 'leaderboard-row';
            row.innerHTML = `
                <span class="leaderboard-rank">#${i + 1}</span>
                <span class="leaderboard-avatar">${c.name.charAt(0).toUpperCase()}</span>
                <span class="leaderboard-name">${escapeHtml(c.name)}</span>
                <span class="leaderboard-level">${c.level.icon}</span>
                <strong class="leaderboard-points">${c.points} pts</strong>
            `;
            topGrid.appendChild(row);
        });
    }
 
    function renderMaterials() {
        const materials = getCatalog().filter(d => d.institutionId === inst.id);
        materialsGrid.innerHTML = '';
        materials.forEach(doc => {
            const card = document.createElement('div');
            card.className = 'dash-doc-card';
            card.innerHTML = `
                <div class="dash-doc-top">
                    <span class="dash-doc-type">${escapeHtml(doc.type)}</span>
                    <span class="dash-doc-status status-approved">✓ Official</span>
                </div>
                <h4 class="dash-doc-title">${escapeHtml(doc.title)}</h4>
                <p class="dash-doc-meta">${escapeHtml(doc.subject)} • ${doc.downloads.length} downloads</p>
                <div class="dash-doc-actions">
                    <button type="button" class="dash-doc-delete inst-remove-btn" title="Remove">🗑</button>
                </div>
            `;
            card.querySelector('.inst-remove-btn').addEventListener('click', () => {
                if (!confirm(`Remove "${doc.title}"?`)) return;
                removeFromCatalog(doc.id);
                renderMaterials();
                if (window.__renderCatalog) window.__renderCatalog();
            });
            materialsGrid.appendChild(card);
        });
    }
 
    uploadForm.addEventListener('submit', (e) => {
        e.preventDefault();
        uploadAlert.classList.remove('show', 'success-alert');
 
        const title = document.getElementById('instTitle');
        const subject = document.getElementById('instSubject');
        const type = document.getElementById('instType');
        const fileInput = document.getElementById('instFile');
 
        let valid = true;
        valid = validateAuthField(title, title.value.trim().length > 1) && valid;
        valid = validateAuthField(subject, subject.value.trim().length > 1) && valid;
        valid = validateAuthField(type, type.value !== '') && valid;
        valid = validateAuthField(fileInput, fileInput.files && fileInput.files.length > 0) && valid;
        if (!valid) return;
 
        const file = fileInput.files[0];
        const publish = (fileDataUrl) => {
            institutionAddDocument(inst, {
                title: title.value.trim(),
                subject: subject.value.trim(),
                type: type.value,
                fileName: file.name,
                fileDataUrl: fileDataUrl || null,
            });
            uploadForm.reset();
            uploadAlert.textContent = 'Published as official course material.';
            uploadAlert.classList.add('show', 'success-alert');
            setTimeout(() => uploadAlert.classList.remove('show', 'success-alert'), 3000);
            renderMaterials();
            if (window.__renderCatalog) window.__renderCatalog();
        };
 
        if (file.size <= MAX_STORED_BYTES) {
            const reader = new FileReader();
            reader.onload = () => publish(reader.result);
            reader.onerror = () => publish(null);
            reader.readAsDataURL(file);
        } else {
            publish(null);
        }
    });
 
    if (announceForm) {
        announceForm.addEventListener('submit', (e) => {
            e.preventDefault();
            announceAlert.classList.remove('show', 'success-alert');
            const title = document.getElementById('instAnnounceTitle');
            const message = document.getElementById('instAnnounceMessage');
            if (!validateAuthField(title, title.value.trim().length > 1)) return;
 
            addAnnouncement({
                title: title.value.trim(),
                message: message.value.trim(),
                type: 'resource',
                icon: '🏫',
            });
            announceForm.reset();
            announceAlert.textContent = 'Announcement published to the Catalog banner.';
            announceAlert.classList.add('show', 'success-alert');
            setTimeout(() => announceAlert.classList.remove('show', 'success-alert'), 3000);
            if (window.__renderAnnouncements) window.__renderAnnouncements();
        });
    }
 
    renderStats();
    renderMaterials();
}
 
// =====================================================================
// RECRUITER PANEL (Recruitment Services)
// =====================================================================
function initRecruiterPanel(session) {
    const panel = document.getElementById('dashPanel-recruiting');
    if (!panel) return;
 
    const recruiter = getRecruiters().find(r => r.id === session.recruiterId);
    const lockedNotice = document.getElementById('recruiterLockedNotice');
    const directoryWrap = document.getElementById('recruiterDirectoryWrap');
    const search = document.getElementById('recruiterSearch');
    const list = document.getElementById('recruiterDirectoryList');
 
    if (!recruiter || !recruiter.planActive) {
        if (lockedNotice) lockedNotice.style.display = 'block';
        if (directoryWrap) directoryWrap.style.display = 'none';
        return;
    }
    if (lockedNotice) lockedNotice.style.display = 'none';
    if (directoryWrap) directoryWrap.style.display = 'block';
 
    function render(filterText) {
        const q = (filterText || '').trim().toLowerCase();
        const directory = getContributorDirectory().filter(c =>
            !q || c.name.toLowerCase().includes(q) || (c.school || '').toLowerCase().includes(q)
        );
        list.innerHTML = '';
        directory.forEach((c, i) => {
            const row = document.createElement('div');
            row.className = 'leaderboard-row recruiter-row';
            row.innerHTML = `
                <span class="leaderboard-rank">#${i + 1}</span>
                <span class="leaderboard-avatar">${c.name.charAt(0).toUpperCase()}</span>
                <span class="leaderboard-name">${escapeHtml(c.name)}<br><span class="leaderboard-school">${escapeHtml(c.school || '')} • ${c.achievementCount} badges</span></span>
                <span class="leaderboard-level">${c.level.icon}</span>
                <strong class="leaderboard-points">${c.totalPointsEarned} pts</strong>
                <button type="button" class="btn btn-outline recruiter-view-btn">View Profile</button>
            `;
            row.querySelector('.recruiter-view-btn').addEventListener('click', () => openProfileModal(c.email));
            list.appendChild(row);
        });
    }
 
    if (search) search.addEventListener('input', () => render(search.value));
    render('');
}
 
// =====================================================================
// PUBLIC PROFILE MODAL (shared: leaderboard + recruiter directory)
// =====================================================================
function openProfileModal(email) {
    const profile = getPublicProfile(email);
    if (!profile) return;
 
    let overlay = document.getElementById('profileOverlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'profileOverlay';
        overlay.className = 'auth-overlay';
        document.body.appendChild(overlay);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) closeProfileModal(); });
    }
 
    const achievementsHtml = profile.achievements.length
        ? profile.achievements.map(a => `<span class="profile-badge" title="${escapeHtml(a.desc)}">${a.icon} ${escapeHtml(a.label)}</span>`).join('')
        : '<span class="dash-subtitle">No achievements yet.</span>';
 
    const docsHtml = profile.topDocs.length
        ? profile.topDocs.map(d => `<li>${escapeHtml(d.title)} — ${d.downloads.length} downloads</li>`).join('')
        : '<li>No approved uploads yet.</li>';
 
    const joined = profile.joined ? new Date(profile.joined).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
 
    overlay.innerHTML = `
        <div class="auth-modal profile-modal" role="dialog" aria-modal="true">
            <button type="button" class="auth-close" id="profileClose" aria-label="Close">&times;</button>
            <div class="profile-header">
                <div class="dash-avatar">${profile.name.charAt(0).toUpperCase()}</div>
                <div>
                    <h3>${escapeHtml(profile.name)}</h3>
                    <p class="dash-subtitle">${escapeHtml(profile.school || '')} • Joined ${joined}</p>
                    <span class="dash-level-badge">${profile.level.icon} ${profile.level.name} • ${profile.totalPointsEarned} pts</span>
                </div>
            </div>
            <h4 class="dash-list-title">Achievements</h4>
            <div class="profile-badges">${achievementsHtml}</div>
            <h4 class="dash-list-title">Top Contributions</h4>
            <ul class="profile-doc-list">${docsHtml}</ul>
        </div>
    `;
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
    document.getElementById('profileClose').addEventListener('click', closeProfileModal);
}
 
function closeProfileModal() {
    const overlay = document.getElementById('profileOverlay');
    if (overlay) overlay.classList.remove('active');
    document.body.style.overflow = '';
}
 
// =====================================================================
// NOTIFICATIONS BELL
// =====================================================================
function initNotifications(session) {
    const bell = document.getElementById('notifBell');
    const badge = document.getElementById('notifBadge');
    const dropdown = document.getElementById('notifDropdown');
    if (!bell || !badge || !dropdown) return;
 
    function render() {
        const items = getNotifications(session.email);
        const unread = items.filter(n => !n.read).length;
        badge.textContent = String(unread);
        badge.style.display = unread > 0 ? 'inline-block' : 'none';
 
        dropdown.innerHTML = items.length ? '' : '<p class="notif-empty">No notifications yet.</p>';
        items.slice(0, 15).forEach(n => {
            const row = document.createElement('div');
            row.className = 'notif-row' + (n.read ? '' : ' notif-unread');
            const date = new Date(n.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
            row.innerHTML = `<span>${escapeHtml(n.message)}</span><span class="notif-date">${date}</span>`;
            dropdown.appendChild(row);
        });
    }
 
    bell.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle('open');
        if (isOpen) {
            markAllNotificationsRead(session.email);
            render();
        }
    });
    document.addEventListener('click', () => dropdown.classList.remove('open'));
    dropdown.addEventListener('click', (e) => e.stopPropagation());
 
    render();
    window.__renderNotifications = render;
}
 