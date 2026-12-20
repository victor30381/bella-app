// src/firebase/db.js - Operaciones en Firebase Realtime Database aisladas por usuario (uid)
import { app } from './config.js';
import { getDatabase, ref, set, get, onValue } from 'firebase/database';
import { getCurrentUid } from './auth.js';

export const db = getDatabase(app);

function requireUid(uid) {
  const resolved = uid || getCurrentUid();
  if (!resolved) {
    throw new Error('Usuario no autenticado. No se puede acceder a la base de datos.');
  }
  return resolved;
}

function userRef(uid, path) {
  const safeUid = requireUid(uid);
  return ref(db, `users/${safeUid}/${path}`);
}

export async function saveStockToFirebase(stockData, uid) {
  await set(userRef(uid, 'stock'), Array.isArray(stockData) ? stockData : []);
  return true;
}

export async function getStockFromFirebase(uid) {
  try {
    const snapshot = await get(userRef(uid, 'stock'));
    if (!snapshot.exists()) return [];
    const data = snapshot.val();
    return Array.isArray(data) ? data : Object.values(data || {});
  } catch (error) {
    console.error('Error al obtener stock:', error);
    return [];
  }
}

export async function saveClientsToFirebase(clientsData, uid) {
  await set(userRef(uid, 'clients'), Array.isArray(clientsData) ? clientsData : []);
  return true;
}

export async function getClientsFromFirebase(uid) {
  try {
    const snapshot = await get(userRef(uid, 'clients'));
    if (!snapshot.exists()) return [];
    const data = snapshot.val();
    return Array.isArray(data) ? data : Object.values(data || {});
  } catch (error) {
    console.error('Error al obtener clientes:', error);
    return [];
  }
}

export async function saveSalesToFirebase(salesData, uid) {
  await set(userRef(uid, 'sales'), Array.isArray(salesData) ? salesData : []);
  return true;
}

export async function saveExpensesToFirebase(expensesData, uid) {
  await set(userRef(uid, 'expenses'), Array.isArray(expensesData) ? expensesData : []);
  return true;
}

export async function getExpensesFromFirebase(uid) {
  try {
    const snapshot = await get(userRef(uid, 'expenses'));
    if (!snapshot.exists()) return [];
    const data = snapshot.val();
    return Array.isArray(data) ? data : Object.values(data || {});
  } catch (error) {
    console.error('Error al obtener gastos:', error);
    return [];
  }
}

export async function saveCategoriesToFirebase(categories, uid) {
  await set(userRef(uid, 'categories'), Array.isArray(categories) ? categories : []);
  return true;
}

export async function getCategoriesFromFirebase(uid) {
  try {
    const snapshot = await get(userRef(uid, 'categories'));
    if (!snapshot.exists()) return [];
    const data = snapshot.val();
    return Array.isArray(data) ? data : Object.values(data || {});
  } catch (error) {
    console.error('Error al obtener categorías:', error);
    return [];
  }
}

export async function saveGoogleContactsToFirebase(contacts, uid) {
  await set(userRef(uid, 'googleContacts'), Array.isArray(contacts) ? contacts : []);
  return true;
}

export async function getGoogleContactsFromFirebase(uid) {
  try {
    const snapshot = await get(userRef(uid, 'googleContacts'));
    if (!snapshot.exists()) return [];
    const data = snapshot.val();
    return Array.isArray(data) ? data : Object.values(data || {});
  } catch (error) {
    console.error('Error al obtener contactos de Google:', error);
    return [];
  }
}

export async function getSalesFromFirebase(uid) {
  try {
    const snapshot = await get(userRef(uid, 'sales'));
    if (!snapshot.exists()) return [];
    const data = snapshot.val();
    return Array.isArray(data) ? data : Object.values(data || {});
  } catch (error) {
    console.error('Error al obtener ventas:', error);
    return [];
  }
}

export async function saveBrandSettingsToFirebase(settings, uid) {
  await set(userRef(uid, 'settings'), settings);
  return true;
}

export async function getBrandSettingsFromFirebase(uid) {
  try {
    const snapshot = await get(userRef(uid, 'settings'));
    return snapshot.exists() ? snapshot.val() : null;
  } catch (error) {
    console.error('Error al obtener configuración de marca:', error);
    return null;
  }
}

export function subscribeUserNode(uid, node, callback) {
  return onValue(userRef(uid, node), (snapshot) => {
    callback(snapshot.exists() ? snapshot.val() : null);
  });
}

/**
 * Migra datos desde localStorage (o desde la antigua estructura raíz si existe)
 * hacia users/{uid}/...
 */
export async function migrateLegacyDataToUser(uid) {
  const safeUid = requireUid(uid);
  const stockData = JSON.parse(localStorage.getItem('bella_stock') || '[]');
  const clientsData = JSON.parse(localStorage.getItem('bella_clients') || '[]');
  const salesData = JSON.parse(localStorage.getItem('bella_sales') || '[]');

  await saveStockToFirebase(stockData, safeUid);
  await saveClientsToFirebase(clientsData, safeUid);
  await saveSalesToFirebase(salesData, safeUid);
  return true;
}
