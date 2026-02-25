// ==================== SINGLE PAGE APP NAVIGATION ====================

// Go to different modules/pages
function goToModule(moduleName) {
    // Check if user is logged in for certain modules
    if ((moduleName === 'lostfound' || moduleName === 'complaints') && !isLoggedIn()) {
        openLoginModal();
        return;
    }
    
    // Hide all pages
    document.querySelectorAll('.page-section').forEach(page => {
        page.style.display = 'none';
    });
    
    switch(moduleName) {
        case 'home':
            document.getElementById('homePage').style.display = 'block';
            updateHomeStats();
            break;
        case 'lostfound':
            document.getElementById('lostFoundPage').style.display = 'block';
            displayLostFoundItems();
            setTimeout(() => {
                document.getElementById('itemsGrid').scrollIntoView({ behavior: 'smooth' });
            }, 100);
            break;
        case 'complaints':
            document.getElementById('complaintsPage').style.display = 'block';
            displayComplaints();
            break;
        case 'admin':
            if (isLoggedIn() && getCurrentUser().type === 'staff') {
                document.getElementById('adminPage').style.display = 'block';
                loadAdminDashboard();
            } else {
                showNotification('❌ Admin access denied!', 'error');
                goToModule('home');
            }
            break;
        default:
            document.getElementById('homePage').style.display = 'block';
            updateHomeStats();
    }
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Update home page statistics
function updateHomeStats() {
    const allUsers = JSON.parse(localStorage.getItem('allUsers')) || [];
    const lostFoundItems = JSON.parse(localStorage.getItem('lostFoundItems')) || [];
    const complaints = JSON.parse(localStorage.getItem('campusComplaints')) || [];
    
    document.getElementById('totalUsers').textContent = allUsers.length;
    document.getElementById('totalItems').textContent = lostFoundItems.length;
    document.getElementById('totalComplaints').textContent = complaints.length;
    document.getElementById('resolvedComplaints').textContent = complaints.filter(c => c.status === 'resolved').length;
}

// ==================== REGISTRATION FUNCTIONS ====================

function showRegistrationPage() {
    document.getElementById('loginModal').style.display = 'none';
    document.getElementById('registrationModal').style.display = 'flex';
}

function closeRegistrationModal() {
    document.getElementById('registrationModal').style.display = 'none';
    document.getElementById('loginModal').style.display = 'flex';
}

function selectType(type) {
    // Update active button
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Find and mark the clicked button as active
    const allBtns = document.querySelectorAll('.type-btn');
    allBtns.forEach(btn => {
        if (btn.getAttribute('data-type') === type) {
            btn.classList.add('active');
        }
    });
    
    // Show/hide relevant fields
    const studentFields = document.getElementById('studentFields');
    const staffFields = document.getElementById('staffFields');
    
    if (type === 'student') {
        if (studentFields) studentFields.style.display = 'grid';
        if (staffFields) staffFields.style.display = 'none';
    } else if (type === 'staff') {
        if (studentFields) studentFields.style.display = 'none';
        if (staffFields) staffFields.style.display = 'grid';
    }
    
    console.log('✅ Selected type:', type);
}

// Add registration form handler
document.addEventListener('DOMContentLoaded', function() {
    console.log('🔧 Initializing all form handlers...');
    
    // ========== REGISTRATION FORM ==========
    const regForm = document.getElementById('registrationForm');
    if (regForm) {
        regForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Get selected type
            const selectedType = document.querySelector('.type-btn.active')?.getAttribute('data-type') || 'student';
            
            // Validate passwords match
            const password = document.getElementById('regPassword').value;
            const confirmPassword = document.getElementById('regConfirmPassword').value;
            
            if (password !== confirmPassword) {
                showNotification('❌ Passwords do not match!', 'error');
                return;
            }
            
            if (password.length < 6) {
                showNotification('❌ Password must be at least 6 characters!', 'error');
                return;
            }
            
            // Check if email already exists
            const allUsers = JSON.parse(localStorage.getItem('allUsers')) || [];
            const email = document.getElementById('regEmail').value;
            
            if (allUsers.find(u => u.email === email)) {
                showNotification('❌ Email already registered!', 'error');
                return;
            }
            
            // Create user object
            const newUser = {
                id: Date.now().toString(),
                firstName: document.getElementById('regFirstName').value,
                lastName: document.getElementById('regLastName').value,
                email: email,
                phone: document.getElementById('regPhone').value,
                password: password,
                type: selectedType,
                createdAt: new Date().toISOString()
            };
            
            // Add role-specific fields
            if (selectedType === 'student') {
                newUser.rollNumber = document.getElementById('rollNumber').value;
                newUser.department = document.getElementById('department').value;
                newUser.year = document.getElementById('year').value;
            } else if (selectedType === 'staff') {
                newUser.employeeId = document.getElementById('employeeId').value;
                newUser.designation = document.getElementById('designation').value;
            }
            
            // Save user
            allUsers.push(newUser);
            localStorage.setItem('allUsers', JSON.stringify(allUsers));
            
            showNotification('✅ Account created successfully! Please sign in.', 'success');
            
            // Reset form and switch to login
            setTimeout(() => {
                regForm.reset();
                // Reset type to student
                document.querySelectorAll('.type-btn').forEach(btn => btn.classList.remove('active'));
                document.querySelector('[data-type="student"]').classList.add('active');
                document.getElementById('studentFields').style.display = 'grid';
                document.getElementById('staffFields').style.display = 'none';
                closeRegistrationModal();
            }, 1500);
        });
        console.log('✅ Registration form handler attached');
    }
    
    // ========== LOST & FOUND FORM ==========
    const lostFoundForm = document.getElementById('lostFoundForm');
    if (lostFoundForm) {
        lostFoundForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            if (!isLoggedIn()) {
                showNotification('❌ Please login first!', 'error');
                return;
            }
            
            // Collect photos
            const photos = [];
            const photoPreview = document.getElementById('photoPreview');
            if (photoPreview) {
                photoPreview.querySelectorAll('div[data-photo]').forEach(div => {
                    photos.push(div.getAttribute('data-photo'));
                });
            }
            
            const item = {
                id: Date.now().toString(),
                type: document.getElementById('itemType').value,
                name: document.getElementById('itemName').value,
                description: document.getElementById('itemDescription').value,
                location: document.getElementById('itemLocation').value,
                contactName: document.getElementById('contactName').value,
                contactPhone: document.getElementById('contactPhone').value,
                photos: photos,
                date: new Date().toLocaleDateString(),
                submittedAt: new Date().toLocaleString()
            };
            
            const items = JSON.parse(localStorage.getItem('lostFoundItems')) || [];
            items.push(item);
            localStorage.setItem('lostFoundItems', JSON.stringify(items));
            
            showNotification('✅ Item reported successfully!', 'success');
            
            // Reset form
            lostFoundForm.reset();
            document.getElementById('photoPreview').innerHTML = '';
            displayLostFoundItems();
        });
        console.log('✅ Lost & Found form handler attached');
    }
    
    // ========== COMPLAINT FORM ==========
    const complaintForm = document.getElementById('complaintForm');
    if (complaintForm) {
        complaintForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            if (!isLoggedIn()) {
                showNotification('❌ Please login first!', 'error');
                return;
            }
            
            // Collect photos
            const photos = [];
            const complaintPhotoPreview = document.getElementById('complaintPhotoPreview');
            if (complaintPhotoPreview) {
                complaintPhotoPreview.querySelectorAll('div[data-photo]').forEach(div => {
                    photos.push(div.getAttribute('data-photo'));
                });
            }
            
            const complaint = {
                id: Date.now().toString(),
                title: document.getElementById('complaintTitle').value,
                category: document.getElementById('complaintCategory').value,
                priority: document.getElementById('priorityLevel').value,
                description: document.getElementById('complaintDescription').value,
                location: document.getElementById('complaintLocation').value,
                reporterName: document.getElementById('complaintName').value,
                reporterPhone: document.getElementById('complaintPhone').value,
                photos: photos,
                status: 'pending',
                date: new Date().toLocaleDateString(),
                submittedAt: new Date().toLocaleString()
            };
            
            const complaints = JSON.parse(localStorage.getItem('campusComplaints')) || [];
            complaints.push(complaint);
            localStorage.setItem('campusComplaints', JSON.stringify(complaints));
            
            showNotification('✅ Complaint submitted successfully!', 'success');
            
            // Reset form
            complaintForm.reset();
            document.getElementById('complaintPhotoPreview').innerHTML = '';
            displayComplaints();
        });
        console.log('✅ Complaint form handler attached');
    }
});

// ==================== LOGIN MODAL FUNCTIONS ====================

function openLoginModal() {
    const loginModal = document.getElementById('loginModal');
    if (loginModal) {
        loginModal.style.display = 'flex';
    }
}

function closeLoginModal() {
    const loginModal = document.getElementById('loginModal');
    if (loginModal) {
        loginModal.style.display = 'none';
    }
}

// ==================== PHOTO CAPTURE ====================

let currentPhotoType = 'lostfound';

function capturePhoto() {
    currentPhotoType = 'lostfound';
    openCameraModal();
}

function captureComplaintPhoto() {
    currentPhotoType = 'complaint';
    openCameraModal();
}

function openCameraModal() {
    const cameraModal = document.getElementById('cameraModal');
    if (cameraModal) {
        cameraModal.style.display = 'flex';
        
        // Access camera
        navigator.mediaDevices.getUserMedia({ video: true })
            .then(stream => {
                const video = document.getElementById('videoFeed');
                video.srcObject = stream;
            })
            .catch(err => {
                showNotification('❌ Camera access denied!', 'error');
                console.error(err);
            });
    }
}

function closeCameraModal() {
    const cameraModal = document.getElementById('cameraModal');
    if (cameraModal) {
        const video = document.getElementById('videoFeed');
        const stream = video.srcObject;
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        cameraModal.style.display = 'none';
    }
}

function capturePhotoFromCamera() {
    const video = document.getElementById('videoFeed');
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    
    const photoData = canvas.toDataURL('image/jpeg');
    
    if (currentPhotoType === 'lostfound') {
        addPhotoToPreview(photoData, 'photoPreview');
    } else if (currentPhotoType === 'complaint') {
        addPhotoToPreview(photoData, 'complaintPhotoPreview');
    }
    
    closeCameraModal();
    showNotification('✅ Photo captured!', 'success');
}

// Add photo to preview
function addPhotoToPreview(photoData, previewElementId) {
    const previewDiv = document.getElementById(previewElementId);
    if (previewDiv) {
        const photoDiv = document.createElement('div');
        photoDiv.style.position = 'relative';
        photoDiv.style.display = 'inline-block';
        photoDiv.innerHTML = `
            <img src="${photoData}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;">
            <button type="button" onclick="this.parentElement.remove()" style="position: absolute; top: 5px; right: 5px; background: rgba(0,0,0,0.6); color: white; border: none; width: 24px; height: 24px; border-radius: 50%; cursor: pointer; font-size: 14px;">×</button>
        `;
        
        // Store photo data in a hidden attribute
        photoDiv.setAttribute('data-photo', photoData);
        previewDiv.appendChild(photoDiv);
    }
}

// Notification system
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#2196f3'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 3000;
        animation: slideInRight 0.3s ease-out;
        max-width: 400px;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
    
    .type-btn {
        padding: 12px 20px;
        border: 2px solid #ddd;
        background: white;
        border-radius: 8px;
        cursor: pointer;
        font-size: 1rem;
        transition: all 0.3s ease;
    }
    
    .type-btn:hover {
        border-color: #667eea;
        color: #667eea;
    }
    
    .type-btn.active {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border-color: #667eea;
    }
    
    .filter-btn {
        padding: 10px 20px;
        border: 2px solid #ddd;
        background: white;
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.3s ease;
        font-weight: 500;
    }
    
    .filter-btn:hover {
        border-color: #667eea;
        color: #667eea;
    }
    
    .filter-btn.active {
        background: #667eea;
        color: white;
        border-color: #667eea;
    }
    
    .form-section {
        background: #f9f9f9;
        padding: 25px;
        border-radius: 12px;
        margin-bottom: 30px;
    }
    
    .form-section h3 {
        margin: 0 0 20px;
        color: #333;
    }
    
    .items-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
        gap: 20px;
        margin-top: 20px;
    }
    
    .item-card {
        background: white;
        border-radius: 12px;
        overflow: hidden;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        transition: transform 0.3s ease, box-shadow 0.3s ease;
    }
    
    .item-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 8px 16px rgba(0,0,0,0.15);
    }
    
    .item-badge {
        position: absolute;
        top: 10px;
        left: 10px;
        padding: 8px 12px;
        border-radius: 20px;
        font-weight: 600;
        z-index: 10;
        background: white;
    }
    
    .item-content {
        padding: 20px;
    }
    
    .item-content h3 {
        margin: 0 0 10px;
        color: #333;
    }
    
    .item-desc {
        color: #666;
        margin: 0 0 10px;
        font-size: 0.95rem;
    }
    
    .item-meta {
        display: flex;
        gap: 15px;
        font-size: 0.85rem;
        color: #999;
        margin-bottom: 15px;
    }
    
    .item-contact {
        background: #f5f5f5;
        padding: 12px;
        border-radius: 8px;
        font-size: 0.9rem;
    }
    
    .no-data {
        text-align: center;
        padding: 40px;
        color: #999;
    }
    
    .no-data i {
        font-size: 3rem;
        margin-bottom: 10px;
        opacity: 0.3;
    }
`;
document.head.appendChild(style);

// Initialize on page load
console.log('✅ SPA Script loaded successfully!');

// ==================== HELPER FUNCTIONS ====================

// Check if user is logged in
function isLoggedIn() {
    const user = localStorage.getItem('currentUser');
    return user !== null;
}

// Get current user
function getCurrentUser() {
    const user = localStorage.getItem('currentUser');
    return user ? JSON.parse(user) : null;
}
