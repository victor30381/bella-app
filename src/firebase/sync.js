// src/firebase/sync.js - Sincronización en tiempo real por usuario entre Firebase y localStorage
import { authReady, getCurrentUid } from './auth.js';
import * as firebaseDB from './db.js';
import { applyBrandSettings, saveLocalBrandSettings } from '../theme.js';

const STOCK_STORAGE_KEY = 'bella_stock';
const CLIENTS_STORAGE_KEY = 'bella_clients';
const SALES_STORAGE_KEY = 'bella_sales';
const EXPENSES_STORAGE_KEY = 'bella_expenses';
const CATEGORIES_STORAGE_KEY = 'bella_categories';
const GOOGLE_CONTACTS_STORAGE_KEY = 'bella_google_contacts';

let unsubscribers = [];

function normalizeArray(data) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') return Object.values(data);
  return [];
}

function notifyDataSynced(source) {
  window.dispatchEvent(new CustomEvent('bellaDataSynced', { detail: { source } }));
}

export async function syncFromFirebase(uid) {
  const safeUid = uid || getCurrentUid();
  if (!safeUid) return false;

  try {
    const [stock, clients, sales, expenses, categories, googleContacts, settings] = await Promise.all([
      firebaseDB.getStockFromFirebase(safeUid),
      firebaseDB.getClientsFromFirebase(safeUid),
      firebaseDB.getSalesFromFirebase(safeUid),
      firebaseDB.getExpensesFromFirebase(safeUid),
      firebaseDB.getCategoriesFromFirebase(safeUid),
      firebaseDB.getGoogleContactsFromFirebase(safeUid),
      firebaseDB.getBrandSettingsFromFirebase(safeUid),
    ]);

    localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(stock));
    localStorage.setItem(CLIENTS_STORAGE_KEY, JSON.stringify(clients));
    localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(sales));
    localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(expenses));
    localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
    if (googleContacts.length > 0) {
      localStorage.setItem(GOOGLE_CONTACTS_STORAGE_KEY, JSON.stringify(googleContacts));
    }

    if (settings) {
      saveLocalBrandSettings(settings, safeUid);
    }

    notifyDataSynced('initial');
    return true;
  } catch (error) {
    console.error('Error al sincronizar desde Firebase:', error);
    return false;
  }
}

function setupListeners(uid) {
  unsubscribers.forEach((unsub) => {
    try { unsub(); } catch {}
  });
  unsubscribers = [];

  if (!uid) return;

  unsubscribers.push(
    firebaseDB.subscribeUserNode(uid, 'stock', (val) => {
      localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(normalizeArray(val)));
      notifyDataSynced('stock');
    }),
    firebaseDB.subscribeUserNode(uid, 'clients', (val) => {
      localStorage.setItem(CLIENTS_STORAGE_KEY, JSON.stringify(normalizeArray(val)));
      notifyDataSynced('clients');
    }),
    firebaseDB.subscribeUserNode(uid, 'sales', (val) => {
      localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(normalizeArray(val)));
      notifyDataSynced('sales');
    }),
    firebaseDB.subscribeUserNode(uid, 'expenses', (val) => {
      localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(normalizeArray(val)));
      notifyDataSynced('expenses');
    }),
    firebaseDB.subscribeUserNode(uid, 'categories', (val) => {
      localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(normalizeArray(val)));
      notifyDataSynced('categories');
    }),
    firebaseDB.subscribeUserNode(uid, 'googleContacts', (val) => {
      localStorage.setItem(GOOGLE_CONTACTS_STORAGE_KEY, JSON.stringify(normalizeArray(val)));
      notifyDataSynced('googleContacts');
    }),
    firebaseDB.subscribeUserNode(uid, 'settings', (val) => {
      if (val) {
        saveLocalBrandSettings(val, uid);
        notifyDataSynced('settings');
      }
    })
  );
}

function setSyncStatus(state, message) {
  const el = document.getElementById('cloud-sync-status');
  if (!el) return;
  if (state === 'saving') {
    el.className = 'mb-3 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-[11px] font-medium flex items-center gap-1.5';
    el.innerHTML = `<i class="fas fa-spinner fa-spin"></i><span>${message || 'Guardando en la nube...'}</span>`;
  } else if (state === 'error') {
    el.className = 'mb-3 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-medium flex items-center gap-1.5';
    el.innerHTML = `<i class="fas fa-triangle-exclamation"></i><span>${message || 'Error al sincronizar'}</span>`;
  } else {
    el.className = 'mb-3 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-medium flex items-center gap-1.5';
    el.innerHTML = `<i class="fas fa-cloud"></i><span>${message || 'Sincronizado en la nube'}</span>`;
  }
}

function trackCloudWrite(promise, label) {
  setSyncStatus('saving', `Guardando ${label}...`);
  promise
    .then(() => setSyncStatus('ok', 'Sincronizado en la nube'))
    .catch((err) => {
      console.error(`Error guardando ${label}:`, err);
      setSyncStatus('error', `Error al guardar ${label}`);
    });
}

// Exponer puente global para que app.js guarde en localStorage y Firebase de forma atómica
window.__BELLA_SYNC__ = {
  saveStock(data) {
    const uid = getCurrentUid();
    if (!uid) return;
    trackCloudWrite(firebaseDB.saveStockToFirebase(data, uid), 'stock');
  },
  saveClients(data) {
    const uid = getCurrentUid();
    if (!uid) return;
    trackCloudWrite(firebaseDB.saveClientsToFirebase(data, uid), 'clientes');
  },
  saveSales(data) {
    const uid = getCurrentUid();
    if (!uid) return;
    trackCloudWrite(firebaseDB.saveSalesToFirebase(data, uid), 'ventas');
  },
  saveExpenses(data) {
    const uid = getCurrentUid();
    if (!uid) return;
    trackCloudWrite(firebaseDB.saveExpensesToFirebase(data, uid), 'gastos');
  },
  saveCategories(data) {
    const uid = getCurrentUid();
    if (!uid) return;
    trackCloudWrite(firebaseDB.saveCategoriesToFirebase(data, uid), 'categorías');
  },
};

export async function initSync() {
  const user = await authReady;
  if (!user) return;
  applyBrandSettings();
  await syncFromFirebase(user.uid);
  setupListeners(user.uid);
}

initSync();
