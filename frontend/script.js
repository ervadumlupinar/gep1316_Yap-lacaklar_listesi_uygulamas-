/**
 * LUNARIS - FRONTEND LOGIC (API TABANLI)
 * Veriler artık LocalStorage yerine SQLite veritabanından çekiliyor.
 */

const API_URL = 'http://localhost:3000/api';

// --- 1. DEĞİŞKENLER VE DURUM YÖNETİMİ ---
let tasks = [];
let currentFilter = 'all';
let searchQuery = '';
let editMode = false;
let editTaskId = null;

const todoForm = document.getElementById('todo-form');
const taskList = document.getElementById('task-list');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit');
const searchInput = document.getElementById('search-input');
const filterBtns = document.querySelectorAll('.btn-filter');

// İstatistik Elementleri
const statTotal = document.getElementById('stat-total');
const statCompleted = document.getElementById('stat-completed');
const statPending = document.getElementById('stat-pending');
const statPercent = document.getElementById('stat-percent');
const progressBar = document.getElementById('progress-bar');

// --- 2. BAŞLATMA ---
document.addEventListener('DOMContentLoaded', () => {
    fetchTasks();
    setupEventListeners();
});

function setupEventListeners() {
    // Arama girişi
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        renderTasks();
    });

    // Filtreleme butonları
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });

    // Düzenleme İptal
    cancelEditBtn.addEventListener('click', resetForm);
}

// --- 3. API'DEN GÖREVLERİ ÇEK ---
async function fetchTasks() {
    try {
        const response = await fetch(`${API_URL}/tasks`);
        tasks = await response.json();
        renderTasks();
        updateStats();
    } catch (err) {
        showToast('Veriler yüklenirken bir hata oluştu.', 'error');
        console.error(err);
    }
}

// --- 4. GÖREV EKLEME ---
todoForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const titleInput = document.getElementById('task-title');
    const categoryInput = document.getElementById('task-category');
    const dateInput = document.getElementById('task-date');
    const noteInput = document.getElementById('task-note');

    if (!titleInput.value.trim()) {
        showToast('Görev başlığı boş olamaz!', 'error');
        return;
    }

    const newTask = {
        title: titleInput.value.trim(),
        category: categoryInput.value,
        due_date: dateInput.value,
        note: noteInput.value.trim()
    };

    try {
        let response;
        if (editMode) {
            // GÜNCELLEME MODU
            response = await fetch(`${API_URL}/tasks/${editTaskId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newTask)
            });
        } else {
            // EKLEME MODU
            response = await fetch(`${API_URL}/tasks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newTask)
            });
        }

        if (response.ok) {
            showToast(editMode ? 'Görev güncellendi.' : 'Görev başarıyla eklendi.');
            resetForm();
            fetchTasks(); 
        } else {
            const errorData = await response.json();
            showToast(errorData.error || 'İşlem hatası!', 'error');
        }
    } catch (err) {
        showToast('Sunucu bağlantı hatası!', 'error');
    }
});

function resetForm() {
    todoForm.reset();
    editMode = false;
    editTaskId = null;
    submitBtn.textContent = 'Görevi Oluştur';
    cancelEditBtn.style.display = 'none';
}

// --- 5. RENDER MANTIĞI ---
function renderTasks() {
    // Filtreleme ve Arama Uygula
    let filteredTasks = tasks.filter(task => {
        const matchesSearch = task.title.toLowerCase().includes(searchQuery) || 
                              (task.note && task.note.toLowerCase().includes(searchQuery));
        
        let matchesFilter = true;
        if (currentFilter === 'pending') matchesFilter = !task.completed;
        else if (currentFilter === 'completed') matchesFilter = task.completed;
        else if (currentFilter !== 'all') matchesFilter = task.category === currentFilter;

        return matchesSearch && matchesFilter;
    });

    if (filteredTasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <i data-lucide="search-x" style="width: 48px; height: 48px;"></i>
                <p>Aradığın kriterlere uygun görev bulunamadı.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    taskList.innerHTML = '';
    filteredTasks.forEach(task => {
        const card = document.createElement('div');
        card.className = `task-card ${task.completed ? 'completed' : ''}`;
        
        card.innerHTML = `
            <div class="task-info">
                <div class="task-title">${task.title}</div>
                <div class="task-meta">
                    <span class="badge badge-${task.category.toLowerCase()}">${task.category}</span>
                    ${task.due_date ? `<span><i data-lucide="calendar" style="width: 14px; vertical-align: middle;"></i> ${task.due_date}</span>` : ''}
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

// --- 6. İŞLEMLER (API TABANLI) ---

// Durum Değiştir (Toggle)
window.toggleTask = async (id) => {
    try {
        const response = await fetch(`${API_URL}/tasks/${id}/toggle`, { method: 'PATCH' });
        if (response.ok) {
            fetchTasks();
        }
    } catch (err) {
        showToast('Bağlantı hatası.', 'error');
    }
};

// Silme
window.deleteTask = async (id) => {
    if (confirm('Bu görevi silmek istediğine emin misin?')) {
        try {
            const response = await fetch(`${API_URL}/tasks/${id}`, { method: 'DELETE' });
            if (response.ok) {
                showToast('Görev silindi.', 'error');
                fetchTasks();
            }
        } catch (err) {
            showToast('Bağlantı hatası.', 'error');
        }
    }
};

// Düzenleme (Forma Doldurma)
window.editTask = (id) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    // Formu doldur
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-category').value = task.category;
    document.getElementById('task-date').value = task.due_date || '';
    document.getElementById('task-note').value = task.note || '';

    // Modu değiştir
    editMode = true;
    editTaskId = id;
    submitBtn.textContent = 'Görevi Güncelle';
    cancelEditBtn.style.display = 'inline-block';
    
    // Sayfayı forma kaydır
    document.querySelector('.task-form-container').scrollIntoView({ behavior: 'smooth' });
};

// --- 7. İSTATİSTİKLER ---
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

// --- 8. TOAST BİLDİRİMLERİ ---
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
