// ==================== PHOTO HANDLING ====================

// Preview photo before upload
function previewPhoto(event, previewId) {
    const files = event.target.files;
    const preview = document.getElementById(previewId);
    
    if (!preview) return;
    
    preview.innerHTML = '';
    
    for (let file of files) {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            
            reader.onload = function(e) {
                const container = document.createElement('div');
                container.className = 'photo-preview-item';
                
                const img = document.createElement('img');
                img.src = e.target.result;
                
                container.appendChild(img);
                preview.appendChild(container);
            };
            
            reader.readAsDataURL(file);
        }
    }
}

// Capture photo using device camera
function capturePhoto(inputId, previewId) {
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    // Create modal for camera
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content webcam-modal">
            <h3 style="margin-bottom: 15px;">Capture Photo</h3>
            <video id="webcamVideo" autoplay playsinline></video>
            <div class="webcam-controls">
                <button type="button" class="btn btn-capture" onclick="captureFrame('${inputId}', '${previewId}')">
                    <i class="fas fa-camera"></i> Capture
                </button>
                <button type="button" class="btn btn-stop" onclick="stopCamera(this.closest('.modal'))">
                    <i class="fas fa-times"></i> Close
                </button>
            </div>
            <canvas id="canvas"></canvas>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    const videoElement = modal.querySelector('#webcamVideo');
    const canvasElement = modal.querySelector('#canvas');
    
    // Request camera access
    navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' },
        audio: false 
    }).then(stream => {
        videoElement.srcObject = stream;
        
        // Store stream for later cleanup
        videoElement.stream = stream;
    }).catch(err => {
        showNotification('❌ Camera access denied', 'error');
        modal.remove();
    });
    
    // Store for global access in capture function
    window.currentCameraData = {
        video: videoElement,
        canvas: canvasElement,
        context: context,
        inputId: inputId,
        previewId: previewId,
        modal: modal
    };
}

function captureFrame(inputId, previewId) {
    const data = window.currentCameraData;
    const context = data.canvas.getContext('2d');
    
    data.canvas.width = data.video.videoWidth;
    data.canvas.height = data.video.videoHeight;
    context.drawImage(data.video, 0, 0);
    
    // Convert canvas to blob and create file
    data.canvas.toBlob(function(blob) {
        const file = new File([blob], 'camera-photo.jpg', { type: 'image/jpeg' });
        const input = document.getElementById(inputId);
        
        // Create DataTransfer to set files
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        input.files = dataTransfer.files;
        
        // Trigger preview
        previewPhoto({ target: input }, previewId);
        
        // Close modal
        stopCamera(data.modal);
        showNotification('✅ Photo captured successfully!', 'success');
    }, 'image/jpeg', 0.9);
}

function stopCamera(modal) {
    if (window.currentCameraData && window.currentCameraData.video) {
        const stream = window.currentCameraData.video.srcObject;
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
    }
    modal.remove();
}

// Convert file to base64
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// ==================== LOST & FOUND MODULE ====================

// Get stored items from localStorage
function getLostFoundItems() {
    const stored = localStorage.getItem('lostFoundItems');
    return stored ? JSON.parse(stored) : [];
}

// Save items to localStorage
function saveLostFoundItems(items) {
    localStorage.setItem('lostFoundItems', JSON.stringify(items));
}

// Handle Lost & Found Form Submission
if (document.getElementById('itemForm')) {
    document.getElementById('itemForm').addEventListener('submit', async function(e) {
        e.preventDefault();

        if (!isLoggedIn()) {
            showNotification('❌ Please login first', 'error');
            return;
        }

        const user = getCurrentUser();
        const photoFiles = document.getElementById('itemPhoto').files;
        let photos = [];

        // Convert photos to base64
        for (let file of photoFiles) {
            const base64 = await fileToBase64(file);
            photos.push(base64);
        }

        const item = {
            id: Date.now(),
            type: document.getElementById('itemType').value,
            name: document.getElementById('itemName').value,
            description: document.getElementById('itemDesc').value,
            location: document.getElementById('location').value,
            date: document.getElementById('date').value,
            contactName: document.getElementById('contactName').value,
            contactPhone: document.getElementById('contactPhone').value,
            photos: photos,
            userId: user.email,
            submittedAt: new Date().toLocaleDateString()
        };

        // Save to localStorage
        const items = getLostFoundItems();
        items.unshift(item);
        saveLostFoundItems(items);

        // Show success message
        showNotification('✅ Item reported successfully!', 'success');

        // Reset form
        this.reset();
        document.getElementById('photoPreview').innerHTML = '';

        // Refresh items display
        displayLostFoundItems();

        // Scroll to items section
        setTimeout(() => {
            document.getElementById('items').scrollIntoView({ behavior: 'smooth' });
        }, 500);
    });
}

// Filter Lost & Found Items
function filterItems(type) {
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    displayLostFoundItems(type);
}

// Search Lost & Found Items
function searchItems() {
    const searchTerm = document.getElementById('searchItems')?.value.toLowerCase() || '';
    let items = getLostFoundItems();
    
    if (searchTerm) {
        items = items.filter(item => 
            item.name.toLowerCase().includes(searchTerm) ||
            item.description.toLowerCase().includes(searchTerm) ||
            item.location.toLowerCase().includes(searchTerm)
        );
    }
    
    // Then apply the current filter
    const activeBtn = document.querySelector('.filter-btn.active')?.textContent.toLowerCase();
    if (activeBtn && activeBtn.includes('lost')) {
        items = items.filter(item => item.type === 'lost');
    } else if (activeBtn && activeBtn.includes('found')) {
        items = items.filter(item => item.type === 'found');
    }
    
    displayLostFoundItems('custom', items);
}

// Display Lost & Found Items with custom data
function displayLostFoundItems(filter = 'all', customItems = null) {
    const items = customItems !== null ? customItems : getLostFoundItems();
    const grid = document.getElementById('itemsGrid');

    if (!grid) return;

    let filtered = items;
    if (filter !== 'custom' && filter !== 'all') {
        filtered = items.filter(item => item.type === filter);
    }

    if (filtered.length === 0) {
        grid.innerHTML = '<div class="no-data"><i class="fas fa-inbox"></i><p>No items found</p></div>';
        return;
    }

    grid.innerHTML = filtered.map(item => `
        <div class="item-card">
            <div class="item-badge ${item.type}">${item.type === 'lost' ? '🔴 Lost' : '🟢 Found'}</div>
            ${item.photos && item.photos.length > 0 ? `
                <div style="max-height: 200px; overflow: hidden;">
                    <img src="${item.photos[0]}" style="width: 100%; height: 200px; object-fit: cover;">
                </div>
            ` : ''}
            <div class="item-content">
                <h3>${item.name}</h3>
                <p class="item-desc">${item.description}</p>
                <div class="item-meta">
                    <span><i class="fas fa-map-marker-alt"></i> ${item.location}</span>
                    <span><i class="fas fa-calendar"></i> ${item.date}</span>
                </div>
                ${item.photos && item.photos.length > 1 ? `
                    <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #eee;">
                        <small style="color: #999;"><i class="fas fa-images"></i> ${item.photos.length} photos</small>
                    </div>
                ` : ''}
                <div class="item-contact">
                    <div><strong>Reported by:</strong> ${item.contactName}</div>
                    <div><strong>Contact:</strong> <a href="tel:${item.contactPhone}">${item.contactPhone}</a></div>
                    <div class="text-muted">Submitted: ${item.submittedAt}</div>
                </div>
            </div>
        </div>
    `).join('');
}

// Initialize Lost & Found page
if (document.getElementById('itemsGrid')) {
    requireLogin();
    displayLostFoundItems();
}

// ==================== COMPLAINTS MODULE ====================

// Get stored complaints from localStorage
function getComplaints() {
    const stored = localStorage.getItem('campusComplaints');
    return stored ? JSON.parse(stored) : [];
}

// Save complaints to localStorage
function saveComplaints(complaints) {
    localStorage.setItem('campusComplaints', JSON.stringify(complaints));
}

// Handle Complaint Form Submission
if (document.getElementById('complaintForm')) {
    document.getElementById('complaintForm').addEventListener('submit', async function(e) {
        e.preventDefault();

        if (!isLoggedIn()) {
            showNotification('❌ Please login first', 'error');
            return;
        }

        const user = getCurrentUser();
        const photoFiles = document.getElementById('complaintPhoto').files;
        let photos = [];

        // Convert photos to base64
        for (let file of photoFiles) {
            const base64 = await fileToBase64(file);
            photos.push(base64);
        }

        const complaint = {
            id: Date.now(),
            category: document.getElementById('category').value,
            subject: document.getElementById('subject').value,
            description: document.getElementById('description').value,
            location: document.getElementById('location').value,
            priority: document.getElementById('priority').value,
            name: document.getElementById('name').value,
            phone: document.getElementById('phone').value,
            email: document.getElementById('email').value,
            photos: photos,
            status: 'pending',
            userId: user.email,
            submittedAt: new Date().toLocaleDateString()
        };

        // Save to localStorage
        const complaints = getComplaints();
        complaints.unshift(complaint);
        saveComplaints(complaints);

        // Show success message
        showNotification('✅ Complaint submitted successfully! We will look into it.', 'success');

        // Reset form
        this.reset();
        document.getElementById('complaintPhotoPreview').innerHTML = '';

        // Refresh complaints display
        displayComplaints();

        // Scroll to complaints section
        setTimeout(() => {
            document.getElementById('complaints').scrollIntoView({ behavior: 'smooth' });
        }, 500);
    });
}

// Display Complaints
function displayComplaints(filter = 'all') {
    const complaints = getComplaints();
    const list = document.getElementById('complaintsList');

    if (!list) return;

    const filtered = filter === 'all' ? complaints : complaints.filter(c => c.priority === filter);

    if (filtered.length === 0) {
        list.innerHTML = '<div class="no-data"><i class="fas fa-inbox"></i><p>No complaints to display</p></div>';
        return;
    }

    list.innerHTML = filtered.map(complaint => `
        <div class="complaint-card ${complaint.priority}">
            ${complaint.photos && complaint.photos.length > 0 ? `
                <div style="max-height: 150px; overflow: hidden; border-radius: 8px; margin-bottom: 15px;">
                    <img src="${complaint.photos[0]}" style="width: 100%; height: 150px; object-fit: cover;">
                </div>
            ` : ''}
            <div class="complaint-header">
                <div>
                    <h3>${complaint.subject}</h3>
                    <p class="category-badge"><i class="fas fa-tag"></i> ${complaint.category}</p>
                </div>
                <div class="complaint-priority">
                    <span class="priority-badge ${complaint.priority}">${complaint.priority.toUpperCase()}</span>
                    <span class="status-badge ${complaint.status}">${complaint.status.toUpperCase()}</span>
                </div>
            </div>
            <div class="complaint-content">
                <p>${complaint.description}</p>
                <div class="complaint-meta">
                    <span><i class="fas fa-map-marker-alt"></i> ${complaint.location}</span>
                    <span><i class="fas fa-calendar"></i> ${complaint.submittedAt}</span>
                </div>
                ${complaint.photos && complaint.photos.length > 1 ? `
                    <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #eee;">
                        <small style="color: #999;"><i class="fas fa-images"></i> ${complaint.photos.length} photos attached</small>
                    </div>
                ` : ''}
            </div>
            <div class="complaint-footer">
                <div class="contact-info">
                    <strong>${complaint.name}</strong> | ${complaint.phone}
                    ${complaint.email ? `<a href="mailto:${complaint.email}">Email</a>` : ''}
                </div>
            </div>
        </div>
    `).join('');
}

// Filter Complaints
function filterComplaints(priority) {
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    displayComplaints(priority);
}

// Initialize Complaints page
if (document.getElementById('complaintsList')) {
    requireLogin();
    displayComplaints();

    // Add some sample complaints for demonstration
    if (getComplaints().length === 0) {
        const sampleComplaints = [
            {
                id: Date.now() + 1,
                category: 'infrastructure',
                subject: 'Broken water tap in boys hostel',
                description: 'Water tap in 3rd floor boys hostel is broken and leaking water.',
                location: 'Boys Hostel - 3rd Floor',
                priority: 'high',
                name: 'Rahul Kumar',
                phone: '9876543210',
                email: '',
                photos: [],
                status: 'pending',
                userId: 'demo@example.com',
                submittedAt: new Date().toLocaleDateString()
            },
            {
                id: Date.now() + 2,
                category: 'cleanliness',
                subject: 'Dustbins not cleaned regularly',
                description: 'Dustbins near the library are overflowing and smell bad.',
                location: 'Library parking area',
                priority: 'medium',
                name: 'Priya Singh',
                phone: '9876543211',
                email: '',
                photos: [],
                status: 'pending',
                userId: 'demo@example.com',
                submittedAt: new Date().toLocaleDateString()
            }
        ];
        saveComplaints(sampleComplaints);
        displayComplaints();
    }
}

// ==================== NOTIFICATION SYSTEM ====================

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            ${message}
            <button onclick="this.parentElement.parentElement.remove()" class="notification-close">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
    }, 100);

    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 4000);
}

// ==================== ADMIN DASHBOARD ====================

function loadAdminDashboard() {
    const adminPage = document.getElementById('adminPage');
    if (!adminPage) return;
    
    const user = getCurrentUser();
    if (!user || user.type !== 'staff') {
        adminPage.innerHTML = '<h2>Access Denied</h2>';
        return;
    }
    
    const allUsers = JSON.parse(localStorage.getItem('allUsers')) || [];
    const lostFoundItems = JSON.parse(localStorage.getItem('lostFoundItems')) || [];
    const complaints = JSON.parse(localStorage.getItem('campusComplaints')) || [];
    
    const resolvedComplaints = complaints.filter(c => c.status === 'resolved').length;
    
    // Build admin dashboard HTML
    adminPage.innerHTML = `
        <div style="max-width: 1400px; margin: 80px auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 12px; margin-bottom: 30px;">
                <h2 style="margin: 0 0 10px;">👋 Welcome, ${user.firstName}!</h2>
                <p style="margin: 0; opacity: 0.9;">Staff Admin Dashboard - Manage Campus Content</p>
            </div>
            
            <!-- Statistics -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 40px;">
                <div class="stat-box">
                    <div style="font-size: 2.5rem; color: #667eea; font-weight: bold;">${allUsers.length}</div>
                    <div style="color: #666; font-size: 1rem;">📊 Total Users</div>
                </div>
                <div class="stat-box">
                    <div style="font-size: 2.5rem; color: #764ba2; font-weight: bold;">${lostFoundItems.length}</div>
                    <div style="color: #666; font-size: 1rem;">📦 Lost & Found Items</div>
                </div>
                <div class="stat-box">
                    <div style="font-size: 2.5rem; color: #f44336; font-weight: bold;">${complaints.length}</div>
                    <div style="color: #666; font-size: 1rem;">⚠️ Total Complaints</div>
                </div>
                <div class="stat-box">
                    <div style="font-size: 2.5rem; color: #4caf50; font-weight: bold;">${resolvedComplaints}</div>
                    <div style="color: #666; font-size: 1rem;">✅ Resolved</div>
                </div>
            </div>
            
            <!-- Help Guide -->
            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
                <h3 style="margin-top: 0; color: #856404;">ℹ️ How to Use Admin Panel</h3>
                <ul style="margin: 0; color: #856404; padding-left: 20px;">
                    <li>👥 <strong>Users Tab</strong> - View all registered students & staff members</li>
                    <li>📦 <strong>Items Tab</strong> - Review lost & found items, delete inappropriate posts</li>
                    <li>📋 <strong>Complaints Tab</strong> - View all complaints, mark as resolved, delete spam</li>
                    <li>🗑️ <strong>Delete Button</strong> - Remove users, items, or complaints</li>
                    <li>✅ <strong>Mark Resolved</strong> - Update complaint status when issue is fixed</li>
                </ul>
            </div>
            
            <!-- Tabs -->
            <div style="margin-bottom: 30px;">
                <div style="display: flex; gap: 10px; margin-bottom: 20px; border-bottom: 2px solid #eee; overflow-x: auto;">
                    <button onclick="switchAdminTab('users')" class="admin-tab-btn active" style="padding: 12px 20px; border: none; background: none; cursor: pointer; font-weight: 600; border-bottom: 3px solid #667eea; color: #667eea; white-space: nowrap;">
                        <i class="fas fa-users"></i> Users (${allUsers.length})
                    </button>
                    <button onclick="switchAdminTab('items')" class="admin-tab-btn" style="padding: 12px 20px; border: none; background: none; cursor: pointer; font-weight: 600; border-bottom: 3px solid transparent; color: #999; white-space: nowrap;">
                        <i class="fas fa-box"></i> Items (${lostFoundItems.length})
                    </button>
                    <button onclick="switchAdminTab('complaints')" class="admin-tab-btn" style="padding: 12px 20px; border: none; background: none; cursor: pointer; font-weight: 600; border-bottom: 3px solid transparent; color: #999; white-space: nowrap;">
                        <i class="fas fa-exclamation"></i> Complaints (${complaints.length})
                    </button>
                </div>
                
                <!-- Users Tab -->
                <div id="usersTab" class="admin-tab-content" style="display: block;">
                    <div style="background: white; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); overflow-x: auto;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <thead>
                                <tr style="background: #f5f5f5; border-bottom: 2px solid #ddd;">
                                    <th style="padding: 12px; text-align: left;">👤 Name</th>
                                    <th style="padding: 12px; text-align: left;">📧 Email</th>
                                    <th style="padding: 12px; text-align: left;">🏷️ Type</th>
                                    <th style="padding: 12px; text-align: center;">⚙️ Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${allUsers.map((u, idx) => `
                                    <tr style="border-bottom: 1px solid #eee; ${idx % 2 === 0 ? 'background: #fafafa;' : ''}">
                                        <td style="padding: 12px;">${u.firstName} ${u.lastName}</td>
                                        <td style="padding: 12px;">${u.email}</td>
                                        <td style="padding: 12px;"><span style="background: ${u.type === 'student' ? '#e3f2fd' : '#f3e5f5'}; padding: 4px 8px; border-radius: 4px; color: ${u.type === 'student' ? '#1976d2' : '#7b1fa2'}; font-weight: 500;">${u.type.toUpperCase()}</span></td>
                                        <td style="padding: 12px; text-align: center;">
                                            <button onclick="deleteUser('${u.id}')" style="background: #f44336; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; transition: all 0.3s;">🗑️ Delete</button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
                
                <!-- Items Tab -->
                <div id="itemsTab" class="admin-tab-content" style="display: none;">
                    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 15px;">
                        ${lostFoundItems.length > 0 ? lostFoundItems.map(item => `
                            <div style="background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); transition: all 0.3s;">
                                <div style="position: relative; background: #f0f0f0; height: 150px;">
                                    ${item.photos && item.photos.length > 0 ? `<img src="${item.photos[0]}" style="width: 100%; height: 100%; object-fit: cover;">` : '<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #999;">📷 No Photo</div>'}
                                    <div style="position: absolute; top: 8px; right: 8px; background: ${item.type === 'lost' ? '#ffcdd2' : '#c8e6c9'}; color: ${item.type === 'lost' ? '#c62828' : '#2e7d32'}; padding: 4px 8px; border-radius: 4px; font-size: 0.8rem; font-weight: 600;">
                                        ${item.type === 'lost' ? '🔴 LOST' : '🟢 FOUND'}
                                    </div>
                                </div>
                                <div style="padding: 15px;">
                                    <h4 style="margin: 0 0 5px; color: #333;">${item.name}</h4>
                                    <p style="margin: 0 0 10px; color: #666; font-size: 0.9rem;">${item.description.substring(0, 60)}${item.description.length > 60 ? '...' : ''}</p>
                                    <small style="color: #999; display: block;">📍 ${item.location}</small>
                                    <small style="color: #999; display: block;">👤 ${item.contactName}</small>
                                    <small style="color: #999;">📞 ${item.contactPhone}</small>
                                    <div style="margin-top: 10px;">
                                        <button onclick="deleteLostFoundItem('${item.id}')" style="background: #f44336; color: white; border: none; padding: 8px; border-radius: 4px; cursor: pointer; width: 100%; font-weight: 500;">🗑️ Delete Item</button>
                                    </div>
                                </div>
                            </div>
                        `).join('') : '<div style="text-align: center; padding: 40px; color: #999;">✨ No items yet</div>'}
                    </div>
                </div>
                
                <!-- Complaints Tab -->
                <div id="complaintsTab" class="admin-tab-content" style="display: none;">
                    <div style="display: grid; gap: 15px;">
                        ${complaints.length > 0 ? complaints.map(comp => `
                            <div style="background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                                <div style="display: flex; justify-content: space-between; align-items: start; gap: 15px; margin-bottom: 10px;">
                                    <div>
                                        <h4 style="margin: 0 0 5px; color: #333;">📝 ${comp.title}</h4>
                                        <small style="color: #999;">Category: ${comp.category} | Location: ${comp.location}</small>
                                    </div>
                                    <div style="display: flex; gap: 5px; white-space: nowrap;">
                                        <span style="background: ${comp.priority === 'urgent' ? '#f44336' : comp.priority === 'high' ? '#ff9800' : comp.priority === 'medium' ? '#2196f3' : '#4caf50'}; color: white; padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 600;">
                                            ${comp.priority.toUpperCase()}
                                        </span>
                                        <span style="background: ${comp.status === 'resolved' ? '#4caf50' : '#ff9800'}; color: white; padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 600;">
                                            ${comp.status === 'resolved' ? '✅ RESOLVED' : '⏳ PENDING'}
                                        </span>
                                    </div>
                                </div>
                                <p style="margin: 10px 0; color: #555; line-height: 1.5;">${comp.description}</p>
                                <small style="color: #999; display: block; margin-bottom: 10px;">Reported by: <strong>${comp.reporterName}</strong> (${comp.reporterPhone}) on ${comp.submittedAt}</small>
                                <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                                    ${comp.status !== 'resolved' ? `
                                        <button onclick="markComplaintResolved('${comp.id}')" style="background: #4caf50; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-weight: 500;">✅ Mark Resolved</button>
                                    ` : ''}
                                    <button onclick="deleteComplaint('${comp.id}')" style="background: #f44336; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-weight: 500;">🗑️ Delete</button>
                                </div>
                            </div>
                        `).join('') : '<div style="text-align: center; padding: 40px; color: #999;">✨ No complaints yet</div>'}
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Add styles
    const style = document.getElementById('admin-styles') || document.createElement('style');
    style.id = 'admin-styles';
    style.textContent = `
        .stat-box {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            text-align: center;
        }
        
        .admin-tab-btn:hover {
            color: #667eea;
        }
        
        .admin-tab-btn.active {
            color: #667eea;
            border-bottom-color: #667eea;
        }
        
        .admin-tab-content {
            animation: fadeIn 0.3s ease-in;
        }
        
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
    `;
    if (!document.getElementById('admin-styles')) {
        document.head.appendChild(style);
    }
}

function switchAdminTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.admin-tab-content').forEach(tab => tab.style.display = 'none');
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.classList.remove('active');
        btn.style.borderBottom = '3px solid transparent';
        btn.style.color = '#999';
    });
    
    // Show selected tab
    const tab = document.getElementById(tabName + 'Tab');
    if (tab) {
        tab.style.display = 'block';
        event.target.classList.add('active');
        event.target.style.borderBottom = '3px solid #667eea';
        event.target.style.color = '#667eea';
    }
}

function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user?')) return;
    
    let allUsers = JSON.parse(localStorage.getItem('allUsers')) || [];
    allUsers = allUsers.filter(u => u.id !== userId);
    localStorage.setItem('allUsers', JSON.stringify(allUsers));
    
    loadAdminDashboard();
    showNotification('✅ User deleted!', 'success');
}

function deleteLostFoundItem(itemId) {
    if (!confirm('Are you sure you want to delete this item?')) return;
    
    let items = JSON.parse(localStorage.getItem('lostFoundItems')) || [];
    items = items.filter(i => i.id !== itemId);
    localStorage.setItem('lostFoundItems', JSON.stringify(items));
    
    loadAdminDashboard();
    showNotification('✅ Item deleted!', 'success');
}

function deleteComplaint(complaintId) {
    if (!confirm('Are you sure you want to delete this complaint?')) return;
    
    let complaints = JSON.parse(localStorage.getItem('campusComplaints')) || [];
    complaints = complaints.filter(c => c.id !== complaintId);
    localStorage.setItem('campusComplaints', JSON.stringify(complaints));
    
    loadAdminDashboard();
    showNotification('✅ Complaint deleted!', 'success');
}

function markComplaintResolved(complaintId) {
    let complaints = JSON.parse(localStorage.getItem('campusComplaints')) || [];
    const complaint = complaints.find(c => c.id === complaintId);
    
    if (complaint) {
        complaint.status = 'resolved';
        complaint.resolvedAt = new Date().toISOString();
    }
    
    localStorage.setItem('campusComplaints', JSON.stringify(complaints));
    loadAdminDashboard();
    showNotification('✅ Complaint marked as resolved!', 'success');
}

// Helper function to show notifications (if not already defined)
if (typeof showNotification === 'undefined') {
    function showNotification(message, type = 'info') {
        console.log(message);
    }
}

// Helper function to get current user (if not already defined)
if (typeof getCurrentUser === 'undefined') {
    function getCurrentUser() {
        const user = localStorage.getItem('currentUser');
        return user ? JSON.parse(user) : null;
    }
}

// ==================== SMOOTH SCROLLING ====================


document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const target = document.querySelector(this.getAttribute('href'));
        if (target && this.getAttribute('href') !== '#') {
            e.preventDefault();
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});