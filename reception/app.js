// Ma'lumotlar
let students = JSON.parse(localStorage.getItem('students')) || [];
let currentStudentId = null;

// Yo'nalishlar
const courses = {
    til: [
        'Ingliz tili (IELTS)',
        'Ingliz tili (CEFR)',
        'English Medicine',
        'Business Speaking',
        'Rus tili',
        'Turk tili',
        'Nemis tili',
        'Xitoy tili',
        'Koreys tili',
        'Arab tili'
    ],
    kurs: [
        '3D MAX',
        'IT-kurslar (Dasturlash)',
        'Kompyuter savodxonligi'
    ],
    fan: [
        'Matematika',
        'Fizika',
        'Kimyo',
        'Biologiya',
        'Tarix',
        'Huquq'
    ]
};

// Theme Toggle
const themeToggle = document.getElementById('themeToggle');
const body = document.body;
const savedTheme = localStorage.getItem('theme') || 'dark';

if (savedTheme === 'light') {
    body.classList.add('light-mode');
}

themeToggle.addEventListener('click', () => {
    body.classList.toggle('light-mode');
    const theme = body.classList.contains('light-mode') ? 'light' : 'dark';
    localStorage.setItem('theme', theme);
});

// Category change handler
const categorySelect = document.getElementById('category');
const courseSelect = document.getElementById('course');

categorySelect.addEventListener('change', (e) => {
    const category = e.target.value;
    courseSelect.disabled = false;
    courseSelect.innerHTML = '<option value="">Yo\'nalishni tanlang...</option>';
    
    if (category && courses[category]) {
        courses[category].forEach(course => {
            const option = document.createElement('option');
            option.value = course;
            option.textContent = course;
            courseSelect.appendChild(option);
        });
    } else {
        courseSelect.disabled = true;
        courseSelect.innerHTML = '<option value="">Avval kategoriyani tanlang</option>';
    }
});

// Bugungi sanani default qilish
document.getElementById('registrationDate').valueAsDate = new Date();
document.getElementById('paymentDateInput').valueAsDate = new Date();

// Form Submit
const studentForm = document.getElementById('studentForm');
studentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const student = {
        id: Date.now(),
        firstName: document.getElementById('firstName').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        age: parseInt(document.getElementById('age').value),
        school: document.getElementById('school').value.trim(),
        category: document.getElementById('category').value,
        course: document.getElementById('course').value,
        registrationDate: document.getElementById('registrationDate').value,
        paymentStatus: 'pending', // pending, paid, unpaid
        lastPaymentDate: null,
        addedAt: new Date().toISOString()
    };
    
    students.push(student);
    saveData();
    studentForm.reset();
    courseSelect.disabled = true;
    courseSelect.innerHTML = '<option value="">Avval kategoriyani tanlang</option>';
    document.getElementById('registrationDate').valueAsDate = new Date();
    
    updateAllDisplays();
    showNotification('O\'quvchi muvaffaqiyatli qo\'shildi!', 'success');
});

// Search
const searchInput = document.getElementById('searchInput');
searchInput.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase().trim();
    updateAllDisplays(searchTerm);
});

// Tabs
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const tabName = btn.getAttribute('data-tab');
        
        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));
        
        btn.classList.add('active');
        document.getElementById(tabName + 'Tab').classList.add('active');
    });
});

// Modal functions
const modal = document.getElementById('paymentModal');
const closeModalBtn = document.getElementById('closeModal');

closeModalBtn.addEventListener('click', closeModal);

modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

function openPaymentModal(studentId) {
    currentStudentId = studentId;
    const student = students.find(s => s.id === studentId);
    
    if (student) {
        document.getElementById('studentNameModal').textContent = 
            `${student.firstName} ${student.lastName} - ${student.course}`;
        modal.classList.add('active');
    }
}

function closeModal() {
    modal.classList.remove('active');
    currentStudentId = null;
}

// Payment buttons
document.querySelectorAll('.btn-payment').forEach(btn => {
    btn.addEventListener('click', () => {
        const status = btn.getAttribute('data-status');
        const paymentDate = document.getElementById('paymentDateInput').value;
        
        if (currentStudentId) {
            updatePaymentStatus(currentStudentId, status, paymentDate);
            closeModal();
        }
    });
});

// Update payment status
function updatePaymentStatus(studentId, status, paymentDate) {
    const student = students.find(s => s.id === studentId);
    
    if (student) {
        student.paymentStatus = status;
        student.lastPaymentDate = paymentDate;
        
        saveData();
        updateAllDisplays();
        
        const statusText = status === 'paid' ? 'To\'langan deb belgilandi' : 'To\'lanmagan deb belgilandi';
        showNotification(statusText, 'success');
    }
}

// To'lov holatini aniqlash
function getPaymentStatus(student) {
    // Agar reception tomonidan belgilangan bo'lsa
    if (student.paymentStatus === 'paid') {
        return { class: 'paid', text: 'To\'langan' };
    }
    
    if (student.paymentStatus === 'unpaid') {
        return { class: 'unpaid', text: 'To\'lanmagan' };
    }
    
    // Avtomatik hisoblash
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const registration = new Date(student.registrationDate);
    registration.setHours(0, 0, 0, 0);
    
    // Ro'yxatdan o'tgan kundan 3 kun o'tishi kerak
    const paymentDue = new Date(registration);
    paymentDue.setDate(paymentDue.getDate() + 7);
    
    const daysUntilPayment = Math.floor((paymentDue - today) / (1000 * 60 * 60 * 24));
    
    if (daysUntilPayment > 0) {
        return { class: 'pending', text: `${daysUntilPayment} kun qoldi` };
    } else if (daysUntilPayment === 0) {
        return { class: 'pending', text: 'Bugun' };
    } else {
        // Har oylik to'lovni tekshirish
        if (student.lastPaymentDate) {
            const lastPayment = new Date(student.lastPaymentDate);
            lastPayment.setHours(0, 0, 0, 0);
            
            const nextPayment = new Date(lastPayment);
            nextPayment.setMonth(nextPayment.getMonth() + 1);
            
            const daysUntilNext = Math.floor((nextPayment - today) / (1000 * 60 * 60 * 24));
            
            if (daysUntilNext > 3) {
                return { class: 'paid', text: 'To\'langan' };
            } else if (daysUntilNext >= 0 && daysUntilNext <= 3) {
                return { class: 'pending', text: `${daysUntilNext} kun qoldi` };
            } else {
                return { class: 'unpaid', text: 'To\'lanmagan' };
            }
        } else {
            return { class: 'unpaid', text: 'To\'lanmagan' };
        }
    }
}

// Display students by category
function displayStudentsByCategory(category, containerId, searchTerm = '') {
    const container = document.getElementById(containerId);
    let filteredStudents = students.filter(s => s.category === category);
    
    if (searchTerm) {
        filteredStudents = filteredStudents.filter(s => 
            s.firstName.toLowerCase().includes(searchTerm) ||
            s.lastName.toLowerCase().includes(searchTerm)
        );
    }
    
    if (filteredStudents.length === 0) {
        container.innerHTML = `
            <div class="no-results">
                <p>${searchTerm ? 'Hech qanday o\'quvchi topilmadi' : 'Bu kategoriyada hali o\'quvchilar yo\'q'}</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = filteredStudents.map(student => {
        const paymentStatus = getPaymentStatus(student);
        return createStudentCard(student, paymentStatus);
    }).join('');
    
    // Payment toggle listeners
    container.querySelectorAll('.btn-payment-toggle').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = parseInt(btn.getAttribute('data-id'));
            openPaymentModal(id);
        });
    });
    
    // Delete button listeners
    container.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = parseInt(btn.getAttribute('data-id'));
            deleteStudent(id);
        });
    });
}

// Create student card HTML
function createStudentCard(student, paymentStatus) {
    return `
        <div class="student-card ${paymentStatus.class}">
            <div class="student-header">
                <div class="student-name">${student.firstName} ${student.lastName}</div>
                <span class="payment-badge ${paymentStatus.class}" title="To'lov holatini o'zgartirish uchun bosing">${paymentStatus.text}</span>
            </div>
            <div class="student-info">
                <div class="info-row">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                    <span>${student.age} yosh</span>
                </div>
                <div class="info-row">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
                    </svg>
                    <span>${student.school}</span>
                </div>
                <div class="info-row">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                    <span>Ro'yxat: ${formatDate(student.registrationDate)}</span>
                </div>
                ${student.lastPaymentDate ? `
                <div class="info-row">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                    <span>Oxirgi to'lov: ${formatDate(student.lastPaymentDate)}</span>
                </div>
                ` : ''}
                <span class="category-badge ${student.category}">${getCategoryName(student.category)}</span>
                <div class="course-tag">${student.course}</div>
            </div>
            <button class="btn-payment-toggle" data-id="${student.id}">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="2" y="5" width="20" height="14" rx="2"></rect>
                    <line x1="2" y1="10" x2="22" y2="10"></line>
                </svg>
                To'lov holatini o'zgartirish
            </button>
            <button class="btn-delete" data-id="${student.id}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    <line x1="10" y1="11" x2="10" y2="17"></line>
                    <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
                O'chirish
            </button>
        </div>
    `;
}

// Get category name
function getCategoryName(category) {
    const names = {
        til: 'TIL',
        kurs: 'KURS',
        fan: 'FAN'
    };
    return names[category] || category;
}

// Update statistics
function updateStatistics() {
    let paidCount = 0;
    let pendingCount = 0;
    let unpaidCount = 0;
    
    students.forEach(student => {
        const status = getPaymentStatus(student);
        if (status.class === 'paid') paidCount++;
        else if (status.class === 'pending') pendingCount++;
        else if (status.class === 'unpaid') unpaidCount++;
    });
    
    document.getElementById('paidCount').textContent = paidCount;
    document.getElementById('pendingCount').textContent = pendingCount;
    document.getElementById('unpaidCount').textContent = unpaidCount;
}

// Update counts
function updateCounts() {
    const langCount = students.filter(s => s.category === 'til').length;
    const courseCount = students.filter(s => s.category === 'kurs').length;
    const subjectCount = students.filter(s => s.category === 'fan').length;
    
    document.getElementById('langCount').textContent = `(${langCount})`;
    document.getElementById('courseCount').textContent = `(${courseCount})`;
    document.getElementById('subjectCount').textContent = `(${subjectCount})`;
}

// Update all displays
function updateAllDisplays(searchTerm = '') {
    displayStudentsByCategory('til', 'languagesList', searchTerm);
    displayStudentsByCategory('kurs', 'coursesList', searchTerm);
    displayStudentsByCategory('fan', 'subjectsList', searchTerm);
    updateStatistics();
    updateCounts();
}

// Delete student
function deleteStudent(id) {
    if (confirm('Rostdan ham bu o\'quvchini o\'chirmoqchimisiz?')) {
        students = students.filter(s => s.id !== id);
        saveData();
        updateAllDisplays();
        showNotification('O\'quvchi o\'chirildi', 'success');
    }
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
}

// Save to localStorage
function saveData() {
    localStorage.setItem('students', JSON.stringify(students));
}

// Notification
function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#10b981' : '#ef4444'};
        color: white;
        padding: 16px 24px;
        border-radius: 12px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        font-weight: 600;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(400px); opacity: 0; }
    }
`;
document.head.appendChild(style);

// Initialize
updateAllDisplays();