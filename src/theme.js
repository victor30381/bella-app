// src/theme.js - Gestión de personalización estética (Marca, Logo y Paleta de Colores)

export const DEFAULT_BRAND_SETTINGS = {
  businessName: 'Talles',
  businessSubtitle: 'Stock & Clientes',
  paymentAlias: '',
  businessPhone: '',
  businessInstagram: '',
  primaryColor: '#F26444',
  secondaryColor: '#1E2B3E',
  logoDataUrl: '', // Vacío = usa assets/logo.png por defecto
  presetId: 'talles-original',
};

export const COLOR_PRESETS = [
  {
    id: 'talles-original',
    name: 'Talles (Coral & Marino)',
    primaryColor: '#F26444',
    secondaryColor: '#1E2B3E',
  },
  {
    id: 'bella-classic',
    name: 'Fucsia & Violeta',
    primaryColor: '#D9006C',
    secondaryColor: '#8A2BE2',
  },
  {
    id: 'rose-gold',
    name: 'Rosa & Dorado',
    primaryColor: '#E11D48',
    secondaryColor: '#D97706',
  },
  {
    id: 'minimal-noir',
    name: 'Negro Minimal & Champagne',
    primaryColor: '#18181B',
    secondaryColor: '#A16207',
  },
  {
    id: 'ocean-coral',
    name: 'Azul Marino & Coral',
    primaryColor: '#0F172A',
    secondaryColor: '#F43F5E',
  },
  {
    id: 'emerald-cream',
    name: 'Esmeralda & Terracota',
    primaryColor: '#047857',
    secondaryColor: '#C2410C',
  },
  {
    id: 'lavender-plum',
    name: 'Lavanda & Ciruela',
    primaryColor: '#7C3AED',
    secondaryColor: '#DB2777',
  },
];

function getSettingsStorageKey(uid) {
  return uid ? `bella_brand_settings_${uid}` : 'bella_brand_settings_default';
}

export function hexToRgb(hex) {
  const clean = (hex || '#D9006C').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function darkenHex(hex, amount = 0.16) {
  const { r, g, b } = hexToRgb(hex);
  const factor = Math.max(0, 1 - amount);
  const dr = Math.round(r * factor);
  const dg = Math.round(g * factor);
  const db = Math.round(b * factor);
  return `#${[dr, dg, db].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function lightenHex(hex, amount = 0.92) {
  const { r, g, b } = hexToRgb(hex);
  const lr = Math.round(r + (255 - r) * amount);
  const lg = Math.round(g + (255 - g) * amount);
  const lb = Math.round(b + (255 - b) * amount);
  return `#${[lr, lg, lb].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function getStoredBrandSettings(uid) {
  try {
    const raw = localStorage.getItem(getSettingsStorageKey(uid))
      || localStorage.getItem('bella_brand_settings_default');
    if (!raw) return { ...DEFAULT_BRAND_SETTINGS };
    return { ...DEFAULT_BRAND_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_BRAND_SETTINGS };
  }
}

export function saveLocalBrandSettings(settings, uid) {
  const merged = { ...DEFAULT_BRAND_SETTINGS, ...settings };
  localStorage.setItem(getSettingsStorageKey(uid), JSON.stringify(merged));
  localStorage.setItem('bella_brand_settings_default', JSON.stringify(merged));
  applyBrandSettings(merged);
  return merged;
}

const DARK_MODE_KEY = 'bella_dark_mode';

export function isDarkModeEnabled() {
  return localStorage.getItem(DARK_MODE_KEY) === 'true';
}

export function applyDarkMode(enabled = isDarkModeEnabled()) {
  if (enabled) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  return enabled;
}

export function toggleDarkMode() {
  const next = !isDarkModeEnabled();
  localStorage.setItem(DARK_MODE_KEY, String(next));
  applyDarkMode(next);
  window.dispatchEvent(new CustomEvent('bellaDarkModeChanged', { detail: { dark: next } }));
  return next;
}

export function applyBrandSettings(settings = getStoredBrandSettings()) {
  applyDarkMode();
  const merged = { ...DEFAULT_BRAND_SETTINGS, ...settings };
  const root = document.documentElement;

  const primary = merged.primaryColor || DEFAULT_BRAND_SETTINGS.primaryColor;
  const secondary = merged.secondaryColor || DEFAULT_BRAND_SETTINGS.secondaryColor;

  root.style.setProperty('--brand-primary', primary);
  root.style.setProperty('--brand-primary-dark', darkenHex(primary, 0.16));
  root.style.setProperty('--brand-primary-soft', lightenHex(primary, 0.92));
  root.style.setProperty('--brand-secondary', secondary);
  root.style.setProperty('--brand-secondary-dark', darkenHex(secondary, 0.16));
  root.style.setProperty('--brand-secondary-soft', lightenHex(secondary, 0.92));

  // Actualizar textos de marca en el DOM
  document.querySelectorAll('[data-brand-name]').forEach((el) => {
    el.textContent = merged.businessName;
  });

  document.querySelectorAll('[data-brand-subtitle]').forEach((el) => {
    el.textContent = merged.businessSubtitle || DEFAULT_BRAND_SETTINGS.businessSubtitle;
  });

  // Actualizar logos en el DOM y favicon de la pestaña
  const logoSrc = merged.logoDataUrl || './assets/logo.png?v=2';
  document.querySelectorAll('[data-brand-logo]').forEach((img) => {
    if (img.getAttribute('src') !== logoSrc) {
      img.setAttribute('src', logoSrc);
    }
  });
  const favicon = document.querySelector('link[rel="icon"]');
  if (favicon && favicon.getAttribute('href') !== logoSrc) {
    favicon.setAttribute('href', logoSrc);
  }

  // Actualizar título de la pestaña si tiene prefijo de marca
  if (document.body?.dataset?.pageTitle) {
    document.title = `${merged.businessName} - ${document.body.dataset.pageTitle}`;
  }

  // Exponer en window para módulos legacy (ej. generación de PDF en app.js)
  window.__BELLA_BRAND_SETTINGS__ = merged;
  return merged;
}

/**
 * Comprime y redimensiona una imagen seleccionada por el usuario a PNG/WebP liviano
 * para poder guardarla en Realtime Database y usarla tanto en UI como en jsPDF.
 */
export function processLogoFile(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Seleccioná un archivo de imagen válido (PNG, JPG o WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;

        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height >= width && height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // PNG preserva transparencia del logo y es compatible directo con jsPDF
        resolve(canvas.toDataURL('image/png', 0.9));
      };
      img.onerror = () => reject(new Error('No se pudo procesar la imagen seleccionada.'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo de imagen.'));
    reader.readAsDataURL(file);
  });
}
