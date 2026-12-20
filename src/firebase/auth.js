// src/firebase/auth.js - Autenticación con Google multiplataforma (Web, Desktop, APK)
import { app } from './config.js';
import {
  getAuth,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithCredential,
  signOut,
  GoogleAuthProvider,
  onAuthStateChanged,
} from 'firebase/auth';

export const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

const USER_CACHE_KEY = 'bella_user';
const DATA_CACHE_KEYS = ['bella_stock', 'bella_clients', 'bella_sales', 'bella_expenses', 'bella_categories', 'bella_google_contacts', 'bella_nextClientId'];

let currentUser = null;
let authReadyResolve;
export const authReady = new Promise((resolve) => {
  authReadyResolve = resolve;
});
let authResolved = false;

export function isLoginPage() {
  return window.location.pathname.toLowerCase().endsWith('login.html');
}

export function clearUserDataCache() {
  DATA_CACHE_KEYS.forEach((key) => localStorage.removeItem(key));
}

function cacheBasicUser(user) {
  if (!user) {
    localStorage.removeItem(USER_CACHE_KEY);
    return;
  }
  localStorage.setItem(
    USER_CACHE_KEY,
    JSON.stringify({
      uid: user.uid,
      displayName: user.displayName,
      email: user.email,
      photoURL: user.photoURL,
    })
  );
}

export async function signInWithGoogle() {
  const loginProvider = new GoogleAuthProvider();
  loginProvider.addScope('https://www.googleapis.com/auth/contacts.readonly');
  loginProvider.setCustomParameters({ prompt: 'select_account' });

  // Soporte nativo para Capacitor (Android APK) si el plugin está instalado
  if (window.Capacitor?.isNativePlatform?.()) {
    const capAuth = window.Capacitor?.Plugins?.FirebaseAuthentication;
    if (capAuth?.signInWithGoogle) {
      const result = await capAuth.signInWithGoogle();
      const idToken = result?.credential?.idToken;
      if (idToken) {
        const credential = GoogleAuthProvider.credential(idToken);
        const userCred = await signInWithCredential(auth, credential);
        return userCred.user;
      }
    }
    await signInWithRedirect(auth, loginProvider);
    return null;
  }

  // Web y Escritorio (Electron)
  const result = await signInWithPopup(auth, loginProvider);
  currentUser = result.user;
  cacheBasicUser(currentUser);

  // Sincronizar contactos de Google antes de redirigir (sin bloquear el login si falla)
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (credential?.accessToken) {
    try {
      await syncGoogleContactsWithToken(credential.accessToken, currentUser.uid);
      localStorage.removeItem('bella_google_contacts_error');
    } catch (err) {
      console.warn('No se pudieron sincronizar los contactos de Google al iniciar sesión:', err);
      localStorage.setItem('bella_google_contacts_error', err.message || 'Error al leer contactos de Google');
    }
  }

  return currentUser;
}

export async function signOutUser() {
  await signOut(auth);
  if (window.Capacitor?.isNativePlatform?.()) {
    const capAuth = window.Capacitor?.Plugins?.FirebaseAuthentication;
    if (capAuth?.signOut) {
      await capAuth.signOut().catch(() => {});
    }
  }
  currentUser = null;
  cacheBasicUser(null);
  clearUserDataCache();
  window.dispatchEvent(new CustomEvent('authStateChanged', { detail: { user: null } }));
  return true;
}

export function getCurrentUser() {
  if (auth.currentUser) return auth.currentUser;
  if (currentUser) return currentUser;
  try {
    return JSON.parse(localStorage.getItem(USER_CACHE_KEY) || 'null');
  } catch {
    return null;
  }
}

export function getCurrentUid() {
  return getCurrentUser()?.uid || null;
}

export async function syncGoogleContactsWithToken(accessToken, uid) {
  let allConnections = [];
  let nextPageToken = '';

  do {
    const pageParam = nextPageToken ? `&pageToken=${encodeURIComponent(nextPageToken)}` : '';
    const url = `https://people.googleapis.com/v1/people/me/connections?personFields=names,phoneNumbers&pageSize=1000&sortOrder=FIRST_NAME_ASCENDING${pageParam}`;
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Google People API (${response.status}): ${errText}`);
    }

    const data = await response.json();
    if (Array.isArray(data.connections)) {
      allConnections = allConnections.concat(data.connections);
    }
    nextPageToken = data.nextPageToken || '';
  } while (nextPageToken);

  const contacts = allConnections
    .map((person) => ({
      name: person.names?.[0]?.displayName?.trim() || '',
      phone: person.phoneNumbers?.[0]?.value?.trim() || '',
    }))
    .filter((c) => c.name.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name));

  localStorage.setItem('bella_google_contacts', JSON.stringify(contacts));
  if (uid) {
    const { saveGoogleContactsToFirebase } = await import('./db.js');
    await saveGoogleContactsToFirebase(contacts, uid);
  }
  return contacts;
}

// Procesar posible retorno de redirect (móvil/Capacitor)
getRedirectResult(auth).catch((error) => {
  console.error('Error al procesar redirect de Google:', error);
});

onAuthStateChanged(auth, (user) => {
  const prevCached = (() => {
    try {
      return JSON.parse(localStorage.getItem(USER_CACHE_KEY) || 'null');
    } catch {
      return null;
    }
  })();

  if (user) {
    if (prevCached?.uid && prevCached.uid !== user.uid) {
      // Cambió el usuario: limpiar caché local del usuario anterior
      clearUserDataCache();
    }
    currentUser = user;
    cacheBasicUser(user);
  } else {
    currentUser = null;
    cacheBasicUser(null);
  }

  if (!authResolved) {
    authResolved = true;
    authReadyResolve(user);
  }

  window.dispatchEvent(new CustomEvent('authStateChanged', { detail: { user } }));
});
