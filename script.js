// Fichier: script.js

// --- CONFIGURATION TAILWIND ---
tailwind.config = {
    theme: {
        extend: {
            fontFamily: { sans: ['Inter', 'sans-serif'] },
            colors: {
                brand: { dark: '#0f172a', primary: '#1e40af', primaryLight: '#3b82f6', accent: '#ea580c', success: '#059669', bg: '#f8fafc' }
            },
            boxShadow: { 'pro': '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)', 'card-hover': '0 20px 25px -5px rgba(0, 0, 0, 0.05), 0 10px 10px -5px rgba(0, 0, 0, 0.02)' }
        }
    }
}

// --- CONSTANTES DE BASE DE DONNÉES (VERSION 6 - ULTIMATE) ---
const DB_USERS = 'myaim_v6_users'; 
const DB_JOBS = 'myaim_v6_jobs';
const DB_EQUIPMENT = 'myaim_v6_equip'; // Nouvelle table pour la maintenance
const CURRENT_USER = 'myaim_v6_current';

// 1. Variable pour savoir dans quel mode on est (Général ou Energie)
let currentChatContext = "general";

// --- GESTION DE L'ÉTAT GLOBAL (LE CERVEAU) ---
let state = {
    // On regarde si quelqu'un est déjà connecté dans la mémoire du navigateur
    user: JSON.parse(localStorage.getItem(CURRENT_USER)) || null
};
async function initDatabase() {
    console.log("📡 Synchronisation avec le serveur...");
    
    try {
        // 1. Utilisateurs
        const repUsers = await fetch('/api/users');
        localStorage.setItem(DB_USERS, JSON.stringify(await repUsers.json()));

        // 2. Chantiers
        const repJobs = await fetch('/api/jobs');
        localStorage.setItem(DB_JOBS, JSON.stringify(await repJobs.json()));

        // 3. Equipements (Ajouté)
        const repEquip = await fetch('/api/equipments');
        localStorage.setItem(DB_EQUIPMENT, JSON.stringify(await repEquip.json()));
        
        // 4. Promos
        const repPromos = await fetch('/api/promos');
        // Les promos sont chargées mais non stockées localement ici (comme dans le code initial)
        
        console.log("✅ Données synchronisées !");
        
        // Rafraichissement affichage si nécessaire
        if(state.user && state.user.role === 'pro') renderProDashboard();

    } catch (erreur) {
        console.error("❌ Erreur de synchronisation API :", erreur);
    }
}

// --- UI HELPERS ---
function show(id) { const el = document.getElementById(id); if(el) el.classList.remove('hidden'); }
function hide(id) { const el = document.getElementById(id); if(el) el.classList.add('hidden'); }
function showFlex(id) { const el = document.getElementById(id); if(el) { el.classList.remove('hidden'); el.classList.add('flex'); } }

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    document.getElementById('toast-message').innerText = message;
    document.getElementById('toast-icon').innerHTML = type === 'success' ? '<i class="fa-solid fa-circle-check text-brand-success text-xl"></i>' : '<i class="fa-solid fa-circle-info text-brand-primary text-xl"></i>';
    toast.className = "show flex items-center gap-4";
    setTimeout(() => { toast.className = toast.className.replace("show", ""); }, 3500);
}

function navigateTo(pageId) {
    // 1. La liste COMPLÈTE de toutes les pages 
    const allPages = [
        'page-home', 
        'page-dashboard-client', 
        'page-dashboard-pro',
        'page-dashboard-admin',
        'page-dashboard-seeker',
        'page-dashboard-supplier'
    ];

    // 2. On les cache TOUTES pour faire place nette
    allPages.forEach(id => hide(id));

    // 3. On affiche seulement celle qu'on veut
    show(pageId);
    window.scrollTo(0,0);

    // 4. Logique de rafraîchissement
    if (state.user) {
        if (pageId === 'page-dashboard-client') renderClientDashboard();
        if (pageId === 'page-dashboard-pro') renderProDashboard();
        if (pageId === 'page-dashboard-admin') renderAdminDashboard();
        if (pageId === 'page-dashboard-seeker') renderSeekerDashboard();
        if (pageId === 'page-dashboard-supplier') renderSupplierDashboard();
    }

    // 5. Style du menu (Transparent sur l'accueil, blanc ailleurs)
    const nav = document.getElementById('main-nav');
    if(pageId === 'page-home') { 
        nav.classList.remove('bg-white', 'border-gray-200'); 
        nav.classList.add('bg-white/80', 'backdrop-blur-md', 'border-gray-100'); 
    } else { 
        nav.classList.add('bg-white', 'border-gray-200'); 
        nav.classList.remove('bg-white/80', 'backdrop-blur-md', 'border-gray-100'); 
    }
}

// --- NOUVEAU: GESTION NOTIFICATION CHAT ---

function updateChatNotification() {
    const badge = document.getElementById('chat-badge');
    // Simulation: 3 messages non lus pour les besoins de la démo
    const msgCount = 3; 

    if (state.user && msgCount > 0) {
        show('chat-badge');
    } else {
        hide('chat-badge');
    }
}

function openChatHistory() {
    // Simuler la réinitialisation du badge quand l'utilisateur clique
    const badge = document.getElementById('chat-badge');
    if(badge) hide('chat-badge');
    
    // On remet le contexte en "general"
    currentChatContext = "general";
    
    // On ouvre la modale de chat avec un titre générique
    openChat("Historique"); 
    
    // En production, on chargerait ici la liste des conversations/notifications
}

// --- FIN NOUVEAU ---

function updateNav() {
    if (state.user) {
        hide('nav-guest'); showFlex('nav-logged');
        document.getElementById('user-name-display').innerText = state.user.name;
        document.getElementById('user-avatar-display').src = state.user.avatar;
        
        // On vérifie si les champs existent avant de les remplir pour éviter les erreurs
        if(document.getElementById('profile-name-input')) document.getElementById('profile-name-input').value = state.user.name;
        if(document.getElementById('profile-email-input')) document.getElementById('profile-email-input').value = state.user.email;
        
        // GESTION DES RÔLES ET COULEURS
        const roleDisplay = document.getElementById('user-role-display');
        
        if (state.user.role === 'pro') { 
            roleDisplay.innerText = "Espace Entreprise";
            roleDisplay.className = "text-xs text-blue-600 font-bold uppercase";
        } 
        else if (state.user.role === 'admin') {
            roleDisplay.innerText = "ADMINISTRATEUR";
            roleDisplay.className = "text-xs font-black text-red-600 uppercase tracking-widest";
        } 
        else if (state.user.role === 'seeker') { // NOUVEAU
            roleDisplay.innerText = "Espace Candidat";
            roleDisplay.className = "text-xs font-bold text-purple-600 uppercase";
        }
        else if (state.user.role === 'supplier') { // NOUVEAU
            roleDisplay.innerText = "Espace Fournisseur";
            roleDisplay.className = "text-xs font-bold text-orange-600 uppercase";
        }
        else { 
            roleDisplay.innerText = "Particulier";
            roleDisplay.className = "text-xs text-gray-500 font-medium";
        }
        
        updatePremiumBadge();
        updateChatNotification(); // <--- APPEL DE LA NOUVELLE FONCTION
    } else { 
        showFlex('nav-guest'); hide('nav-logged'); 
    }
}

function updatePremiumBadge() {
    const badge = document.getElementById('status-badge');
    if (state.user.isPremium) {
        badge.className = "bg-brand-accent/10 pl-2 pr-3 py-1.5 rounded-full border border-brand-accent/20 flex items-center gap-2";
        document.getElementById('status-text').innerText = state.user.subscriptionPlan ? state.user.subscriptionPlan.toUpperCase() : "PREMIUM";
        document.getElementById('status-text').className = "text-xs font-black text-brand-accent uppercase tracking-wider";
        document.getElementById('status-dot').className = "h-2.5 w-2.5 rounded-full bg-brand-accent shadow-sm animate-pulse";
    } else {
        badge.className = "bg-gray-100 pl-2 pr-3 py-1.5 rounded-full border border-gray-200 flex items-center gap-2";
        document.getElementById('status-text').className = "text-xs font-bold text-gray-600 uppercase tracking-wider";
        document.getElementById('status-text').innerText = "Standard";
        document.getElementById('status-dot').className = "h-2.5 w-2.5 rounded-full bg-gray-400 shadow-sm";
    }
    show('status-badge');
}

window.addEventListener('DOMContentLoaded', () => {
    initDatabase(); 
    updateNav();
    if(state.user) finishAuth(false);
});

// --- INSCRIPTION SÉCURISÉE (REGEX) ---
function toggleProFields() {
    // Cette fonction n'est plus appelée après le changement de l'HTML (ligne 206)
    // Mais on la garde pour la sécurité
    const isPro = document.querySelector('input[name="role"][value="pro"]').checked;
    const proFields = document.getElementById('register-pro-fields');
    if (isPro) { proFields.classList.remove('hidden'); document.getElementById('reg-siret').required = true; } 
    else { proFields.classList.add('hidden'); document.getElementById('reg-siret').required = false; }
}
function toggleRegisterFields() {
    const role = document.querySelector('input[name="role"]:checked').value;
    const container = document.getElementById('register-dynamic-fields');
    
    let html = '';

    if (role === 'pro') {
        html = `<div class="bg-gray-50 p-3 rounded-xl border border-gray-200 space-y-3"><div class="text-xs font-bold text-brand-primary uppercase">Infos Entreprise</div><input type="text" id="reg-siret" class="input-pro w-full p-3 bg-white rounded-lg text-sm" placeholder="N° SIRET (14 chiffres)" required><select id="reg-job" class="input-pro w-full p-3 bg-white rounded-lg text-sm"><option>Climatisation</option><option>Plomberie</option><option>Électricité</option><option>Maçonnerie</option></select></div>`;
    } 
    else if (role === 'seeker') {
        html = `<div class="bg-blue-50 p-3 rounded-xl border border-blue-100 space-y-3"><div class="text-xs font-bold text-brand-primary uppercase">Votre Profil</div><select id="reg-job" class="input-pro w-full p-3 bg-white rounded-lg text-sm"><option>Plombier</option><option>Électricien</option><option>Frigoriste</option><option>Manoeuvre</option></select><input type="text" id="reg-exp" class="input-pro w-full p-3 bg-white rounded-lg text-sm" placeholder="Années d'expérience (ex: 3 ans)" required></div>`;
    } 
    else if (role === 'supplier') {
        html = `<div class="bg-orange-50 p-3 rounded-xl border border-orange-100 space-y-3"><div class="text-xs font-bold text-brand-accent uppercase">Infos Magasin</div><input type="text" id="reg-company" class="input-pro w-full p-3 bg-white rounded-lg text-sm" placeholder="Nom du Magasin" required><select id="reg-category" class="input-pro w-full p-3 bg-white rounded-lg text-sm"><option>Matériaux Gros Oeuvre</option><option>Climatisation / Froid</option><option>Plomberie / Sanitaire</option><option>Outillage</option></select></div>`;
    }

    container.innerHTML = html;
}
async function handleRegister(e) {
    e.preventDefault();
    
    // 1. On regarde quel bouton est coché
    const roleInput = document.querySelector('input[name="role"]:checked');
    if (!roleInput) { 
        showToast("Veuillez choisir un rôle (Client, Pro...)", "error"); 
        return; 
    }
    const role = roleInput.value;

    // 2. On récupère les infos de base
    const fname = document.getElementById('reg-firstname').value;
    const lname = document.getElementById('reg-lastname').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const location = document.getElementById('reg-location').value;
    const phone = document.getElementById('reg-phone').value;

    // 3. Validation du téléphone
    if (!phone.match(/^(0692|0693)\d{6}$/)) {
        showToast("Numéro invalide (0692... ou 0693...)", "error");
        return;
    }

    // 4. On récupère les infos SPÉCIFIQUES
    let job = null; 
    let siret = null; 
    let exp = null;
    
    // Si c'est un PRO
    if (role === 'pro') {
        siret = document.getElementById('reg-siret') ? document.getElementById('reg-siret').value : '';
        job = document.getElementById('reg-job') ? document.getElementById('reg-job').value : 'Artisan';
        if(!/^\d{14}$/.test(siret)) { showToast("Le SIRET doit faire 14 chiffres.", "error"); return; }
    } 
    // Si c'est un CANDIDAT (Seeker)
    else if (role === 'seeker') {
        job = document.getElementById('reg-job') ? document.getElementById('reg-job').value : 'Candidat';
        exp = document.getElementById('reg-exp') ? document.getElementById('reg-exp').value : 'Débutant';
    } 
    // Si c'est un FOURNISSEUR (Supplier)
    else if (role === 'supplier') {
        job = document.getElementById('reg-category') ? document.getElementById('reg-category').value : 'Matériaux';
    }

    // 5. On crée le paquet à envoyer au serveur
    const newUser = { 
        id: Date.now(), 
        name: `${fname} ${lname}`, 
        email: email, 
        password: password, 
        role: role, 
        location: location,
        phone: phone,
        siret: siret,
        job: job, 
        exp: exp, 
        rating: 5.0, 
        reviews: 0, 
        price: "€€", 
        speed: "Standard",
        avatar: "https://www.w3schools.com/howto/img_avatar.png", 
        isPremium: false,
        isRGE: false
    };

    // 6. Envoi au Serveur
    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newUser)
        });

        const data = await response.json();

        if (response.ok) {
            // C'est bon ! On connecte l'utilisateur
            state.user = newUser;
            localStorage.setItem(CURRENT_USER, JSON.stringify(newUser));
            
            // On met à jour la liste locale pour pas avoir à recharger
            let users = JSON.parse(localStorage.getItem(DB_USERS) || '[]');
            users.push(newUser);
            localStorage.setItem(DB_USERS, JSON.stringify(users));

            finishAuth(true); // Redirection automatique
        } else {
            showToast(data.message || "Erreur inscription", "error");
        }
    } catch (err) {
        console.error(err);
        showToast("Erreur connexion serveur", "error");
    }
}

// --- LOGIQUE SFE : CALCULE LE STATUT D'ENTRETIEN ---
function getServiceStatus(nextServiceDate) {
    const today = new Date();
    // Parse la date (format DD/MM/YYYY)
    const [day, month, year] = nextServiceDate.split('/').map(Number);
    const serviceDate = new Date(year, month - 1, day); 

    // Calcul de la différence en jours
    const diffTime = serviceDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    let status = { text: "À jour", color: "text-green-600", bg: "bg-green-50", action: "Ajouter Facture", icon: "fa-solid fa-check" };
    
    if (diffDays < 0) {
        const daysPastDue = Math.abs(diffDays);
        status = { text: `URGENCE : ${daysPastDue}j de retard`, color: "text-red-600", bg: "bg-red-50", action: "Demander Devis", icon: "fa-solid fa-triangle-exclamation" };
    } else if (diffDays <= 90) { // Moins de 3 mois (90 jours)
        status = { text: `Planifier : dans ${diffDays}j`, color: "text-orange-600", bg: "bg-orange-50", action: "Demander Devis", icon: "fa-solid fa-clock" };
    }
    
    return status;
}

// --- FEATURES CLIENT (Maintenance & Chat) ---

function renderClientDashboard() {
    const listContainer = document.getElementById('client-jobs-list');
    const kpiContainer = document.getElementById('client-kpi-container');
    const equipContainer = document.getElementById('client-equip-list'); // Nouveau container maintenance

    // 1. Bannière
    if (state.user.isPremium) hide('client-upgrade-banner'); else show('client-upgrade-banner');
    
    // 2. KPI
    if(kpiContainer) {
        const totalViews = 42; const totalClicks = 7;
        kpiContainer.innerHTML = `<div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between"><div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Vues sur mes projets</p><div class="text-3xl font-black text-brand-dark">${state.user.isPremium ? totalViews : '<span class="blur-sm text-gray-300 select-none">99</span>'}</div>${!state.user.isPremium ? '<div class="text-[0.6rem] text-brand-primary font-bold cursor-pointer hover:underline mt-1" onclick="openPaymentModal(\'client\')"><i class="fa-solid fa-lock"></i> Débloquer</div>' : '<div class="text-xs text-green-600 font-bold">+12% cette semaine</div>'}</div><div class="h-12 w-12 rounded-xl bg-blue-50 text-brand-primary flex items-center justify-center text-xl"><i class="fa-regular fa-eye"></i></div></div><div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between"><div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Entreprises intéressées</p><div class="text-3xl font-black text-brand-accent">${state.user.isPremium ? totalClicks : '<span class="blur-sm text-gray-300 select-none">12</span>'}</div>${!state.user.isPremium ? '<div class="text-[0.6rem] text-brand-primary font-bold cursor-pointer hover:underline mt-1" onclick="openPaymentModal(\'client\')"><i class="fa-solid fa-lock"></i> Débloquer</div>' : '<div class="text-xs text-gray-500 font-bold">Dernier il y a 1h</div>'}</div><div class="h-12 w-12 rounded-xl bg-orange-50 text-brand-accent flex items-center justify-center text-xl"><i class="fa-solid fa-briefcase"></i></div></div>`;
    }

    // 3. Mes Equipements (Maintenance SFE) - LOGIQUE AMÉLIORÉE ICI
    if(equipContainer) {
        const equips = JSON.parse(localStorage.getItem(DB_EQUIPMENT) || '[]').filter(e => e.ownerId === state.user.email);
        if(equips.length === 0) {
            equipContainer.innerHTML = '<div class="p-4 text-center text-gray-400 text-sm">Aucun équipement enregistré.</div>';
        } else {
            equipContainer.innerHTML = equips.map(eq => {
                const status = getServiceStatus(eq.nextService);
                
                return `
                <div class="flex flex-col md:flex-row items-start md:items-center justify-between p-4 ${status.bg} border border-gray-100 rounded-xl mb-4 shadow-sm">
                    <div class="flex items-center gap-3">
                        <div class="bg-white text-brand-primary h-10 w-10 rounded-lg flex items-center justify-center shadow"><i class="fa-solid fa-fan"></i></div>
                        <div>
                            <div class="font-bold text-brand-dark text-sm">${eq.name}</div>
                            <div class="text-xs text-gray-500">${eq.brand} • ${eq.type}</div>
                        </div>
                    </div>
                    <div class="text-left md:text-right mt-3 md:mt-0 space-y-2 md:space-y-0">
                        <div class="text-xs font-bold text-gray-500 uppercase">Prochaine Maintenance</div>
                        <div class="font-black ${status.color} mb-2 text-sm">
                            <i class="${status.icon} mr-1"></i> ${status.text}
                        </div>
                        <button onclick="openPostJobModal()" class="bg-white text-brand-dark border border-gray-200 px-4 py-2 rounded-lg font-bold text-xs hover:bg-gray-100 transition shadow-sm active:scale-95">
                            ${status.action}
                        </button>
                    </div>
                </div>
            `;
            }).join('');
        }
    }

    // 4. Liste des Jobs
    if(!listContainer) return;
    const allJobs = JSON.parse(localStorage.getItem(DB_JOBS) || '[]');
    const myJobs = allJobs.filter(job => job.clientId === state.user.email);
    if (myJobs.length === 0) { listContainer.innerHTML = `<div class="text-center py-8 border-2 border-dashed border-gray-200 rounded-3xl"><p class="text-gray-500">Aucune demande.</p></div>`; } 
    else { listContainer.innerHTML = myJobs.map(job => `<div class="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex justify-between items-center gap-4"><div class="flex items-center gap-4"><div class="h-12 w-12 rounded-xl bg-blue-50 text-brand-primary flex items-center justify-center text-xl">${getIconForCategory(job.category)}</div><div><h4 class="font-bold text-brand-dark">${job.title}</h4><span class="text-xs text-gray-500">${job.category}</span></div></div><div class="text-center"><div class="font-black text-brand-dark">${job.views}</div><div class="text-[0.6rem] text-gray-400 uppercase">Vues</div></div></div>`).join(''); }
}

// --- FONCTION RECHERCHE (AVEC FILTRE RGE) ---
function searchPros() {
    const jobType = document.getElementById('search-job-type').value;
    const location = document.getElementById('search-location').value;
    const onlyRGE = document.getElementById('search-rge').checked; // Nouveau paramètre
    const container = document.getElementById('search-results-container');
    
    container.innerHTML = '<div class="text-center py-10"><i class="fa-solid fa-circle-notch fa-spin text-brand-primary text-3xl"></i></div>'; 

    setTimeout(() => {
        const allUsers = JSON.parse(localStorage.getItem(DB_USERS) || '[]');
        
        const results = allUsers.filter(user => {
            if (user.role !== 'pro') return false;
            const matchJob = (jobType === "Tous métiers") || (user.job === jobType);
            let matchLoc = true;
            if (location !== "Toute l'île") matchLoc = user.location === location;
            
            // Filtre RGE
            if (onlyRGE && !user.isRGE) return false;

            return matchJob && matchLoc;
        });

        container.innerHTML = ''; 
        if (results.length === 0) { container.innerHTML = `<div class="text-center p-4 text-gray-500">Aucun artisan trouvé à ${location}.</div>`; } 
        else {
            results.forEach(pro => {
                // Badge RGE affiché si true
                const rgeBadge = pro.isRGE ? `<span class="bg-green-100 text-green-800 text-[0.6rem] font-bold px-2 py-0.5 rounded ml-2" title="Reconnu Garant de l'Environnement"><i class="fa-solid fa-leaf"></i> RGE</span>` : '';
                
                const cardContent = `
                    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-4 flex items-center justify-between animate-fade-enter hover:shadow-md transition">
                        <div class="flex items-center gap-4">
                            <img src="${pro.avatar}" class="h-12 w-12 rounded-full object-cover border-2 border-gray-100">
                            <div>
                                <h4 class="font-bold text-brand-dark flex items-center flex-wrap gap-1">
                                    ${pro.name} ${rgeBadge}
                                </h4>
                                <div class="text-xs text-gray-500">${pro.job} • ${pro.location}</div>
                                <div class="text-xs text-brand-accent mt-1"><i class="fa-solid fa-star"></i> ${pro.rating} (${pro.reviews} avis)</div>
                            </div>
                        </div>
                        <button onclick="openProDetails(${pro.id})" class="bg-brand-primary text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-800 transition shadow-lg active:scale-95">
                            Voir le profil
                        </button>
                    </div>
                `;
                container.innerHTML += cardContent;
            });
            // Affichage de l'information sur les coordonnées masquées
            if(!state.user.isPremium) container.innerHTML += `<div class="text-center mt-4 text-xs text-gray-500 font-medium"><i class="fa-solid fa-info-circle text-brand-primary"></i> Abonnez-vous pour voir les coordonnées complètes.</div>`;
        }
    }, 500);
}

// Fonction pour charger l'historique et ouvrir la fenêtre
async function openChat(proName) {
    closeModal('modal-pro-details'); // Ferme la fiche artisan
    
    const chatTitle = document.getElementById('chat-title-name');
    if(chatTitle) chatTitle.innerText = proName;
    
    const chatBody = document.getElementById('chat-messages');
    chatBody.innerHTML = '<div class="text-center mt-10"><i class="fa-solid fa-circle-notch fa-spin text-brand-primary"></i> Chargement...</div>';
    
    show('modal-chat');

    try {
        // On récupère l'historique depuis le serveur
        const response = await fetch('/api/chat');
        const history = await response.json();
        
        chatBody.innerHTML = `<div class="flex justify-center mb-4"><span class="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">Conversation sauvegardée</span></div>`;

        // Si l'historique est vide, message de bienvenue par défaut
        if (history.length === 0) {
            chatBody.innerHTML += `<div class="flex justify-start mb-3"><div class="bg-gray-100 text-gray-700 px-4 py-2 rounded-2xl rounded-tl-none max-w-[80%] text-sm">Bonjour, je suis l'IA de ${proName}. Comment puis-je vous aider ?</div></div>`;
        } else {
            // Sinon, on affiche tout l'historique
            history.forEach(msg => {
                if (msg.sender === 'user') {
                    chatBody.innerHTML += `<div class="flex justify-end mb-3"><div class="bg-brand-primary text-white px-4 py-2 rounded-2xl rounded-tr-none max-w-[80%] text-sm text-left shadow-sm">${msg.text}<div class="text-[0.6rem] text-blue-200 text-right mt-1">${msg.time}</div></div></div>`;
                } else {
                    chatBody.innerHTML += `<div class="flex justify-start mb-3"><div class="bg-gray-100 text-gray-700 px-4 py-2 rounded-2xl rounded-tl-none max-w-[80%] text-sm shadow-sm">${msg.text}<div class="text-[0.6rem] text-gray-400 mt-1">${msg.time}</div></div></div>`;
                }
            });
        }
        chatBody.scrollTop = chatBody.scrollHeight; // Scroll en bas

    } catch (e) {
        console.error("Erreur historique chat:", e);
    }
}

// --- FONCTION CHAT AMÉLIORÉE (UX + Scroll + Gestion Erreur) ---

// Petit utilitaire pour scroller en bas automatiquement
function scrollToBottom() {
    const chatBody = document.getElementById('chat-messages');
    chatBody.scrollTo({
        top: chatBody.scrollHeight,
        behavior: 'smooth'
    });
}

async function sendMessage(e) {
    e.preventDefault();
    const input = document.getElementById('chat-input');
    const btn = document.querySelector('#chat-messages + form button'); // Le bouton d'envoi
    const msg = input.value.trim(); // Enlève les espaces inutiles
    
    if(!msg) return;

    const chatBody = document.getElementById('chat-messages');
    
    // 1. Afficher le message UTILISATEUR
    chatBody.innerHTML += `
        <div class="flex justify-end mb-3 animate-fade-enter">
            <div class="bg-brand-primary text-white px-4 py-2 rounded-2xl rounded-tr-none max-w-[80%] text-sm shadow-md">
                ${msg}
            </div>
        </div>`;
    
    input.value = ""; // Vider le champ
    input.disabled = true; // Bloquer le champ pendant l'envoi
    btn.disabled = true; // Bloquer le bouton
    scrollToBottom(); // Descendre
    
    try {
        // 2. Indicateur "En train d'écrire..."
        const loadingId = "typing-" + Date.now();
        chatBody.innerHTML += `
            <div id="${loadingId}" class="flex justify-start mb-3 animate-pulse">
                <div class="bg-gray-100 text-gray-500 px-4 py-2 rounded-2xl rounded-tl-none text-xs italic border border-gray-200">
                    <i class="fa-solid fa-circle-notch fa-spin mr-2 text-brand-primary"></i>
                    Ivan réfléchit...
                </div>
            </div>`;
        scrollToBottom();

        // 3. Envoi au Serveur (AVEC LE CONTEXTE) - CORRIGÉ
        const reponse = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                message: msg,
                context: currentChatContext // <<-- ENVOI DU CONTEXTE
            })
        });

        // Si le serveur renvoie une erreur (ex: 500 ou 404)
        if (!reponse.ok) throw new Error("Erreur serveur");
        
        const data = await reponse.json();

        // 4. Supprimer le chargement et afficher la RÉPONSE IA
        const loadingMsg = document.getElementById(loadingId);
        if(loadingMsg) loadingMsg.remove();

        // On détecte si c'est une réponse avec des chiffres (ex: Devis/BTU) pour la mettre en valeur
        const isTechnical = data.reply.includes('BTU') || data.reply.includes('€');
        const bubbleColor = isTechnical ? "bg-blue-50 border border-blue-100 text-blue-900" : "bg-gray-100 text-gray-700";

        chatBody.innerHTML += `
            <div class="flex justify-start mb-3 animate-fade-enter">
                <div class="${bubbleColor} px-4 py-2 rounded-2xl rounded-tl-none max-w-[85%] text-sm font-medium shadow-sm">
                    ${data.reply}
                </div>
            </div>`;
            
        scrollToBottom();

    } catch (error) {
        // GESTION D'ERREUR VISUELLE
        const loadingMsg = document.querySelector('[id^="typing-"]');
        if(loadingMsg) loadingMsg.remove();
        
        chatBody.innerHTML += `
            <div class="flex justify-center mb-3 animate-fade-enter">
                <div class="bg-red-50 text-red-500 px-3 py-1 rounded-full text-xs font-bold border border-red-100">
                    <i class="fa-solid fa-triangle-exclamation mr-1"></i> Erreur de connexion
                </div>
            </div>`;
        console.error("Erreur Chat :", error);
    } finally {
        // Quoi qu'il arrive, on réactive le formulaire
        input.disabled = false;
        btn.disabled = false;
        input.focus(); // Remettre le curseur dans le champ
        scrollToBottom();
    }
}

// --- GENERATION DEVIS (SIMULÉ) ---
function generateQuote() {
    const btn = document.getElementById('btn-generate-quote');
    const original = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Génération...';
    
    setTimeout(() => {
        btn.innerHTML = original;
        // Simulation téléchargement
        const link = document.createElement("a");
        link.href = "#";
        link.download = "Devis_MyAim_2025.pdf";
        // En vrai on utiliserait jsPDF, ici on simule le toast
        showToast("Devis PDF généré avec succès !", "success");
    }, 1500);
}

// --- LOGIQUE PRO (DASHBOARD) ---
function renderProDashboard(filterCategory = "Tous", filterLocation = "Toute l'île") {
    
    // --- PARTIE 1 : LES STATISTIQUES (Pilotage) ---
    const statsContainer = document.getElementById('pro-stats-container');
    
    // C'est ce bloc qui avait disparu !
    if (statsContainer) {
        // Le HTML des vraies stats
        const realStatsHTML = `<div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-fade-enter"><div onclick="openKpiDetails('views')" class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition group cursor-pointer active:scale-95"><div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Vues du Profil</p><div class="text-3xl font-black text-brand-dark group-hover:text-brand-primary transition">1,248</div><div class="text-xs text-green-600 font-bold mt-1 flex items-center"><i class="fa-solid fa-arrow-trend-up mr-1"></i> +12% ce mois</div></div><div class="h-12 w-12 rounded-xl bg-blue-50 text-brand-primary flex items-center justify-center text-xl group-hover:bg-brand-primary group-hover:text-white transition"><i class="fa-regular fa-eye"></i></div></div><div onclick="openKpiDetails('chantiers')" class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition group cursor-pointer active:scale-95"><div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Chantiers Actifs</p><div class="text-3xl font-black text-brand-accent">3</div><div class="text-xs text-gray-500 font-bold mt-1">Dont 1 en retard</div></div><div class="h-12 w-12 rounded-xl bg-orange-50 text-brand-accent flex items-center justify-center text-xl group-hover:bg-brand-accent group-hover:text-white transition"><i class="fa-solid fa-helmet-safety"></i></div></div><div onclick="openKpiDetails('clients')" class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition group cursor-pointer active:scale-95"><div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Base Clients</p><div class="text-3xl font-black text-brand-dark">42</div><div class="text-xs text-green-600 font-bold mt-1 flex items-center"><i class="fa-solid fa-plus mr-1"></i> 4 nouveaux</div></div><div class="h-12 w-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center text-xl group-hover:bg-green-600 group-hover:text-white transition"><i class="fa-solid fa-users"></i></div></div></div><div class="bg-white p-8 rounded-3xl shadow-pro border border-gray-100/50 relative overflow-hidden animate-fade-enter"><div class="flex justify-between items-end mb-6 relative z-10"><div><h4 class="text-lg font-bold text-brand-dark">Évolution Chiffre d'Affaires</h4><p class="text-sm text-gray-500">Comparatif Annuel</p></div><div class="text-right"><div class="text-3xl font-black text-brand-dark">32 450€</div><div class="text-xs text-green-600 font-bold bg-green-50 px-2 py-1 rounded-full inline-block">Objectif atteint à 85%</div></div></div><div class="relative h-64 w-full"><div class="absolute inset-0 grid grid-rows-4 gap-4 border-l border-b border-gray-100"><div class="border-t border-gray-50 border-dashed w-full h-full"></div><div class="border-t border-gray-50 border-dashed w-full h-full"></div><div class="border-t border-gray-50 border-dashed w-full h-full"></div><div class="border-t border-gray-50 border-dashed w-full h-full"></div></div><svg class="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100"><defs><linearGradient id="gradientCA" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" style="stop-color:#3b82f6;stop-opacity:0.2" /><stop offset="100%" style="stop-color:#3b82f6;stop-opacity:0" /></linearGradient></defs><path d="M0,100 L0,80 C20,70 40,90 60,40 S80,20 100,10 L100,100 Z" fill="url(#gradientCA)"></path><path d="M0,80 C20,70 40,90 60,40 S80,20 100,10" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"></path><circle cx="60" cy="40" r="1.5" fill="white" stroke="#2563eb" stroke-width="1" /><circle cx="100" cy="10" r="1.5" fill="#ea580c" stroke="white" stroke-width="1" /></svg><div class="absolute top-[5%] right-0 transform translate-x-2 -translate-y-full bg-brand-dark text-white text-xs font-bold px-2 py-1 rounded shadow-lg">Nov: 4800€<div class="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-brand-dark"></div></div></div><div class="flex justify-between text-xs text-gray-400 font-bold mt-2 px-1 uppercase tracking-wider"><span>Juil</span><span>Août</span><span>Sept</span><span>Oct</span><span>Nov</span><span>Déc (Prev)</span></div></div>`;
        
        // Logique Flou vs Net
        if (state.user.isPremium) {
            statsContainer.innerHTML = realStatsHTML;
        } else {
            statsContainer.innerHTML = `<div class="relative group cursor-not-allowed"><div class="filter blur-md opacity-40 select-none pointer-events-none grayscale transition duration-500">${realStatsHTML}</div><div class="absolute inset-0 flex flex-col items-center justify-center z-10"><div class="bg-white/90 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/50 text-center max-w-md transform transition hover:scale-105 duration-300"><div class="bg-brand-accent/10 h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-4 text-brand-accent text-3xl animate-pulse"><i class="fa-solid fa-lock"></i></div><h4 class="text-xl font-black text-brand-dark mb-2">Statistiques Verrouillées</h4><p class="text-gray-500 mb-6 text-sm">Accédez à vos performances.</p><button onclick="openPaymentModal('pro')" class="bg-brand-dark text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:bg-brand-primary transition flex items-center justify-center gap-2 w-full"><i class="fa-solid fa-unlock-keyhole"></i> Débloquer</button></div></div></div>`;
        }
    }

    // --- PARTIE 2 : LES CHANTIERS (Leads) ---
    const container = document.getElementById('pro-leads-container');
    if (!container) return;

    // CORRECTION BANNIÈRE : Si on est Premium (n'importe lequel), on cache la pub
    if (state.user.isPremium) hide('pro-upgrade-banner'); 
    else show('pro-upgrade-banner');

    const allJobs = JSON.parse(localStorage.getItem(DB_JOBS) || '[]');
    const jobs = allJobs.filter(job => { 
        const matchCat = filterCategory === "Tous" || job.category === filterCategory; 
        const matchLoc = filterLocation === "Toute l'île" || job.location.includes(filterLocation.split(' ')[0]); 
        return matchCat && matchLoc; 
    });

    if (jobs.length === 0) { 
        container.innerHTML = '<div class="text-center p-8 text-gray-500">Aucun chantier trouvé.</div>'; 
        return; 
    }

    container.innerHTML = jobs.map(job => {
        let actionBlock;
        const userPlan = state.user.subscriptionPlan || 'free'; 
        const isBigProject = parseInt(job.budget) > 5000; 

        // CAS 1 : Gros Chantier (>5000) et Pas Elite
        if (isBigProject && userPlan !== 'elite') {
             actionBlock = `<div class="bg-gray-900 p-4 rounded-2xl border border-gray-700 w-full mt-4 flex items-center justify-between relative overflow-hidden"><div class="absolute inset-0 bg-gradient-to-r from-yellow-500/10 to-transparent"></div><div class="flex items-center gap-3 text-white relative z-10"><div class="bg-yellow-500 text-black h-10 w-10 rounded-xl flex items-center justify-center"><i class="fa-solid fa-crown"></i></div><div><div class="text-sm font-bold text-yellow-500 uppercase tracking-wider">Réservé Élite</div><div class="text-xs text-gray-400">Projet > 5 000€</div></div></div><button onclick="openPaymentModal('elite')" class="relative z-10 bg-yellow-500 text-black px-4 py-2 rounded-lg font-bold text-sm hover:bg-yellow-400 transition shadow-lg animate-pulse">Upgrader (49€)</button></div>`;
        } 
        // CAS 2 : Premium (Artisan ou Elite) -> DÉBLOQUÉ
        else if (state.user.isPremium) { 
            actionBlock = `<div class="bg-green-50 p-4 rounded-2xl border border-green-200 w-full mt-4 animate-fade-enter"><div class="flex items-center justify-between"><div class="flex items-center gap-3"><div class="bg-green-200 text-green-700 h-10 w-10 rounded-xl flex items-center justify-center"><i class="fa-solid fa-user-check"></i></div><div><div class="font-bold text-brand-dark">${job.clientName || 'Client'}</div><div class="text-xs text-gray-600 select-all">0692 00 00 00 • ${job.clientId}</div></div></div><a href="tel:0692000000" class="bg-brand-success text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-green-700 transition shadow-sm flex items-center gap-2"><i class="fa-solid fa-phone"></i> Appeler</a></div></div>`; 
        } 
        // CAS 3 : Gratuit -> BLOQUÉ
        else { 
            actionBlock = `<div class="bg-gray-50 p-4 rounded-2xl border border-gray-200 w-full mt-4 flex items-center justify-between"><div class="flex items-center gap-3 text-gray-500"><div class="bg-gray-200 h-10 w-10 rounded-xl flex items-center justify-center"><i class="fa-solid fa-lock"></i></div><span class="text-sm font-medium">Contact masqué</span></div><button onclick="openPaymentModal('pro')" class="bg-brand-dark text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-brand-primary transition shadow-sm"><i class="fa-solid fa-unlock-keyhole mr-1"></i> Débloquer</button></div>`; 
        }

        return `<div class="bg-white rounded-3xl shadow-pro border border-gray-100/50 p-6 hover:shadow-md transition group mb-4"><div class="flex justify-between items-start mb-4"><div class="flex items-center gap-4"><div class="h-14 w-14 rounded-2xl bg-blue-50 text-brand-primary flex items-center justify-center text-xl">${getIconForCategory(job.category)}</div><div><div class="flex gap-2 mb-1"><span class="bg-blue-100 text-brand-primary text-[0.6rem] font-bold px-2 py-0.5 rounded uppercase tracking-wider">Nouveau</span><span class="text-gray-400 text-[0.6rem] font-bold px-2 py-0.5 border border-gray-100 rounded uppercase tracking-wider">${job.date}</span></div><h4 class="text-lg font-black text-brand-dark">${job.title}</h4></div></div><div class="text-right"><div class="text-brand-success font-black text-lg">${job.budget}€</div><div class="text-[0.6rem] uppercase font-bold text-gray-400">Budget Est.</div></div></div><div class="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-4 relative"><i class="fa-solid fa-quote-left text-2xl text-gray-200 absolute top-2 left-2"></i><p class="text-gray-700 text-sm relative z-10 pl-4 font-medium">"${job.desc || 'Pas de description.'}"</p></div><div class="flex items-center gap-2 text-xs font-bold text-gray-500 mb-2"><i class="fa-solid fa-location-dot text-brand-accent"></i> ${job.location}</div>${actionBlock}</div>`;
    }).join('');
}
function filterProLeads() { const cat = document.getElementById('pro-filter-category').value; const loc = document.getElementById('pro-filter-location').value; renderProDashboard(cat, loc); }
async function submitJob(e) { 
    e.preventDefault(); 
    
    // Création de l'objet Job
    const newJob = { 
        id: Date.now(), 
        clientId: state.user.email, 
        clientName: state.user.name, 
        title: document.getElementById('job-title').value, 
        category: document.getElementById('job-category').value, 
        budget: document.getElementById('job-budget').value, 
        desc: document.getElementById('job-desc').value, 
        location: state.user.location || "La Réunion", // On prend la ville du client
        status: "Ouvert", 
        views: 0, 
        contacts: 0, 
        date: new Date().toLocaleDateString() 
    }; 
    
    try {
        // ENVOI AU SERVEUR
        const response = await fetch('/api/jobs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newJob)
        });

        if (response.ok) {
            // Mise à jour locale pour affichage immédiat
            const allJobs = JSON.parse(localStorage.getItem(DB_JOBS) || '[]'); 
            allJobs.unshift(newJob); 
            localStorage.setItem(DB_JOBS, JSON.stringify(allJobs)); 
            
            closeModal('modal-post-job'); 
            showToast("Demande publiée avec succès !"); 
            
            // Vider le formulaire
            document.getElementById('form-post-job').reset();
            
            renderClientDashboard(); 
        } else {
            showToast("Erreur lors de l'envoi", "error");
        }
    } catch (err) {
        console.error(err);
        showToast("Erreur connexion serveur", "error");
    }
}
function openAuthModal(tab, role) { show('modal-auth'); switchAuthTab(tab); if(role) { for(r of document.getElementsByName('role')) if(r.value === role) r.checked = true; toggleRegisterFields(); } } 
function closeModal(id) { 
    hide(id); 
    // Correction : Réinitialiser le contexte chat si l'utilisateur ferme la modale
    if (id === 'modal-chat') {
        currentChatContext = "general"; 
        updateChatNotification(); 
    }
}
function switchAuthTab(tab) { if(tab === 'login') { show('form-login'); hide('form-register'); document.getElementById('auth-title').innerText="Connexion"; document.getElementById('tab-login').className="flex-1 py-3 rounded-lg font-bold text-brand-primary bg-white shadow-sm transition-all"; document.getElementById('tab-register').className="flex-1 py-3 rounded-lg font-bold text-gray-500 hover:text-gray-700 transition-all"; } else { hide('form-login'); show('form-register'); document.getElementById('auth-title').innerText="Créer un compte"; document.getElementById('tab-register').className="flex-1 py-3 rounded-lg font-bold text-brand-primary bg-white shadow-sm transition-all"; document.getElementById('tab-login').className="flex-1 py-3 rounded-lg font-bold text-gray-500 hover:text-gray-700 transition-all"; } }
function handleLogin(e) { e.preventDefault(); const email = document.getElementById('login-email').value; const password = document.getElementById('login-password').value; let users = JSON.parse(localStorage.getItem(DB_USERS) || '[]'); const foundUser = users.find(u => u.email === email && u.password === password); if (foundUser) { state.user = foundUser; localStorage.setItem(CURRENT_USER, JSON.stringify(foundUser)); finishAuth(true); } else { showToast("Erreur identifiants.", "error"); } }
function finishAuth(showWelcome = true) { 
    closeModal('modal-auth'); 
    updateNav(); 
    if(showWelcome) showToast(`Bienvenue, ${state.user.name} !`); 
    
    // REDIRECTION MULTI-PROFILS - CORRIGÉE ET UNIFORME
    if (state.user.role === 'admin') {
        renderAdminDashboard(); 
        navigateTo('page-dashboard-admin'); 
    }
    else if (state.user.role === 'seeker') {
        renderSeekerDashboard();
        navigateTo('page-dashboard-seeker');
    }
    else if (state.user.role === 'supplier') {
        renderSupplierDashboard();
        navigateTo('page-dashboard-supplier');
    }
    else if (state.user.role === 'client') { 
        renderClientDashboard(); 
        navigateTo('page-dashboard-client'); 
    } 
    else if (state.user.role === 'pro') { // CAS PRO CLAIR
        renderProDashboard();
        navigateTo('page-dashboard-pro'); 
    } 
    else { 
        navigateTo('page-home'); 
    } 
}
function logout() { localStorage.removeItem(CURRENT_USER); state.user = null; updateNav(); navigateTo('page-home'); showToast("Déconnexion réussie.", 'info'); }
function openProfileModal() { show('modal-profile'); }
function updateAvatarPreview(event) { document.getElementById('preview-avatar-edit').src = URL.createObjectURL(event.target.files[0]); }
function saveProfile(e) { e.preventDefault(); const newName = document.getElementById('profile-name-input').value; let updated = {...state.user}; updated.name = newName; const index = JSON.parse(localStorage.getItem(DB_USERS)).findIndex(u => u.email === updated.email); let users = JSON.parse(localStorage.getItem(DB_USERS)); users[index] = updated; localStorage.setItem(DB_USERS, JSON.stringify(users)); state.user = updated; localStorage.setItem(CURRENT_USER, JSON.stringify(updated)); closeModal('modal-profile'); showToast("Profil mis à jour."); updateNav(); }
function openPostJobModal() { show('modal-post-job'); }
// Variable pour savoir quel plan on achète
let selectedPlan = 'artisan'; 

function openPaymentModal(type) { 
    if (type === 'elite') {
        selectedPlan = 'elite';
        document.getElementById('payment-price').innerText = '49.99€';
    } 
    else if (type === 'pro') {
        selectedPlan = 'artisan';
        document.getElementById('payment-price').innerText = '9.99€';
    } 
    else if (type === 'seeker') {
        selectedPlan = 'seeker';
        document.getElementById('payment-price').innerText = '2.99€';
    }
    else {
        selectedPlan = 'client';
        document.getElementById('payment-price').innerText = '4.99€';
    }
    show('modal-payment'); 
}

async function processPayment(e) { 
    e.preventDefault(); 
    const btn = e.target.querySelector('button'); 
    const original = btn.innerHTML; 
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin text-2xl"></i> Validation...'; 
    btn.disabled = true; 
    
    try {
        await new Promise(r => setTimeout(r, 1500));

        // ON ENVOIE LE PLAN AU SERVEUR
        const response = await fetch('/api/users/upgrade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                email: state.user.email,
                plan: selectedPlan 
            })
        });

        if (response.ok) {
            const data = await response.json();
            
            // Mise à jour locale
            state.user = data.user;
            localStorage.setItem(CURRENT_USER, JSON.stringify(state.user));
            
            let users = JSON.parse(localStorage.getItem(DB_USERS));
            const index = users.findIndex(u => u.email === state.user.email);
            if(index !== -1) users[index] = state.user;
            localStorage.setItem(DB_USERS, JSON.stringify(users));

            closeModal('modal-payment'); 
            showToast(`Félicitations ! Vous êtes membre ${selectedPlan.toUpperCase()}`); 
            
            updateNav();

            // --- PARTIE IMPORTANTE : RAFRAICHISSEMENT ---
            if (state.user.role === 'pro') renderProDashboard();
            if (state.user.role === 'seeker') renderSeekerDashboard();
            if (state.user.role === 'client') renderClientDashboard();
        } else {
            showToast("Erreur paiement", "error");
        }

    } catch (err) {
        console.error(err);
        showToast("Erreur connexion", "error");
    } finally {
        btn.innerHTML = original; 
        btn.disabled = false; 
    }
}
function searchPros() {
    const jobType = document.getElementById('search-job-type').value;
    const location = document.getElementById('search-location').value;
    const onlyRGE = document.getElementById('search-rge').checked;
    const container = document.getElementById('search-results-container');
    
    container.innerHTML = '<div class="text-center py-10"><i class="fa-solid fa-circle-notch fa-spin text-brand-primary text-3xl"></i></div>'; 

    setTimeout(() => {
        const allUsers = JSON.parse(localStorage.getItem(DB_USERS) || '[]');
        
        const results = allUsers.filter(user => {
            if (user.role !== 'pro') return false;
            const matchJob = (jobType === "Tous métiers") || (user.job === jobType);
            let matchLoc = true;
            if (location !== "Toute l'île") matchLoc = user.location === location;
            if (onlyRGE && !user.isRGE) return false;
            return matchJob && matchLoc;
        });

        container.innerHTML = ''; 
        if (results.length === 0) { 
            container.innerHTML = `<div class="text-center p-4 text-gray-500">Aucun artisan trouvé à ${location}.</div>`; 
        } else {
            results.forEach(pro => {
                // MODIFICATION ICI : On affiche TOUJOURS la carte complète (Premium ou pas)
                // On garde juste le badge RGE dynamique
                const rgeBadge = pro.isRGE ? `<span class="bg-green-100 text-green-800 text-[0.6rem] font-bold px-2 py-0.5 rounded ml-2" title="RGE"><i class="fa-solid fa-leaf"></i> RGE</span>` : '';
                
                const cardContent = `
                    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-4 flex items-center justify-between animate-fade-enter hover:shadow-md transition">
                        <div class="flex items-center gap-4">
                            <img src="${pro.avatar}" class="h-12 w-12 rounded-full object-cover border-2 border-gray-100">
                            <div>
                                <h4 class="font-bold text-brand-dark flex items-center flex-wrap gap-1">
                                    ${pro.name} ${rgeBadge}
                                </h4>
                                <div class="text-xs text-gray-500">${pro.job} • ${pro.location}</div>
                                <div class="text-xs text-brand-accent mt-1"><i class="fa-solid fa-star"></i> ${pro.rating} (${pro.reviews} avis)</div>
                            </div>
                        </div>
                        <button onclick="openProDetails(${pro.id})" class="bg-brand-primary text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-800 transition shadow-lg active:scale-95">
                            Voir le profil
                        </button>
                    </div>
                `;
                container.innerHTML += cardContent;
            });
            // Affichage de l'information sur les coordonnées masquées
            if(!state.user.isPremium) container.innerHTML += `<div class="text-center mt-4 text-xs text-gray-500 font-medium"><i class="fa-solid fa-info-circle text-brand-primary"></i> Abonnez-vous pour voir les coordonnées complètes.</div>`;
        }
    }, 500);
}

// Fonction pour charger l'historique et ouvrir la fenêtre
async function openChat(proName) {
    closeModal('modal-pro-details'); // Ferme la fiche artisan
    
    const chatTitle = document.getElementById('chat-title-name');
    if(chatTitle) chatTitle.innerText = proName;
    
    const chatBody = document.getElementById('chat-messages');
    chatBody.innerHTML = '<div class="text-center mt-10"><i class="fa-solid fa-circle-notch fa-spin text-brand-primary"></i> Chargement...</div>';
    
    show('modal-chat');

    try {
        // On récupère l'historique depuis le serveur
        const response = await fetch('/api/chat');
        const history = await response.json();
        
        chatBody.innerHTML = `<div class="flex justify-center mb-4"><span class="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">Conversation sauvegardée</span></div>`;

        // Si l'historique est vide, message de bienvenue par défaut
        if (history.length === 0) {
            chatBody.innerHTML += `<div class="flex justify-start mb-3"><div class="bg-gray-100 text-gray-700 px-4 py-2 rounded-2xl rounded-tl-none max-w-[80%] text-sm">Bonjour, je suis l'IA de ${proName}. Comment puis-je vous aider ?</div></div>`;
        } else {
            // Sinon, on affiche tout l'historique
            history.forEach(msg => {
                if (msg.sender === 'user') {
                    chatBody.innerHTML += `<div class="flex justify-end mb-3"><div class="bg-brand-primary text-white px-4 py-2 rounded-2xl rounded-tr-none max-w-[80%] text-sm text-left shadow-sm">${msg.text}<div class="text-[0.6rem] text-blue-200 text-right mt-1">${msg.time}</div></div></div>`;
                } else {
                    chatBody.innerHTML += `<div class="flex justify-start mb-3"><div class="bg-gray-100 text-gray-700 px-4 py-2 rounded-2xl rounded-tl-none max-w-[80%] text-sm shadow-sm">${msg.text}<div class="text-[0.6rem] text-gray-400 mt-1">${msg.time}</div></div></div>`;
                }
            });
        }
        chatBody.scrollTop = chatBody.scrollHeight; // Scroll en bas

    } catch (e) {
        console.error("Erreur historique chat:", e);
    }
}

// --- FONCTION CHAT AMÉLIORÉE (UX + Scroll + Gestion Erreur) ---

// Petit utilitaire pour scroller en bas automatiquement
function scrollToBottom() {
    const chatBody = document.getElementById('chat-messages');
    chatBody.scrollTo({
        top: chatBody.scrollHeight,
        behavior: 'smooth'
    });
}

async function sendMessage(e) {
    e.preventDefault();
    const input = document.getElementById('chat-input');
    const btn = document.querySelector('#chat-messages + form button'); // Le bouton d'envoi
    const msg = input.value.trim(); // Enlève les espaces inutiles
    
    if(!msg) return;

    const chatBody = document.getElementById('chat-messages');
    
    // 1. Afficher le message UTILISATEUR
    chatBody.innerHTML += `
        <div class="flex justify-end mb-3 animate-fade-enter">
            <div class="bg-brand-primary text-white px-4 py-2 rounded-2xl rounded-tr-none max-w-[80%] text-sm shadow-md">
                ${msg}
            </div>
        </div>`;
    
    input.value = ""; // Vider le champ
    input.disabled = true; // Bloquer le champ pendant l'envoi
    btn.disabled = true; // Bloquer le bouton
    scrollToBottom(); // Descendre
    
    try {
        // 2. Indicateur "En train d'écrire..."
        const loadingId = "typing-" + Date.now();
        chatBody.innerHTML += `
            <div id="${loadingId}" class="flex justify-start mb-3 animate-pulse">
                <div class="bg-gray-100 text-gray-500 px-4 py-2 rounded-2xl rounded-tl-none text-xs italic border border-gray-200">
                    <i class="fa-solid fa-circle-notch fa-spin mr-2 text-brand-primary"></i>
                    Ivan réfléchit...
                </div>
            </div>`;
        scrollToBottom();

        // 3. Envoi au Serveur (AVEC LE CONTEXTE) - CORRIGÉ
        const reponse = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                message: msg,
                context: currentChatContext // <<-- ENVOI DU CONTEXTE
            })
        });

        // Si le serveur renvoie une erreur (ex: 500 ou 404)
        if (!reponse.ok) throw new Error("Erreur serveur");
        
        const data = await reponse.json();

        // 4. Supprimer le chargement et afficher la RÉPONSE IA
        const loadingMsg = document.getElementById(loadingId);
        if(loadingMsg) loadingMsg.remove();

        // On détecte si c'est une réponse avec des chiffres (ex: Devis/BTU) pour la mettre en valeur
        const isTechnical = data.reply.includes('BTU') || data.reply.includes('€');
        const bubbleColor = isTechnical ? "bg-blue-50 border border-blue-100 text-blue-900" : "bg-gray-100 text-gray-700";

        chatBody.innerHTML += `
            <div class="flex justify-start mb-3 animate-fade-enter">
                <div class="${bubbleColor} px-4 py-2 rounded-2xl rounded-tl-none max-w-[85%] text-sm font-medium shadow-sm">
                    ${data.reply}
                </div>
            </div>`;
            
        scrollToBottom();

    } catch (error) {
        // GESTION D'ERREUR VISUELLE
        const loadingMsg = document.querySelector('[id^="typing-"]');
        if(loadingMsg) loadingMsg.remove();
        
        chatBody.innerHTML += `
            <div class="flex justify-center mb-3 animate-fade-enter">
                <div class="bg-red-50 text-red-500 px-3 py-1 rounded-full text-xs font-bold border border-red-100">
                    <i class="fa-solid fa-triangle-exclamation mr-1"></i> Erreur de connexion
                </div>
            </div>`;
        console.error("Erreur Chat :", error);
    } finally {
        // Quoi qu'il arrive, on réactive le formulaire
        input.disabled = false;
        btn.disabled = false;
        input.focus(); // Remettre le curseur dans le champ
        scrollToBottom();
    }
}

// --- GENERATION DEVIS (SIMULÉ) ---
function generateQuote() {
    const btn = document.getElementById('btn-generate-quote');
    const original = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Génération...';
    
    setTimeout(() => {
        btn.innerHTML = original;
        // Simulation téléchargement
        const link = document.createElement("a");
        link.href = "#";
        link.download = "Devis_MyAim_2025.pdf";
        // En vrai on utiliserait jsPDF, ici on simule le toast
        showToast("Devis PDF généré avec succès !", "success");
    }, 1500);
}

// --- LOGIQUE PRO (DASHBOARD) ---
function renderProDashboard(filterCategory = "Tous", filterLocation = "Toute l'île") {
    
    // --- PARTIE 1 : LES STATISTIQUES (Pilotage) ---
    const statsContainer = document.getElementById('pro-stats-container');
    
    // C'est ce bloc qui avait disparu !
    if (statsContainer) {
        // Le HTML des vraies stats
        const realStatsHTML = `<div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-fade-enter"><div onclick="openKpiDetails('views')" class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition group cursor-pointer active:scale-95"><div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Vues du Profil</p><div class="text-3xl font-black text-brand-dark group-hover:text-brand-primary transition">1,248</div><div class="text-xs text-green-600 font-bold mt-1 flex items-center"><i class="fa-solid fa-arrow-trend-up mr-1"></i> +12% ce mois</div></div><div class="h-12 w-12 rounded-xl bg-blue-50 text-brand-primary flex items-center justify-center text-xl group-hover:bg-brand-primary group-hover:text-white transition"><i class="fa-regular fa-eye"></i></div></div><div onclick="openKpiDetails('chantiers')" class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition group cursor-pointer active:scale-95"><div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Chantiers Actifs</p><div class="text-3xl font-black text-brand-accent">3</div><div class="text-xs text-gray-500 font-bold mt-1">Dont 1 en retard</div></div><div class="h-12 w-12 rounded-xl bg-orange-50 text-brand-accent flex items-center justify-center text-xl group-hover:bg-brand-accent group-hover:text-white transition"><i class="fa-solid fa-helmet-safety"></i></div></div><div onclick="openKpiDetails('clients')" class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition group cursor-pointer active:scale-95"><div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Base Clients</p><div class="text-3xl font-black text-brand-dark">42</div><div class="text-xs text-green-600 font-bold mt-1 flex items-center"><i class="fa-solid fa-plus mr-1"></i> 4 nouveaux</div></div><div class="h-12 w-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center text-xl group-hover:bg-green-600 group-hover:text-white transition"><i class="fa-solid fa-users"></i></div></div></div><div class="bg-white p-8 rounded-3xl shadow-pro border border-gray-100/50 relative overflow-hidden animate-fade-enter"><div class="flex justify-between items-end mb-6 relative z-10"><div><h4 class="text-lg font-bold text-brand-dark">Évolution Chiffre d'Affaires</h4><p class="text-sm text-gray-500">Comparatif Annuel</p></div><div class="text-right"><div class="text-3xl font-black text-brand-dark">32 450€</div><div class="text-xs text-green-600 font-bold bg-green-50 px-2 py-1 rounded-full inline-block">Objectif atteint à 85%</div></div></div><div class="relative h-64 w-full"><div class="absolute inset-0 grid grid-rows-4 gap-4 border-l border-b border-gray-100"><div class="border-t border-gray-50 border-dashed w-full h-full"></div><div class="border-t border-gray-50 border-dashed w-full h-full"></div><div class="border-t border-gray-50 border-dashed w-full h-full"></div><div class="border-t border-gray-50 border-dashed w-full h-full"></div></div><svg class="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100"><defs><linearGradient id="gradientCA" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" style="stop-color:#3b82f6;stop-opacity:0.2" /><stop offset="100%" style="stop-color:#3b82f6;stop-opacity:0" /></linearGradient></defs><path d="M0,100 L0,80 C20,70 40,90 60,40 S80,20 100,10 L100,100 Z" fill="url(#gradientCA)"></path><path d="M0,80 C20,70 40,90 60,40 S80,20 100,10" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"></path><circle cx="60" cy="40" r="1.5" fill="white" stroke="#2563eb" stroke-width="1" /><circle cx="100" cy="10" r="1.5" fill="#ea580c" stroke="white" stroke-width="1" /></svg><div class="absolute top-[5%] right-0 transform translate-x-2 -translate-y-full bg-brand-dark text-white text-xs font-bold px-2 py-1 rounded shadow-lg">Nov: 4800€<div class="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-brand-dark"></div></div></div><div class="flex justify-between text-xs text-gray-400 font-bold mt-2 px-1 uppercase tracking-wider"><span>Juil</span><span>Août</span><span>Sept</span><span>Oct</span><span>Nov</span><span>Déc (Prev)</span></div></div>`;
        
        // Logique Flou vs Net
        if (state.user.isPremium) {
            statsContainer.innerHTML = realStatsHTML;
        } else {
            statsContainer.innerHTML = `<div class="relative group cursor-not-allowed"><div class="filter blur-md opacity-40 select-none pointer-events-none grayscale transition duration-500">${realStatsHTML}</div><div class="absolute inset-0 flex flex-col items-center justify-center z-10"><div class="bg-white/90 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/50 text-center max-w-md transform transition hover:scale-105 duration-300"><div class="bg-brand-accent/10 h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-4 text-brand-accent text-3xl animate-pulse"><i class="fa-solid fa-lock"></i></div><h4 class="text-xl font-black text-brand-dark mb-2">Statistiques Verrouillées</h4><p class="text-gray-500 mb-6 text-sm">Accédez à vos performances.</p><button onclick="openPaymentModal('pro')" class="bg-brand-dark text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:bg-brand-primary transition flex items-center justify-center gap-2 w-full"><i class="fa-solid fa-unlock-keyhole"></i> Débloquer</button></div></div></div>`;
        }
    }

    // --- PARTIE 2 : LES CHANTIERS (Leads) ---
    const container = document.getElementById('pro-leads-container');
    if (!container) return;

    // CORRECTION BANNIÈRE : Si on est Premium (n'importe lequel), on cache la pub
    if (state.user.isPremium) hide('pro-upgrade-banner'); 
    else show('pro-upgrade-banner');

    const allJobs = JSON.parse(localStorage.getItem(DB_JOBS) || '[]');
    const jobs = allJobs.filter(job => { 
        const matchCat = filterCategory === "Tous" || job.category === filterCategory; 
        const matchLoc = filterLocation === "Toute l'île" || job.location.includes(filterLocation.split(' ')[0]); 
        return matchCat && matchLoc; 
    });

    if (jobs.length === 0) { 
        container.innerHTML = '<div class="text-center p-8 text-gray-500">Aucun chantier trouvé.</div>'; 
        return; 
    }

    container.innerHTML = jobs.map(job => {
        let actionBlock;
        const userPlan = state.user.subscriptionPlan || 'free'; 
        const isBigProject = parseInt(job.budget) > 5000; 

        // CAS 1 : Gros Chantier (>5000) et Pas Elite
        if (isBigProject && userPlan !== 'elite') {
             actionBlock = `<div class="bg-gray-900 p-4 rounded-2xl border border-gray-700 w-full mt-4 flex items-center justify-between relative overflow-hidden"><div class="absolute inset-0 bg-gradient-to-r from-yellow-500/10 to-transparent"></div><div class="flex items-center gap-3 text-white relative z-10"><div class="bg-yellow-500 text-black h-10 w-10 rounded-xl flex items-center justify-center"><i class="fa-solid fa-crown"></i></div><div><div class="text-sm font-bold text-yellow-500 uppercase tracking-wider">Réservé Élite</div><div class="text-xs text-gray-400">Projet > 5 000€</div></div></div><button onclick="openPaymentModal('elite')" class="relative z-10 bg-yellow-500 text-black px-4 py-2 rounded-lg font-bold text-sm hover:bg-yellow-400 transition shadow-lg animate-pulse">Upgrader (49€)</button></div>`;
        } 
        // CAS 2 : Premium (Artisan ou Elite) -> DÉBLOQUÉ
        else if (state.user.isPremium) { 
            actionBlock = `<div class="bg-green-50 p-4 rounded-2xl border border-green-200 w-full mt-4 animate-fade-enter"><div class="flex items-center justify-between"><div class="flex items-center gap-3"><div class="bg-green-200 text-green-700 h-10 w-10 rounded-xl flex items-center justify-center"><i class="fa-solid fa-user-check"></i></div><div><div class="font-bold text-brand-dark">${job.clientName || 'Client'}</div><div class="text-xs text-gray-600 select-all">0692 00 00 00 • ${job.clientId}</div></div></div><a href="tel:0692000000" class="bg-brand-success text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-green-700 transition shadow-sm flex items-center gap-2"><i class="fa-solid fa-phone"></i> Appeler</a></div></div>`; 
        } 
        // CAS 3 : Gratuit -> BLOQUÉ
        else { 
            actionBlock = `<div class="bg-gray-50 p-4 rounded-2xl border border-gray-200 w-full mt-4 flex items-center justify-between"><div class="flex items-center gap-3 text-gray-500"><div class="bg-gray-200 h-10 w-10 rounded-xl flex items-center justify-center"><i class="fa-solid fa-lock"></i></div><span class="text-sm font-medium">Contact masqué</span></div><button onclick="openPaymentModal('pro')" class="bg-brand-dark text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-brand-primary transition shadow-sm"><i class="fa-solid fa-unlock-keyhole mr-1"></i> Débloquer</button></div>`; 
        }

        return `<div class="bg-white rounded-3xl shadow-pro border border-gray-100/50 p-6 hover:shadow-md transition group mb-4"><div class="flex justify-between items-start mb-4"><div class="flex items-center gap-4"><div class="h-14 w-14 rounded-2xl bg-blue-50 text-brand-primary flex items-center justify-center text-xl">${getIconForCategory(job.category)}</div><div><div class="flex gap-2 mb-1"><span class="bg-blue-100 text-brand-primary text-[0.6rem] font-bold px-2 py-0.5 rounded uppercase tracking-wider">Nouveau</span><span class="text-gray-400 text-[0.6rem] font-bold px-2 py-0.5 border border-gray-100 rounded uppercase tracking-wider">${job.date}</span></div><h4 class="text-lg font-black text-brand-dark">${job.title}</h4></div></div><div class="text-right"><div class="text-brand-success font-black text-lg">${job.budget}€</div><div class="text-[0.6rem] uppercase font-bold text-gray-400">Budget Est.</div></div></div><div class="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-4 relative"><i class="fa-solid fa-quote-left text-2xl text-gray-200 absolute top-2 left-2"></i><p class="text-gray-700 text-sm relative z-10 pl-4 font-medium">"${job.desc || 'Pas de description.'}"</p></div><div class="flex items-center gap-2 text-xs font-bold text-gray-500 mb-2"><i class="fa-solid fa-location-dot text-brand-accent"></i> ${job.location}</div>${actionBlock}</div>`;
    }).join('');
}
function filterProLeads() { const cat = document.getElementById('pro-filter-category').value; const loc = document.getElementById('pro-filter-location').value; renderProDashboard(cat, loc); }
async function submitJob(e) { 
    e.preventDefault(); 
    
    // Création de l'objet Job
    const newJob = { 
        id: Date.now(), 
        clientId: state.user.email, 
        clientName: state.user.name, 
        title: document.getElementById('job-title').value, 
        category: document.getElementById('job-category').value, 
        budget: document.getElementById('job-budget').value, 
        desc: document.getElementById('job-desc').value, 
        location: state.user.location || "La Réunion", // On prend la ville du client
        status: "Ouvert", 
        views: 0, 
        contacts: 0, 
        date: new Date().toLocaleDateString() 
    }; 
    
    try {
        // ENVOI AU SERVEUR
        const response = await fetch('/api/jobs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newJob)
        });

        if (response.ok) {
            // Mise à jour locale pour affichage immédiat
            const allJobs = JSON.parse(localStorage.getItem(DB_JOBS) || '[]'); 
            allJobs.unshift(newJob); 
            localStorage.setItem(DB_JOBS, JSON.stringify(allJobs)); 
            
            closeModal('modal-post-job'); 
            showToast("Demande publiée avec succès !"); 
            
            // Vider le formulaire
            document.getElementById('form-post-job').reset();
            
            renderClientDashboard(); 
        } else {
            showToast("Erreur lors de l'envoi", "error");
        }
    } catch (err) {
        console.error(err);
        showToast("Erreur connexion serveur", "error");
    }
}
function openAuthModal(tab, role) { show('modal-auth'); switchAuthTab(tab); if(role) { for(r of document.getElementsByName('role')) if(r.value === role) r.checked = true; toggleRegisterFields(); } } 
function closeModal(id) { 
    hide(id); 
    // Correction : Réinitialiser le contexte chat si l'utilisateur ferme la modale
    if (id === 'modal-chat') {
        currentChatContext = "general"; 
        updateChatNotification(); 
    }
}
function switchAuthTab(tab) { if(tab === 'login') { show('form-login'); hide('form-register'); document.getElementById('auth-title').innerText="Connexion"; document.getElementById('tab-login').className="flex-1 py-3 rounded-lg font-bold text-brand-primary bg-white shadow-sm transition-all"; document.getElementById('tab-register').className="flex-1 py-3 rounded-lg font-bold text-gray-500 hover:text-gray-700 transition-all"; } else { hide('form-login'); show('form-register'); document.getElementById('auth-title').innerText="Créer un compte"; document.getElementById('tab-register').className="flex-1 py-3 rounded-lg font-bold text-brand-primary bg-white shadow-sm transition-all"; document.getElementById('tab-login').className="flex-1 py-3 rounded-lg font-bold text-gray-500 hover:text-gray-700 transition-all"; } }
function handleLogin(e) { e.preventDefault(); const email = document.getElementById('login-email').value; const password = document.getElementById('login-password').value; let users = JSON.parse(localStorage.getItem(DB_USERS) || '[]'); const foundUser = users.find(u => u.email === email && u.password === password); if (foundUser) { state.user = foundUser; localStorage.setItem(CURRENT_USER, JSON.stringify(foundUser)); finishAuth(true); } else { showToast("Erreur identifiants.", "error"); } }
function finishAuth(showWelcome = true) { 
    closeModal('modal-auth'); 
    updateNav(); 
    if(showWelcome) showToast(`Bienvenue, ${state.user.name} !`); 
    
    // REDIRECTION MULTI-PROFILS - CORRIGÉE ET UNIFORME
    if (state.user.role === 'admin') {
        renderAdminDashboard(); 
        navigateTo('page-dashboard-admin'); 
    }
    else if (state.user.role === 'seeker') {
        renderSeekerDashboard();
        navigateTo('page-dashboard-seeker');
    }
    else if (state.user.role === 'supplier') {
        renderSupplierDashboard();
        navigateTo('page-dashboard-supplier');
    }
    else if (state.user.role === 'client') { 
        renderClientDashboard(); 
        navigateTo('page-dashboard-client'); 
    } 
    else if (state.user.role === 'pro') { // CAS PRO CLAIR
        renderProDashboard();
        navigateTo('page-dashboard-pro'); 
    } 
    else { 
        navigateTo('page-home'); 
    } 
}
function logout() { localStorage.removeItem(CURRENT_USER); state.user = null; updateNav(); navigateTo('page-home'); showToast("Déconnexion réussie.", 'info'); }
function openProfileModal() { show('modal-profile'); }
function updateAvatarPreview(event) { document.getElementById('preview-avatar-edit').src = URL.createObjectURL(event.target.files[0]); }
function saveProfile(e) { e.preventDefault(); const newName = document.getElementById('profile-name-input').value; let updated = {...state.user}; updated.name = newName; const index = JSON.parse(localStorage.getItem(DB_USERS)).findIndex(u => u.email === updated.email); let users = JSON.parse(localStorage.getItem(DB_USERS)); users[index] = updated; localStorage.setItem(DB_USERS, JSON.stringify(users)); state.user = updated; localStorage.setItem(CURRENT_USER, JSON.stringify(updated)); closeModal('modal-profile'); showToast("Profil mis à jour."); updateNav(); }
function openPostJobModal() { show('modal-post-job'); }
// Variable pour savoir quel plan on achète

function openPaymentModal(type) { 
    if (type === 'elite') {
        selectedPlan = 'elite';
        document.getElementById('payment-price').innerText = '49.99€';
    } 
    else if (type === 'pro') {
        selectedPlan = 'artisan';
        document.getElementById('payment-price').innerText = '9.99€';
    } 
    else if (type === 'seeker') {
        selectedPlan = 'seeker';
        document.getElementById('payment-price').innerText = '2.99€';
    }
    else {
        selectedPlan = 'client';
        document.getElementById('payment-price').innerText = '4.99€';
    }
    show('modal-payment'); 
}

async function processPayment(e) { 
    e.preventDefault(); 
    const btn = e.target.querySelector('button'); 
    const original = btn.innerHTML; 
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin text-2xl"></i> Validation...'; 
    btn.disabled = true; 
    
    try {
        await new Promise(r => setTimeout(r, 1500));

        // ON ENVOIE LE PLAN AU SERVEUR
        const response = await fetch('/api/users/upgrade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                email: state.user.email,
                plan: selectedPlan 
            })
        });

        if (response.ok) {
            const data = await response.json();
            
            // Mise à jour locale
            state.user = data.user;
            localStorage.setItem(CURRENT_USER, JSON.stringify(state.user));
            
            let users = JSON.parse(localStorage.getItem(DB_USERS));
            const index = users.findIndex(u => u.email === state.user.email);
            if(index !== -1) users[index] = state.user;
            localStorage.setItem(DB_USERS, JSON.stringify(users));

            closeModal('modal-payment'); 
            showToast(`Félicitations ! Vous êtes membre ${selectedPlan.toUpperCase()}`); 
            
            updateNav();

            // --- PARTIE IMPORTANTE : RAFRAICHISSEMENT ---
            if (state.user.role === 'pro') renderProDashboard();
            if (state.user.role === 'seeker') renderSeekerDashboard();
            if (state.user.role === 'client') renderClientDashboard();
        } else {
            showToast("Erreur paiement", "error");
        }

    } catch (err) {
        console.error(err);
        showToast("Erreur connexion", "error");
    } finally {
        btn.innerHTML = original; 
        btn.disabled = false; 
    }
}
function searchPros() {
    const jobType = document.getElementById('search-job-type').value;
    const location = document.getElementById('search-location').value;
    const onlyRGE = document.getElementById('search-rge').checked;
    const container = document.getElementById('search-results-container');
    
    container.innerHTML = '<div class="text-center py-10"><i class="fa-solid fa-circle-notch fa-spin text-brand-primary text-3xl"></i></div>'; 

    setTimeout(() => {
        const allUsers = JSON.parse(localStorage.getItem(DB_USERS) || '[]');
        
        const results = allUsers.filter(user => {
            if (user.role !== 'pro') return false;
            const matchJob = (jobType === "Tous métiers") || (user.job === jobType);
            let matchLoc = true;
            if (location !== "Toute l'île") matchLoc = user.location === location;
            if (onlyRGE && !user.isRGE) return false;
            return matchJob && matchLoc;
        });

        container.innerHTML = ''; 
        if (results.length === 0) { 
            container.innerHTML = `<div class="text-center p-4 text-gray-500">Aucun artisan trouvé à ${location}.</div>`; 
        } else {
            results.forEach(pro => {
                // MODIFICATION ICI : On affiche TOUJOURS la carte complète (Premium ou pas)
                // On garde juste le badge RGE dynamique
                const rgeBadge = pro.isRGE ? `<span class="bg-green-100 text-green-800 text-[0.6rem] font-bold px-2 py-0.5 rounded ml-2" title="RGE"><i class="fa-solid fa-leaf"></i> RGE</span>` : '';
                
                const cardContent = `
                    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-4 flex items-center justify-between animate-fade-enter hover:shadow-md transition">
                        <div class="flex items-center gap-4">
                            <img src="${pro.avatar}" class="h-12 w-12 rounded-full object-cover border-2 border-gray-100">
                            <div>
                                <h4 class="font-bold text-brand-dark flex items-center flex-wrap gap-1">
                                    ${pro.name} ${rgeBadge}
                                </h4>
                                <div class="text-xs text-gray-500">${pro.job} • ${pro.location}</div>
                                <div class="text-xs text-brand-accent mt-1"><i class="fa-solid fa-star"></i> ${pro.rating} (${pro.reviews} avis)</div>
                            </div>
                        </div>
                        <button onclick="openProDetails(${pro.id})" class="bg-brand-primary text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-800 transition shadow-lg active:scale-95">
                            Voir le profil
                        </button>
                    </div>
                `;
                container.innerHTML += cardContent;
            });
            // Affichage de l'information sur les coordonnées masquées
            if(!state.user.isPremium) container.innerHTML += `<div class="text-center mt-4 text-xs text-gray-500 font-medium"><i class="fa-solid fa-info-circle text-brand-primary"></i> Abonnez-vous pour voir les coordonnées complètes.</div>`;
        }
    }, 500);
}

// Fonction pour charger l'historique et ouvrir la fenêtre
async function openChat(proName) {
    closeModal('modal-pro-details'); // Ferme la fiche artisan
    
    const chatTitle = document.getElementById('chat-title-name');
    if(chatTitle) chatTitle.innerText = proName;
    
    const chatBody = document.getElementById('chat-messages');
    chatBody.innerHTML = '<div class="text-center mt-10"><i class="fa-solid fa-circle-notch fa-spin text-brand-primary"></i> Chargement...</div>';
    
    show('modal-chat');

    try {
        // On récupère l'historique depuis le serveur
        const response = await fetch('/api/chat');
        const history = await response.json();
        
        chatBody.innerHTML = `<div class="flex justify-center mb-4"><span class="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">Conversation sauvegardée</span></div>`;

        // Si l'historique est vide, message de bienvenue par défaut
        if (history.length === 0) {
            chatBody.innerHTML += `<div class="flex justify-start mb-3"><div class="bg-gray-100 text-gray-700 px-4 py-2 rounded-2xl rounded-tl-none max-w-[80%] text-sm">Bonjour, je suis l'IA de ${proName}. Comment puis-je vous aider ?</div></div>`;
        } else {
            // Sinon, on affiche tout l'historique
            history.forEach(msg => {
                if (msg.sender === 'user') {
                    chatBody.innerHTML += `<div class="flex justify-end mb-3"><div class="bg-brand-primary text-white px-4 py-2 rounded-2xl rounded-tr-none max-w-[80%] text-sm text-left shadow-sm">${msg.text}<div class="text-[0.6rem] text-blue-200 text-right mt-1">${msg.time}</div></div></div>`;
                } else {
                    chatBody.innerHTML += `<div class="flex justify-start mb-3"><div class="bg-gray-100 text-gray-700 px-4 py-2 rounded-2xl rounded-tl-none max-w-[80%] text-sm shadow-sm">${msg.text}<div class="text-[0.6rem] text-gray-400 mt-1">${msg.time}</div></div></div>`;
                }
            });
        }
        chatBody.scrollTop = chatBody.scrollHeight; // Scroll en bas

    } catch (e) {
        console.error("Erreur historique chat:", e);
    }
}

// --- FONCTION CHAT AMÉLIORÉE (UX + Scroll + Gestion Erreur) ---

// Petit utilitaire pour scroller en bas automatiquement
function scrollToBottom() {
    const chatBody = document.getElementById('chat-messages');
    chatBody.scrollTo({
        top: chatBody.scrollHeight,
        behavior: 'smooth'
    });
}

async function sendMessage(e) {
    e.preventDefault();
    const input = document.getElementById('chat-input');
    const btn = document.querySelector('#chat-messages + form button'); // Le bouton d'envoi
    const msg = input.value.trim(); // Enlève les espaces inutiles
    
    if(!msg) return;

    const chatBody = document.getElementById('chat-messages');
    
    // 1. Afficher le message UTILISATEUR
    chatBody.innerHTML += `
        <div class="flex justify-end mb-3 animate-fade-enter">
            <div class="bg-brand-primary text-white px-4 py-2 rounded-2xl rounded-tr-none max-w-[80%] text-sm shadow-md">
                ${msg}
            </div>
        </div>`;
    
    input.value = ""; // Vider le champ
    input.disabled = true; // Bloquer le champ pendant l'envoi
    btn.disabled = true; // Bloquer le bouton
    scrollToBottom(); // Descendre
    
    try {
        // 2. Indicateur "En train d'écrire..."
        const loadingId = "typing-" + Date.now();
        chatBody.innerHTML += `
            <div id="${loadingId}" class="flex justify-start mb-3 animate-pulse">
                <div class="bg-gray-100 text-gray-500 px-4 py-2 rounded-2xl rounded-tl-none text-xs italic border border-gray-200">
                    <i class="fa-solid fa-circle-notch fa-spin mr-2 text-brand-primary"></i>
                    Ivan réfléchit...
                </div>
            </div>`;
        scrollToBottom();

        // 3. Envoi au Serveur (AVEC LE CONTEXTE) - CORRIGÉ
        const reponse = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                message: msg,
                context: currentChatContext // <<-- ENVOI DU CONTEXTE
            })
        });

        // Si le serveur renvoie une erreur (ex: 500 ou 404)
        if (!reponse.ok) throw new Error("Erreur serveur");
        
        const data = await reponse.json();

        // 4. Supprimer le chargement et afficher la RÉPONSE IA
        const loadingMsg = document.getElementById(loadingId);
        if(loadingMsg) loadingMsg.remove();

        // On détecte si c'est une réponse avec des chiffres (ex: Devis/BTU) pour la mettre en valeur
        const isTechnical = data.reply.includes('BTU') || data.reply.includes('€');
        const bubbleColor = isTechnical ? "bg-blue-50 border border-blue-100 text-blue-900" : "bg-gray-100 text-gray-700";

        chatBody.innerHTML += `
            <div class="flex justify-start mb-3 animate-fade-enter">
                <div class="${bubbleColor} px-4 py-2 rounded-2xl rounded-tl-none max-w-[85%] text-sm font-medium shadow-sm">
                    ${data.reply}
                </div>
            </div>`;
            
        scrollToBottom();

    } catch (error) {
        // GESTION D'ERREUR VISUELLE
        const loadingMsg = document.querySelector('[id^="typing-"]');
        if(loadingMsg) loadingMsg.remove();
        
        chatBody.innerHTML += `
            <div class="flex justify-center mb-3 animate-fade-enter">
                <div class="bg-red-50 text-red-500 px-3 py-1 rounded-full text-xs font-bold border border-red-100">
                    <i class="fa-solid fa-triangle-exclamation mr-1"></i> Erreur de connexion
                </div>
            </div>`;
        console.error("Erreur Chat :", error);
    } finally {
        // Quoi qu'il arrive, on réactive le formulaire
        input.disabled = false;
        btn.disabled = false;
        input.focus(); // Remettre le curseur dans le champ
        scrollToBottom();
    }
}

// --- GENERATION DEVIS (SIMULÉ) ---
function generateQuote() {
    const btn = document.getElementById('btn-generate-quote');
    const original = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Génération...';
    
    setTimeout(() => {
        btn.innerHTML = original;
        // Simulation téléchargement
        const link = document.createElement("a");
        link.href = "#";
        link.download = "Devis_MyAim_2025.pdf";
        // En vrai on utiliserait jsPDF, ici on simule le toast
        showToast("Devis PDF généré avec succès !", "success");
    }, 1500);
}

// --- LOGIQUE PRO (DASHBOARD) ---
function renderProDashboard(filterCategory = "Tous", filterLocation = "Toute l'île") {
    
    // --- PARTIE 1 : LES STATISTIQUES (Pilotage) ---
    const statsContainer = document.getElementById('pro-stats-container');
    
    // C'est ce bloc qui avait disparu !
    if (statsContainer) {
        // Le HTML des vraies stats
        const realStatsHTML = `<div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-fade-enter"><div onclick="openKpiDetails('views')" class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition group cursor-pointer active:scale-95"><div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Vues du Profil</p><div class="text-3xl font-black text-brand-dark group-hover:text-brand-primary transition">1,248</div><div class="text-xs text-green-600 font-bold mt-1 flex items-center"><i class="fa-solid fa-arrow-trend-up mr-1"></i> +12% ce mois</div></div><div class="h-12 w-12 rounded-xl bg-blue-50 text-brand-primary flex items-center justify-center text-xl group-hover:bg-brand-primary group-hover:text-white transition"><i class="fa-regular fa-eye"></i></div></div><div onclick="openKpiDetails('chantiers')" class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition group cursor-pointer active:scale-95"><div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Chantiers Actifs</p><div class="text-3xl font-black text-brand-accent">3</div><div class="text-xs text-gray-500 font-bold mt-1">Dont 1 en retard</div></div><div class="h-12 w-12 rounded-xl bg-orange-50 text-brand-accent flex items-center justify-center text-xl group-hover:bg-brand-accent group-hover:text-white transition"><i class="fa-solid fa-helmet-safety"></i></div></div><div onclick="openKpiDetails('clients')" class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between hover:shadow-md transition group cursor-pointer active:scale-95"><div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Base Clients</p><div class="text-3xl font-black text-brand-dark">42</div><div class="text-xs text-green-600 font-bold mt-1 flex items-center"><i class="fa-solid fa-plus mr-1"></i> 4 nouveaux</div></div><div class="h-12 w-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center text-xl group-hover:bg-green-600 group-hover:text-white transition"><i class="fa-solid fa-users"></i></div></div></div><div class="bg-white p-8 rounded-3xl shadow-pro border border-gray-100/50 relative overflow-hidden animate-fade-enter"><div class="flex justify-between items-end mb-6 relative z-10"><div><h4 class="text-lg font-bold text-brand-dark">Évolution Chiffre d'Affaires</h4><p class="text-sm text-gray-500">Comparatif Annuel</p></div><div class="text-right"><div class="text-3xl font-black text-brand-dark">32 450€</div><div class="text-xs text-green-600 font-bold bg-green-50 px-2 py-1 rounded-full inline-block">Objectif atteint à 85%</div></div></div><div class="relative h-64 w-full"><div class="absolute inset-0 grid grid-rows-4 gap-4 border-l border-b border-gray-100"><div class="border-t border-gray-50 border-dashed w-full h-full"></div><div class="border-t border-gray-50 border-dashed w-full h-full"></div><div class="border-t border-gray-50 border-dashed w-full h-full"></div><div class="border-t border-gray-50 border-dashed w-full h-full"></div></div><svg class="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100"><defs><linearGradient id="gradientCA" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" style="stop-color:#3b82f6;stop-opacity:0.2" /><stop offset="100%" style="stop-color:#3b82f6;stop-opacity:0" /></linearGradient></defs><path d="M0,100 L0,80 C20,70 40,90 60,40 S80,20 100,10 L100,100 Z" fill="url(#gradientCA)"></path><path d="M0,80 C20,70 40,90 60,40 S80,20 100,10" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"></path><circle cx="60" cy="40" r="1.5" fill="white" stroke="#2563eb" stroke-width="1" /><circle cx="100" cy="10" r="1.5" fill="#ea580c" stroke="white" stroke-width="1" /></svg><div class="absolute top-[5%] right-0 transform translate-x-2 -translate-y-full bg-brand-dark text-white text-xs font-bold px-2 py-1 rounded shadow-lg">Nov: 4800€<div class="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-brand-dark"></div></div></div><div class="flex justify-between text-xs text-gray-400 font-bold mt-2 px-1 uppercase tracking-wider"><span>Juil</span><span>Août</span><span>Sept</span><span>Oct</span><span>Nov</span><span>Déc (Prev)</span></div></div>`;
        
        // Logique Flou vs Net
        if (state.user.isPremium) {
            statsContainer.innerHTML = realStatsHTML;
        } else {
            statsContainer.innerHTML = `<div class="relative group cursor-not-allowed"><div class="filter blur-md opacity-40 select-none pointer-events-none grayscale transition duration-500">${realStatsHTML}</div><div class="absolute inset-0 flex flex-col items-center justify-center z-10"><div class="bg-white/90 backdrop-blur-sm p-8 rounded-3xl shadow-2xl border border-white/50 text-center max-w-md transform transition hover:scale-105 duration-300"><div class="bg-brand-accent/10 h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-4 text-brand-accent text-3xl animate-pulse"><i class="fa-solid fa-lock"></i></div><h4 class="text-xl font-black text-brand-dark mb-2">Statistiques Verrouillées</h4><p class="text-gray-500 mb-6 text-sm">Accédez à vos performances.</p><button onclick="openPaymentModal('pro')" class="bg-brand-dark text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:bg-brand-primary transition flex items-center justify-center gap-2 w-full"><i class="fa-solid fa-unlock-keyhole"></i> Débloquer</button></div></div></div>`;
        }
    }

    // --- PARTIE 2 : LES CHANTIERS (Leads) ---
    const container = document.getElementById('pro-leads-container');
    if (!container) return;

    // CORRECTION BANNIÈRE : Si on est Premium (n'importe lequel), on cache la pub
    if (state.user.isPremium) hide('pro-upgrade-banner'); 
    else show('pro-upgrade-banner');

    const allJobs = JSON.parse(localStorage.getItem(DB_JOBS) || '[]');
    const jobs = allJobs.filter(job => { 
        const matchCat = filterCategory === "Tous" || job.category === filterCategory; 
        const matchLoc = filterLocation === "Toute l'île" || job.location.includes(filterLocation.split(' ')[0]); 
        return matchCat && matchLoc; 
    });

    if (jobs.length === 0) { 
        container.innerHTML = '<div class="text-center p-8 text-gray-500">Aucun chantier trouvé.</div>'; 
        return; 
    }

    container.innerHTML = jobs.map(job => {
        let actionBlock;
        const userPlan = state.user.subscriptionPlan || 'free'; 
        const isBigProject = parseInt(job.budget) > 5000; 

        // CAS 1 : Gros Chantier (>5000) et Pas Elite
        if (isBigProject && userPlan !== 'elite') {
             actionBlock = `<div class="bg-gray-900 p-4 rounded-2xl border border-gray-700 w-full mt-4 flex items-center justify-between relative overflow-hidden"><div class="absolute inset-0 bg-gradient-to-r from-yellow-500/10 to-transparent"></div><div class="flex items-center gap-3 text-white relative z-10"><div class="bg-yellow-500 text-black h-10 w-10 rounded-xl flex items-center justify-center"><i class="fa-solid fa-crown"></i></div><div><div class="text-sm font-bold text-yellow-500 uppercase tracking-wider">Réservé Élite</div><div class="text-xs text-gray-400">Projet > 5 000€</div></div></div><button onclick="openPaymentModal('elite')" class="relative z-10 bg-yellow-500 text-black px-4 py-2 rounded-lg font-bold text-sm hover:bg-yellow-400 transition shadow-lg animate-pulse">Upgrader (49€)</button></div>`;
        } 
        // CAS 2 : Premium (Artisan ou Elite) -> DÉBLOQUÉ
        else if (state.user.isPremium) { 
            actionBlock = `<div class="bg-green-50 p-4 rounded-2xl border border-green-200 w-full mt-4 animate-fade-enter"><div class="flex items-center justify-between"><div class="flex items-center gap-3"><div class="bg-green-200 text-green-700 h-10 w-10 rounded-xl flex items-center justify-center"><i class="fa-solid fa-user-check"></i></div><div><div class="font-bold text-brand-dark">${job.clientName || 'Client'}</div><div class="text-xs text-gray-600 select-all">0692 00 00 00 • ${job.clientId}</div></div></div><a href="tel:0692000000" class="bg-brand-success text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-green-700 transition shadow-sm flex items-center gap-2"><i class="fa-solid fa-phone"></i> Appeler</a></div></div>`; 
        } 
        // CAS 3 : Gratuit -> BLOQUÉ
        else { 
            actionBlock = `<div class="bg-gray-50 p-4 rounded-2xl border border-gray-200 w-full mt-4 flex items-center justify-between"><div class="flex items-center gap-3 text-gray-500"><div class="bg-gray-200 h-10 w-10 rounded-xl flex items-center justify-center"><i class="fa-solid fa-lock"></i></div><span class="text-sm font-medium">Contact masqué</span></div><button onclick="openPaymentModal('pro')" class="bg-brand-dark text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-brand-primary transition shadow-sm"><i class="fa-solid fa-unlock-keyhole mr-1"></i> Débloquer</button></div>`; 
        }

        return `<div class="bg-white rounded-3xl shadow-pro border border-gray-100/50 p-6 hover:shadow-md transition group mb-4"><div class="flex justify-between items-start mb-4"><div class="flex items-center gap-4"><div class="h-14 w-14 rounded-2xl bg-blue-50 text-brand-primary flex items-center justify-center text-xl">${getIconForCategory(job.category)}</div><div><div class="flex gap-2 mb-1"><span class="bg-blue-100 text-brand-primary text-[0.6rem] font-bold px-2 py-0.5 rounded uppercase tracking-wider">Nouveau</span><span class="text-gray-400 text-[0.6rem] font-bold px-2 py-0.5 border border-gray-100 rounded uppercase tracking-wider">${job.date}</span></div><h4 class="text-lg font-black text-brand-dark">${job.title}</h4></div></div><div class="text-right"><div class="text-brand-success font-black text-lg">${job.budget}€</div><div class="text-[0.6rem] uppercase font-bold text-gray-400">Budget Est.</div></div></div><div class="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-4 relative"><i class="fa-solid fa-quote-left text-2xl text-gray-200 absolute top-2 left-2"></i><p class="text-gray-700 text-sm relative z-10 pl-4 font-medium">"${job.desc || 'Pas de description.'}"</p></div><div class="flex items-center gap-2 text-xs font-bold text-gray-500 mb-2"><i class="fa-solid fa-location-dot text-brand-accent"></i> ${job.location}</div>${actionBlock}</div>`;
    }).join('');
}
function filterProLeads() { const cat = document.getElementById('pro-filter-category').value; const loc = document.getElementById('pro-filter-location').value; renderProDashboard(cat, loc); }
async function submitJob(e) { 
    e.preventDefault(); 
    
    // Création de l'objet Job
    const newJob = { 
        id: Date.now(), 
        clientId: state.user.email, 
        clientName: state.user.name, 
        title: document.getElementById('job-title').value, 
        category: document.getElementById('job-category').value, 
        budget: document.getElementById('job-budget').value, 
        desc: document.getElementById('job-desc').value, 
        location: state.user.location || "La Réunion", // On prend la ville du client
        status: "Ouvert", 
        views: 0, 
        contacts: 0, 
        date: new Date().toLocaleDateString() 
    }; 
    
    try {
        // ENVOI AU SERVEUR
        const response = await fetch('/api/jobs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newJob)
        });

        if (response.ok) {
            // Mise à jour locale pour affichage immédiat
            const allJobs = JSON.parse(localStorage.getItem(DB_JOBS) || '[]'); 
            allJobs.unshift(newJob); 
            localStorage.setItem(DB_JOBS, JSON.stringify(allJobs)); 
            
            closeModal('modal-post-job'); 
            showToast("Demande publiée avec succès !"); 
            
            // Vider le formulaire
            document.getElementById('form-post-job').reset();
            
            renderClientDashboard(); 
        } else {
            showToast("Erreur lors de l'envoi", "error");
        }
    } catch (err) {
        console.error(err);
        showToast("Erreur connexion serveur", "error");
    }
}
function openAuthModal(tab, role) { show('modal-auth'); switchAuthTab(tab); if(role) { for(r of document.getElementsByName('role')) if(r.value === role) r.checked = true; toggleRegisterFields(); } } 
function closeModal(id) { 
    hide(id); 
    // Correction : Réinitialiser le contexte chat si l'utilisateur ferme la modale
    if (id === 'modal-chat') {
        currentChatContext = "general"; 
        updateChatNotification(); 
    }
}
function switchAuthTab(tab) { if(tab === 'login') { show('form-login'); hide('form-register'); document.getElementById('auth-title').innerText="Connexion"; document.getElementById('tab-login').className="flex-1 py-3 rounded-lg font-bold text-brand-primary bg-white shadow-sm transition-all"; document.getElementById('tab-register').className="flex-1 py-3 rounded-lg font-bold text-gray-500 hover:text-gray-700 transition-all"; } else { hide('form-login'); show('form-register'); document.getElementById('auth-title').innerText="Créer un compte"; document.getElementById('tab-register').className="flex-1 py-3 rounded-lg font-bold text-brand-primary bg-white shadow-sm transition-all"; document.getElementById('tab-login').className="flex-1 py-3 rounded-lg font-bold text-gray-500 hover:text-gray-700 transition-all"; } }
function handleLogin(e) { e.preventDefault(); const email = document.getElementById('login-email').value; const password = document.getElementById('login-password').value; let users = JSON.parse(localStorage.getItem(DB_USERS) || '[]'); const foundUser = users.find(u => u.email === email && u.password === password); if (foundUser) { state.user = foundUser; localStorage.setItem(CURRENT_USER, JSON.stringify(foundUser)); finishAuth(true); } else { showToast("Erreur identifiants.", "error"); } }
function finishAuth(showWelcome = true) { 
    closeModal('modal-auth'); 
    updateNav(); 
    if(showWelcome) showToast(`Bienvenue, ${state.user.name} !`); 
    
    // REDIRECTION MULTI-PROFILS - CORRIGÉE ET UNIFORME
    if (state.user.role === 'admin') {
        renderAdminDashboard(); 
        navigateTo('page-dashboard-admin'); 
    }
    else if (state.user.role === 'seeker') {
        renderSeekerDashboard();
        navigateTo('page-dashboard-seeker');
    }
    else if (state.user.role === 'supplier') {
        renderSupplierDashboard();
        navigateTo('page-dashboard-supplier');
    }
    else if (state.user.role === 'client') { 
        renderClientDashboard(); 
        navigateTo('page-dashboard-client'); 
    } 
    else if (state.user.role === 'pro') { // CAS PRO CLAIR
        renderProDashboard();
        navigateTo('page-dashboard-pro'); 
    } 
    else { 
        navigateTo('page-home'); 
    } 
}
function logout() { localStorage.removeItem(CURRENT_USER); state.user = null; updateNav(); navigateTo('page-home'); showToast("Déconnexion réussie.", 'info'); }
function openProfileModal() { show('modal-profile'); }
function updateAvatarPreview(event) { document.getElementById('preview-avatar-edit').src = URL.createObjectURL(event.target.files[0]); }
function saveProfile(e) { e.preventDefault(); const newName = document.getElementById('profile-name-input').value; let updated = {...state.user}; updated.name = newName; const index = JSON.parse(localStorage.getItem(DB_USERS)).findIndex(u => u.email === updated.email); let users = JSON.parse(localStorage.getItem(DB_USERS)); users[index] = updated; localStorage.setItem(DB_USERS, JSON.stringify(users)); state.user = updated; localStorage.setItem(CURRENT_USER, JSON.stringify(updated)); closeModal('modal-profile'); showToast("Profil mis à jour."); updateNav(); }
function openPostJobModal() { show('modal-post-job'); }
// Variable pour savoir quel plan on achète 

function openPaymentModal(type) { 
    if (type === 'elite') {
        selectedPlan = 'elite';
        document.getElementById('payment-price').innerText = '49.99€';
    } 
    else if (type === 'pro') {
        selectedPlan = 'artisan';
        document.getElementById('payment-price').innerText = '9.99€';
    } 
    else if (type === 'seeker') {
        selectedPlan = 'seeker';
        document.getElementById('payment-price').innerText = '2.99€';
    }
    else {
        selectedPlan = 'client';
        document.getElementById('payment-price').innerText = '4.99€';
    }
    show('modal-payment'); 
}

async function processPayment(e) { 
    e.preventDefault(); 
    const btn = e.target.querySelector('button'); 
    const original = btn.innerHTML; 
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin text-2xl"></i> Validation...'; 
    btn.disabled = true; 
    
    try {
        await new Promise(r => setTimeout(r, 1500));

        // ON ENVOIE LE PLAN AU SERVEUR
        const response = await fetch('/api/users/upgrade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                email: state.user.email,
                plan: selectedPlan 
            })
        });

        if (response.ok) {
            const data = await response.json();
            
            // Mise à jour locale
            state.user = data.user;
            localStorage.setItem(CURRENT_USER, JSON.stringify(state.user));
            
            let users = JSON.parse(localStorage.getItem(DB_USERS));
            const index = users.findIndex(u => u.email === state.user.email);
            if(index !== -1) users[index] = state.user;
            localStorage.setItem(DB_USERS, JSON.stringify(users));

            closeModal('modal-payment'); 
            showToast(`Félicitations ! Vous êtes membre ${selectedPlan.toUpperCase()}`); 
            
            updateNav();

            // --- PARTIE IMPORTANTE : RAFRAICHISSEMENT ---
            if (state.user.role === 'pro') renderProDashboard();
            if (state.user.role === 'seeker') renderSeekerDashboard();
            if (state.user.role === 'client') renderClientDashboard();
        } else {
            showToast("Erreur paiement", "error");
        }

    } catch (err) {
        console.error(err);
        showToast("Erreur connexion", "error");
    } finally {
        btn.innerHTML = original; 
        btn.disabled = false; 
    }
}
function searchPros() {
    const jobType = document.getElementById('search-job-type').value;
    const location = document.getElementById('search-location').value;
    const onlyRGE = document.getElementById('search-rge').checked;
    const container = document.getElementById('search-results-container');
    
    container.innerHTML = '<div class="text-center py-10"><i class="fa-solid fa-circle-notch fa-spin text-brand-primary text-3xl"></i></div>'; 

    setTimeout(() => {
        const allUsers = JSON.parse(localStorage.getItem(DB_USERS) || '[]');
        
        const results = allUsers.filter(user => {
            if (user.role !== 'pro') return false;
            const matchJob = (jobType === "Tous métiers") || (user.job === jobType);
            let matchLoc = true;
            if (location !== "Toute l'île") matchLoc = user.location === location;
            if (onlyRGE && !user.isRGE) return false;
            return matchJob && matchLoc;
        });

        container.innerHTML = ''; 
        if (results.length === 0) { 
            container.innerHTML = `<div class="text-center p-4 text-gray-500">Aucun artisan trouvé à ${location}.</div>`; 
        } else {
            results.forEach(pro => {
                // MODIFICATION ICI : On affiche TOUJOURS la carte complète (Premium ou pas)
                // On garde juste le badge RGE dynamique
                const rgeBadge = pro.isRGE ? `<span class="bg-green-100 text-green-800 text-[0.6rem] font-bold px-2 py-0.5 rounded ml-2" title="RGE"><i class="fa-solid fa-leaf"></i> RGE</span>` : '';
                
                const cardContent = `
                    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-4 flex items-center justify-between animate-fade-enter hover:shadow-md transition">
                        <div class="flex items-center gap-4">
                            <img src="${pro.avatar}" class="h-12 w-12 rounded-full object-cover border-2 border-gray-100">
                            <div>
                                <h4 class="font-bold text-brand-dark flex items-center flex-wrap gap-1">
                                    ${pro.name} ${rgeBadge}
                                </h4>
                                <div class="text-xs text-gray-500">${pro.job} • ${pro.location}</div>
                                <div class="text-xs text-brand-accent mt-1"><i class="fa-solid fa-star"></i> ${pro.rating} (${pro.reviews} avis)</div>
                            </div>
                        </div>
                        <button onclick="openProDetails(${pro.id})" class="bg-brand-primary text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-800 transition shadow-lg active:scale-95">
                            Voir le profil
                        </button>
                    </div>
                `;
                container.innerHTML += cardContent;
            });
            // Affichage de l'information sur les coordonnées masquées
            if(!state.user.isPremium) container.innerHTML += `<div class="text-center mt-4 text-xs text-gray-500 font-medium"><i class="fa-solid fa-info-circle text-brand-primary"></i> Abonnez-vous pour voir les coordonnées complètes.</div>`;
        }
    }, 500);
}

// --- OPEN PRO DETAILS + CHAT BUTTON ---
function openProDetails(proId) {
    const modalContent = document.getElementById('modal-pro-content');
    if (!modalContent) { alert("Erreur HTML: modal-pro-details manquant"); return; }
    const allUsers = JSON.parse(localStorage.getItem(DB_USERS) || '[]');
    const pro = allUsers.find(u => u.id === proId);
    if(!pro) return;

    // BADGE RGE dans la modale
    const rgeBadge = pro.isRGE ? `<span class="inline-flex items-center gap-1 bg-green-50 text-green-700 border border-green-200 px-2 py-1 rounded-lg text-xs font-bold mb-2"><i class="fa-solid fa-leaf"></i> Artisan RGE</span>` : '';

    modalContent.innerHTML = `
        <div class="text-center mb-6">
            <div class="relative inline-block">
                <img src="${pro.avatar}" class="h-24 w-24 rounded-full object-cover border-4 border-white shadow-lg">
                <div class="absolute bottom-0 right-0 bg-green-500 h-5 w-5 rounded-full border-2 border-white"></div>
            </div>
            <h3 class="text-2xl font-black text-brand-dark mt-3">${pro.name}</h3>
            <p class="text-gray-500 font-medium mb-2">${pro.job} • ${pro.location}</p>
            ${rgeBadge}
        </div>
        <div class="grid grid-cols-3 gap-2 mb-6">
            <div class="bg-blue-50 p-3 rounded-xl text-center border border-blue-100"><div class="text-lg font-black text-brand-primary">${pro.rating}</div><div class="text-[0.6rem] uppercase font-bold text-gray-400">Note</div></div>
            <div class="bg-orange-50 p-3 rounded-xl text-center border border-orange-100"><div class="text-lg font-black text-brand-accent">${pro.price || '€€'}</div><div class="text-[0.6rem] uppercase font-bold text-gray-400">Prix</div></div>
            <div class="bg-green-50 p-3 rounded-xl text-center border border-green-100"><div class="text-sm font-black text-green-600 mt-1">${pro.speed || 'Standard'}</div><div class="text-[0.6rem] uppercase font-bold text-gray-400 mt-1">Délai</div></div>
        </div>
        <div class="border-t border-gray-100 pt-4">
            <h4 class="font-bold text-brand-dark mb-2">Derniers Avis (${pro.reviews})</h4>
            <div class="space-y-3"><div class="bg-gray-50 p-3 rounded-xl"><div class="flex justify-between text-xs mb-1 font-bold"><span>Client Vérifié</span><span class="text-brand-accent">★★★★★</span></div><p class="text-xs text-gray-600">"Très bon travail, propre et soigné."</p></div></div>
        </div>
        <div class="mt-8 flex gap-3">
            <a href="tel:0692000000" class="flex-1 bg-brand-primary text-white py-3 rounded-xl font-bold text-center hover:bg-blue-800 transition shadow-lg flex items-center justify-center gap-2"><i class="fa-solid fa-phone"></i> Appeler</a>
            <button onclick="openChat('${pro.name}')" class="flex-1 bg-white text-brand-dark border border-gray-200 py-3 rounded-xl font-bold text-center hover:bg-gray-50 transition"><i class="fa-solid fa-comment-dots mr-2"></i> Message</button>
        </div>
    `;
    show('modal-pro-details');
}

function openKpiDetails(type) {
    const modalContent = document.getElementById('modal-kpi-content');
    if (!modalContent) return;
    let title = ""; let contentHtml = "";
    if (type === 'views') { title = "Historique des Vues"; contentHtml = `<div class="space-y-3"><div class="flex justify-between items-center p-4 bg-gray-50 rounded-xl border border-gray-100"><div class="font-bold text-brand-dark">Novembre</div><div class="flex items-center gap-4"><span class="text-xs font-bold text-green-600 bg-white px-2 py-1 rounded shadow-sm border border-gray-100">+12%</span><span class="text-lg font-black text-brand-primary w-16 text-right">1248</span></div></div></div>`; } 
    else if (type === 'chantiers') { title = "Suivi Financier des Chantiers"; const chantiers = [{ client: "Mme HOARAU Marie", project: "Installation VRV", total: 12000, paid: 4000 }, { client: "M. PAYET Lucas", project: "Dépannage Fuite", total: 150, paid: 150 }, { client: "Mme FONTAINE Lea", project: "Rénovation SDB", total: 4500, paid: 0 }]; contentHtml = `<div class="space-y-4">` + chantiers.map(s => { const p = Math.round((s.paid/s.total)*100); return `<div class="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm"><div class="flex justify-between items-start mb-3"><div><div class="font-black text-brand-dark text-lg">${s.client}</div><div class="text-xs text-gray-500 font-bold uppercase tracking-wider">${s.project}</div></div><div class="text-right"><div class="font-bold text-brand-dark">${s.paid}€ <span class="text-gray-400 text-xs font-normal">/ ${s.total}€</span></div><div class="text-xs font-bold ${p===100?'text-green-600':'text-orange-500'}">${p===100?'Payé':'Acompte'}</div></div></div><div class="relative w-full h-4 bg-gray-100 rounded-full overflow-hidden"><div class="absolute top-0 left-0 h-full ${p===100?'bg-green-500':'bg-brand-primary'} transition-all" style="width: ${p}%"></div><div class="absolute inset-0 flex items-center justify-center text-[0.6rem] font-bold text-brand-dark z-10 mix-blend-multiply">${p}%</div></div></div>` }).join('') + `</div>`; }
    else if (type === 'clients') { title = "Ma Base Clients"; contentHtml = `<div class="bg-blue-50 p-4 rounded-xl border border-blue-100 text-center mb-4"><div class="text-3xl font-black text-brand-primary">42</div><div class="text-xs text-blue-800 font-bold uppercase">Clients total</div></div>`; }
    document.getElementById('modal-kpi-title').innerText = title; modalContent.innerHTML = contentHtml; show('modal-kpi-details');
}
// --- FONCTION UTILITAIRE (ICÔNES) ---
function getIconForCategory(cat) {
    // Sécurité : si la catégorie est vide
    if (!cat) return '<i class="fa-solid fa-helmet-safety"></i>';
    
    if(cat.includes('Clim')) return '<i class="fa-solid fa-snowflake"></i>';
    if(cat.includes('Plomb')) return '<i class="fa-solid fa-faucet-drip"></i>';
    if(cat.includes('Elec')) return '<i class="fa-solid fa-bolt"></i>';
    if(cat.includes('Maçon')) return '<i class="fa-solid fa-trowel-bricks"></i>';
    
    // Icône par défaut
    return '<i class="fa-solid fa-helmet-safety"></i>';
}
// --- LOGIQUE ADMINISTRATEUR ---

async function renderAdminDashboard() {
    // 1. Récupérer les données fraîches depuis l'API Admin
    try {
        const response = await fetch('/api/admin/stats');
        const data = await response.json();
        
        // 2. Afficher les KPI (Cartes du haut)
        const kpiContainer = document.getElementById('admin-kpi-container');
        kpiContainer.innerHTML = `
            <div class="bg-gray-800 p-6 rounded-2xl border border-gray-700"><div class="text-gray-400 text-xs font-bold uppercase mb-2">Utilisateurs Total</div><div class="text-3xl font-black text-white">${data.stats.totalUsers}</div></div>
            <div class="bg-gray-800 p-6 rounded-2xl border border-gray-700"><div class="text-gray-400 text-xs font-bold uppercase mb-2">Chantiers Postés</div><div class="text-3xl font-black text-blue-400">${data.stats.totalJobs}</div></div>
            <div class="bg-gray-800 p-6 rounded-2xl border border-gray-700"><div class="text-gray-400 text-xs font-bold uppercase mb-2">Abonnés Premium</div><div class="text-3xl font-black text-yellow-500">${data.stats.premiumCount}</div></div>
            <div class="bg-gradient-to-br from-green-600 to-green-800 p-6 rounded-2xl border border-green-500 shadow-lg shadow-green-900/50"><div class="text-green-100 text-xs font-bold uppercase mb-2">Revenu Mensuel (Est.)</div><div class="text-3xl font-black text-white">${data.stats.revenue}€</div></div>
        `;

        // 3. Liste des Utilisateurs (Mise à jour Multi-Rôles)
        const usersList = document.getElementById('admin-users-list');
        usersList.innerHTML = data.users.map(u => {
            
            // --- GESTION DES BADGES RÔLES (C'est ici la nouveauté) ---
            let roleBadge = '';
            if (u.role === 'admin') {
                roleBadge = '<span class="bg-red-900 text-red-200 px-2 py-1 rounded text-xs font-bold border border-red-700">ADMIN</span>';
            } else if (u.role === 'pro') {
                roleBadge = '<span class="bg-blue-900 text-blue-200 px-2 py-1 rounded text-xs font-bold border border-blue-700">PRO</span>';
            } else if (u.role === 'seeker') {
                roleBadge = '<span class="bg-purple-900 text-purple-200 px-2 py-1 rounded text-xs font-bold border border-purple-700">CANDIDAT</span>';
            } else if (u.role === 'supplier') {
                roleBadge = '<span class="bg-orange-900 text-orange-200 px-2 py-1 rounded text-xs font-bold border border-orange-700">PARTENAIRE</span>';
            } else {
                roleBadge = '<span class="bg-gray-700 text-gray-300 px-2 py-1 rounded text-xs font-bold border border-gray-600">CLIENT</span>';
            }

            // Badge Premium
            const subBadge = u.isPremium ? '<span class="text-yellow-500 font-bold text-xs"><i class="fa-solid fa-crown mr-1"></i> ' + (u.subscriptionPlan || 'Premium') + '</span>' : '<span class="text-gray-600 text-xs">Gratuit</span>';
            
            // Gestion du statut Vérifié / Actions
            let statusIcon;
            if (u.role === 'pro') {
                if (u.isVerified) {
                    statusIcon = `<span class="text-green-400 text-xs font-bold flex items-center"><i class="fa-solid fa-circle-check mr-1"></i> Vérifié</span>`;
                } else {
                    statusIcon = `<button onclick="verifyUser('${u.email}')" class="bg-gray-700 hover:bg-green-600 text-gray-300 hover:text-white px-3 py-1 rounded text-xs transition font-bold border border-gray-600">Valider K-Bis</button>`;
                }
            } else if (u.role === 'supplier') {
                 statusIcon = `<span class="text-orange-400 text-xs font-bold"><i class="fa-solid fa-shop mr-1"></i> Magasin</span>`;
            } else if (u.role === 'seeker') {
                 statusIcon = `<span class="text-purple-400 text-xs font-bold"><i class="fa-solid fa-user-graduate mr-1"></i> CV En ligne</span>`;
            } else {
                statusIcon = '<span class="text-gray-600">-</span>';
            }

            // Bouton suppression (on ne peut pas supprimer l'admin)
            const deleteBtn = u.role === 'admin' ? '' : `<button onclick="deleteUser('${u.email}')" class="text-red-500 hover:text-white hover:bg-red-600 h-8 w-8 rounded-lg transition flex items-center justify-center ml-2"><i class="fa-solid fa-trash"></i></button>`;
            
            return `
                <tr class="hover:bg-gray-700/50 transition">
                    <td class="px-6 py-4"><div class="flex items-center gap-3"><img src="${u.avatar}" class="h-8 w-8 rounded-full bg-gray-600 border border-gray-500"><div class="font-bold text-white">${u.name}</div></div><div class="text-xs text-gray-500 ml-11">${u.email}</div></td>
                    <td class="px-6 py-4">${roleBadge}</td>
                    <td class="px-6 py-4">${subBadge}</td>
                    <td class="px-6 py-4">${statusIcon}</td>
                    <td class="px-6 py-4 text-right">${deleteBtn}</td>
                </tr>
            `;
        }).join('');

        // 4. Liste des Jobs (Flux Live)
        const jobsList = document.getElementById('admin-jobs-list');
        if (jobsList) {
            jobsList.innerHTML = data.jobs.slice(0, 5).map(job => `
                <div class="p-4 bg-gray-700 rounded-xl border border-gray-600">
                    <div class="text-xs text-gray-400 font-bold mb-1">${job.date}</div>
                    <div class="font-bold text-white text-sm">${job.title}</div>
                    <div class="text-xs text-blue-400">${job.clientName} (${job.budget}€)</div>
                </div>
            `).join('');
        }
        
    } catch (err) {   // <-- Bloc de gestion d'erreur nécessaire
        console.error("Erreur Dashboard Admin:", err);
        showToast("Impossible de charger les données admin", "error");
    }
}                     

// Fonction pour valider (qui manquait aussi)
async function verifyUser(email) {
    try {
        const response = await fetch(`/api/admin/verify/${email}`, { method: 'PUT' });
        if(response.ok) {
            showToast("Artisan validé avec succès !");
            renderAdminDashboard();
        } else { showToast("Erreur validation", "error"); }
    } catch (err) { console.error(err); showToast("Erreur serveur", "error"); }
}
async function deleteUser(email) {
    if(!confirm(`Êtes-vous sûr de vouloir supprimer définitivement ${email} ?\nCette action est irréversible.`)) return;

    try {
        const response = await fetch(`/api/admin/users/${email}`, { method: 'DELETE' });
        if(response.ok) {
            showToast("Utilisateur supprimé.");
            renderAdminDashboard(); // Rafraichir la liste
        } else {
            showToast("Erreur lors de la suppression", "error");
        }
    } catch (err) {
        console.error(err);
    }
}
// --- LOGIQUE CANDIDAT (SEEKER) ---
function renderSeekerDashboard() {
    const list = document.getElementById('seeker-views-list');
    if(!list) return;

    // Simulation : Qui a regardé mon CV ?
    const views = [
        { name: "SFE Réunion Pro", date: "Aujourd'hui", interested: true },
        { name: "Elec 974", date: "Hier", interested: false },
        { name: "Plomberie du Sud", date: "Il y a 2 jours", interested: true }
    ];

    // Si pas VIP (Premium), on floute les noms
    if (!state.user.isPremium) {
        document.getElementById('seeker-vip-banner').classList.remove('hidden');
        list.innerHTML = views.map(v => `
            <div class="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div class="flex items-center gap-3">
                    <div class="h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-400"><i class="fa-solid fa-user-secret"></i></div>
                    <div class="filter blur-sm select-none">Entreprise Masquée</div>
                </div>
                <button onclick="openPaymentModal('seeker')" class="text-xs font-bold text-blue-600">Voir</button>
            </div>
        `).join('') + `<div class="text-center text-xs text-gray-400 mt-2">Devenez VIP pour voir les noms.</div>`;
    } else {
        // Si VIP, on affiche tout
        document.getElementById('seeker-vip-banner').classList.add('hidden');
        list.innerHTML = views.map(v => `
            <div class="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-xl shadow-sm">
                <div class="flex items-center gap-3">
                    <div class="h-10 w-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold">${v.name[0]}</div>
                    <div class="font-bold text-brand-dark">${v.name}</div>
                </div>
                ${v.interested ? '<span class="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-bold">Intéressé</span>' : '<span class="text-xs text-gray-400">'+v.date+'</span>'}
            </div>
        `).join('');
    }
}

// --- LOGIQUE FOURNISSEUR (SUPPLIER) ---
async function renderSupplierDashboard() {
    const list = document.getElementById('supplier-promos-list');
    
    // --- 1. Simulation des KPIs (pour l'injection dans le HTML) ---
    // Ces valeurs devraient venir d'une API '/api/supplier/stats' en production
    const totalViews = 842;
    const totalClicks = 126;
    const conversionRate = (totalClicks / totalViews) * 100;
    const cpc = 1.50; // Simulation d'un Coût Par Clic moyen

    if(document.getElementById('stat-views')) {
        document.getElementById('stat-views').innerText = totalViews;
        document.getElementById('stat-clicks').innerText = totalClicks;
        document.getElementById('stat-ctr').innerText = conversionRate.toFixed(1) + '%';
        document.getElementById('stat-cpc').innerText = cpc.toFixed(2) + '€';
    }
    // --- FIN Simulation des KPIs ---

    if(!list) return;

    try {
        const response = await fetch('/api/promos');
        const promos = await response.json();

        if(promos.length === 0) {
            list.innerHTML = '<div class="text-center text-gray-400 py-8">Aucune promo publiée.</div>';
            return;
        }

        list.innerHTML = promos.map(p => `
            <div class="bg-white p-6 rounded-3xl border border-gray-200 flex justify-between items-center shadow-sm mb-4">
                <div>
                    <div class="text-xs font-bold text-brand-accent uppercase mb-1">En cours</div>
                    <h4 class="font-bold text-xl text-brand-dark">${p.title}</h4>
                    <p class="text-sm text-gray-500">${p.desc || ''}</p>
                    <div class="text-3xl font-black text-brand-primary mt-2">${p.discount}</div>
                </div>
                <div class="text-center bg-gray-50 p-4 rounded-xl">
                    <div class="text-2xl font-black text-gray-800">0</div>
                    <div class="text-xs text-gray-500 uppercase font-bold">Vues</div>
                </div>
            </div>
        `).join('');
    } catch (e) {
        console.error(e);
    }
}

// Fonction pour publier une promo
async function submitPromo(e) {
    e.preventDefault();
    const title = document.getElementById('promo-title').value;
    const discount = document.getElementById('promo-discount').value;

    try {
        const response = await fetch('/api/promos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: Date.now(),
                supplierName: state.user.name,
                title: title,
                discount: discount,
                desc: "Offre spéciale web",
                date: new Date().toLocaleDateString()
            })
        });

        if(response.ok) {
            showToast("Promo publiée avec succès !");
            document.getElementById('form-promo').classList.add('hidden');
            renderSupplierDashboard();
        }
    } catch(err) {
        showToast("Erreur publication", "error");
    }
}
// --- LOGIQUE SIMULATEUR ÉNERGIE (PREMIUM) ---

// 2. Fonction pour ouvrir le simulateur
function openEnergySimulator() {
    // VERIFICATION PREMIUM : Si pas payé, on bloque !
    if (!state.user || !state.user.isPremium) {
        openPaymentModal('client'); // On ouvre le paiement client (4.99€)
        showToast("Cette fonctionnalité est réservée aux membres Premium.", "info");
        return;
    }

    // Si payé, on lance le chat expert
    currentChatContext = "energy"; // On change le mode
    
    // On prépare la fenêtre de chat
    const chatTitle = document.getElementById('chat-title-name');
    if(chatTitle) chatTitle.innerText = "Expert Efficacité Énergétique";
    
    const chatBody = document.getElementById('chat-messages');
    chatBody.innerHTML = ''; // On vide l'historique pour commencer propre
    
    show('modal-chat');

    // Message d'accueil automatique de l'expert
    chatBody.innerHTML += `
        <div class="flex justify-start mb-3 animate-fade-enter">
            <div class="bg-green-100 text-green-800 px-4 py-3 rounded-2xl rounded-tl-none max-w-[85%] text-sm shadow-sm border border-green-200">
                <strong><i class="fa-solid fa-leaf mr-1"></i> Bonjour !</strong><br>
                Je suis votre assistant SFE. Pour calculer vos économies potentielles, dites-moi :<br>
                Quelle est la surface de la pièce (en m²) et quel âge a votre clim actuelle ?
            </div>
        </div>`;
}