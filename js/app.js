// Configuration
const API_BASE_URL = 'http://localhost:3000/api';
let API_KEY = localStorage.getItem('beasiswa_api_key') || '';
let allScholarships = [];
let filteredScholarships = [];
let showActiveOnlyFlag = false;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    if (!API_KEY) {
        showApiKeyModal();
    } else {
        initializeApp();
    }
});

// Show API Key Modal
function showApiKeyModal() {
    document.getElementById('apiKeyModal').style.display = 'block';
}

// Save API Key
function saveApiKey() {
    const apiKeyInput = document.getElementById('apiKeyInput').value.trim();
    
    if (!apiKeyInput) {
        alert('Harap masukkan API Key!');
        return;
    }

    // Validate API Key
    fetch(`${API_BASE_URL}/validate`, {
        headers: {
            'x-api-key': apiKeyInput
        }
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            API_KEY = apiKeyInput;
            localStorage.setItem('beasiswa_api_key', API_KEY);
            document.getElementById('apiKeyModal').style.display = 'none';
            initializeApp();
        } else {
            alert('API Key tidak valid! Pastikan API Key sudah benar.');
        }
    })
    .catch(error => {
        alert('Gagal validasi API Key. Pastikan server API berjalan di ' + API_BASE_URL);
        console.error('Error:', error);
    });
}

// Change API Key
function changeApiKey() {
    localStorage.removeItem('beasiswa_api_key');
    API_KEY = '';
    showApiKeyModal();
}

// Initialize Application
async function initializeApp() {
    try {
        await loadStatistics();
        await loadScholarships();
        await populateNegaraFilter();
    } catch (error) {
        console.error('Error initializing app:', error);
        showError('Gagal memuat data. Pastikan server API berjalan dan API Key valid.');
    }
}

// Load Statistics
async function loadStatistics() {
    try {
        const response = await fetch(`${API_BASE_URL}/statistics`, {
            headers: {
                'x-api-key': API_KEY
            }
        });
        const data = await response.json();

        if (data.success) {
            const stats = data.data;
            document.getElementById('totalBeasiswa').textContent = stats.total[0].total;
            document.getElementById('activeBeasiswa').textContent = stats.active[0].active;
            document.getElementById('totalNegara').textContent = stats.byNegara.length;
            document.getElementById('totalJenjang').textContent = stats.byJenjang.length;
        }
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

// Load Scholarships
async function loadScholarships() {
    const grid = document.getElementById('scholarshipsGrid');
    grid.innerHTML = '<div class="loading"><div class="spinner"></div><p>Memuat data beasiswa...</p></div>';

    try {
        const response = await fetch(`${API_BASE_URL}/scholarships`, {
            headers: {
                'x-api-key': API_KEY
            }
        });
        const data = await response.json();

        if (data.success) {
            allScholarships = data.data;
            filteredScholarships = [...allScholarships];
            displayScholarships(filteredScholarships);
        } else {
            showError('Gagal memuat data beasiswa');
        }
    } catch (error) {
        console.error('Error loading scholarships:', error);
        showError('Gagal menghubungi server API');
    }
}

// Display Scholarships
function displayScholarships(scholarships) {
    const grid = document.getElementById('scholarshipsGrid');
    const resultsCount = document.getElementById('resultsCount');

    if (scholarships.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🔍</div>
                <h3>Tidak ada beasiswa ditemukan</h3>
                <p>Coba ubah filter atau kata kunci pencarian Anda</p>
            </div>
        `;
        resultsCount.textContent = 'Tidak ada hasil';
        return;
    }

    resultsCount.textContent = `Menampilkan ${scholarships.length} beasiswa`;

    grid.innerHTML = scholarships.map(scholarship => {
        const deadline = new Date(scholarship.deadline);
        const today = new Date();
        const daysUntilDeadline = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));
        const isActive = daysUntilDeadline > 0;
        const isUrgent = daysUntilDeadline > 0 && daysUntilDeadline <= 30;

        return `
            <div class="scholarship-card" onclick="showDetail(${scholarship.id})">
                <div class="scholarship-header">
                    <h3 class="scholarship-title">${scholarship.nama_beasiswa}</h3>
                    <p class="scholarship-organizer">📌 ${scholarship.penyelenggara}</p>
                    <div>
                        <span class="badge badge-jenjang">${scholarship.jenjang}</span>
                        <span class="badge badge-negara">🌍 ${scholarship.negara}</span>
                        <span class="badge ${isActive ? 'badge-active' : 'badge-expired'}">
                            ${isActive ? '✅ Aktif' : '❌ Expired'}
                        </span>
                    </div>
                </div>
                
                <p class="scholarship-description">${scholarship.deskripsi || 'Deskripsi tidak tersedia'}</p>
                
                <div class="scholarship-deadline ${isUrgent ? 'urgent' : ''}">
                    <span>📅</span>
                    <span>Deadline: ${formatDate(scholarship.deadline)}</span>
                    ${isActive ? `<span>(${daysUntilDeadline} hari lagi)</span>` : ''}
                </div>
                
                <div class="scholarship-footer">
                    <button class="btn-detail" onclick="event.stopPropagation(); showDetail(${scholarship.id})">
                        Detail
                    </button>
                    ${scholarship.link_pendaftaran ? `
                        <a href="${scholarship.link_pendaftaran}" target="_blank" class="btn-apply" onclick="event.stopPropagation()">
                            Daftar Sekarang →
                        </a>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// Show Detail Modal
async function showDetail(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/scholarships/${id}`, {
            headers: {
                'x-api-key': API_KEY
            }
        });
        const data = await response.json();

        if (data.success) {
            const scholarship = data.data;
            const deadline = new Date(scholarship.deadline);
            const today = new Date();
            const daysUntilDeadline = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));
            const isActive = daysUntilDeadline > 0;

            const detailContent = `
                <div class="detail-header">
                    <h2 class="detail-title">${scholarship.nama_beasiswa}</h2>
                    <p class="scholarship-organizer">📌 ${scholarship.penyelenggara}</p>
                    <div style="margin-top: 10px;">
                        <span class="badge badge-jenjang">${scholarship.jenjang}</span>
                        <span class="badge badge-negara">🌍 ${scholarship.negara}</span>
                        <span class="badge ${isActive ? 'badge-active' : 'badge-expired'}">
                            ${isActive ? '✅ Aktif' : '❌ Expired'}
                        </span>
                    </div>
                </div>

                <div class="detail-section">
                    <h3>📋 Informasi Umum</h3>
                    <div class="detail-info">
                        <div class="detail-label">Penyelenggara:</div>
                        <div class="detail-value">${scholarship.penyelenggara}</div>
                        
                        <div class="detail-label">Jenjang:</div>
                        <div class="detail-value">${scholarship.jenjang}</div>
                        
                        <div class="detail-label">Negara:</div>
                        <div class="detail-value">${scholarship.negara}</div>
                        
                        <div class="detail-label">Deadline:</div>
                        <div class="detail-value">
                            ${formatDate(scholarship.deadline)}
                            ${isActive ? `<strong style="color: var(--success);">(${daysUntilDeadline} hari lagi)</strong>` : 
                            '<strong style="color: var(--danger);">(Sudah ditutup)</strong>'}
                        </div>
                    </div>
                </div>

                <div class="detail-section">
                    <h3>📝 Deskripsi</h3>
                    <p>${scholarship.deskripsi || 'Deskripsi tidak tersedia'}</p>
                </div>

                ${scholarship.benefits ? `
                    <div class="detail-section">
                        <h3>💰 Benefit yang Didapat</h3>
                        <div class="benefits-list">
                            ${scholarship.benefits}
                        </div>
                    </div>
                ` : ''}

                <div class="action-buttons">
                    <button onclick="closeDetailModal()" class="btn btn-secondary btn-large">
                        Tutup
                    </button>
                    ${scholarship.link_pendaftaran ? `
                        <a href="${scholarship.link_pendaftaran}" target="_blank" class="btn btn-primary btn-large" style="text-align: center; text-decoration: none; display: block;">
                            🚀 Daftar Sekarang
                        </a>
                    ` : ''}
                </div>
            `;

            document.getElementById('detailContent').innerHTML = detailContent;
            document.getElementById('detailModal').style.display = 'block';
        }
    } catch (error) {
        console.error('Error loading detail:', error);
        alert('Gagal memuat detail beasiswa');
    }
}

// Close Detail Modal
function closeDetailModal() {
    document.getElementById('detailModal').style.display = 'none';
}

// Populate Negara Filter
async function populateNegaraFilter() {
    try {
        const response = await fetch(`${API_BASE_URL}/statistics`, {
            headers: {
                'x-api-key': API_KEY
            }
        });
        const data = await response.json();

        if (data.success) {
            const negaraSelect = document.getElementById('negaraFilter');
            const countries = data.data.byNegara.map(item => item.negara);
            
            countries.forEach(negara => {
                const option = document.createElement('option');
                option.value = negara;
                option.textContent = negara;
                negaraSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error populating negara filter:', error);
    }
}

// Apply Filters
function applyFilters() {
    const searchQuery = document.getElementById('searchInput').value.toLowerCase();
    const jenjangFilter = document.getElementById('jenjangFilter').value;
    const negaraFilter = document.getElementById('negaraFilter').value;
    const sortBy = document.getElementById('sortBy').value.split('-');
    const sortField = sortBy[0];
    const sortOrder = sortBy[1];

    // Filter
    filteredScholarships = allScholarships.filter(scholarship => {
        const matchesSearch = searchQuery === '' || 
            scholarship.nama_beasiswa.toLowerCase().includes(searchQuery) ||
            scholarship.penyelenggara.toLowerCase().includes(searchQuery) ||
            (scholarship.deskripsi && scholarship.deskripsi.toLowerCase().includes(searchQuery));

        const matchesJenjang = jenjangFilter === '' || scholarship.jenjang === jenjangFilter;
        const matchesNegara = negaraFilter === '' || scholarship.negara === negaraFilter;

        return matchesSearch && matchesJenjang && matchesNegara;
    });

    // Apply active only filter if enabled
    if (showActiveOnlyFlag) {
        const today = new Date();
        filteredScholarships = filteredScholarships.filter(scholarship => {
            const deadline = new Date(scholarship.deadline);
            return deadline >= today;
        });
    }

    // Sort
    filteredScholarships.sort((a, b) => {
        let compareA = a[sortField];
        let compareB = b[sortField];

        if (sortField === 'deadline') {
            compareA = new Date(compareA);
            compareB = new Date(compareB);
        } else if (typeof compareA === 'string') {
            compareA = compareA.toLowerCase();
            compareB = compareB.toLowerCase();
        }

        if (sortOrder === 'asc') {
            return compareA > compareB ? 1 : -1;
        } else {
            return compareA < compareB ? 1 : -1;
        }
    });

    displayScholarships(filteredScholarships);
}

// Reset Filters
function resetFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('jenjangFilter').value = '';
    document.getElementById('negaraFilter').value = '';
    document.getElementById('sortBy').value = 'deadline-asc';
    showActiveOnlyFlag = false;
    
    const activeBtn = document.getElementById('activeOnlyBtn');
    activeBtn.textContent = 'Tampilkan Hanya Beasiswa Aktif';
    activeBtn.classList.remove('active');
    
    filteredScholarships = [...allScholarships];
    displayScholarships(filteredScholarships);
}

// Show Active Only
function showActiveOnly() {
    showActiveOnlyFlag = !showActiveOnlyFlag;
    const btn = document.getElementById('activeOnlyBtn');
    
    if (showActiveOnlyFlag) {
        btn.textContent = 'Tampilkan Semua Beasiswa';
        btn.classList.add('active');
    } else {
        btn.textContent = 'Tampilkan Hanya Beasiswa Aktif';
        btn.classList.remove('active');
    }
    
    applyFilters();
}

// Format Date
function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('id-ID', options);
}

// Show Error
function showError(message) {
    const grid = document.getElementById('scholarshipsGrid');
    grid.innerHTML = `
        <div class="empty-state">
            <div class="empty-state-icon">⚠️</div>
            <h3>Terjadi Kesalahan</h3>
            <p>${message}</p>
            <button onclick="initializeApp()" class="btn btn-primary" style="margin-top: 20px;">
                Coba Lagi
            </button>
        </div>
    `;
}

// Event Listeners for real-time filtering
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    const jenjangFilter = document.getElementById('jenjangFilter');
    const negaraFilter = document.getElementById('negaraFilter');
    const sortBy = document.getElementById('sortBy');

    if (searchInput) {
        searchInput.addEventListener('input', debounce(applyFilters, 500));
    }
    if (jenjangFilter) {
        jenjangFilter.addEventListener('change', applyFilters);
    }
    if (negaraFilter) {
        negaraFilter.addEventListener('change', applyFilters);
    }
    if (sortBy) {
        sortBy.addEventListener('change', applyFilters);
    }
});

// Debounce function for search
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Close modal when clicking outside
window.onclick = function(event) {
    const apiKeyModal = document.getElementById('apiKeyModal');
    const detailModal = document.getElementById('detailModal');
    
    if (event.target === apiKeyModal) {
        // Don't close API key modal by clicking outside
    }
    if (event.target === detailModal) {
        closeDetailModal();
    }
}