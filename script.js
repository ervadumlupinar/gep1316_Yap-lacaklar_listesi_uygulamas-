/**
 * ZEN TASK - JAVASCRIPT MANTIĞI
 * Görev Yönetimi, LocalStorage ve Dinamik UI
 */

// --- 1. DEĞİŞKENLER VE DURUM YÖNETİMİ ---
let tasks = JSON.parse(localStorage.getItem('lunarisTasks')) || [];
const todoForm = document.getElementById('todo-form');
const taskList = document.getElementById('task-list');

// İstatistik Elementleri
const statTotal = document.getElementById('stat-total');
const statCompleted = document.getElementById('stat-completed');
const statPending = document.getElementById('stat-pending');
const statPercent = document.getElementById('stat-percent');
const progressBar = document.getElementById('progress-bar');

// --- 2. BAŞLATMA ---
document.addEventListener('DOMContentLoaded', () => {
    renderTasks();
    updateStats();
});

// --- 3. GÖREV EKLEME ---
todoForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const titleInput = document.getElementById('task-title');
    const categoryInput = document.getElementById('task-category');
    const dateInput = document.getElementById('task-date');
    const noteInput = document.getElementById('task-note');

    // Validasyon
    if (!titleInput.value.trim()) {
        showToast('Görev başlığı boş olamaz!', 'error');
        return;
    }

    // Tarih kontrolü (Geçmiş tarih uyarısı opsiyonel ama ekleyelim)
    if (dateInput.value) {
        const selectedDate = new Date(dateInput.value);
        const today = new Date();
        today.setHours(0,0,0,0);
        if (selectedDate < today) {
            showToast('Dikkat: Geçmiş bir tarih seçtiniz.', 'error');
        }
    }

    const newTask = {
        id: Date.now(),
        title: titleInput.value.trim(),
        category: categoryInput.value,
        date: dateInput.value,
        note: noteInput.value.trim(),
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask); // Yeni görevi en başa ekle
    saveAndRender();
    todoForm.reset();
    showToast('Görev başarıyla eklendi.');
});

// --- 4. VERİ SAKLAMA VE RENDER ---
function saveAndRender() {
    localStorage.setItem('lunarisTasks', JSON.stringify(tasks));
    renderTasks();
    updateStats();
}

function renderTasks() {
    if (tasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <i data-lucide="sparkles" style="width: 48px; height: 48px;"></i>
                <p>Evrenin henüz çok sessiz. Yeni bir görev ekleyerek hayat kat.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    taskList.innerHTML = '';
    tasks.forEach(task => {
        const card = document.createElement('div');
        card.className = `task-card ${task.completed ? 'completed' : ''}`;
        
        card.innerHTML = `
            <div class="task-info">
                <div class="task-title">${task.title}</div>
                <div class="task-meta">
                    <span class="badge badge-${task.category.toLowerCase()}">${task.category}</span>
                    ${task.date ? `<span><i data-lucide="calendar" style="width: 14px; vertical-align: middle;"></i> ${task.date}</span>` : ''}
                </div>
                ${task.note ? `<div class="task-note">${task.note}</div>` : ''}
            </div>
            <div class="task-actions">
                <button class="btn-icon btn-complete ${task.completed ? 'active' : ''}" onclick="toggleTask(${task.id})" title="Tamamla">
                    <i data-lucide="${task.completed ? 'check-circle' : 'circle'}"></i>
                </button>
                <button class="btn-icon" onclick="editTask(${task.id})" title="Düzenle">
                    <i data-lucide="edit-3"></i>
                </button>
                <button class="btn-icon" onclick="deleteTask(${task.id})" title="Sil">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;
        taskList.appendChild(card);
    });

    lucide.createIcons();
}

// --- 5. İŞLEMLER ---

// Tamamlama / Geri Alma
window.toggleTask = (id) => {
    tasks = tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
    saveAndRender();
};

// Silme
window.deleteTask = (id) => {
    if (confirm('Bu görevi silmek istediğine emin misin?')) {
        tasks = tasks.filter(t => t.id !== id);
        saveAndRender();
        showToast('Görev silindi.', 'error');
    }
};

// Düzenleme (Basit prompt tabanlı veya geliştirilebilir)
window.editTask = (id) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const newTitle = prompt('Yeni görev başlığı:', task.title);
    if (newTitle === null) return; // İptal
    
    if (newTitle.trim() === '') {
        showToast('Başlık boş olamaz!', 'error');
        return;
    }

    const newNote = prompt('Yeni not (isteğe bağlı):', task.note);
    
    tasks = tasks.map(t => t.id === id ? { ...t, title: newTitle.trim(), note: newNote || '' } : t);
    saveAndRender();
    showToast('Görev güncellendi.');
};

// --- 6. İSTATİSTİKLER ---
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    statTotal.textContent = total;
    statCompleted.textContent = completed;
    statPending.textContent = pending;
    statPercent.textContent = `${percent}%`;
    progressBar.style.width = `${percent}%`;
}

// --- 7. TOAST BİLDİRİMLERİ ---
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'error' : ''}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(20px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
