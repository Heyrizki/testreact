// Sistem Manajemen Ternak Indonesia
// File: script.js
// Fungsi utama untuk manajemen ternak sapi, domba, dan kambing

class TernakManager {
    constructor() {
        this.livestockData = this.loadFromLocalStorage();
        this.currentEditId = null;
        this.initEventListeners();
        this.renderTable();
        this.updateStats();
    }

    // Fungsi untuk menyimpan data ke localStorage
    saveToLocalStorage() {
        localStorage.setItem('ternakData', JSON.stringify(this.livestockData));
    }

    // Fungsi untuk memuat data dari localStorage
    loadFromLocalStorage() {
        const data = localStorage.getItem('ternakData');
        return data ? JSON.parse(data) : [];
    }

    // Inisialisasi event listeners
    initEventListeners() {
        const form = document.getElementById('livestock-form');
        form.addEventListener('submit', (e) => this.handleSubmit(e));

        // Event listener untuk filter
        document.getElementById('filter-jenis').addEventListener('change', () => this.renderTable());
        document.getElementById('filter-status').addEventListener('change', () => this.renderTable());
        document.getElementById('search-input').addEventListener('input', () => this.renderTable());

        // Set tanggal hari ini secara otomatis
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('tanggal-catat').value = today;
    }

    // Fungsi untuk menangani submit form
    handleSubmit(e) {
        e.preventDefault();

        // Ambil nilai dari form
        const jenis = document.getElementById('jenis').value;
        const idTernak = document.getElementById('id-ternak').value.toUpperCase();
        const nama = document.getElementById('nama').value;
        const umur = parseInt(document.getElementById('umur').value);
        const berat = parseFloat(document.getElementById('berat').value);
        const jenisKelamin = document.getElementById('jenis-kelamin').value;
        const status = document.getElementById('status').value;
        const tanggalCatat = document.getElementById('tanggal-catat').value;

        // Validasi form
        if (!this.validateForm(jenis, idTernak, nama, umur, berat, jenisKelamin, status, tanggalCatat)) {
            alert('Mohon lengkapi semua field dengan benar!');
            return;
        }

        // Cek apakah ID ternak sudah ada
        if (this.isDuplicateId(idTernak, this.currentEditId)) {
            alert('ID Ternak sudah digunakan. Gunakan ID yang berbeda.');
            return;
        }

        // Buat objek ternak baru
        const ternak = {
            id: this.currentEditId || this.generateId(),
            jenis,
            idTernak,
            nama,
            umur,
            berat,
            jenisKelamin,
            status,
            tanggalCatat
        };

        // Jika sedang mengedit, update data, jika tidak tambahkan data baru
        if (this.currentEditId) {
            const index = this.livestockData.findIndex(item => item.id === this.currentEditId);
            this.livestockData[index] = ternak;
            this.currentEditId = null;
        } else {
            this.livestockData.push(ternak);
        }

        // Simpan ke localStorage
        this.saveToLocalStorage();

        // Update tampilan
        this.renderTable();
        this.updateStats();

        // Reset form
        this.resetForm();
        
        alert('Data ternak berhasil disimpan!');
    }

    // Validasi form
    validateForm(jenis, idTernak, nama, umur, berat, jenisKelamin, status, tanggalCatat) {
        return jenis && idTernak && nama && !isNaN(umur) && umur >= 0 && 
               !isNaN(berat) && berat > 0 && jenisKelamin && status && tanggalCatat;
    }

    // Cek duplikasi ID
    isDuplicateId(idTernak, currentEditId) {
        return this.livestockData.some(item => 
            item.idTernak === idTernak && item.id !== currentEditId
        );
    }

    // Generate ID unik jika belum ada
    generateId() {
        return 'TERNK-' + Date.now();
    }

    // Reset form
    resetForm() {
        document.getElementById('livestock-form').reset();
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('tanggal-catat').value = today;
    }

    // Render tabel ternak
    renderTable() {
        const tbody = document.getElementById('livestock-tbody');
        const filterJenis = document.getElementById('filter-jenis').value;
        const filterStatus = document.getElementById('filter-status').value;
        const searchInput = document.getElementById('search-input').value.toLowerCase();

        // Filter data sesuai kriteria
        let filteredData = [...this.livestockData];

        if (filterJenis) {
            filteredData = filteredData.filter(item => item.jenis === filterJenis);
        }

        if (filterStatus) {
            filteredData = filteredData.filter(item => item.status === filterStatus);
        }

        if (searchInput) {
            filteredData = filteredData.filter(item => 
                item.idTernak.toLowerCase().includes(searchInput) || 
                item.nama.toLowerCase().includes(searchInput)
            );
        }

        // Urutkan berdasarkan tanggal pencatatan (terbaru dulu)
        filteredData.sort((a, b) => new Date(b.tanggalCatat) - new Date(a.tanggalCatat));

        // Kosongkan tabel
        tbody.innerHTML = '';

        // Tampilkan data ke tabel
        if (filteredData.length === 0) {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td colspan="9" style="text-align: center;">Tidak ada data ternak</td>
            `;
            tbody.appendChild(row);
        } else {
            filteredData.forEach(item => {
                const row = document.createElement('tr');
                
                // Format tanggal
                const formattedDate = new Date(item.tanggalCatat).toLocaleDateString('id-ID');
                
                // Kelas untuk status kesehatan
                const statusClass = `status-${item.status}`;
                
                row.innerHTML = `
                    <td>${item.idTernak}</td>
                    <td>${item.nama}</td>
                    <td>${this.capitalizeFirstLetter(item.jenis)}</td>
                    <td>${item.umur}</td>
                    <td>${item.berat} kg</td>
                    <td>${this.capitalizeFirstLetter(item.jenisKelamin)}</td>
                    <td><span class="${statusClass}">${this.getStatusText(item.status)}</span></td>
                    <td>${formattedDate}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn edit-btn" onclick="ternakManager.editItem('${item.id}')">Edit</button>
                            <button class="action-btn delete-btn" onclick="ternakManager.deleteItem('${item.id}')">Hapus</button>
                        </div>
                    </td>
                `;
                tbody.appendChild(row);
            });
        }
    }

    // Fungsi untuk mengedit item
    editItem(id) {
        const item = this.livestockData.find(item => item.id === id);
        if (item) {
            // Isi form dengan data yang akan diedit
            document.getElementById('jenis').value = item.jenis;
            document.getElementById('id-ternak').value = item.idTernak;
            document.getElementById('nama').value = item.nama;
            document.getElementById('umur').value = item.umur;
            document.getElementById('berat').value = item.berat;
            document.getElementById('jenis-kelamin').value = item.jenisKelamin;
            document.getElementById('status').value = item.status;
            document.getElementById('tanggal-catat').value = item.tanggalCatat;
            
            // Simpan ID yang sedang diedit
            this.currentEditId = item.id;
            
            // Scroll ke formulir
            document.getElementById('form-section').scrollIntoView({ behavior: 'smooth' });
            
            // Ganti teks tombol submit
            const submitBtn = document.querySelector('#livestock-form button[type="submit"]');
            submitBtn.textContent = 'Update Ternak';
        }
    }

    // Fungsi untuk menghapus item
    deleteItem(id) {
        if (confirm('Apakah Anda yakin ingin menghapus data ternak ini?')) {
            this.livestockData = this.livestockData.filter(item => item.id !== id);
            this.saveToLocalStorage();
            this.renderTable();
            this.updateStats();
        }
    }

    // Update statistik
    updateStats() {
        // Total ternak
        document.getElementById('total-ternak').textContent = this.livestockData.length;

        // Jumlah berdasarkan jenis
        const sapiCount = this.livestockData.filter(item => item.jenis === 'sapi').length;
        document.getElementById('jumlah-sapi').textContent = sapiCount;

        const dombaCount = this.livestockData.filter(item => item.jenis === 'domba').length;
        document.getElementById('jumlah-domba').textContent = dombaCount;

        const kambingCount = this.livestockData.filter(item => item.jenis === 'kambing').length;
        document.getElementById('jumlah-kambing').textContent = kambingCount;
    }

    // Fungsi bantu: kapitalisasi huruf pertama
    capitalizeFirstLetter(string) {
        return string.charAt(0).toUpperCase() + string.slice(1);
    }

    // Fungsi bantu: teks status
    getStatusText(status) {
        switch(status) {
            case 'sehat':
                return 'Sehat';
            case 'kurang-sehat':
                return 'Kurang Sehat';
            case 'sakit':
                return 'Sakit';
            default:
                return status;
        }
    }
}

// Inisialisasi aplikasi saat halaman dimuat
let ternakManager;
document.addEventListener('DOMContentLoaded', () => {
    ternakManager = new TernakManager();
});