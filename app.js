// ============================================
// BIZNES PRO - Business Management Application
// ============================================

// Data Storage Keys
const STORAGE_KEYS = {
    products: 'biznesPro_products',
    sales: 'biznesPro_sales',
    expenses: 'biznesPro_expenses',
    settings: 'biznesPro_settings'
};

// Initialize App
class BiznessProApp {
    constructor() {
        this.products = this.loadData(STORAGE_KEYS.products) || [];
        this.sales = this.loadData(STORAGE_KEYS.sales) || [];
        this.expenses = this.loadData(STORAGE_KEYS.expenses) || [];
        this.settings = this.loadData(STORAGE_KEYS.settings) || { currency: 'so\'m' };
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderDashboard();
        this.renderProducts();
        this.renderSales();
        this.renderExpenses();
        this.updateStats();
        this.renderWeeklyChart();
        
        // Add demo data if first time
        if (this.products.length === 0) {
            this.addDemoData();
        }
    }

    // ===== Event Listeners =====
    setupEventListeners() {
        // Tab Navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.currentTarget.dataset.tab;
                this.switchTab(tabName);
            });
        });

        // Forms
        document.getElementById('addProductForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addProduct(new FormData(e.target));
        });

        document.getElementById('addSaleForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addSale(new FormData(e.target));
        });

        document.getElementById('addExpenseForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addExpense(new FormData(e.target));
        });

        // Sale Form Auto-calculation
        const saleSelect = document.getElementById('saleProductSelect');
        const quantityInput = document.querySelector('#addSaleForm input[name="quantity"]');
        
        saleSelect.addEventListener('change', (e) => {
            const product = this.products.find(p => p.id == e.target.value);
            if (product) {
                document.getElementById('salePrice').value = product.sellPrice;
                this.updateSaleTotal();
            }
        });

        quantityInput.addEventListener('input', () => {
            this.updateSaleTotal();
        });

        // Export
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportData();
        });

        document.getElementById('exportReportBtn').addEventListener('click', () => {
            this.exportReport();
        });

        // Generate Report
        document.getElementById('generateReport').addEventListener('click', () => {
            this.generateReport();
        });

        document.getElementById('reportPeriod').addEventListener('change', () => {
            this.generateReport();
        });

        // Modal overlays
        document.querySelectorAll('.modal-overlay').forEach(overlay => {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    overlay.classList.add('hidden');
                }
            });
        });
    }

    // ===== Navigation =====
    switchTab(tabName) {
        // Update tabs
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');
    }

    // ===== Local Storage =====
    loadData(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Error loading data:', error);
            return null;
        }
    }

    saveData(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('Error saving data:', error);
            this.showToast('Xatolik: Ma\'lumot saqlanmadi', 'error');
            return false;
        }
    }

    // ===== Products =====
    addProduct(formData) {
        const product = {
            id: Date.now(),
            name: formData.get('productName'),
            category: formData.get('category'),
            costPrice: parseFloat(formData.get('costPrice')),
            sellPrice: parseFloat(formData.get('sellPrice')),
            quantity: parseFloat(formData.get('quantity')),
            unit: formData.get('unit'),
            createdAt: new Date().toISOString()
        };

        this.products.push(product);
        this.saveData(STORAGE_KEYS.products, this.products);
        this.renderProducts();
        this.updateSaleProductSelect();
        this.showToast('Mahsulot muvaffaqiyatli qo\'shildi!', 'success');
        closeModal('addProduct');
        document.getElementById('addProductForm').reset();
    }

    deleteProduct(id) {
        if (confirm('Rostdan ham o\'chirmoqchimisiz?')) {
            this.products = this.products.filter(p => p.id !== id);
            this.saveData(STORAGE_KEYS.products, this.products);
            this.renderProducts();
            this.updateSaleProductSelect();
            this.showToast('Mahsulot o\'chirildi', 'warning');
        }
    }

    renderProducts() {
        const container = document.getElementById('productList');
        
        if (this.products.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📦</div>
                    <h3 class="empty-title">Mahsulotlar yo'q</h3>
                    <p class="empty-text">Birinchi mahsulotingizni qo'shing</p>
                    <button class="btn btn-primary" onclick="openModal('addProduct')">
                        <i class="fas fa-plus"></i>
                        Mahsulot Qo'shish
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = this.products.map(product => {
            const profit = product.sellPrice - product.costPrice;
            const profitPercent = ((profit / product.costPrice) * 100).toFixed(1);
            
            return `
                <div class="product-item">
                    <div class="product-icon">${this.getCategoryIcon(product.category)}</div>
                    <div class="product-info">
                        <div class="product-name">${product.name}</div>
                        <div class="product-details">
                            <span>${product.quantity} ${product.unit}</span>
                            <span>Foyda: ${this.formatNumber(profit)} so'm (${profitPercent}%)</span>
                        </div>
                    </div>
                    <div class="product-price">${this.formatNumber(product.sellPrice)} so'm</div>
                    <div class="product-actions">
                        <button class="action-btn" onclick="app.editProduct(${product.id})" title="Tahrirlash">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn danger" onclick="app.deleteProduct(${product.id})" title="O'chirish">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        this.updateSaleProductSelect();
    }

    updateSaleProductSelect() {
        const select = document.getElementById('saleProductSelect');
        select.innerHTML = '<option value="">Tanlang...</option>' + 
            this.products
                .filter(p => p.quantity > 0)
                .map(p => `<option value="${p.id}">${p.name} - ${p.quantity} ${p.unit}</option>`)
                .join('');
    }

    editProduct(id) {
        const product = this.products.find(p => p.id === id);
        if (!product) return;

        // For now, just show a simple prompt (you can enhance this with a proper modal)
        const newQuantity = prompt(`${product.name} uchun yangi miqdor:`, product.quantity);
        if (newQuantity !== null) {
            product.quantity = parseFloat(newQuantity);
            this.saveData(STORAGE_KEYS.products, this.products);
            this.renderProducts();
            this.showToast('Mahsulot yangilandi', 'success');
        }
    }

    // ===== Sales =====
    addSale(formData) {
        const productId = parseInt(formData.get('productId'));
        const quantity = parseFloat(formData.get('quantity'));
        const product = this.products.find(p => p.id === productId);

        if (!product) {
            this.showToast('Mahsulot topilmadi!', 'error');
            return;
        }

        if (product.quantity < quantity) {
            this.showToast('Yetarli mahsulot yo\'q!', 'error');
            return;
        }

        const sale = {
            id: Date.now(),
            productId: productId,
            productName: product.name,
            quantity: quantity,
            price: product.sellPrice,
            total: product.sellPrice * quantity,
            profit: (product.sellPrice - product.costPrice) * quantity,
            customerName: formData.get('customerName') || 'Noma\'lum',
            createdAt: new Date().toISOString()
        };

        // Update product quantity
        product.quantity -= quantity;

        this.sales.push(sale);
        this.saveData(STORAGE_KEYS.sales, this.sales);
        this.saveData(STORAGE_KEYS.products, this.products);
        
        this.renderSales();
        this.renderProducts();
        this.updateStats();
        this.renderDashboard();
        this.showToast(`${quantity} ${product.unit} ${product.name} sotildi!`, 'success');
        closeModal('addSale');
        document.getElementById('addSaleForm').reset();
    }

    updateSaleTotal() {
        const price = parseFloat(document.getElementById('salePrice').value) || 0;
        const quantity = parseFloat(document.querySelector('#addSaleForm input[name="quantity"]').value) || 0;
        document.getElementById('saleTotal').value = price * quantity;
    }

    renderSales() {
        const container = document.getElementById('salesHistory');
        
        if (this.sales.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🛒</div>
                    <h3 class="empty-title">Savdolar yo'q</h3>
                    <p class="empty-text">Birinchi savdongizni qiling</p>
                </div>
            `;
            return;
        }

        const sortedSales = [...this.sales].sort((a, b) => 
            new Date(b.createdAt) - new Date(a.createdAt)
        );

        container.innerHTML = sortedSales.map(sale => `
            <div class="product-item">
                <div class="product-icon">🛒</div>
                <div class="product-info">
                    <div class="product-name">${sale.productName}</div>
                    <div class="product-details">
                        <span>${sale.quantity} dona</span>
                        <span>${this.formatDate(sale.createdAt)}</span>
                    </div>
                </div>
                <div class="product-price">${this.formatNumber(sale.total)} so'm</div>
            </div>
        `).join('');
    }

    // ===== Expenses =====
    addExpense(formData) {
        const expense = {
            id: Date.now(),
            type: formData.get('expenseType'),
            amount: parseFloat(formData.get('amount')),
            description: formData.get('description'),
            createdAt: new Date().toISOString()
        };

        this.expenses.push(expense);
        this.saveData(STORAGE_KEYS.expenses, this.expenses);
        this.renderExpenses();
        this.updateStats();
        this.showToast('Xarajat qo\'shildi', 'success');
        closeModal('addExpense');
        document.getElementById('addExpenseForm').reset();
    }

    renderExpenses() {
        const container = document.getElementById('expenseList');
        
        if (this.expenses.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">💰</div>
                    <h3 class="empty-title">Xarajatlar yo'q</h3>
                    <p class="empty-text">Xarajatlaringizni kiriting</p>
                </div>
            `;
            return;
        }

        const sortedExpenses = [...this.expenses].sort((a, b) => 
            new Date(b.createdAt) - new Date(a.createdAt)
        );

        container.innerHTML = sortedExpenses.map(expense => `
            <div class="product-item">
                <div class="product-icon">${this.getExpenseIcon(expense.type)}</div>
                <div class="product-info">
                    <div class="product-name">${this.getExpenseTypeName(expense.type)}</div>
                    <div class="product-details">
                        <span>${expense.description || 'Izohsiz'}</span>
                        <span>${this.formatDate(expense.createdAt)}</span>
                    </div>
                </div>
                <div class="product-price" style="color: var(--error);">
                    -${this.formatNumber(expense.amount)} so'm
                </div>
                <div class="product-actions">
                    <button class="action-btn danger" onclick="app.deleteExpense(${expense.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    deleteExpense(id) {
        if (confirm('Rostdan ham o\'chirmoqchimisiz?')) {
            this.expenses = this.expenses.filter(e => e.id !== id);
            this.saveData(STORAGE_KEYS.expenses, this.expenses);
            this.renderExpenses();
            this.updateStats();
            this.showToast('Xarajat o\'chirildi', 'warning');
        }
    }

    // ===== Dashboard =====
    renderDashboard() {
        // Recent sales
        const recentSales = [...this.sales]
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5);

        const container = document.getElementById('recentSales');
        
        if (recentSales.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>Hali savdolar yo'q</p>
                </div>
            `;
            return;
        }

        container.innerHTML = recentSales.map(sale => `
            <div class="product-item">
                <div class="product-icon">✅</div>
                <div class="product-info">
                    <div class="product-name">${sale.productName}</div>
                    <div class="product-details">
                        <span>${sale.quantity} dona</span>
                        <span>${this.formatDate(sale.createdAt)}</span>
                    </div>
                </div>
                <div class="product-price">${this.formatNumber(sale.total)} so'm</div>
            </div>
        `).join('');
    }

    updateStats() {
        // Today's sales
        const today = new Date().toDateString();
        const todaySales = this.sales
            .filter(s => new Date(s.createdAt).toDateString() === today)
            .reduce((sum, s) => sum + s.total, 0);

        document.getElementById('todaySales').textContent = this.formatNumber(todaySales);

        // Total profit
        const totalProfit = this.sales.reduce((sum, s) => sum + s.profit, 0);
        document.getElementById('totalProfit').textContent = this.formatNumber(totalProfit);
    }

    renderWeeklyChart() {
        const container = document.getElementById('weeklyChart');
        const days = ['Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan', 'Yak'];
        const weekData = Array(7).fill(0);

        // Calculate sales for each day of the week
        const today = new Date();
        const dayOfWeek = today.getDay();
        
        this.sales.forEach(sale => {
            const saleDate = new Date(sale.createdAt);
            const daysDiff = Math.floor((today - saleDate) / (1000 * 60 * 60 * 24));
            if (daysDiff < 7) {
                const index = (dayOfWeek - daysDiff + 7) % 7;
                weekData[index] += sale.total;
            }
        });

        const maxValue = Math.max(...weekData, 1);

        container.innerHTML = weekData.map((value, index) => {
            const height = (value / maxValue) * 100;
            return `
                <div class="chart-bar" style="height: ${height}%;" title="${this.formatNumber(value)} so'm">
                    <div class="chart-bar-label">${days[index]}</div>
                </div>
            `;
        }).join('');
    }

    // ===== Reports =====
    generateReport() {
        const period = document.getElementById('reportPeriod').value;
        const { sales, expenses } = this.getDataByPeriod(period);

        const revenue = sales.reduce((sum, s) => sum + s.total, 0);
        const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
        const profit = revenue - totalExpenses;

        document.getElementById('reportRevenue').textContent = this.formatNumber(revenue) + ' so\'m';
        document.getElementById('reportExpenses').textContent = this.formatNumber(totalExpenses) + ' so\'m';
        document.getElementById('reportProfit').textContent = this.formatNumber(profit) + ' so\'m';
    }

    getDataByPeriod(period) {
        const now = new Date();
        let startDate;

        switch(period) {
            case 'today':
                startDate = new Date(now.setHours(0, 0, 0, 0));
                break;
            case 'week':
                startDate = new Date(now.setDate(now.getDate() - 7));
                break;
            case 'month':
                startDate = new Date(now.setMonth(now.getMonth() - 1));
                break;
            case 'year':
                startDate = new Date(now.setFullYear(now.getFullYear() - 1));
                break;
            default:
                startDate = new Date(0);
        }

        return {
            sales: this.sales.filter(s => new Date(s.createdAt) >= startDate),
            expenses: this.expenses.filter(e => new Date(e.createdAt) >= startDate)
        };
    }

    // ===== Export =====
    exportData() {
        const data = {
            products: this.products,
            sales: this.sales,
            expenses: this.expenses,
            exportDate: new Date().toISOString()
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `biznes-pro-backup-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);

        this.showToast('Ma\'lumotlar eksport qilindi!', 'success');
    }

    exportReport() {
        const period = document.getElementById('reportPeriod').value;
        const { sales, expenses } = this.getDataByPeriod(period);

        let report = `BIZNES PRO - MOLIYAVIY HISOBOT\n`;
        report += `================================\n\n`;
        report += `Davr: ${this.getPeriodName(period)}\n`;
        report += `Sana: ${new Date().toLocaleDateString('uz-UZ')}\n\n`;
        
        report += `DAROMADLAR:\n`;
        report += `------------\n`;
        sales.forEach(s => {
            report += `${this.formatDate(s.createdAt)} - ${s.productName} (${s.quantity} dona): ${this.formatNumber(s.total)} so'm\n`;
        });
        report += `\nJAMI DAROMAD: ${this.formatNumber(sales.reduce((sum, s) => sum + s.total, 0))} so'm\n\n`;

        report += `XARAJATLAR:\n`;
        report += `-----------\n`;
        expenses.forEach(e => {
            report += `${this.formatDate(e.createdAt)} - ${this.getExpenseTypeName(e.type)}: ${this.formatNumber(e.amount)} so'm\n`;
        });
        report += `\nJAMI XARAJAT: ${this.formatNumber(expenses.reduce((sum, e) => sum + e.amount, 0))} so'm\n\n`;

        const profit = sales.reduce((sum, s) => sum + s.total, 0) - expenses.reduce((sum, e) => sum + e.amount, 0);
        report += `SOF FOYDA: ${this.formatNumber(profit)} so'm\n`;

        const blob = new Blob([report], { type: 'text/plain; charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `hisobot-${period}-${Date.now()}.txt`;
        a.click();
        URL.revokeObjectURL(url);

        this.showToast('Hisobot yuklab olindi!', 'success');
    }

    // ===== Demo Data =====
    addDemoData() {
        const demoProducts = [
            { name: 'Non', category: 'oziq-ovqat', costPrice: 2000, sellPrice: 2500, quantity: 50, unit: 'dona' },
            { name: 'Pepsi 1.5L', category: 'ichimlik', costPrice: 6000, sellPrice: 8000, quantity: 30, unit: 'dona' },
            { name: 'Shokolad', category: 'oziq-ovqat', costPrice: 5000, sellPrice: 7000, quantity: 40, unit: 'dona' },
            { name: 'Tuxum', category: 'oziq-ovqat', costPrice: 15000, sellPrice: 18000, quantity: 10, unit: 'dona' },
            { name: 'Sut 1L', category: 'ichimlik', costPrice: 8000, sellPrice: 10000, quantity: 20, unit: 'dona' }
        ];

        demoProducts.forEach(p => {
            this.products.push({
                ...p,
                id: Date.now() + Math.random(),
                createdAt: new Date().toISOString()
            });
        });

        this.saveData(STORAGE_KEYS.products, this.products);
        this.renderProducts();
        this.showToast('Demo ma\'lumotlar yuklandi!', 'success');
    }

    // ===== Helper Functions =====
    getCategoryIcon(category) {
        const icons = {
            'oziq-ovqat': '🍞',
            'ichimlik': '🥤',
            'kiyim': '👕',
            'elektronika': '📱',
            'boshqa': '📦'
        };
        return icons[category] || '📦';
    }

    getExpenseIcon(type) {
        const icons = {
            'ijara': '🏠',
            'kommunal': '💡',
            'transport': '🚗',
            'maosh': '👤',
            'ta\'mirlash': '🔧',
            'boshqa': '💰'
        };
        return icons[type] || '💰';
    }

    getExpenseTypeName(type) {
        const names = {
            'ijara': 'Ijara',
            'kommunal': 'Kommunal',
            'transport': 'Transport',
            'maosh': 'Ish haqi',
            'ta\'mirlash': 'Ta\'mirlash',
            'boshqa': 'Boshqa'
        };
        return names[type] || type;
    }

    getPeriodName(period) {
        const names = {
            'today': 'Bugun',
            'week': 'Bu Hafta',
            'month': 'Bu Oy',
            'year': 'Bu Yil'
        };
        return names[period] || period;
    }

    formatNumber(num) {
        return new Intl.NumberFormat('uz-UZ').format(Math.round(num));
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Bugun';
        if (diffDays === 1) return 'Kecha';
        if (diffDays < 7) return `${diffDays} kun oldin`;
        
        return date.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' });
    }

    showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠'
        };

        toast.innerHTML = `
            <div class="toast-icon">${icons[type] || icons.success}</div>
            <div class="toast-message">${message}</div>
        `;

        container.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'slideInRight 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

// ===== Modal Functions =====
function openModal(modalName) {
    const modal = document.getElementById(`${modalName}Modal`);
    if (modal) {
        modal.classList.remove('hidden');
        
        // Initialize report on open
        if (modalName === 'reports') {
            app.generateReport();
        }
    }
}

function closeModal(modalName) {
    const modal = document.getElementById(`${modalName}Modal`);
    if (modal) {
        modal.classList.add('hidden');
    }
}

// ===== Initialize App =====
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new BiznessProApp();
    
    // Register Service Worker for PWA
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('service-worker.js')
            .then(reg => console.log('Service Worker registered'))
            .catch(err => console.log('Service Worker registration failed'));
    }
});

// ===== Keyboard Shortcuts =====
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + K for quick add product
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        openModal('addProduct');
    }
    
    // Ctrl/Cmd + S for quick sale
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        openModal('addSale');
    }
    
    // Escape to close modals
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay').forEach(modal => {
            modal.classList.add('hidden');
        });
    }
});
