// app.js - Lógica para Bella Indumentaria Femenina

// --- Funcionalidad del Menú Hamburguesa ---
document.addEventListener('DOMContentLoaded', function() {
    // Elementos del menú
    const menuButton = document.querySelector('.mobile-menu-button');
    const closeButton = document.querySelector('.close-menu');
    const sideMenu = document.querySelector('.side-menu');
    const menuOverlay = document.querySelector('.menu-overlay');
    
    // Función para abrir el menú
    function openMenu() {
        sideMenu.classList.remove('translate-x-full');
        menuOverlay.classList.remove('hidden');
        // Añadir un pequeño retraso para que la transición de opacidad funcione correctamente
        setTimeout(() => {
            menuOverlay.classList.add('opacity-100');
        }, 10);
    }
    
    // Función para cerrar el menú
    function closeMenu() {
        sideMenu.classList.add('translate-x-full');
        menuOverlay.classList.remove('opacity-100');
        // Añadir un pequeño retraso para que la transición de opacidad funcione correctamente
        setTimeout(() => {
            menuOverlay.classList.add('hidden');
        }, 300);
    }
    
    // Event listeners
    if (menuButton) {
        menuButton.addEventListener('click', openMenu);
    }
    
    if (closeButton) {
        closeButton.addEventListener('click', closeMenu);
    }
    
    if (menuOverlay) {
        menuOverlay.addEventListener('click', closeMenu);
    }
    
    // Cerrar el menú cuando se hace clic en un enlace
    const menuLinks = document.querySelectorAll('.side-menu a');
    menuLinks.forEach(link => {
        link.addEventListener('click', closeMenu);
    });
});

// --- Constantes Globales ---
const SIZES = ['S', 'M', 'L', 'XL', 'O'];
const STOCK_STORAGE_KEY = 'bella_stock';
const CLIENTS_STORAGE_KEY = 'bella_clients';
const SALES_STORAGE_KEY = 'bella_sales';
const EXPENSES_STORAGE_KEY = 'bella_expenses';
const CATEGORIES_STORAGE_KEY = 'bella_categories';
const NEXT_CLIENT_ID_KEY = 'bella_nextClientId';
const DEFAULT_CATEGORIES = [
    'General',
    'Remeras y Tops',
    'Pantalones y Jeans',
    'Vestidos y Monos',
    'Abrigos y Buzos',
    'Calzado',
    'Accesorios'
];

function downloadCsv(filename, rows) {
    const escapeCell = (val) => {
        const str = String(val ?? '').replace(/"/g, '""');
        return `"${str}"`;
    };
    const csvContent = '\uFEFF' + rows.map(r => r.map(escapeCell).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// --- Funciones de Utilidad Comunes ---

/**
 * Muestra un mensaje de feedback al usuario en un área designada.
 * @param {string} text - El texto del mensaje.
 * @param {string} type - 'success', 'error' o 'info'.
 * @param {string} areaId - El ID del elemento contenedor del mensaje (default: 'messageArea').
 */
function showMessage(text, type = 'success', areaId = 'messageArea') {
    const area = document.getElementById(areaId);
    if (area) {
        area.innerHTML = `
            <div class="message ${type === 'success' ? 'message-success' : 'message-error'}">
                ${text}
            </div>
        `;
        setTimeout(() => {
            area.innerHTML = '';
        }, 3000);
    }
}

/**
 * Formatea un número como moneda (ARS - Peso Argentino).
 * @param {number | string} number - El número a formatear.
 * @returns {string} - El número formateado como moneda.
 */
function formatCurrency(number) {
    const num = Number(number); // Ya no multiplicamos por 1000 aquí
    if (isNaN(num)) {
        return new Intl.NumberFormat('es-AR', { 
            style: 'currency', 
            currency: 'ARS',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(0);
    }
    return new Intl.NumberFormat('es-AR', { 
        style: 'currency', 
        currency: 'ARS',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(num);
}

/**
 * Formatea una fecha ISO string a un formato legible (DD/MM/AAAA HH:MM).
 * @param {string} isoString - La fecha en formato ISO.
 * @returns {string} - La fecha formateada o 'Fecha inválida'.
 */
function formatDate(isoString) {
    if (!isoString) return 'Fecha inválida';
    try {
        const date = new Date(isoString);
        // Opciones para formato más legible
        const options = {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', hour12: false // Formato 24hs
        };
        // Intl.DateTimeFormat es más robusto que toLocaleString para consistencia
        return new Intl.DateTimeFormat('es-AR', options).format(date).replace(',', ''); // Formato DD/MM/AAAA HH:MM
    } catch (e) {
        console.error("Error formatting date:", isoString, e);
        return 'Fecha inválida';
    }
}

// --- Funciones de Datos (localStorage) ---

function getStorageData(key) {
    const data = localStorage.getItem(key);
    try {
        return data ? JSON.parse(data) : (key === NEXT_CLIENT_ID_KEY ? 1 : []); // Default a 1 para ID, array vacío para otros
    } catch (e) {
        console.error(`Error parsing data from localStorage (key: ${key}):`, e);
        showMessage(`Error al cargar datos (${key}). Se usarán datos vacíos.`, "error");
        return (key === NEXT_CLIENT_ID_KEY ? 1 : []); // Retorna default seguro en caso de error
    }
}

function saveStorageData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
        console.error(`Error saving data to localStorage (key: ${key}):`, e);
        showMessage(`Error al guardar los datos (${key}).`, "error");
    }
}

function getStockData() {
    try {
        const data = localStorage.getItem(STOCK_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('Error al leer datos de stock:', error);
        localStorage.removeItem(STOCK_STORAGE_KEY);
        return [];
    }
}

function saveStockData(data) {
    try {
        localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(data));
        window.__BELLA_SYNC__?.saveStock(data);
    } catch (error) {
        console.error('Error al guardar datos de stock:', error);
        showMessage('Error al guardar los datos', 'error');
    }
}

function getClientsData() {
    try {
        const data = localStorage.getItem(CLIENTS_STORAGE_KEY);
        if (!data) {
            console.log('No hay datos de clientes en localStorage');
            return [];
        }
        const parsedData = JSON.parse(data);
        if (!Array.isArray(parsedData)) {
            console.error('Los datos de clientes no son un array válido');
            return [];
        }
        return parsedData;
    } catch (error) {
        console.error('Error al leer datos de clientes:', error);
        localStorage.removeItem(CLIENTS_STORAGE_KEY);
        return [];
    }
}

function saveClientsData(data) {
    try {
        if (!Array.isArray(data)) {
            console.error('Los datos a guardar no son un array válido');
            return;
        }
        localStorage.setItem(CLIENTS_STORAGE_KEY, JSON.stringify(data));
        window.__BELLA_SYNC__?.saveClients(data);
    } catch (error) {
        console.error('Error al guardar datos de clientes:', error);
        showMessage('Error al guardar los datos de clientes', 'error');
    }
}

function getSalesData() {
    try {
        const data = localStorage.getItem(SALES_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('Error al leer datos de ventas:', error);
        localStorage.removeItem(SALES_STORAGE_KEY);
        return [];
    }
}

function saveSalesData(data) {
    try {
        localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(data));
        window.__BELLA_SYNC__?.saveSales(data);
    } catch (error) {
        console.error('Error al guardar datos de ventas:', error);
        showMessage('Error al guardar los datos', 'error');
    }
}

function getExpensesData() {
    try {
        const data = localStorage.getItem(EXPENSES_STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('Error al leer gastos:', error);
        return [];
    }
}

function saveExpensesData(data) {
    try {
        localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(data));
        window.__BELLA_SYNC__?.saveExpenses(data);
    } catch (error) {
        console.error('Error al guardar gastos:', error);
        showMessage('Error al guardar los gastos', 'error');
    }
}

function getAllCategories() {
    let custom = [];
    try {
        custom = JSON.parse(localStorage.getItem(CATEGORIES_STORAGE_KEY) || '[]');
        if (!Array.isArray(custom)) custom = [];
    } catch {
        custom = [];
    }
    const fromStock = getStockData().map(i => i.category).filter(Boolean);
    const merged = [...DEFAULT_CATEGORIES, ...custom, ...fromStock];
    return [...new Set(merged.map(c => String(c).trim()).filter(Boolean))];
}

function addCustomCategory(name) {
    const clean = (name || '').trim();
    if (!clean) return null;
    let custom = [];
    try {
        custom = JSON.parse(localStorage.getItem(CATEGORIES_STORAGE_KEY) || '[]');
        if (!Array.isArray(custom)) custom = [];
    } catch {
        custom = [];
    }
    const exists = getAllCategories().some(c => c.toLowerCase() === clean.toLowerCase());
    if (!exists) {
        custom.push(clean);
        localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(custom));
        window.__BELLA_SYNC__?.saveCategories(custom);
    }
    return clean;
}

function getNextClientId() {
    // ID numérico único por timestamp + aleatorio para evitar colisiones entre dispositivos
    return Date.now() * 1000 + Math.floor(Math.random() * 1000);
}


// ==========================================================================
// --- LÓGICA ESPECÍFICA DE LA PÁGINA DE STOCK (stock.html) ---
// ==========================================================================

function initStockPage() {
    console.log("Initializing Stock Page...");
    const addItemForm = document.getElementById('addItemForm');
    const stockTableBody = document.getElementById('stockTableBody');

    if (!addItemForm || !stockTableBody) {
        console.error("Stock page elements not found!");
        return;
    }

    /** Renderiza la tabla de stock completa con filtros y alertas de stock bajo. */
    function renderStockTable() {
        const stockTableBody = document.getElementById('stockTableBody');
        stockTableBody.innerHTML = '';

        const searchQuery = (document.getElementById('stockSearchInput')?.value || '').trim().toLowerCase();
        const categoryFilter = document.getElementById('stockCategoryFilter')?.value || 'all';
        const statusFilter = document.getElementById('stockStatusFilter')?.value || 'all';

        let stockData = getStockData();
        stockData.sort((a, b) => a.name.localeCompare(b.name));

        stockData = stockData.filter(item => {
            const totalUnits = Object.values(item.sizes || {}).reduce((acc, q) => acc + (Number(q) || 0), 0);
            const matchesSearch = !searchQuery || item.name.toLowerCase().includes(searchQuery) || (item.category || '').toLowerCase().includes(searchQuery);
            const matchesCategory = categoryFilter === 'all' || (item.category || 'General') === categoryFilter;
            const matchesStatus =
                statusFilter === 'all' ||
                (statusFilter === 'low' && totalUnits > 0 && totalUnits <= 2) ||
                (statusFilter === 'empty' && totalUnits === 0);
            return matchesSearch && matchesCategory && matchesStatus;
        });

        if (stockData.length === 0) {
            stockTableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center py-8 text-slate-400 text-sm" role="alert">
                        No se encontraron prendas con los filtros seleccionados.
                    </td>
                </tr>
            `;
            return;
        }

        stockData.forEach(item => {
            const row = document.createElement('tr');
            row.classList.add('hover:bg-slate-50/80', 'transition');

            const sizes = item.sizes || {};
            const totalUnits = Object.values(sizes).reduce((acc, q) => acc + (Number(q) || 0), 0);
            const stockBadgeClass = totalUnits === 0
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : totalUnits <= 2
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200';
            const stockBadgeLabel = totalUnits === 0 ? 'Sin stock' : `${totalUnits} u.`;

            const sizesSummary = SIZES.map(s => `${s}:${sizes[s] || 0}`).join(' · ');

            // Celda Nombre + Categoría + Talles
            const nameCell = document.createElement('td');
            nameCell.className = 'px-4 py-3 text-sm';
            nameCell.innerHTML = `
                <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-semibold text-slate-800">${item.name}</span>
                    <span class="px-2 py-0.5 text-[11px] font-medium rounded-full bg-slate-100 text-slate-600">${item.category || 'General'}</span>
                    <span class="px-2 py-0.5 text-[11px] font-semibold rounded-full border ${stockBadgeClass}">${stockBadgeLabel}</span>
                </div>
                <div class="text-xs text-slate-400 mt-1">${sizesSummary}</div>
            `;
            nameCell.setAttribute('role', 'cell');
            row.appendChild(nameCell);

            // Celda Precio de Costo
            const costPriceCell = document.createElement('td');
            costPriceCell.className = 'px-4 py-3 whitespace-nowrap text-sm text-slate-500';
            costPriceCell.textContent = formatCurrency(item.costPrice || 0);
            costPriceCell.setAttribute('role', 'cell');
            row.appendChild(costPriceCell);

            // Celda Precio de Venta
            const priceCell = document.createElement('td');
            priceCell.className = 'px-4 py-3 whitespace-nowrap text-sm font-semibold text-slate-800';
            priceCell.textContent = formatCurrency(item.price || 0);
            priceCell.setAttribute('role', 'cell');
            row.appendChild(priceCell);

            // Celda Acciones
            const actionsCell = document.createElement('td');
            actionsCell.className = 'px-4 py-3 text-center whitespace-nowrap text-sm font-medium flex justify-center space-x-5';
            actionsCell.setAttribute('role', 'cell');

            const editButton = document.createElement('button');
            editButton.className = 'text-brand-primary hover:text-brand-primary-dark editItemBtn p-1.5 rounded-lg hover:bg-slate-100 transition';
            editButton.dataset.itemName = item.name;
            editButton.innerHTML = '<i class="fas fa-pencil-alt" aria-hidden="true"></i>';
            editButton.setAttribute('aria-label', `Editar ${item.name}`);
            editButton.title = 'Editar prenda y talles';
            actionsCell.appendChild(editButton);

            const deleteButton = document.createElement('button');
            deleteButton.className = 'text-rose-600 hover:text-rose-800 deleteItemBtn p-1.5 rounded-lg hover:bg-rose-50 transition';
            deleteButton.dataset.itemName = item.name;
            deleteButton.innerHTML = '<i class="fas fa-trash-alt" aria-hidden="true"></i>';
            deleteButton.setAttribute('aria-label', `Eliminar ${item.name}`);
            deleteButton.title = 'Eliminar prenda';
            actionsCell.appendChild(deleteButton);

            row.appendChild(actionsCell);
            stockTableBody.appendChild(row);
        });
    }
    window.refreshStockTable = renderStockTable;

    /** Maneja el envío del formulario para agregar una nueva prenda. */
    function handleAddItem(event) {
        event.preventDefault();
        const itemNameInput = document.getElementById('itemName');
        const itemCostPriceInput = document.getElementById('itemCostPrice');
        const itemPriceInput = document.getElementById('itemPrice');
        const itemCategoryInput = document.getElementById('itemCategory');
        const name = itemNameInput.value.trim();
        const category = itemCategoryInput ? itemCategoryInput.value : 'General';
        const costPrice = parseFloat(itemCostPriceInput.value); // Ya no dividimos por 1000
        const price = parseFloat(itemPriceInput.value); // Ya no dividimos por 1000

        // Validaciones
        if (!name) {
            showMessage("El nombre de la prenda no puede estar vacío.", "error");
            itemNameInput.focus(); return;
        }
        if (isNaN(costPrice) || costPrice < 0) {
            showMessage("Ingresa un precio de costo válido (mayor o igual a 0).", "error");
            itemCostPriceInput.focus(); return;
        }
        if (isNaN(price) || price < 0) {
            showMessage("Ingresa un precio de venta válido (mayor o igual a 0).", "error");
            itemPriceInput.focus(); return;
        }

        const stockData = getStockData();
        const existingItem = stockData.find(item => item.name.toLowerCase() === name.toLowerCase());
        if (existingItem) {
            showMessage(`La prenda "${name}" ya existe en el stock.`, "error"); return;
        }

        // Generar un color aleatorio en formato HSL para asegurar colores distintos y agradables
        const hue = Math.floor(Math.random() * 360); // Tono aleatorio
        const color = `hsl(${hue}, 70%, 65%)`; // Saturación y luminosidad fijas para colores agradables

        // Crear nuevo item con color
        const newItem = {
            name: name,
            category: category,
            costPrice: costPrice,
            price: price,
            color: color,
            sizes: SIZES.reduce((acc, size) => ({ ...acc, [size]: 0 }), {}) // Inicializar talles en 0
        };

        stockData.push(newItem);
        saveStockData(stockData);

        itemNameInput.value = '';
        itemCostPriceInput.value = '';
        itemPriceInput.value = '';
        renderStockTable();
        showMessage(`Prenda "${name}" agregada correctamente.`, "success");
        itemNameInput.focus();
    }

    /** Abre el modal de edición de stock y carga los datos del item seleccionado. */
    function setupEditStockModal(itemName) {
        const stockData = getStockData();
        const item = stockData.find(item => item.name === itemName);
        
        if (!item) {
            showMessage(`No se encontró la prenda "${itemName}".`, "error");
            return;
        }
        
        // Llenar el formulario con los datos del item
        document.getElementById('editItemName').textContent = item.name;
        document.getElementById('editItemCostPrice').value = item.costPrice || 0;
        document.getElementById('editItemPrice').value = item.price || 0;
        
        // Llenar los campos de tallas
        document.getElementById('editItemSizeS').value = item.sizes['S'] || 0;
        document.getElementById('editItemSizeM').value = item.sizes['M'] || 0;
        document.getElementById('editItemSizeL').value = item.sizes['L'] || 0;
        document.getElementById('editItemSizeXL').value = item.sizes['XL'] || 0;
        document.getElementById('editItemSizeO').value = item.sizes['O'] || 0;
        
        // Guardar el nombre del item en el formulario para referencia
        document.getElementById('editStockForm').dataset.itemName = item.name;
        
        // Abrir el modal
        openModal('editStockModal');
    }
    
    /** Maneja el envío del formulario de edición de stock. */
    function handleEditStockSubmit(event) {
        event.preventDefault();
        
        const form = event.target;
        const itemName = form.dataset.itemName;
        
        // Obtener valores del formulario
        const costPrice = parseFloat(document.getElementById('editItemCostPrice').value);
        const price = parseFloat(document.getElementById('editItemPrice').value);
        
        // Obtener valores de tallas
        const sizeS = parseInt(document.getElementById('editItemSizeS').value) || 0;
        const sizeM = parseInt(document.getElementById('editItemSizeM').value) || 0;
        const sizeL = parseInt(document.getElementById('editItemSizeL').value) || 0;
        const sizeXL = parseInt(document.getElementById('editItemSizeXL').value) || 0;
        const sizeO = parseInt(document.getElementById('editItemSizeO').value) || 0;
        
        // Validaciones
        if (isNaN(costPrice) || costPrice < 0) {
            showMessage("Ingresa un precio de costo válido (mayor o igual a 0).", "error");
            return;
        }
        if (isNaN(price) || price < 0) {
            showMessage("Ingresa un precio de venta válido (mayor o igual a 0).", "error");
            return;
        }
        
        // Actualizar datos en el almacenamiento
        const stockData = getStockData();
        const itemIndex = stockData.findIndex(item => item.name === itemName);
        
        if (itemIndex === -1) {
            showMessage(`No se encontró la prenda "${itemName}".`, "error");
            return;
        }
        
        // Actualizar el objeto del item
        stockData[itemIndex].costPrice = costPrice;
        stockData[itemIndex].price = price;
        stockData[itemIndex].sizes = {
            'S': sizeS,
            'M': sizeM,
            'L': sizeL,
            'XL': sizeXL,
            'O': sizeO
        };
        
        // Guardar los cambios
        saveStockData(stockData);
        
        // Cerrar el modal y actualizar la tabla
        closeModal('editStockModal');
        renderStockTable();
        
        showMessage(`Prenda "${itemName}" actualizada correctamente.`, "success");
    }

    /** Maneja el cambio en un input de cantidad de stock. */
    function handleQuantityChange(event) {
        const input = event.target;
        if (!input.classList.contains('stock-quantity-input') || !input.closest('#stockTableBody')) {
            return;
        }

        const itemName = input.dataset.itemName;
        const size = input.dataset.size;
        let newQuantity = parseInt(input.value, 10);

        // Validación: asegurar que sea un número no negativo
        if (isNaN(newQuantity) || newQuantity < 0) {
            showMessage("La cantidad debe ser un número mayor o igual a 0.", "error");
            const stockData = getStockData();
            const item = stockData.find(i => i.name === itemName);
            input.value = item?.sizes?.[size] || 0;
            return;
        }

        // Actualizar los datos
        const stockData = getStockData();
        const itemIndex = stockData.findIndex(item => item.name === itemName);
        
        if (itemIndex > -1) {
            stockData[itemIndex].sizes[size] = newQuantity;
            saveStockData(stockData);
        }
    }

    /** Maneja el clic en un botón de eliminar prenda. */
    function handleDeleteItem(itemName) {
        if (!itemName) {
            console.error('No se proporcionó un nombre de prenda para eliminar');
            return;
        }

        if (confirm(`¿Estás seguro de que quieres eliminar la prenda "${itemName}"? Esta acción no se puede deshacer.`)) {
            let stockData = getStockData();
            stockData = stockData.filter(item => item.name !== itemName);
            saveStockData(stockData);
            renderStockTable();
            showMessage(`Prenda "${itemName}" eliminada correctamente.`, "success");
        }
    }

    // --- Inicialización y Asignación de Eventos para Stock ---
    addItemForm.addEventListener('submit', handleAddItem);
    
    // Configurar el formulario de edición
    const editStockForm = document.getElementById('editStockForm');
    if (editStockForm) {
        editStockForm.addEventListener('submit', handleEditStockSubmit);
    }

    // Configurar botón de cancelar edición
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', function() {
            closeModal('editStockModal');
        });
    }

    // Configurar cierre del modal con el botón X
    const closeModalBtn = document.querySelector('#editStockModal .modal-close-btn');
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', function() {
            closeModal('editStockModal');
        });
    }

    // Event delegation para botones de eliminar, editar y cambios en inputs (registrar una sola vez en document)
    if (!window.__BELLA_STOCK_DOC_LISTENERS__) {
        window.__BELLA_STOCK_DOC_LISTENERS__ = true;
        document.addEventListener('click', function(event) {
            if (document.body.id !== 'page-stock') return;
            if (event.target.closest('.deleteItemBtn')) {
                const button = event.target.closest('.deleteItemBtn');
                const itemName = button.dataset.itemName;
                handleDeleteItem(itemName);
            }
            if (event.target.closest('.editItemBtn')) {
                const button = event.target.closest('.editItemBtn');
                const itemName = button.dataset.itemName;
                setupEditStockModal(itemName);
            }
        });

        document.addEventListener('change', function(event) {
            if (document.body.id !== 'page-stock') return;
            handleQuantityChange(event);
        });
    }

    document.getElementById('stockSearchInput')?.addEventListener('input', renderStockTable);
    document.getElementById('stockCategoryFilter')?.addEventListener('change', renderStockTable);
    document.getElementById('stockStatusFilter')?.addEventListener('change', renderStockTable);
    document.getElementById('exportStockCsvBtn')?.addEventListener('click', () => {
        const stock = getStockData();
        const rows = [
            ['Prenda', 'Categoría', 'Precio Costo', 'Precio Venta', 'S', 'M', 'L', 'XL', 'O', 'Total Unidades'],
            ...stock.map(i => {
                const sz = i.sizes || {};
                const total = SIZES.reduce((acc, s) => acc + (Number(sz[s]) || 0), 0);
                return [i.name, i.category || 'General', i.costPrice || 0, i.price || 0, sz.S || 0, sz.M || 0, sz.L || 0, sz.XL || 0, sz.O || 0, total];
            })
        ];
        downloadCsv(`stock_${new Date().toISOString().split('T')[0]}.csv`, rows);
    });

    let lastSelectedCategory = 'General';

    function renderCategorySelects(selectedCategory = null) {
        const categories = getAllCategories();
        const itemCategorySelect = document.getElementById('itemCategory');
        const filterSelect = document.getElementById('stockCategoryFilter');

        if (itemCategorySelect) {
            const currentVal = selectedCategory || (itemCategorySelect.value !== '__add_new__' ? itemCategorySelect.value : lastSelectedCategory) || 'General';
            itemCategorySelect.innerHTML =
                categories.map(c => `<option value="${c}">${c}</option>`).join('') +
                `<option value="__add_new__">+ Agregar categoría...</option>`;
            itemCategorySelect.value = categories.includes(currentVal) ? currentVal : 'General';
            lastSelectedCategory = itemCategorySelect.value;
        }

        if (filterSelect) {
            const currentFilter = filterSelect.value || 'all';
            filterSelect.innerHTML = `<option value="all">Todas las categorías</option>` +
                categories.map(c => `<option value="${c}">${c}</option>`).join('');
            filterSelect.value = currentFilter === 'all' || categories.includes(currentFilter) ? currentFilter : 'all';
        }
    }

    const itemCategorySelect = document.getElementById('itemCategory');
    const addCategoryForm = document.getElementById('addCategoryForm');
    const newCategoryInput = document.getElementById('newCategoryInput');
    const cancelCategoryBtn = document.getElementById('cancelCategoryBtn');
    const closeAddCategoryModalBtn = document.getElementById('closeAddCategoryModal');

    const closeCategoryModal = () => {
        closeModal('addCategoryModal');
        if (itemCategorySelect && itemCategorySelect.value === '__add_new__') {
            itemCategorySelect.value = lastSelectedCategory || 'General';
        }
        if (newCategoryInput) newCategoryInput.value = '';
    };

    itemCategorySelect?.addEventListener('change', () => {
        if (itemCategorySelect.value === '__add_new__') {
            openModal('addCategoryModal');
            setTimeout(() => newCategoryInput?.focus(), 50);
        } else {
            lastSelectedCategory = itemCategorySelect.value;
        }
    });

    cancelCategoryBtn?.addEventListener('click', closeCategoryModal);
    closeAddCategoryModalBtn?.addEventListener('click', closeCategoryModal);

    addCategoryForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const rawName = newCategoryInput?.value.trim();
        if (!rawName) return;
        const created = addCustomCategory(rawName);
        if (created) {
            renderCategorySelects(created);
            showMessage(`Categoría "${created}" agregada.`, 'success');
        }
        if (newCategoryInput) newCategoryInput.value = '';
        closeModal('addCategoryModal');
    });

    renderCategorySelects();

    // Renderizar tabla inicial
    renderStockTable();
}


// ==========================================================================
// --- LÓGICA ESPECÍFICA DE LA PÁGINA DE CLIENTES (clientes.html) ---
// ==========================================================================

/** Arma el enlace de WhatsApp con el resumen de cuenta del cliente. */
function openClientWhatsApp(client) {
    const brand = window.__BELLA_BRAND_SETTINGS__ || { businessName: 'Bella Indumentaria Femenina', paymentAlias: '' };
    const purchases = (client.movements || []).filter(m => m.type === 'compra').slice(-5);
    const lines = [
        `Hola ${client.name}! Te escribimos de *${brand.businessName}*.`,
        ''
    ];
    if (purchases.length > 0) {
        lines.push('Últimas prendas registradas:');
        purchases.forEach(p => {
            lines.push(`• ${p.item} (Talle ${p.size} x${p.quantity}) - ${formatCurrency(p.price)}`);
        });
        lines.push('');
    }
    if ((client.debt || 0) > 0) {
        lines.push(`Tu saldo pendiente actual es de *${formatCurrency(client.debt)}*.`);
        if (brand.paymentAlias) {
            lines.push(`Podés transferir al Alias/CBU: *${brand.paymentAlias}*`);
        }
    } else {
        lines.push('¡Tu cuenta se encuentra al día! Muchas gracias por tu compra.');
    }

    const cleanPhone = (client.phone || '').replace(/[^\d]/g, '');
    const text = encodeURIComponent(lines.join('\n'));
    const url = cleanPhone ? `https://wa.me/${cleanPhone}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, '_blank', 'noopener');
}

/** Renderiza la tabla de clientes con buscador y filtros. */
function renderClientsTable() {
    const clientsTableBody = document.getElementById('clientsTableBody');
    if (!clientsTableBody) {
        console.error('No se encontró el elemento clientsTableBody');
        return;
    }

    const searchQuery = (document.getElementById('clientSearchInput')?.value || '').trim().toLowerCase();
    const filterValue = document.getElementById('clientFilterSelect')?.value || 'all';

    let clients = getClientsData();
    clients.sort((a, b) => a.name.localeCompare(b.name));

    clients = clients.filter(client => {
        const matchesSearch = !searchQuery ||
            client.name.toLowerCase().includes(searchQuery) ||
            (client.phone || '').toLowerCase().includes(searchQuery);
        const hasDebt = (client.debt || 0) > 0;
        const hasTrials = client.movements && client.movements.some(m => m.type === 'prueba');

        const matchesFilter =
            filterValue === 'all' ||
            (filterValue === 'debt' && hasDebt) ||
            (filterValue === 'clear' && !hasDebt) ||
            (filterValue === 'trials' && hasTrials);

        return matchesSearch && matchesFilter;
    });

    clientsTableBody.innerHTML = '';

    if (clients.length === 0) {
        const emptyRow = document.createElement('tr');
        emptyRow.innerHTML = `
            <td colspan="3" class="text-center py-8 text-slate-400 text-sm" role="alert">
                No se encontraron clientas con los filtros seleccionados.
            </td>
        `;
        clientsTableBody.appendChild(emptyRow);
        return;
    }

    clients.forEach(client => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-slate-50/80 transition';
        const hasTrials = client.movements && client.movements.some(movement => movement.type === 'prueba');
        const debtAmount = Number(client.debt) || 0;

        row.innerHTML = `
            <td class="px-4 py-3">
                <div class="font-semibold text-slate-800 text-sm">${client.name}</div>
                ${client.phone ? `<div class="text-xs text-slate-400 mt-0.5"><i class="fab fa-whatsapp text-emerald-500 mr-1"></i>${client.phone}</div>` : ''}
            </td>
            <td class="px-4 py-3">
                <span class="${debtAmount > 0 ? 'text-rose-600 bg-rose-50 border-rose-200' : 'text-emerald-700 bg-emerald-50 border-emerald-200'} px-2.5 py-0.5 rounded-full text-xs font-semibold border">
                    ${debtAmount > 0 ? formatCurrency(debtAmount) : 'Al día'}
                </span>
            </td>
            <td class="px-4 py-3 text-center whitespace-nowrap">
                <button class="action-btn text-emerald-600 hover:text-emerald-800 mx-0.5"
                        data-client-id="${client.id}"
                        data-action="purchase"
                        title="Registrar compra, pago o prueba">
                    <i class="fas fa-plus"></i>
                </button>
                <button class="action-btn text-blue-600 hover:text-blue-800 mx-0.5"
                        data-client-id="${client.id}"
                        data-action="movements"
                        title="Ver movimientos y PDF">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="action-btn text-emerald-500 hover:text-emerald-700 mx-0.5"
                        data-client-id="${client.id}"
                        data-action="whatsapp"
                        title="Enviar resumen por WhatsApp">
                    <i class="fab fa-whatsapp"></i>
                </button>
                ${hasTrials ? `
                <button class="action-btn text-amber-500 hover:text-amber-700 mx-0.5"
                        data-client-id="${client.id}"
                        data-action="trials"
                        title="Ver pruebas pendientes">
                    <i class="fas fa-exclamation-triangle"></i>
                </button>
                ` : ''}
                <button class="action-btn text-rose-600 hover:text-rose-800 mx-0.5"
                        data-client-id="${client.id}"
                        data-action="delete"
                        title="Eliminar clienta">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        clientsTableBody.appendChild(row);
    });
}
window.refreshClientsTable = renderClientsTable;

/** Inicializa la página de clientes. */
function initClientsPage() {
    console.log('Inicializando página de clientes...');
    const clientsTableBody = document.getElementById('clientsTableBody');
    if (!clientsTableBody) {
        console.error('No se encontró el elemento clientsTableBody');
        return;
    }

    // Renderizar tabla inicial
    renderClientsTable();

    document.getElementById('clientSearchInput')?.addEventListener('input', renderClientsTable);
    document.getElementById('clientFilterSelect')?.addEventListener('change', renderClientsTable);
    document.getElementById('exportClientsCsvBtn')?.addEventListener('click', () => {
        const clients = getClientsData();
        const rows = [
            ['Nombre', 'Teléfono', 'Deuda Actual', 'Cantidad de Movimientos'],
            ...clients.map(c => [c.name, c.phone || '', c.debt || 0, (c.movements || []).length])
        ];
        downloadCsv(`clientes_${new Date().toISOString().split('T')[0]}.csv`, rows);
    });

    // Menú desplegable visual de contactos sincronizados desde Google
    const clientNameInput = document.getElementById('clientName');
    const clientPhoneInput = document.getElementById('clientPhone');
    const contactsDropdown = document.getElementById('clientContactsDropdown');
    const toggleContactsBtn = document.getElementById('toggleContactsDropdownBtn');

    function getSyncedGoogleContacts() {
        try {
            const parsed = JSON.parse(localStorage.getItem('bella_google_contacts') || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function renderContactsDropdown(filterText = '') {
        if (!contactsDropdown) return;
        const contacts = getSyncedGoogleContacts();
        const query = filterText.trim().toLowerCase();
        const matches = contacts.filter(c =>
            !query ||
            (c.name || '').toLowerCase().includes(query) ||
            (c.phone || '').toLowerCase().includes(query)
        );

        if (contacts.length === 0) {
            const syncErr = localStorage.getItem('bella_google_contacts_error');
            contactsDropdown.innerHTML = `
                <div class="p-4 text-xs text-slate-500 text-center space-y-1">
                    <p>Todavía no hay contactos de Google cargados. Cerrá sesión y volvé a entrar con Google para otorgar el permiso, o escribí el nombre manualmente.</p>
                    ${syncErr ? `<p class="text-rose-600 font-medium break-words">Detalle: ${syncErr}</p>` : ''}
                </div>`;
            return;
        }

        if (matches.length === 0) {
            contactsDropdown.innerHTML = `
                <div class="p-3 text-xs text-slate-400 text-center">
                    Sin coincidencias en tus contactos. Podés agregarla como clienta nueva.
                </div>`;
            return;
        }

        contactsDropdown.innerHTML = matches.map((c, idx) => `
            <button type="button" data-dropdown-contact-idx="${idx}"
                    class="w-full text-left px-4 py-2.5 hover:bg-brand-primary-soft transition flex items-center justify-between gap-2">
                <span class="text-sm font-medium text-slate-800 truncate">${c.name}</span>
                <span class="text-xs text-slate-400 shrink-0">${c.phone || ''}</span>
            </button>
        `).join('');

        contactsDropdown.querySelectorAll('[data-dropdown-contact-idx]').forEach((btn, idx) => {
            btn.addEventListener('mousedown', (e) => {
                e.preventDefault();
                const picked = matches[idx];
                if (!picked) return;
                if (clientNameInput) clientNameInput.value = picked.name;
                if (clientPhoneInput) clientPhoneInput.value = picked.phone || '';
                contactsDropdown.classList.add('hidden');
            });
        });
    }

    function openContactsDropdown() {
        if (!contactsDropdown) return;
        renderContactsDropdown(clientNameInput?.value || '');
        contactsDropdown.classList.remove('hidden');
    }

    clientNameInput?.addEventListener('focus', openContactsDropdown);
    clientNameInput?.addEventListener('input', openContactsDropdown);

    toggleContactsBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        if (!contactsDropdown) return;
        if (contactsDropdown.classList.contains('hidden')) {
            openContactsDropdown();
            clientNameInput?.focus();
        } else {
            contactsDropdown.classList.add('hidden');
        }
    });

    document.addEventListener('click', (e) => {
        if (!contactsDropdown || contactsDropdown.classList.contains('hidden')) return;
        if (!e.target.closest('#clientContactsDropdown') && !e.target.closest('#clientName') && !e.target.closest('#toggleContactsDropdownBtn')) {
            contactsDropdown.classList.add('hidden');
        }
    });

    window.addEventListener('bellaDataSynced', (e) => {
        if (e.detail?.source === 'googleContacts' || e.detail?.source === 'initial') {
            if (contactsDropdown && !contactsDropdown.classList.contains('hidden')) {
                renderContactsDropdown(clientNameInput?.value || '');
            }
        }
    });

    document.getElementById('addToPurchaseCartBtn')?.addEventListener('click', () => {
        const itemSelect = document.getElementById('purchaseItemSelect');
        const sizeSelect = document.getElementById('purchaseSizeSelect');
        const quantityInput = document.getElementById('purchaseQuantity');
        const itemName = itemSelect.value;
        const size = sizeSelect.value;
        const quantity = parseInt(quantityInput.value, 10) || 1;
        const selectedOption = itemSelect.options[itemSelect.selectedIndex];
        const unitPrice = parseFloat(selectedOption?.dataset?.price);

        if (!itemName || !size || isNaN(unitPrice)) {
            showMessage('Seleccioná una prenda y talle para agregar a la lista.', 'error', 'purchaseMessageArea');
            return;
        }

        const stockData = getStockData();
        const stockItem = stockData.find(i => i.name === itemName);
        const available = stockItem?.sizes?.[size] || 0;
        const alreadyInCart = (window.__purchaseCart || [])
            .filter(c => c.itemName === itemName && c.size === size)
            .reduce((acc, c) => acc + c.quantity, 0);

        if (available < alreadyInCart + quantity) {
            showMessage(`No hay suficiente stock disponible para ${itemName} (${size}).`, 'error', 'purchaseMessageArea');
            return;
        }

        if (!window.__purchaseCart) window.__purchaseCart = [];
        window.__purchaseCart.push({ itemName, size, quantity, unitPrice, total: unitPrice * quantity });
        renderPurchaseCart();

        itemSelect.value = '';
        sizeSelect.innerHTML = '<option value="">-- Selecciona un talle --</option>';
        sizeSelect.disabled = true;
        quantityInput.value = 1;
        document.getElementById('purchaseItemPrice').textContent = '--';
        document.getElementById('purchaseAvailableStock').textContent = '--';
    });

    // Agregar cliente
    const addClientForm = document.getElementById('addClientForm');
    if (addClientForm) {
        addClientForm.addEventListener('submit', handleAddClient);
    }

    // Manejar acciones de clientes
    clientsTableBody.addEventListener('click', (event) => {
        const button = event.target.closest('.action-btn');
        if (!button) return;

        const clientId = parseInt(button.dataset.clientId, 10);
        const action = button.dataset.action;

        switch (action) {
            case 'purchase':
                document.getElementById('registerClientName').textContent = button.closest('tr').querySelector('td:first-child .font-semibold')?.textContent || button.closest('tr').querySelector('td:first-child').textContent;
                document.getElementById('registerPurchaseBtn').dataset.clientId = clientId;
                document.getElementById('registerPaymentBtn').dataset.clientId = clientId;
                document.getElementById('registerTryBtn').dataset.clientId = clientId;
                openModal('registerOptionsModal');
                break;
            case 'movements':
                setupMovementsModal(clientId);
                break;
            case 'whatsapp': {
                const c = getClientsData().find(item => item.id === clientId);
                if (c) openClientWhatsApp(c);
                break;
            }
            case 'trials':
                setupTrialsModal(clientId);
                break;
            case 'delete':
                handleDeleteClient(clientId);
                break;
        }
    });

    // Manejar botones del modal de compra
    const fullPaymentBtn = document.getElementById('fullPaymentBtn');
    const partialPaymentBtn = document.getElementById('partialPaymentBtn');
    const noPaymentBtn = document.getElementById('noPaymentBtn');
    const registerPartialPaymentBtn = document.getElementById('registerPartialPaymentBtn');

    if (fullPaymentBtn) fullPaymentBtn.addEventListener('click', handleFullPayment);
    if (partialPaymentBtn) partialPaymentBtn.addEventListener('click', handlePartialPayment);
    if (noPaymentBtn) noPaymentBtn.addEventListener('click', handleNoPayment);
    if (registerPartialPaymentBtn) registerPartialPaymentBtn.addEventListener('click', handlePartialPayment);

    // Manejar formulario de pago
    const paymentForm = document.getElementById('paymentForm');
    if (paymentForm) {
        paymentForm.addEventListener('submit', handlePaymentSubmit);
    }

    // Manejar botones de registro
    const registerPurchaseBtn = document.getElementById('registerPurchaseBtn');
    const registerPaymentBtn = document.getElementById('registerPaymentBtn');
    const registerTryBtn = document.getElementById('registerTryBtn');

    if (registerPurchaseBtn) {
        registerPurchaseBtn.addEventListener('click', () => {
            const clientId = registerPurchaseBtn.dataset.clientId;
            closeModal('registerOptionsModal');
            setupPurchaseModal(clientId);
        });
    }
    if (registerPaymentBtn) {
        registerPaymentBtn.addEventListener('click', () => {
            const clientId = registerPaymentBtn.dataset.clientId;
            closeModal('registerOptionsModal');
            setupPaymentModal(clientId);
        });
    }
    if (registerTryBtn) {
        registerTryBtn.addEventListener('click', () => {
            const clientId = registerTryBtn.dataset.clientId;
            closeModal('registerOptionsModal');
            setupTrialModal(clientId);
        });
    }

    // Manejar formulario de prueba
    const trialForm = document.getElementById('trialForm');
    if (trialForm) {
        trialForm.addEventListener('submit', handleTrialSubmit);
    }

    // Manejar cierre de modales
    document.querySelectorAll('.modal-close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = btn.closest('.modal');
            if (modal) {
                closeModal(modal.id);
            }
        });
    });

    // Cerrar modal al hacer clic fuera
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal.id);
            }
        });
    });
}

// --- Funciones de Utilidad ---
function openModal(modalId) {
    console.log('Abriendo modal:', modalId);
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        document.body.style.overflow = 'hidden'; // Prevenir scroll del body
    } else {
        console.error('Modal no encontrado:', modalId);
    }
}

function closeModal(modalId) {
    console.log('Cerrando modal:', modalId);
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        document.body.style.overflow = ''; // Restaurar scroll del body
        // Limpiar mensajes de error específicos del modal
        const modalMessageAreaId = `${modalId.replace('Modal','')}MessageArea`;
        const modalMessageArea = document.getElementById(modalMessageAreaId);
        if (modalMessageArea) modalMessageArea.innerHTML = '';

        // Resetear formularios
        if (modalId === 'purchaseModal') {
            document.getElementById('purchaseForm')?.reset();
            window.__purchaseCart = [];
            renderPurchaseCart();
            const purchaseSizeSelect = document.getElementById('purchaseSizeSelect');
            if (purchaseSizeSelect) {
                purchaseSizeSelect.innerHTML = '<option value="">-- Selecciona un talle --</option>';
                purchaseSizeSelect.disabled = true;
            }
            document.getElementById('purchaseItemPrice').textContent = '--';
            document.getElementById('purchaseAvailableStock').textContent = '--';
            document.getElementById('purchaseTotal').textContent = '--';
            document.getElementById('partialPaymentContainer').classList.add('hidden');
            document.getElementById('partialPaymentAmount').value = '';
        } else if (modalId === 'paymentModal') {
            document.getElementById('paymentForm')?.reset();
        }
    }
}

// --- Funciones de Manejo de Clientes ---
function handleAddClient(event) {
    event.preventDefault();
    const clientNameInput = document.getElementById('clientName');
    const clientPhoneInput = document.getElementById('clientPhone');
    const name = clientNameInput.value.trim();
    const phone = clientPhoneInput ? clientPhoneInput.value.trim() : '';

    if (!name) {
        showMessage("El nombre de la clienta no puede estar vacío.", "error");
        clientNameInput.focus();
        return;
    }

    const clientsData = getClientsData();
    const existingClient = clientsData.find(c => c.name.toLowerCase() === name.toLowerCase());
    if (existingClient) {
        showMessage(`La clienta "${name}" ya existe.`, "error");
        return;
    }

    const newClient = {
        id: getNextClientId(),
        name: name,
        phone: phone,
        debt: 0,
        movements: []
    };
    clientsData.push(newClient);
    saveClientsData(clientsData);
    renderClientsTable();
    showMessage(`Clienta "${name}" agregada correctamente.`, "success");
    clientNameInput.value = '';
    if (clientPhoneInput) clientPhoneInput.value = '';
}

function handleDeleteClient(clientId) {
    console.log('Intentando eliminar cliente con ID:', clientId);
    
    // Obtener datos actuales
    const clients = getClientsData();
    const client = clients.find(c => c.id === clientId);
    
    if (!client) {
        showMessage('Error: No se encontró el cliente a eliminar', 'error');
        return;
    }

    // Confirmar eliminación
    if (!confirm(`¿Estás segura de que deseas eliminar a la clienta "${client.name}"? Esta acción no se puede deshacer.`)) {
        return;
    }

    // Verificar si la cliente tiene deuda pendiente
    if (client.debt > 0) {
        if (!confirm(`La clienta "${client.name}" tiene una deuda pendiente de ${formatCurrency(client.debt)}. ¿Estás segura de que deseas eliminarla?`)) {
            return;
        }
    }

    // Eliminar cliente
    const updatedClients = clients.filter(c => c.id !== clientId);
    saveClientsData(updatedClients);
    
    // Actualizar la tabla
    renderClientsTable();
    
    showMessage(`La clienta "${client.name}" ha sido eliminada correctamente.`, 'success');
}

function renderPurchaseCart() {
    const container = document.getElementById('purchaseCartContainer');
    const list = document.getElementById('purchaseCartList');
    const badge = document.getElementById('purchaseCartTotalBadge');
    const totalEl = document.getElementById('purchaseTotal');
    const cart = window.__purchaseCart || [];

    if (!container || !list) return;

    if (cart.length === 0) {
        container.classList.add('hidden');
        list.innerHTML = '';
        return;
    }

    container.classList.remove('hidden');
    const cartTotal = cart.reduce((acc, item) => acc + item.total, 0);
    if (badge) badge.textContent = `Total lista: ${formatCurrency(cartTotal)}`;
    if (totalEl) totalEl.textContent = formatCurrency(cartTotal);

    list.innerHTML = cart.map((c, idx) => `
        <li class="py-1.5 flex items-center justify-between gap-2">
            <span class="text-slate-700">${c.itemName} <span class="text-xs text-slate-400">(${c.size} x${c.quantity})</span></span>
            <div class="flex items-center gap-2">
                <span class="font-semibold text-slate-800">${formatCurrency(c.total)}</span>
                <button type="button" data-remove-cart-idx="${idx}" class="text-rose-500 hover:text-rose-700 text-xs">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        </li>
    `).join('');

    list.querySelectorAll('[data-remove-cart-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.removeCartIdx, 10);
            window.__purchaseCart.splice(idx, 1);
            renderPurchaseCart();
        });
    });
}

function collectPurchaseItems() {
    const cart = [...(window.__purchaseCart || [])];
    const itemSelect = document.getElementById('purchaseItemSelect');
    const sizeSelect = document.getElementById('purchaseSizeSelect');
    const quantity = parseInt(document.getElementById('purchaseQuantity').value, 10) || 1;
    const itemName = itemSelect?.value;
    const size = sizeSelect?.value;

    if (itemName && size) {
        const selectedOption = itemSelect.options[itemSelect.selectedIndex];
        const unitPrice = parseFloat(selectedOption?.dataset?.price);
        if (!isNaN(unitPrice)) {
            cart.push({ itemName, size, quantity, unitPrice, total: unitPrice * quantity });
        }
    }
    return cart;
}

function processPurchase(paymentMode) {
    const clientId = parseInt(document.getElementById('purchaseClientId').value, 10);
    const date = document.getElementById('purchaseDate').value;
    const items = collectPurchaseItems();

    if (!clientId || !date || items.length === 0) {
        showMessage("Seleccioná al menos una prenda, talle y fecha.", "error", "purchaseMessageArea");
        return;
    }

    const grandTotal = items.reduce((acc, i) => acc + i.total, 0);
    let partialAmount = 0;

    if (paymentMode === 'partial') {
        partialAmount = parseFloat(document.getElementById('partialPaymentAmount').value);
        if (isNaN(partialAmount) || partialAmount <= 0) {
            showMessage("El monto del pago debe ser mayor a 0.", "error", "purchaseMessageArea");
            return;
        }
        if (partialAmount >= grandTotal) {
            showMessage(`El monto del pago parcial (${formatCurrency(partialAmount)}) debe ser menor al total (${formatCurrency(grandTotal)}).`, "error", "purchaseMessageArea");
            return;
        }
    }

    const stockData = getStockData();
    const clientsData = getClientsData();
    const clientIndex = clientsData.findIndex(c => c.id === clientId);
    if (clientIndex === -1) {
        showMessage("Error: No se encontró la clienta.", "error", "purchaseMessageArea");
        return;
    }

    const isFromTrial = document.getElementById('isFromTrial')?.value === 'true';

    // Validar stock acumulado antes de descontar
    if (!isFromTrial) {
        const neededByKey = {};
        for (const entry of items) {
            const key = `${entry.itemName}__${entry.size}`;
            neededByKey[key] = (neededByKey[key] || 0) + entry.quantity;
        }
        for (const [key, qtyNeeded] of Object.entries(neededByKey)) {
            const [name, size] = key.split('__');
            const stockItem = stockData.find(s => s.name === name);
            const available = stockItem?.sizes?.[size] || 0;
            if (available < qtyNeeded) {
                showMessage(`No hay suficiente stock disponible para ${name} en talle ${size}.`, "error", "purchaseMessageArea");
                return;
            }
        }
        for (const entry of items) {
            const stockItem = stockData.find(s => s.name === entry.itemName);
            stockItem.sizes[entry.size] = (stockItem.sizes[entry.size] || 0) - entry.quantity;
        }
        saveStockData(stockData);
    }

    if (!clientsData[clientIndex].movements) clientsData[clientIndex].movements = [];

    let remainingPaid = paymentMode === 'total' ? grandTotal : paymentMode === 'partial' ? partialAmount : 0;

    items.forEach(entry => {
        const paidForEntry = Math.min(entry.total, remainingPaid);
        remainingPaid = Math.max(0, remainingPaid - paidForEntry);
        const entryPaymentType = paidForEntry >= entry.total ? 'total' : paidForEntry > 0 ? 'partial' : 'none';

        clientsData[clientIndex].movements.push({
            type: 'compra',
            date: date,
            item: entry.itemName,
            size: entry.size,
            quantity: entry.quantity,
            price: entry.total,
            payment: entryPaymentType,
            amount: paidForEntry
        });
    });

    const addedDebt = paymentMode === 'total' ? 0 : paymentMode === 'partial' ? (grandTotal - partialAmount) : grandTotal;
    clientsData[clientIndex].debt = (clientsData[clientIndex].debt || 0) + addedDebt;
    saveClientsData(clientsData);

    closeModal('purchaseModal');
    renderClientsTable();
    const resumen = items.length > 1 ? `${items.length} prendas` : `${items[0].itemName} (${items[0].size})`;
    showMessage(`Compra de ${resumen} registrada correctamente.`, "success");
}

// --- Funciones de Modal de Compra ---
function handleFullPayment() {
    processPurchase('total');
}

function handlePartialPayment() {
    const partialPaymentContainer = document.getElementById('partialPaymentContainer');
    if (partialPaymentContainer.classList.contains('hidden')) {
        partialPaymentContainer.classList.remove('hidden');
        return;
    }
    processPurchase('partial');
}

function handleNoPayment() {
    processPurchase('none');
}

function setupPurchaseModal(clientId) {
    console.log('Configurando modal de compra para cliente ID:', clientId);
    const modal = document.getElementById('purchaseModal');
    const itemSelect = document.getElementById('purchaseItemSelect');
    const sizeSelect = document.getElementById('purchaseSizeSelect');
    const dateInput = document.getElementById('purchaseDate');
    const clientNameDisplay = document.getElementById('purchaseClientName');
    
    // Obtener datos del cliente
    const clients = getClientsData();
    const client = clients.find(c => c.id === parseInt(clientId, 10));

    if (!client) {
        console.error('No se encontró el cliente con ID:', clientId);
        showMessage('No se encontró el cliente', 'error');
        return;
    }

    // Crear o actualizar el input hidden para el ID del cliente
    let clientIdInput = document.getElementById('purchaseClientId');
    if (!clientIdInput) {
        clientIdInput = document.createElement('input');
        clientIdInput.type = 'hidden';
        clientIdInput.id = 'purchaseClientId';
        document.getElementById('purchaseForm').appendChild(clientIdInput);
    }
    clientIdInput.value = clientId;

    // Establecer fecha actual
    const now = new Date();
    dateInput.value = now.toISOString().split('T')[0];
    
    // Mostrar nombre del cliente
    clientNameDisplay.textContent = client.name;

    // Limpiar y poblar select de prendas
    itemSelect.innerHTML = '<option value="">-- Selecciona una prenda --</option>';
    const stockData = getStockData();
    stockData.forEach(item => {
        const option = document.createElement('option');
        option.value = item.name;
        option.textContent = `${item.name} - ${formatCurrency(item.price)}`;
        option.dataset.price = item.price; // Guardamos el precio sin multiplicar por 1000
        itemSelect.appendChild(option);
    });

    // Evento para cuando se selecciona una prenda
    itemSelect.addEventListener('change', () => {
        const selectedItem = stockData.find(item => item.name === itemSelect.value);
        sizeSelect.innerHTML = '<option value="">-- Selecciona un talle --</option>';
        sizeSelect.disabled = !selectedItem;
        
        if (selectedItem) {
            document.getElementById('purchaseItemPrice').textContent = formatCurrency(selectedItem.price);
            SIZES.forEach(size => {
                if (selectedItem.sizes[size] > 0) {
                    const option = document.createElement('option');
                    option.value = size;
                    option.textContent = `${size} (${selectedItem.sizes[size]} disponibles)`;
                    sizeSelect.appendChild(option);
                }
            });
        } else {
            document.getElementById('purchaseItemPrice').textContent = '--';
        }
        updatePurchaseTotal();
    });

    // Evento para cuando se selecciona un talle
    sizeSelect.addEventListener('change', () => {
        const selectedItem = stockData.find(item => item.name === itemSelect.value);
        const selectedSize = sizeSelect.value;
        
        if (selectedItem && selectedSize) {
            document.getElementById('purchaseAvailableStock').textContent = selectedItem.sizes[selectedSize] || 0;
        } else {
            document.getElementById('purchaseAvailableStock').textContent = '--';
        }
        updatePurchaseTotal();
    });

    // Evento para cuando cambia la cantidad
    document.getElementById('purchaseQuantity').addEventListener('change', updatePurchaseTotal);

    // Mostrar el modal
    openModal('purchaseModal');
}

function updatePurchaseTotal() {
    const itemSelect = document.getElementById('purchaseItemSelect');
    const quantityInput = document.getElementById('purchaseQuantity');
    const totalElement = document.getElementById('purchaseTotal');
    
    const selectedOption = itemSelect.options[itemSelect.selectedIndex];
    const price = selectedOption ? parseFloat(selectedOption.dataset.price) || 0 : 0;
    const quantity = parseInt(quantityInput.value) || 1;
    
    totalElement.textContent = formatCurrency(price * quantity);
}

function setupMovementsModal(clientId) {
    console.log('Configurando modal de movimientos para cliente ID:', clientId);
    const modal = document.getElementById('movementsModal');
    const clientNameDisplay = document.getElementById('movementsClientName');
    const currentDebtDisplay = document.getElementById('movementsCurrentDebt');
    const movementsList = document.getElementById('movementsList');

    // Obtener datos del cliente
    const clients = getClientsData();
    const client = clients.find(c => c.id === parseInt(clientId, 10));

    if (!client) {
        showMessage('No se encontró el cliente', 'error');
        return;
    }

    // Mostrar información del cliente
    clientNameDisplay.textContent = client.name;
    currentDebtDisplay.textContent = formatCurrency(client.debt || 0);

    // Limpiar y poblar la tabla de movimientos
    movementsList.innerHTML = '';
    if (client.movements && client.movements.length > 0) {
        client.movements.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(movement => {
            const row = document.createElement('tr');
            row.className = 'hover:bg-gray-50';
            
            const formattedDate = new Date(movement.date).toLocaleDateString('es-AR');
            let paymentType = '';
            let amountDisplay = '';

            if (movement.type === 'compra') {
                paymentType = movement.payment === 'total' ? 'Total' : 
                            movement.payment === 'partial' ? 'Parcial' : 
                            'Sin pago';
                amountDisplay = movement.payment === 'total' ? formatCurrency(movement.price) :
                               movement.payment === 'partial' ? `${formatCurrency(movement.amount)} de ${formatCurrency(movement.price)}` :
                               `${formatCurrency(0)} de ${formatCurrency(movement.price)}`;
            } else if (movement.type === 'pago') {
                paymentType = 'Pago';
                amountDisplay = formatCurrency(movement.amount);
            } else if (movement.type === 'prueba') {
                paymentType = 'Prueba';
                amountDisplay = formatCurrency(movement.price);
            }
            
            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${formattedDate}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${movement.type.charAt(0).toUpperCase() + movement.type.slice(1)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${movement.item || '-'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${movement.size || '-'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${movement.quantity || '-'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${formatCurrency(movement.price || 0)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${paymentType}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm ${
                    movement.type === 'compra' && movement.payment === 'none' ? 'text-red-600' : 
                    movement.type === 'compra' && movement.payment === 'partial' ? 'text-yellow-600' :
                    movement.type === 'pago' ? 'text-green-600' : 'text-gray-900'
                }">${amountDisplay}</td>
            `;
            movementsList.appendChild(row);
        });
    } else {
        movementsList.innerHTML = `
            <tr>
                <td colspan="8" class="px-6 py-4 text-center text-sm text-gray-500">
                    No hay movimientos registrados
                </td>
            </tr>
        `;
    }

    // Configurar el botón de WhatsApp y PDF
    const sendWhatsAppBtn = document.getElementById('sendWhatsAppBtn');
    if (sendWhatsAppBtn) {
        sendWhatsAppBtn.onclick = () => openClientWhatsApp(client);
    }
    const generatePdfBtn = document.getElementById('generatePdfBtn');
    generatePdfBtn.onclick = () => generateClientPdf(client);

    openModal('movementsModal');
}

function loadImageAsDataUrl(url) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                resolve(canvas.toDataURL('image/png'));
            } catch {
                resolve('');
            }
        };
        img.onerror = () => resolve('');
        img.src = url;
    });
}

async function generateClientPdf(client) {
    try {
        if (typeof window.jsPDF === 'undefined') {
            throw new Error('La biblioteca jsPDF no está cargada correctamente');
        }

        const doc = new window.jsPDF();
        const brand = window.__BELLA_BRAND_SETTINGS__ || {
            businessName: 'Talles',
            businessSubtitle: 'Stock & Clientes',
            primaryColor: '#F26444',
            secondaryColor: '#1E2B3E',
            logoDataUrl: ''
        };

        const hexToRgbArr = (hex, fallback) => {
            const clean = (hex || fallback).replace('#', '');
            const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
            const num = parseInt(full, 16);
            return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
        };

        const primaryRgb = hexToRgbArr(brand.primaryColor, '#F26444');
        const secondaryRgb = hexToRgbArr(brand.secondaryColor, '#1E2B3E');
        const softRowRgb = primaryRgb.map(v => Math.round(v + (255 - v) * 0.92));

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        // 1. Banda superior de cabecera con colores de marca
        doc.setFillColor(...secondaryRgb);
        doc.rect(0, 0, pageWidth, 36, 'F');
        doc.setFillColor(...primaryRgb);
        doc.rect(0, 36, pageWidth, 2.5, 'F');

        // Logo (personalizado o general de Talles)
        const logoData = brand.logoDataUrl || await loadImageAsDataUrl('./assets/logo.png');
        if (logoData) {
            try {
                doc.setFillColor(255, 255, 255);
                doc.circle(24, 18, 11.5, 'F');
                doc.addImage(logoData, 'PNG', 13.5, 7.5, 21, 21);
            } catch (e) {
                console.warn('No se pudo insertar el logo en el PDF:', e);
            }
        }

        // Nombre del comercio y subtítulo
        const titleX = logoData ? 41 : 14;
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(18);
        doc.text(brand.businessName || 'Talles', titleX, 17);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(235, 240, 248);
        doc.text(brand.businessSubtitle || 'Comprobante de movimientos', titleX, 24);

        // Etiqueta derecha: Comprobante + Fecha
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text('COMPROBANTE DE CUENTA', pageWidth - 14, 15, { align: 'right' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(`Emitido: ${new Date().toLocaleDateString('es-AR')}`, pageWidth - 14, 22, { align: 'right' });

        // 2. Tarjeta de datos de la clienta y saldo
        doc.setFillColor(...softRowRgb);
        doc.setDrawColor(...primaryRgb);
        doc.setLineWidth(0.35);
        doc.roundedRect(14, 45, pageWidth - 28, 22, 3, 3, 'FD');

        doc.setTextColor(100, 116, 139);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.text('CLIENTA', 20, 52);

        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text(client.name || 'Sin nombre', 20, 59);

        if (client.phone) {
            doc.setTextColor(100, 116, 139);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.text(`Tel: ${client.phone}`, 20, 64);
        }

        const debtVal = Number(client.debt) || 0;
        doc.setTextColor(100, 116, 139);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.text('SALDO ACTUAL', pageWidth - 20, 52, { align: 'right' });

        doc.setFontSize(13);
        if (debtVal > 0) {
            doc.setTextColor(220, 38, 38);
            doc.text(formatCurrency(debtVal), pageWidth - 20, 60, { align: 'right' });
        } else {
            doc.setTextColor(5, 150, 105);
            doc.text('AL DÍA ($0)', pageWidth - 20, 60, { align: 'right' });
        }

        // 3. Tabla de movimientos
        const headers = ['Fecha', 'Tipo', 'Prenda', 'Talle', 'Cant.', 'Precio', 'Pago', 'Abonado'];
        const rows = (client.movements || []).slice().sort((a, b) => {
            return new Date(b.date || 0) - new Date(a.date || 0);
        }).map(movement => {
            const formattedDate = movement.date ? new Date(movement.date).toLocaleDateString('es-AR') : '-';
            const tipoLabel = movement.type === 'compra' ? 'Compra' : movement.type === 'pago' ? 'Pago' : movement.type === 'prueba' ? 'Prueba' : '-';
            const paymentType = movement.type === 'pago' ? 'Abono' :
                              movement.payment === 'total' ? 'Total' :
                              movement.payment === 'partial' ? 'Parcial' :
                              movement.payment === 'none' ? 'Fiado' : '-';

            return [
                formattedDate,
                tipoLabel,
                movement.item || '-',
                movement.size || '-',
                movement.quantity ? String(movement.quantity) : '-',
                formatCurrency(movement.price || 0),
                paymentType,
                formatCurrency(movement.amount || 0)
            ];
        });

        doc.autoTable({
            startY: 74,
            margin: { left: 14, right: 14 },
            head: [headers],
            body: rows.length > 0 ? rows : [['-', '-', 'No hay movimientos registrados', '-', '-', '-', '-', '-']],
            theme: 'striped',
            headStyles: {
                fillColor: primaryRgb,
                textColor: 255,
                fontSize: 9,
                fontStyle: 'bold',
                halign: 'center',
                cellPadding: 3.5
            },
            styles: {
                fontSize: 8.5,
                cellPadding: 3,
                textColor: [30, 41, 59],
                lineColor: [226, 232, 240],
                lineWidth: 0.15
            },
            alternateRowStyles: {
                fillColor: softRowRgb
            },
            columnStyles: {
                0: { cellWidth: 22, halign: 'center' },
                1: { cellWidth: 18, halign: 'center' },
                2: { cellWidth: 48 },
                3: { cellWidth: 14, halign: 'center' },
                4: { cellWidth: 14, halign: 'center' },
                5: { cellWidth: 23, halign: 'right' },
                6: { cellWidth: 18, halign: 'center' },
                7: { cellWidth: 25, halign: 'right', fontStyle: 'bold' }
            },
            didDrawPage: function() {
                doc.setFontSize(8);
                doc.setTextColor(148, 163, 184);
                doc.text(`${brand.businessName || 'Talles'} · Documento generado el ${new Date().toLocaleDateString('es-AR')}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
            }
        });

        // 4. Bloque inferior de datos para transferir / contacto
        const finalY = (doc.lastAutoTable?.finalY || 90) + 10;
        const contactParts = [
            brand.paymentAlias ? `Alias / CBU: ${brand.paymentAlias}` : '',
            brand.businessPhone ? `WhatsApp: ${brand.businessPhone}` : '',
            brand.businessInstagram ? `Instagram: ${brand.businessInstagram}` : ''
        ].filter(Boolean);

        if (finalY + 24 < pageHeight - 15) {
            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(203, 213, 225);
            doc.setLineWidth(0.3);
            doc.roundedRect(14, finalY, pageWidth - 28, contactParts.length > 0 ? 20 : 13, 2.5, 2.5, 'FD');

            doc.setTextColor(...secondaryRgb);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9.5);
            doc.text('¡Muchas gracias por tu compra!', 20, finalY + 7);

            if (contactParts.length > 0) {
                doc.setTextColor(71, 85, 105);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(8.5);
                doc.text(contactParts.join('   |   '), 20, finalY + 14);
            }
        }

        const fileName = `boleta_${(client.name || 'cliente').replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
        doc.save(fileName);
    } catch (error) {
        console.error('Error al generar el PDF:', error);
        showMessage('Error al generar el PDF. Por favor, intente nuevamente.', 'error');
    }
}

// Asegurarse de que la función esté disponible globalmente
window.generateClientPdf = generateClientPdf;

function setupPaymentModal(clientId) {
    console.log('Configurando modal de pago para cliente ID:', clientId);
    const modal = document.getElementById('paymentModal');
    const clientNameDisplay = document.getElementById('paymentClientName');
    const currentDebtDisplay = document.getElementById('paymentCurrentDebt');
    const paymentForm = document.getElementById('paymentForm');
    const clientIdInput = document.getElementById('paymentClientId');
    const paymentDateInput = document.getElementById('paymentDate');

    // Obtener datos del cliente
    const clients = getClientsData();
    const client = clients.find(c => c.id === parseInt(clientId, 10));

    if (!client) {
        showMessage('No se encontró el cliente', 'error');
        return;
    }

    // Configurar el formulario
    clientIdInput.value = clientId;
    clientNameDisplay.textContent = client.name;
    currentDebtDisplay.textContent = formatCurrency(client.debt || 0);

    // Establecer la fecha actual como valor predeterminado
    const today = new Date().toISOString().split('T')[0];
    paymentDateInput.value = today;

    // Limpiar el formulario
    paymentForm.reset();
    paymentDateInput.value = today; // Restablecer la fecha después del reset

    // Mostrar el modal
    openModal('paymentModal');
}

function handlePaymentSubmit(event) {
    event.preventDefault();
    const clientId = parseInt(document.getElementById('paymentClientId').value, 10);
    const paymentAmount = parseFloat(document.getElementById('paymentAmount').value) || 0;
    const paymentDate = document.getElementById('paymentDate').value;
    const messageArea = document.getElementById('paymentMessageArea');

    if (!clientId) {
        showMessage('Error: No se encontró el ID del cliente', 'error', 'paymentMessageArea');
        return;
    }

    if (!paymentDate) {
        showMessage('Por favor seleccione una fecha', 'error', 'paymentMessageArea');
        return;
    }

    if (paymentAmount <= 0) {
        showMessage('El monto del pago debe ser mayor a 0', 'error', 'paymentMessageArea');
        return;
    }

    let clients = getClientsData();
    const clientIndex = clients.findIndex(c => c.id === clientId);

    if (clientIndex === -1) {
        showMessage('Error: No se encontró el cliente', 'error', 'paymentMessageArea');
        return;
    }

    const client = clients[clientIndex];
    const currentDebt = client.debt || 0;

    if (paymentAmount > currentDebt) {
        showMessage(`El monto del pago (${formatCurrency(paymentAmount)}) no puede ser mayor a la deuda actual (${formatCurrency(currentDebt)})`, 'error', 'paymentMessageArea');
        return;
    }

    // Actualizar la deuda del cliente
    clients[clientIndex].debt = currentDebt - paymentAmount;

    // Agregar el movimiento de pago
    const newMovement = {
        type: 'pago',
        date: paymentDate,
        amount: paymentAmount,
        payment: 'total'
    };

    if (!clients[clientIndex].movements) {
        clients[clientIndex].movements = [];
    }
    clients[clientIndex].movements.push(newMovement);

    // Guardar los cambios
    saveClientsData(clients);

    // Cerrar el modal y actualizar la tabla
    closeModal('paymentModal');
    renderClientsTable();
    showMessage(`Pago de ${formatCurrency(paymentAmount)} registrado correctamente`, 'success');
}

function setupTrialModal(clientId) {
    console.log('Configurando modal de prueba para cliente ID:', clientId);
    const modal = document.getElementById('trialModal');
    const clientNameDisplay = document.getElementById('trialClientName');
    const trialDateInput = document.getElementById('trialDate');
    const itemSelect = document.getElementById('trialItemSelect');
    const sizeSelect = document.getElementById('trialSizeSelect');
    const trialForm = document.getElementById('trialForm');

    // Obtener datos del cliente
    const clients = getClientsData();
    const client = clients.find(c => c.id === parseInt(clientId, 10));

    if (!client) {
        showMessage('No se encontró el cliente', 'error');
        return;
    }

    // Crear o actualizar el input hidden para el ID del cliente
    let clientIdInput = document.getElementById('trialClientId');
    if (!clientIdInput) {
        clientIdInput = document.createElement('input');
        clientIdInput.type = 'hidden';
        clientIdInput.id = 'trialClientId';
        trialForm.appendChild(clientIdInput);
    }
    clientIdInput.value = clientId;

    // Configurar el formulario
    clientNameDisplay.textContent = client.name;

    // Establecer la fecha actual como valor predeterminado
    const today = new Date().toISOString().split('T')[0];
    trialDateInput.value = today;

    // Limpiar y poblar select de prendas
    itemSelect.innerHTML = '<option value="">-- Selecciona una prenda --</option>';
    const stockData = getStockData();
    stockData.forEach(item => {
        const option = document.createElement('option');
        option.value = item.name;
        option.textContent = `${item.name} - ${formatCurrency(item.price)}`;
        option.dataset.price = item.price;
        itemSelect.appendChild(option);
    });

    // Evento para cuando se selecciona una prenda
    itemSelect.addEventListener('change', () => {
        const selectedItem = stockData.find(item => item.name === itemSelect.value);
        sizeSelect.innerHTML = '<option value="">-- Selecciona un talle --</option>';
        sizeSelect.disabled = !selectedItem;
        
        if (selectedItem) {
            SIZES.forEach(size => {
                if (selectedItem.sizes[size] > 0) {
                    const option = document.createElement('option');
                    option.value = size;
                    option.textContent = `${size} (${selectedItem.sizes[size]} disponibles)`;
                    sizeSelect.appendChild(option);
                }
            });
        }
    });

    // Evento para cuando se selecciona un talle
    sizeSelect.addEventListener('change', () => {
        const selectedItem = stockData.find(item => item.name === itemSelect.value);
        const selectedSize = sizeSelect.value;
        
        if (selectedItem && selectedSize) {
            document.getElementById('trialAvailableStock').textContent = selectedItem.sizes[selectedSize] || 0;
        } else {
            document.getElementById('trialAvailableStock').textContent = '--';
        }
    });

    // Mostrar el modal
    openModal('trialModal');
}

function handleTrialSubmit(event) {
    event.preventDefault();
    console.log('Manejando envío de prueba...');
    
    const clientId = parseInt(document.getElementById('trialClientId').value, 10);
    const trialDate = document.getElementById('trialDate').value;
    const itemName = document.getElementById('trialItemSelect').value;
    const size = document.getElementById('trialSizeSelect').value;
    const quantity = parseInt(document.getElementById('trialQuantity').value) || 1;
    const messageArea = document.getElementById('trialMessageArea');

    console.log('Datos del formulario:', { clientId, trialDate, itemName, size, quantity });

    if (!clientId || !trialDate || !itemName || !size) {
        showMessage('Por favor complete todos los campos requeridos', 'error', 'trialMessageArea');
        return;
    }

    let stockData = getStockData();
    let clients = getClientsData();
    const itemIndex = stockData.findIndex(item => item.name === itemName);
    const clientIndex = clients.findIndex(c => c.id === clientId);

    if (itemIndex === -1 || clientIndex === -1) {
        showMessage('Error: No se encontró la prenda o el cliente', 'error', 'trialMessageArea');
        return;
    }

    const item = stockData[itemIndex];
    const currentStock = item.sizes?.[size] || 0;

    if (currentStock < quantity) {
        showMessage(`No hay suficiente stock disponible para ${itemName} en talle ${size}`, 'error', 'trialMessageArea');
        return;
    }

    // Actualizar Stock
    stockData[itemIndex].sizes[size] = currentStock - quantity;
    saveStockData(stockData);

    // Agregar el movimiento de prueba
    const newMovement = {
        type: 'prueba',
        date: trialDate,
        item: itemName,
        size: size,
        quantity: quantity,
        price: item.price
    };

    if (!clients[clientIndex].movements) {
        clients[clientIndex].movements = [];
    }
    clients[clientIndex].movements.push(newMovement);

    // Guardar los cambios
    saveClientsData(clients);

    // Cerrar el modal y actualizar la tabla
    closeModal('trialModal');
    renderClientsTable();
    showMessage(`Prueba de ${itemName} (${size}) registrada correctamente`, 'success');
}

function setupTrialsModal(clientId) {
    console.log('Configurando modal de pruebas para cliente ID:', clientId);
    const modal = document.getElementById('trialsModal');
    const clientNameDisplay = document.getElementById('trialsClientName');
    const trialsList = document.getElementById('trialsList');

    // Obtener datos del cliente
    const clients = getClientsData();
    const client = clients.find(c => c.id === parseInt(clientId, 10));

    if (!client) {
        showMessage('No se encontró el cliente', 'error');
        return;
    }

    // Mostrar nombre del cliente
    clientNameDisplay.textContent = client.name;

    // Limpiar y poblar la lista de pruebas
    trialsList.innerHTML = '';
    if (client.movements && client.movements.length > 0) {
        const trials = client.movements.filter(movement => movement.type === 'prueba');
        
        if (trials.length === 0) {
            trialsList.innerHTML = `
                <tr>
                    <td colspan="6" class="px-6 py-4 text-center text-sm text-gray-500">
                        No hay pruebas pendientes
                    </td>
                </tr>
            `;
        } else {
            trials.forEach((trial, index) => {
                const row = document.createElement('tr');
                row.className = 'hover:bg-gray-50';
                row.innerHTML = `
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ${new Date(trial.date).toLocaleDateString('es-AR')}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${trial.item}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${trial.size}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${trial.quantity}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${formatCurrency(trial.price)}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">
                        <button class="bg-brand-fuchsia hover:bg-brand-fuchsia-dark text-white font-bold py-2 px-4 rounded-md transition duration-300 mx-1 purchase-trial-btn"
                                data-trial-index="${index}">
                            Compra
                        </button>
                        <button class="bg-brand-fuchsia hover:bg-brand-fuchsia-dark text-white font-bold py-2 px-4 rounded-md transition duration-300 mx-1 return-trial-btn"
                                data-trial-index="${index}">
                            Devuelve
                        </button>
                    </td>
                `;
                trialsList.appendChild(row);
            });
        }
    }

    // Agregar event listeners para los botones
    trialsList.addEventListener('click', (event) => {
        const target = event.target;
        if (target.classList.contains('purchase-trial-btn')) {
            const trialIndex = parseInt(target.dataset.trialIndex);
            handleTrialPurchase(client, trialIndex);
        } else if (target.classList.contains('return-trial-btn')) {
            const trialIndex = parseInt(target.dataset.trialIndex);
            handleTrialReturn(client, trialIndex);
        }
    });

    // Mostrar el modal
    openModal('trialsModal');
}

function handleTrialPurchase(client, trialIndex) {
    console.log('Intentando comprar prueba:', { clientId: client.id, trialIndex });
    
    // Obtener todas las pruebas del cliente
    const trials = client.movements.filter(movement => movement.type === 'prueba');
    
    // Verificar que el índice sea válido
    if (trialIndex < 0 || trialIndex >= trials.length) {
        console.error('Índice de prueba inválido:', { trialIndex, trialsLength: trials.length });
        showMessage('Error: No se encontró la prueba', 'error', 'trialsMessageArea');
        return;
    }

    const trial = trials[trialIndex];

    // Cerrar el modal de pruebas
    closeModal('trialsModal');

    // Configurar el modal de compra con los datos de la prueba
    const purchaseModal = document.getElementById('purchaseModal');
    const purchaseForm = document.getElementById('purchaseForm');
    const purchaseClientName = document.getElementById('purchaseClientName');
    const purchaseDate = document.getElementById('purchaseDate');
    const purchaseItemSelect = document.getElementById('purchaseItemSelect');
    const purchaseSizeSelect = document.getElementById('purchaseSizeSelect');
    const purchaseQuantity = document.getElementById('purchaseQuantity');

    // Crear o actualizar el input hidden para el ID del cliente
    let clientIdInput = document.getElementById('purchaseClientId');
    if (!clientIdInput) {
        clientIdInput = document.createElement('input');
        clientIdInput.type = 'hidden';
        clientIdInput.id = 'purchaseClientId';
        purchaseForm.appendChild(clientIdInput);
    }
    clientIdInput.value = client.id;

    // Crear o actualizar el input hidden para indicar que viene de una prueba
    let isFromTrialInput = document.getElementById('isFromTrial');
    if (!isFromTrialInput) {
        isFromTrialInput = document.createElement('input');
        isFromTrialInput.type = 'hidden';
        isFromTrialInput.id = 'isFromTrial';
        purchaseForm.appendChild(isFromTrialInput);
    }
    isFromTrialInput.value = 'true';

    // Establecer los valores del formulario
    purchaseClientName.textContent = client.name;
    purchaseDate.value = new Date().toISOString().split('T')[0];

    // Poblar y configurar el select de prendas
    purchaseItemSelect.innerHTML = '<option value="">-- Selecciona una prenda --</option>';
    const stockData = getStockData();
    stockData.forEach(item => {
        const option = document.createElement('option');
        option.value = item.name;
        option.textContent = `${item.name} - ${formatCurrency(item.price)}`;
        option.dataset.price = item.price;
        purchaseItemSelect.appendChild(option);
    });

    // Seleccionar la prenda de la prueba
    purchaseItemSelect.value = trial.item;

    // Habilitar y poblar el select de talles
    purchaseSizeSelect.disabled = false;
    purchaseSizeSelect.innerHTML = '<option value="">-- Selecciona un talle --</option>';
    const selectedItem = stockData.find(i => i.name === trial.item);
    if (selectedItem) {
        SIZES.forEach(size => {
            if (selectedItem.sizes[size] > 0 || size === trial.size) {
                const option = document.createElement('option');
                option.value = size;
                option.textContent = `${size} (${selectedItem.sizes[size]} disponibles)`;
                purchaseSizeSelect.appendChild(option);
            }
        });

        // Seleccionar el talle de la prueba
        purchaseSizeSelect.value = trial.size;
        
        // Actualizar cantidad y precios
        purchaseQuantity.value = trial.quantity;
        document.getElementById('purchaseItemPrice').textContent = formatCurrency(selectedItem.price);
        document.getElementById('purchaseAvailableStock').textContent = selectedItem.sizes[trial.size] || 0;
        document.getElementById('purchaseTotal').textContent = formatCurrency(selectedItem.price * trial.quantity);
    }

    // Mostrar el modal de compra
    openModal('purchaseModal');

    // Eliminar el movimiento de prueba original después de abrir el modal de compra
    const realIndex = client.movements.findIndex(movement => 
        movement.type === 'prueba' && 
        movement.item === trial.item && 
        movement.size === trial.size && 
        movement.quantity === trial.quantity
    );

    if (realIndex !== -1) {
        client.movements.splice(realIndex, 1);
        let clients = getClientsData();
        const clientIndex = clients.findIndex(c => c.id === client.id);
        if (clientIndex !== -1) {
            clients[clientIndex] = client;
            saveClientsData(clients);
        }
    }
}

function handleTrialReturn(client, trialIndex) {
    console.log('Intentando devolver prueba:', { clientId: client.id, trialIndex });
    
    // Obtener todas las pruebas del cliente
    const trials = client.movements.filter(movement => movement.type === 'prueba');
    
    // Verificar que el índice sea válido
    if (trialIndex < 0 || trialIndex >= trials.length) {
        console.error('Índice de prueba inválido:', { trialIndex, trialsLength: trials.length });
        showMessage('Error: No se encontró la prueba', 'error', 'trialsMessageArea');
        return;
    }

    const trial = trials[trialIndex];

    // Encontrar el índice real en el array de movimientos
    const realIndex = client.movements.findIndex(movement => 
        movement.type === 'prueba' && 
        movement.item === trial.item && 
        movement.size === trial.size && 
        movement.quantity === trial.quantity
    );

    if (realIndex === -1) {
        console.error('No se pudo encontrar el movimiento original');
        showMessage('Error: No se pudo procesar la devolución', 'error', 'trialsMessageArea');
        return;
    }

    // Devolver el stock
    let stockData = getStockData();
    const itemIndex = stockData.findIndex(item => item.name === trial.item);
    if (itemIndex !== -1) {
        stockData[itemIndex].sizes[trial.size] = (stockData[itemIndex].sizes[trial.size] || 0) + trial.quantity;
        saveStockData(stockData);
    }

    // Eliminar el movimiento de prueba
    client.movements.splice(realIndex, 1);

    // Actualizar los datos del cliente
    let clients = getClientsData();
    const clientIndex = clients.findIndex(c => c.id === client.id);
    if (clientIndex !== -1) {
        clients[clientIndex] = client;
        saveClientsData(clients);
    }

    // Cerrar el modal de pruebas
    closeModal('trialsModal');

    // Actualizar la vista
    renderClientsTable();
    showMessage(`Prueba devuelta: ${trial.item} (${trial.size})`, 'success');
}

// ==========================================================================
// --- INICIALIZADOR PRINCIPAL ---
// ==========================================================================

function initDashboardPage() {
    const stockData = getStockData();
    const clientsData = getClientsData();

    const totalStockUnits = stockData.reduce((acc, item) => {
        const sizes = item.sizes || {};
        return acc + Object.values(sizes).reduce((s, qty) => s + (Number(qty) || 0), 0);
    }, 0);

    const totalDebt = clientsData.reduce((acc, c) => acc + (Number(c.debt) || 0), 0);

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let monthlySalesTotal = 0;
    let monthlySalesCount = 0;
    const recentMovements = [];

    clientsData.forEach((client) => {
        (client.movements || []).forEach((m) => {
            if (m.type === 'compra') {
                const d = new Date(m.date);
                if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
                    monthlySalesTotal += Number(m.price) || 0;
                    monthlySalesCount += 1;
                }
            }
            recentMovements.push({
                ...m,
                clientName: client.name || 'Cliente',
            });
        });
    });

    const elStock = document.getElementById('dashTotalStock');
    const elClients = document.getElementById('dashTotalClients');
    const elDebt = document.getElementById('dashTotalDebt');
    const elSales = document.getElementById('dashMonthlySales');
    const elSalesCount = document.getElementById('dashMonthlySalesCount');

    if (elStock) elStock.textContent = totalStockUnits;
    if (elClients) elClients.textContent = clientsData.length;
    if (elDebt) elDebt.textContent = formatCurrency(totalDebt);
    if (elSales) elSales.textContent = formatCurrency(monthlySalesTotal);
    if (elSalesCount) elSalesCount.textContent = `${monthlySalesCount} ventas este mes`;

    const recentBody = document.getElementById('dashRecentMovements');
    if (recentBody) {
        const top = recentMovements
            .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
            .slice(0, 5);

        if (top.length === 0) {
            recentBody.innerHTML = `
                <tr>
                    <td colspan="4" class="px-4 py-8 text-center text-slate-400 text-sm">
                        Todavía no hay movimientos registrados. ¡Empezá cargando tu stock o clientes!
                    </td>
                </tr>`;
        } else {
            recentBody.innerHTML = top.map((m) => {
                const isPayment = m.type === 'pago';
                const badgeClass = isPayment
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-brand-primary-soft text-brand-primary border-brand-primary/20';
                const monto = isPayment ? (m.amount || 0) : (m.price || 0);
                return `
                    <tr class="hover:bg-slate-50/80 transition">
                        <td class="px-4 py-3 text-sm font-medium text-slate-800">${m.clientName}</td>
                        <td class="px-4 py-3 text-sm">
                            <span class="px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeClass}">
                                ${isPayment ? 'Pago' : (m.item || 'Compra')}
                            </span>
                        </td>
                        <td class="px-4 py-3 text-sm text-slate-500">${m.date ? new Date(m.date).toLocaleDateString('es-AR') : '-'}</td>
                        <td class="px-4 py-3 text-sm font-semibold text-right text-slate-800">${formatCurrency(monto)}</td>
                    </tr>`;
            }).join('');
        }
    }

    const lowStockContainer = document.getElementById('dashLowStockList');
    if (lowStockContainer) {
        const lowItems = stockData
            .map((item) => {
                const sizes = item.sizes || {};
                const total = Object.values(sizes).reduce((s, q) => s + (Number(q) || 0), 0);
                return { name: item.name, total, sizes };
            })
            .filter((i) => i.total <= 2)
            .sort((a, b) => a.total - b.total)
            .slice(0, 6);

        if (lowItems.length === 0) {
            lowStockContainer.innerHTML = `
                <div class="text-center py-6 text-slate-400 text-sm">
                    <i class="fas fa-check-circle text-emerald-500 text-xl mb-2 block"></i>
                    Todo tu stock está bien abastecido.
                </div>`;
        } else {
            lowStockContainer.innerHTML = lowItems.map((i) => `
                <div class="flex items-center justify-between p-3 rounded-xl border ${
                    i.total === 0 ? 'bg-rose-50/70 border-rose-200' : 'bg-amber-50/70 border-amber-200'
                }">
                    <span class="text-sm font-medium text-slate-800 truncate pr-2">${i.name}</span>
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                        i.total === 0 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                    }">
                        ${i.total === 0 ? 'Sin stock' : `${i.total} u.`}
                    </span>
                </div>
            `).join('');
        }
    }
}

function initRegistrarVentaPage() {
    const clientSelect = document.getElementById('directSaleClientSelect');
    const dateInput = document.getElementById('directSaleDate');
    const itemSelect = document.getElementById('directSaleItemSelect');
    const sizeSelect = document.getElementById('directSaleSizeSelect');
    const quantityInput = document.getElementById('directSaleQuantity');
    const unitPriceEl = document.getElementById('directSaleUnitPrice');
    const availableStockEl = document.getElementById('directSaleAvailableStock');
    const totalEl = document.getElementById('directSaleTotal');
    const cartContainer = document.getElementById('directSaleCartContainer');
    const cartList = document.getElementById('directSaleCartList');
    const cartBadge = document.getElementById('directSaleCartBadge');
    const partialContainer = document.getElementById('directPartialContainer');
    const partialAmountInput = document.getElementById('directPartialAmount');

    if (!clientSelect || !itemSelect) return;

    let cart = [];
    let lastSelectedClient = '';
    if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];

    function populateClientsAndStock(selectedClientId = null) {
        const prevClient = selectedClientId !== null ? String(selectedClientId) : (clientSelect.value !== '__add_new_client__' ? clientSelect.value : lastSelectedClient);
        const clients = getClientsData().sort((a, b) => a.name.localeCompare(b.name));
        clientSelect.innerHTML = '<option value="">-- Selecciona una clienta --</option>' +
            clients.map(c => `<option value="${c.id}">${c.name}</option>`).join('') +
            '<option value="__add_new_client__">+ Agregar nueva clienta...</option>';
        if (prevClient && clients.some(c => String(c.id) === prevClient)) {
            clientSelect.value = prevClient;
            lastSelectedClient = prevClient;
        }

        const prevItem = itemSelect.value;
        const stock = getStockData().sort((a, b) => a.name.localeCompare(b.name));
        itemSelect.innerHTML = '<option value="">-- Selecciona una prenda --</option>' +
            stock.map(i => `<option value="${i.name}" data-price="${i.price}">${i.name} - ${formatCurrency(i.price)}</option>`).join('');
        if (prevItem) itemSelect.value = prevItem;
    }

    // Modal rápido de nueva clienta desde el desplegable de Ventas (con dropdown alineado)
    const quickClientNameInput = document.getElementById('quickClientName');
    const quickClientPhoneInput = document.getElementById('quickClientPhone');
    const quickDropdown = document.getElementById('quickContactsDropdown');
    const toggleQuickContactsBtn = document.getElementById('toggleQuickContactsBtn');

    function renderQuickContactsDropdown(filterText = '') {
        if (!quickDropdown) return;
        let contacts = [];
        try {
            contacts = JSON.parse(localStorage.getItem('bella_google_contacts') || '[]');
            if (!Array.isArray(contacts)) contacts = [];
        } catch {
            contacts = [];
        }

        const q = filterText.trim().toLowerCase();
        const matches = contacts.filter(c =>
            !q || (c.name || '').toLowerCase().includes(q) || (c.phone || '').toLowerCase().includes(q)
        );

        if (matches.length === 0) {
            quickDropdown.innerHTML = `<div class="p-3 text-xs text-slate-400 text-center">Sin coincidencias. Escribí el nombre para crearla.</div>`;
            return;
        }

        quickDropdown.innerHTML = matches.map((c, idx) => `
            <button type="button" data-quick-contact-idx="${idx}"
                    class="w-full text-left px-3.5 py-2 hover:bg-brand-primary-soft transition flex items-center justify-between gap-2">
                <span class="text-sm font-medium text-slate-800 truncate">${c.name}</span>
                <span class="text-xs text-slate-400 shrink-0">${c.phone || ''}</span>
            </button>
        `).join('');

        quickDropdown.querySelectorAll('[data-quick-contact-idx]').forEach((btn, idx) => {
            btn.addEventListener('mousedown', (e) => {
                e.preventDefault();
                const picked = matches[idx];
                if (!picked) return;
                if (quickClientNameInput) quickClientNameInput.value = picked.name;
                if (quickClientPhoneInput) quickClientPhoneInput.value = picked.phone || '';
                quickDropdown.classList.add('hidden');
            });
        });
    }

    quickClientNameInput?.addEventListener('focus', () => {
        renderQuickContactsDropdown(quickClientNameInput.value);
        quickDropdown?.classList.remove('hidden');
    });

    quickClientNameInput?.addEventListener('input', () => {
        renderQuickContactsDropdown(quickClientNameInput.value);
        quickDropdown?.classList.remove('hidden');
    });

    toggleQuickContactsBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        if (!quickDropdown) return;
        if (quickDropdown.classList.contains('hidden')) {
            renderQuickContactsDropdown(quickClientNameInput?.value || '');
            quickDropdown.classList.remove('hidden');
            quickClientNameInput?.focus();
        } else {
            quickDropdown.classList.add('hidden');
        }
    });

    document.addEventListener('click', (e) => {
        if (!quickDropdown || quickDropdown.classList.contains('hidden')) return;
        if (!e.target.closest('#quickContactsDropdown') && !e.target.closest('#quickClientName') && !e.target.closest('#toggleQuickContactsBtn')) {
            quickDropdown.classList.add('hidden');
        }
    });

    const closeQuickClient = () => {
        quickDropdown?.classList.add('hidden');
        closeModal('quickAddClientModal');
        if (clientSelect.value === '__add_new_client__') {
            clientSelect.value = lastSelectedClient || '';
        }
        document.getElementById('quickAddClientForm')?.reset();
    };

    clientSelect.addEventListener('change', () => {
        if (clientSelect.value === '__add_new_client__') {
            openModal('quickAddClientModal');
            setTimeout(() => quickClientNameInput?.focus(), 50);
        } else {
            lastSelectedClient = clientSelect.value;
        }
    });

    document.getElementById('closeQuickClientModal')?.addEventListener('click', closeQuickClient);
    document.getElementById('cancelQuickClientBtn')?.addEventListener('click', closeQuickClient);

    document.getElementById('quickAddClientForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = quickClientNameInput?.value.trim();
        const phone = quickClientPhoneInput?.value.trim() || '';
        if (!name) return;

        const clientsData = getClientsData();
        const existing = clientsData.find(c => c.name.toLowerCase() === name.toLowerCase());
        if (existing) {
            closeModal('quickAddClientModal');
            populateClientsAndStock(existing.id);
            showMessage(`Se seleccionó a "${existing.name}" (ya estaba registrada).`, 'success', 'salePageMessageArea');
            return;
        }

        const newClient = {
            id: getNextClientId(),
            name,
            phone,
            debt: 0,
            movements: [],
        };
        clientsData.push(newClient);
        saveClientsData(clientsData);
        document.getElementById('quickAddClientForm')?.reset();
        closeModal('quickAddClientModal');
        populateClientsAndStock(newClient.id);
        showMessage(`Clienta "${name}" agregada y seleccionada.`, 'success', 'salePageMessageArea');
    });

    function updateDirectTotal() {
        const cartTotal = cart.reduce((acc, i) => acc + i.total, 0);
        const selectedOption = itemSelect.options[itemSelect.selectedIndex];
        const unitPrice = parseFloat(selectedOption?.dataset?.price);
        const qty = parseInt(quantityInput?.value, 10) || 1;
        const currentTotal = (!isNaN(unitPrice) && sizeSelect.value) ? unitPrice * qty : 0;
        if (totalEl) totalEl.textContent = formatCurrency(cartTotal + currentTotal);
    }

    function renderDirectCart() {
        if (!cartContainer || !cartList) return;
        if (cart.length === 0) {
            cartContainer.classList.add('hidden');
            cartList.innerHTML = '';
            updateDirectTotal();
            return;
        }
        cartContainer.classList.remove('hidden');
        const cartTotal = cart.reduce((acc, i) => acc + i.total, 0);
        if (cartBadge) cartBadge.textContent = `Subtotal lista: ${formatCurrency(cartTotal)}`;
        cartList.innerHTML = cart.map((c, idx) => `
            <li class="py-2 flex items-center justify-between gap-2">
                <span class="text-slate-700 font-medium">${c.itemName} <span class="text-xs text-slate-400">(${c.size} x${c.quantity})</span></span>
                <div class="flex items-center gap-3">
                    <span class="font-semibold text-slate-800">${formatCurrency(c.total)}</span>
                    <button type="button" data-remove-direct-idx="${idx}" class="text-rose-500 hover:text-rose-700 text-xs">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </li>
        `).join('');

        cartList.querySelectorAll('[data-remove-direct-idx]').forEach(btn => {
            btn.addEventListener('click', () => {
                cart.splice(parseInt(btn.dataset.removeDirectIdx, 10), 1);
                renderDirectCart();
            });
        });
        updateDirectTotal();
    }

    itemSelect.addEventListener('change', () => {
        const stock = getStockData();
        const selected = stock.find(i => i.name === itemSelect.value);
        sizeSelect.innerHTML = '<option value="">-- Selecciona un talle --</option>';
        sizeSelect.disabled = !selected;
        if (availableStockEl) availableStockEl.textContent = '--';

        if (selected) {
            if (unitPriceEl) unitPriceEl.textContent = formatCurrency(selected.price);
            SIZES.forEach(s => {
                if ((selected.sizes?.[s] || 0) > 0) {
                    const opt = document.createElement('option');
                    opt.value = s;
                    opt.textContent = `${s} (${selected.sizes[s]} disponibles)`;
                    sizeSelect.appendChild(opt);
                }
            });
        } else if (unitPriceEl) {
            unitPriceEl.textContent = '--';
        }
        updateDirectTotal();
    });

    sizeSelect.addEventListener('change', () => {
        const stock = getStockData();
        const selected = stock.find(i => i.name === itemSelect.value);
        const avail = selected?.sizes?.[sizeSelect.value] || 0;
        if (availableStockEl) availableStockEl.textContent = sizeSelect.value ? avail : '--';
        if (quantityInput) quantityInput.max = avail || 1;
        updateDirectTotal();
    });

    quantityInput?.addEventListener('input', updateDirectTotal);

    document.getElementById('directAddToCartBtn')?.addEventListener('click', () => {
        const itemName = itemSelect.value;
        const size = sizeSelect.value;
        const qty = parseInt(quantityInput.value, 10) || 1;
        const unitPrice = parseFloat(itemSelect.options[itemSelect.selectedIndex]?.dataset?.price);
        if (!itemName || !size || isNaN(unitPrice)) {
            showMessage('Seleccioná una prenda y talle para agregar.', 'error', 'salePageMessageArea');
            return;
        }
        const stockItem = getStockData().find(i => i.name === itemName);
        const avail = stockItem?.sizes?.[size] || 0;
        const inCart = cart.filter(c => c.itemName === itemName && c.size === size).reduce((a, b) => a + b.quantity, 0);
        if (avail < inCart + qty) {
            showMessage(`No hay suficiente stock para ${itemName} (${size}).`, 'error', 'salePageMessageArea');
            return;
        }
        cart.push({ itemName, size, quantity: qty, unitPrice, total: unitPrice * qty });
        renderDirectCart();
        itemSelect.value = '';
        sizeSelect.innerHTML = '<option value="">-- Selecciona un talle --</option>';
        sizeSelect.disabled = true;
        quantityInput.value = 1;
        if (unitPriceEl) unitPriceEl.textContent = '--';
        if (availableStockEl) availableStockEl.textContent = '--';
    });

    function submitDirectSale(mode) {
        const clientId = parseInt(clientSelect.value, 10);
        const date = dateInput?.value;
        const items = [...cart];
        if (itemSelect.value && sizeSelect.value) {
            const unitPrice = parseFloat(itemSelect.options[itemSelect.selectedIndex]?.dataset?.price);
            const qty = parseInt(quantityInput.value, 10) || 1;
            if (!isNaN(unitPrice)) {
                items.push({ itemName: itemSelect.value, size: sizeSelect.value, quantity: qty, unitPrice, total: unitPrice * qty });
            }
        }

        if (!clientId || !date || items.length === 0) {
            showMessage('Seleccioná una clienta, fecha y al menos una prenda.', 'error', 'salePageMessageArea');
            return;
        }

        const grandTotal = items.reduce((a, b) => a + b.total, 0);
        let partialAmount = 0;
        if (mode === 'partial') {
            partialAmount = parseFloat(partialAmountInput?.value);
            if (isNaN(partialAmount) || partialAmount <= 0 || partialAmount >= grandTotal) {
                showMessage(`Ingresá un monto parcial mayor a $0 y menor a ${formatCurrency(grandTotal)}.`, 'error', 'salePageMessageArea');
                return;
            }
        }

        const stockData = getStockData();
        const clientsData = getClientsData();
        const clientIdx = clientsData.findIndex(c => c.id === clientId);
        if (clientIdx === -1) {
            showMessage('No se encontró la clienta seleccionada.', 'error', 'salePageMessageArea');
            return;
        }

        const needed = {};
        items.forEach(e => {
            const k = `${e.itemName}__${e.size}`;
            needed[k] = (needed[k] || 0) + e.quantity;
        });
        for (const [k, q] of Object.entries(needed)) {
            const [name, sz] = k.split('__');
            const st = stockData.find(i => i.name === name);
            if ((st?.sizes?.[sz] || 0) < q) {
                showMessage(`Stock insuficiente para ${name} (${sz}).`, 'error', 'salePageMessageArea');
                return;
            }
        }
        items.forEach(e => {
            const st = stockData.find(i => i.name === e.itemName);
            st.sizes[e.size] -= e.quantity;
        });
        saveStockData(stockData);

        if (!clientsData[clientIdx].movements) clientsData[clientIdx].movements = [];
        if (mode === 'trial') {
            items.forEach(e => {
                clientsData[clientIdx].movements.push({
                    type: 'prueba',
                    date,
                    item: e.itemName,
                    size: e.size,
                    quantity: e.quantity,
                    price: e.unitPrice,
                });
            });
            saveClientsData(clientsData);
        } else {
            let remaining = mode === 'total' ? grandTotal : mode === 'partial' ? partialAmount : 0;
            items.forEach(e => {
                const paid = Math.min(e.total, remaining);
                remaining = Math.max(0, remaining - paid);
                const pType = paid >= e.total ? 'total' : paid > 0 ? 'partial' : 'none';
                clientsData[clientIdx].movements.push({
                    type: 'compra',
                    date,
                    item: e.itemName,
                    size: e.size,
                    quantity: e.quantity,
                    price: e.total,
                    payment: pType,
                    amount: paid,
                });
            });
            const debtToAdd = mode === 'total' ? 0 : mode === 'partial' ? (grandTotal - partialAmount) : grandTotal;
            clientsData[clientIdx].debt = (clientsData[clientIdx].debt || 0) + debtToAdd;
            saveClientsData(clientsData);
        }

        cart = [];
        renderDirectCart();
        itemSelect.value = '';
        sizeSelect.innerHTML = '<option value="">-- Selecciona un talle --</option>';
        sizeSelect.disabled = true;
        quantityInput.value = 1;
        if (unitPriceEl) unitPriceEl.textContent = '--';
        if (availableStockEl) availableStockEl.textContent = '--';
        if (partialAmountInput) partialAmountInput.value = '';
        partialContainer?.classList.add('hidden');
        populateClientsAndStock();
        updateDirectTotal();

        if (mode === 'trial') {
            showMessage(`¡Prueba registrada para ${clientsData[clientIdx].name}! Podés gestionarla luego desde Clientes.`, 'success', 'salePageMessageArea');
        } else {
            const msgArea = document.getElementById('salePageMessageArea');
            if (msgArea) {
                const clientSnapshot = JSON.parse(JSON.stringify(clientsData[clientIdx]));
                msgArea.innerHTML = `
                    <div class="message message-success flex flex-wrap items-center justify-between gap-3">
                        <span>¡Venta registrada para ${clientSnapshot.name} por ${formatCurrency(grandTotal)}!</span>
                        <div class="flex gap-2">
                            <button type="button" id="saleQuickPdfBtn" class="px-3 py-1.5 rounded-lg bg-brand-primary text-white text-xs font-semibold hover:bg-brand-primary-dark transition flex items-center gap-1.5">
                                <i class="fas fa-file-pdf"></i><span>Descargar Boleta PDF</span>
                            </button>
                            <button type="button" id="saleQuickWaBtn" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition flex items-center gap-1.5">
                                <i class="fab fa-whatsapp"></i><span>WhatsApp</span>
                            </button>
                        </div>
                    </div>
                `;
                document.getElementById('saleQuickPdfBtn')?.addEventListener('click', () => generateClientPdf(clientSnapshot));
                document.getElementById('saleQuickWaBtn')?.addEventListener('click', () => openClientWhatsApp(clientSnapshot));
            }
        }
    }

    document.getElementById('directFullPayBtn')?.addEventListener('click', () => submitDirectSale('total'));
    document.getElementById('directPartialPayBtn')?.addEventListener('click', () => {
        if (partialContainer?.classList.contains('hidden')) {
            partialContainer.classList.remove('hidden');
            partialAmountInput?.focus();
        } else {
            submitDirectSale('partial');
        }
    });
    document.getElementById('directConfirmPartialBtn')?.addEventListener('click', () => submitDirectSale('partial'));
    document.getElementById('directNoPayBtn')?.addEventListener('click', () => submitDirectSale('none'));
    document.getElementById('directTrialBtn')?.addEventListener('click', () => submitDirectSale('trial'));

    window.refreshDirectSaleSelects = populateClientsAndStock;
    populateClientsAndStock();
}

function runPageInitById(pageId) {
    switch (pageId) {
        case 'page-stock':
            initStockPage();
            break;
        case 'page-clientes':
            initClientsPage();
            break;
        case 'page-registrar-venta':
            initRegistrarVentaPage();
            break;
        case 'page-estadisticas':
        case 'page-ventas':
            initVentasPage();
            break;
        case 'page-index':
            initDashboardPage();
            break;
        default:
            break;
    }
}

window.__BELLA_INIT_PAGE__ = runPageInitById;

document.addEventListener('DOMContentLoaded', () => {
    runPageInitById(document.body.id);

    // Abrir el selector de calendario nativo al hacer clic en cualquier campo de fecha
    document.addEventListener('click', (e) => {
        const dateInput = e.target.closest('input[type="date"]');
        if (dateInput && typeof dateInput.showPicker === 'function') {
            try {
                dateInput.showPicker();
            } catch {}
        }
    });

    // Re-renderizar automáticamente cuando llegan cambios sincronizados desde Firebase
    window.addEventListener('bellaDataSynced', () => {
        const pageId = document.body.id;
        if (pageId === 'page-index') initDashboardPage();
        if (pageId === 'page-stock' && typeof window.refreshStockTable === 'function') {
            try { window.refreshStockTable(); } catch {}
        }
        if (pageId === 'page-clientes' && typeof window.refreshClientsTable === 'function') {
            try { window.refreshClientsTable(); } catch {}
        }
        if (pageId === 'page-registrar-venta' && typeof window.refreshDirectSaleSelects === 'function') {
            try { window.refreshDirectSaleSelects(); } catch {}
        }
        if (pageId === 'page-estadisticas' || pageId === 'page-ventas') {
            document.getElementById('applyFilters')?.click();
        }
    });
});

function initVentasPage() {
    console.log('Inicializando página de ventas...');

    // Obtener elementos del DOM
    const startDateInput = document.getElementById('startDate');
    const endDateInput = document.getElementById('endDate');
    const applyFiltersBtn = document.getElementById('applyFilters');

    // Establecer fechas por defecto (último mes)
    const today = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    
    startDateInput.value = lastMonth.toISOString().split('T')[0];
    endDateInput.value = today.toISOString().split('T')[0];

    // Inicializar gráficos vacíos
    let timelineChart = null;
    let topItemsChart = null;
    let currentVentas = [];

    const expenseDateInput = document.getElementById('expenseDate');
    if (expenseDateInput) {
        expenseDateInput.value = today.toISOString().split('T')[0];
    }

    function obtenerPagosEnPeriodo(startDate, endDate) {
        const clients = getClientsData();
        let totalPagos = 0;
        clients.forEach(client => {
            (client.movements || []).forEach(m => {
                const moveDate = new Date(m.date);
                if (moveDate >= startDate && moveDate <= endDate) {
                    if (m.type === 'compra') {
                        totalPagos += Number(m.amount) || 0;
                    } else if (m.type === 'pago') {
                        totalPagos += Number(m.amount) || 0;
                    }
                }
            });
        });
        return totalPagos;
    }

    function obtenerGastosEnPeriodo(startDate, endDate) {
        return getExpensesData()
            .filter(g => {
                const d = new Date(g.date);
                return d >= startDate && d <= endDate;
            })
            .sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    function renderExpensesList(gastos) {
        const container = document.getElementById('expensesListContainer');
        if (!container) return;
        if (gastos.length === 0) {
            container.innerHTML = '<p class="text-slate-400 py-2">No hay gastos registrados en este período.</p>';
            return;
        }
        container.innerHTML = gastos.map(g => `
            <div class="py-2.5 flex items-center justify-between gap-3">
                <div>
                    <span class="font-medium text-slate-800">${g.description}</span>
                    <span class="text-xs text-slate-400 ml-2">${new Date(g.date).toLocaleDateString('es-AR')}</span>
                </div>
                <div class="flex items-center gap-3">
                    <span class="font-semibold text-amber-700">${formatCurrency(g.amount)}</span>
                    <button type="button" data-delete-expense-id="${g.id}" class="text-rose-500 hover:text-rose-700 text-xs">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');

        container.querySelectorAll('[data-delete-expense-id]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.deleteExpenseId;
                const updated = getExpensesData().filter(e => String(e.id) !== String(id));
                saveExpensesData(updated);
                actualizarDatos();
            });
        });
    }

    function renderCharts(ventas) {
        if (typeof window.Chart === 'undefined') return;
        const brand = window.__BELLA_BRAND_SETTINGS__ || { primaryColor: '#D9006C', secondaryColor: '#8A2BE2' };

        const timelineCanvas = document.getElementById('salesTimelineChart');
        if (timelineCanvas) {
            const byDate = {};
            ventas.forEach(v => {
                const label = new Date(v.date).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
                byDate[label] = (byDate[label] || 0) + (Number(v.price) || 0);
            });
            const labels = Object.keys(byDate).reverse();
            const values = labels.map(l => byDate[l]);

            if (timelineChart) timelineChart.destroy();
            timelineChart = new window.Chart(timelineCanvas, {
                type: 'line',
                data: {
                    labels,
                    datasets: [{
                        label: 'Ventas ($)',
                        data: values,
                        borderColor: brand.primaryColor,
                        backgroundColor: brand.primaryColor + '22',
                        fill: true,
                        tension: 0.35,
                    }],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                },
            });
        }

        const topCanvas = document.getElementById('topItemsChart');
        if (topCanvas) {
            const byItem = {};
            ventas.forEach(v => {
                byItem[v.item] = (byItem[v.item] || 0) + (Number(v.quantity) || 1);
            });
            const sorted = Object.entries(byItem).sort((a, b) => b[1] - a[1]).slice(0, 5);
            if (topItemsChart) topItemsChart.destroy();
            topItemsChart = new window.Chart(topCanvas, {
                type: 'bar',
                data: {
                    labels: sorted.map(s => s[0]),
                    datasets: [{
                        label: 'Unidades vendidas',
                        data: sorted.map(s => s[1]),
                        backgroundColor: brand.secondaryColor,
                        borderRadius: 8,
                    }],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
                },
            });
        }
    }

    function actualizarEstadisticas(ventas, totalCobrado, gastos) {
        const stockData = getStockData();
        const clientsData = getClientsData();

        let dineroInvertido = 0;
        let dineroProyectado = 0;
        const costByName = {};

        stockData.forEach(item => {
            costByName[item.name] = Number(item.costPrice) || 0;
            const cantidadTotal = Object.values(item.sizes || {}).reduce((sum, cantidad) => sum + (Number(cantidad) || 0), 0);
            dineroInvertido += cantidadTotal * (Number(item.costPrice) || 0);
            dineroProyectado += cantidadTotal * (Number(item.price) || 0);
        });

        const totalVentas = ventas.reduce((sum, venta) => sum + (Number(venta.price) || 0), 0);
        const costoDeLoVendido = ventas.reduce((sum, v) => sum + ((costByName[v.item] || 0) * (Number(v.quantity) || 1)), 0);
        const totalGastos = gastos.reduce((sum, g) => sum + (Number(g.amount) || 0), 0);
        const gananciaNeta = (totalVentas - costoDeLoVendido) - totalGastos;
        const totalDeudas = clientsData.reduce((sum, client) => sum + (client.debt || 0), 0);

        document.getElementById('dineroInvertido').textContent = formatCurrency(dineroInvertido);
        document.getElementById('dineroProyectado').textContent = formatCurrency(dineroProyectado);
        document.getElementById('gananciaProyectada').textContent = formatCurrency(gananciaNeta);
        document.getElementById('totalDeudas').textContent = formatCurrency(totalDeudas);
        document.getElementById('totalVentas').textContent = formatCurrency(totalVentas);
        document.getElementById('cantidadVentas').textContent = ventas.length;
        const cobradoEl = document.getElementById('totalCobrado');
        if (cobradoEl) cobradoEl.textContent = formatCurrency(totalCobrado);
        const gastosEl = document.getElementById('totalGastos');
        if (gastosEl) gastosEl.textContent = formatCurrency(totalGastos);
    }

    function actualizarTablaVentas(ventas) {
        const tbody = document.getElementById('ventasTableBody');
        tbody.innerHTML = '';

        if (ventas.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="px-6 py-4 text-center text-sm text-gray-500">
                        No hay ventas en el período seleccionado
                    </td>
                </tr>
            `;
            return;
        }

        ventas.forEach(venta => {
            const row = document.createElement('tr');
            row.className = 'hover:bg-gray-50';
            
            const estadoPago = venta.payment === 'total' ? 'Pago total' :
                             venta.payment === 'partial' ? 'Pago parcial' :
                             'Sin pagar';
            
            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${new Date(venta.date).toLocaleDateString('es-AR')}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${venta.clientName}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${venta.item}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${venta.size}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${venta.quantity}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${formatCurrency(venta.price)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm ${
                    venta.payment === 'total' ? 'text-green-600' :
                    venta.payment === 'partial' ? 'text-yellow-600' :
                    'text-red-600'
                }">${estadoPago}</td>
            `;
            tbody.appendChild(row);
        });
    }

    function obtenerVentasEnPeriodo(startDate, endDate) {
        const clients = getClientsData();
        const ventas = [];

        clients.forEach(client => {
            if (client.movements) {
                client.movements.forEach(movement => {
                    if (movement.type === 'compra') {
                        const moveDate = new Date(movement.date);
                        if (moveDate >= startDate && moveDate <= endDate) {
                            ventas.push({
                                ...movement,
                                clientName: client.name
                            });
                        }
                    }
                });
            }
        });

        return ventas.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    function actualizarDatos() {
        const startDate = new Date(startDateInput.value);
        const endDate = new Date(endDateInput.value);
        endDate.setHours(23, 59, 59, 999); // Incluir todo el día final

        if (startDate > endDate) {
            showMessage('La fecha de inicio debe ser anterior a la fecha final', 'error');
            return;
        }

        const ventas = obtenerVentasEnPeriodo(startDate, endDate);
        const totalCobrado = obtenerPagosEnPeriodo(startDate, endDate);
        const gastos = obtenerGastosEnPeriodo(startDate, endDate);
        currentVentas = ventas;
        actualizarEstadisticas(ventas, totalCobrado, gastos);
        actualizarTablaVentas(ventas);
        renderExpensesList(gastos);
        renderCharts(ventas);
    }

    document.getElementById('addExpenseForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const date = document.getElementById('expenseDate').value;
        const description = document.getElementById('expenseDescription').value.trim();
        const amount = parseFloat(document.getElementById('expenseAmount').value);
        if (!date || !description || isNaN(amount) || amount <= 0) return;

        const expenses = getExpensesData();
        expenses.push({ id: getNextClientId(), date, description, amount });
        saveExpensesData(expenses);
        document.getElementById('expenseDescription').value = '';
        document.getElementById('expenseAmount').value = '';
        actualizarDatos();
    });

    document.getElementById('exportSalesCsvBtn')?.addEventListener('click', () => {
        const rows = [
            ['Fecha', 'Cliente', 'Prenda', 'Talle', 'Cantidad', 'Precio', 'Estado Pago', 'Monto Pagado'],
            ...currentVentas.map(v => [
                new Date(v.date).toLocaleDateString('es-AR'),
                v.clientName,
                v.item,
                v.size,
                v.quantity,
                v.price,
                v.payment === 'total' ? 'Pago total' : v.payment === 'partial' ? 'Pago parcial' : 'Sin pagar',
                v.amount || 0
            ])
        ];
        downloadCsv(`ventas_${new Date().toISOString().split('T')[0]}.csv`, rows);
    });

    // Event listeners
    applyFiltersBtn.addEventListener('click', actualizarDatos);

    // Cargar datos iniciales
    actualizarDatos();
}

