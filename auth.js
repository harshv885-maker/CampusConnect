// ==================== AUTHENTICATION SYSTEM ====================

// Get current logged-in user
function getCurrentUser() {
    const user = localStorage.getItem('currentUser');
    return user ? JSON.parse(user) : null;
}

// Set current logged-in user
function setCurrentUser(user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
}

// Check if user is logged in
function isLoggedIn() {
    return getCurrentUser() !== null;
}

// Logout
function logout() {
    localStorage.removeItem('currentUser');
    window.location.reload();
}

// Update navbar with user info
function updateUserUI() {
    const user = getCurrentUser();
    const loginModal = document.getElementById('loginModal');
    const userMenuBtn = document.getElementById('userMenuBtn');

    if (user && loginModal && userMenuBtn) {
        // Hide login modal - use style directly
        loginModal.style.display = 'none';
        userMenuBtn.style.display = 'flex';
        showUserMenu(user);
        console.log('✅ User UI updated for:', user.firstName);
    } else if (loginModal && userMenuBtn) {
        // Show login modal - use style directly
        loginModal.style.display = 'flex';
        userMenuBtn.style.display = 'none';
        console.log('ℹ️ Login modal shown');
    }
}

// Show user menu in navbar
function showUserMenu(user) {
    const userMenuBtn = document.getElementById('userMenuBtn');
    const userName = document.getElementById('userName');
    const userEmail = document.getElementById('userEmail');
    const userAvatar = document.getElementById('userAvatar');

    if (userMenuBtn) {
        userMenuBtn.style.display = 'flex';
        userName.textContent = (user.firstName || user.name || 'User') + ' (' + (user.type || 'User') + ')';
        userEmail.textContent = user.email || 'user@email.com';
        
        // Set avatar with initials or image
        if (user.picture) {
            userAvatar.src = user.picture;
            userAvatar.style.borderRadius = '50%';
        } else {
            // Create avatar with initials
            const initials = (user.firstName || user.name || 'U').charAt(0).toUpperCase();
            userAvatar.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
            userAvatar.style.display = 'flex';
            userAvatar.style.alignItems = 'center';
            userAvatar.style.justifyContent = 'center';
            userAvatar.style.color = 'white';
            userAvatar.style.fontSize = '1.5rem';
            userAvatar.textContent = initials;
            userAvatar.style.border = 'none';
        }

        // Add Admin link if staff
        if (user.type === 'staff') {
            addAdminLink();
        }
    }
}

function addAdminLink() {
    const existingLink = document.getElementById('adminLink');
    if (existingLink) return;
    
    const navMenu = document.querySelector('.nav-menu');
    if (navMenu) {
        const adminLink = document.createElement('a');
        adminLink.id = 'adminLink';
        adminLink.href = 'admin.html';
        adminLink.className = 'nav-link';
        adminLink.style.color = '#667eea';
        adminLink.style.fontWeight = '700';
        adminLink.innerHTML = '<i class="fas fa-shield-alt"></i> Admin Dashboard';
        navMenu.insertBefore(adminLink, navMenu.firstChild);
    }
}

// Close login modal
function closeLoginModal() {
    const loginModal = document.getElementById('loginModal');
    if (loginModal) {
        loginModal.style.display = 'none';
    }
}

// ==================== EMAIL LOGIN ====================

function setupEmailLogin() {
    const emailForm = document.getElementById('emailLoginForm');
    if (emailForm) {
        emailForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const email = document.getElementById('emailInput').value;
            const password = document.getElementById('passwordInput').value;
            
            // Get all registered users
            const allUsers = JSON.parse(localStorage.getItem('allUsers')) || [];
            
            // Find user with matching email and password
            const user = allUsers.find(u => u.email === email && u.password === password);
            
            if (!user) {
                showNotification('❌ Invalid email or password!', 'error');
                return;
            }
            
            setCurrentUser(user);
            closeLoginModal();
            updateUserUI();
            showNotification('✅ Welcome ' + (user.firstName || user.name) + '!', 'success');
            
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        });
    }
}

// ==================== GOOGLE SIGN-IN ====================

function handleCredentialResponse(response) {
    // Decode JWT response
    const responsePayload = decodeJwtResponse(response.credential);
    
    // Get all users
    const allUsers = JSON.parse(localStorage.getItem('allUsers')) || [];
    
    // Check if user exists
    let user = allUsers.find(u => u.email === responsePayload.email);
    
    if (!user) {
        showNotification('❌ Please register first!', 'error');
        return;
    }
    
    setCurrentUser(user);
    closeLoginModal();
    updateUserUI();
    showNotification('✅ Welcome ' + user.firstName + '!', 'success');
    
    // Refresh page to show user menu
    setTimeout(() => {
        window.location.reload();
    }, 1000);
}

function decodeJwtResponse(token) {
    var base64Url = token.split('.')[1];
    var base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    var jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));

    return JSON.parse(jsonPayload);
}

// Initialize Google Sign-In
function initializeGoogleSignIn() {
    if (typeof google !== 'undefined' && google.accounts) {
        const googleDiv = document.getElementById('googleLoginDiv');
        if (googleDiv) {
            try {
                google.accounts.id.initialize({
                    client_id: 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com',
                    callback: handleCredentialResponse
                });
                google.accounts.id.renderButton(
                    googleDiv,
                    { 
                        theme: 'outline', 
                        size: 'large',
                        width: '100%'
                    }
                );
            } catch (err) {
                console.warn('⚠️ Google OAuth not configured. Email login available.');
                googleDiv.innerHTML = '<p style="color: #999; text-align: center; font-size: 0.85rem;">Google login requires configuration</p>';
            }
        }
    } else {
        console.warn('⚠️ Google API not loaded. Using email login only.');
    }
}

// ==================== INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', function() {
    console.log('🔐 Authentication system initializing...');
    
    // Create demo data if not exists
    createDemoData();
    
    // Initialize UI
    updateUserUI();
    initializeGoogleSignIn();
    setupEmailLogin();
    
    // Log current state
    const user = getCurrentUser();
    if (user) {
        console.log('✅ User logged in:', user.firstName);
    } else {
        console.log('ℹ️ No user logged in. Login modal visible.');
    }
    
    // Test: Log all users for debugging
    const allUsers = JSON.parse(localStorage.getItem('allUsers')) || [];
    console.log('📊 Total registered users:', allUsers.length);
});

// Create demo data for testing
function createDemoData() {
    const allUsers = JSON.parse(localStorage.getItem('allUsers')) || [];
    
    // Only create demo if no users exist
    if (allUsers.length === 0) {
        const demoUsers = [
            {
                id: '1',
                firstName: 'Raj',
                lastName: 'Kumar',
                email: 'raj@campus.com',
                phone: '9876543210',
                password: '123456',
                type: 'student',
                rollNumber: '2021001',
                department: 'Computer Science',
                year: '3',
                createdAt: new Date().toISOString()
            },
            {
                id: '2',
                firstName: 'Admin',
                lastName: 'User',
                email: 'admin@campus.com',
                phone: '9999999999',
                password: '123456',
                type: 'staff',
                employeeId: 'STAFF001',
                designation: 'Campus Administrator',
                createdAt: new Date().toISOString()
            }
        ];
        
        localStorage.setItem('allUsers', JSON.stringify(demoUsers));
        console.log('✅ Demo users created. Test logins:');
        console.log('   Student: raj@campus.com / 123456');
        console.log('   Staff: admin@campus.com / 123456');
    }
}

// Require login for certain pages
function requireLogin() {
    if (!isLoggedIn()) {
        const loginModal = document.getElementById('loginModal');
        if (loginModal) {
            loginModal.style.display = 'flex';
        }
    }
    return isLoggedIn();
}
