// src/pages/configuracion.js - Lógica de personalización de marca
import { authReady } from '../firebase/auth.js';
import { saveBrandSettingsToFirebase } from '../firebase/db.js';
import {
  COLOR_PRESETS,
  DEFAULT_BRAND_SETTINGS,
  applyBrandSettings,
  getStoredBrandSettings,
  processLogoFile,
  saveLocalBrandSettings,
} from '../theme.js';

export async function initConfiguracionPage() {
  const form = document.getElementById('brandSettingsForm');
  if (!form) return;

  const user = await authReady;
  const uid = user?.uid;

  const messageArea = document.getElementById('brandMessageArea');
  const businessNameInput = document.getElementById('businessNameInput');
  const businessSubtitleInput = document.getElementById('businessSubtitleInput');
  const paymentAliasInput = document.getElementById('paymentAliasInput');
  const businessPhoneInput = document.getElementById('businessPhoneInput');
  const businessInstagramInput = document.getElementById('businessInstagramInput');
  const logoFileInput = document.getElementById('logoFileInput');
  const logoPreviewImg = document.getElementById('logoPreviewImg');
  const resetLogoBtn = document.getElementById('resetLogoBtn');
  const primaryColorInput = document.getElementById('primaryColorInput');
  const primaryColorHex = document.getElementById('primaryColorHex');
  const secondaryColorInput = document.getElementById('secondaryColorInput');
  const secondaryColorHex = document.getElementById('secondaryColorHex');
  const colorPresetsGrid = document.getElementById('colorPresetsGrid');
  const resetAllBrandBtn = document.getElementById('resetAllBrandBtn');

  const previewCardLogo = document.getElementById('previewCardLogo');
  const previewCardName = document.getElementById('previewCardName');
  const previewCardSubtitle = document.getElementById('previewCardSubtitle');

  let currentSettings = getStoredBrandSettings(uid);

  function showBrandMessage(text, type = 'success') {
    messageArea.innerHTML = `
      <div class="message ${type === 'success' ? 'message-success' : 'message-error'}">
        ${text}
      </div>
    `;
    setTimeout(() => {
      messageArea.innerHTML = '';
    }, 3500);
  }

  function syncPreview() {
    applyBrandSettings(currentSettings);
    const logoSrc = currentSettings.logoDataUrl || 'assets/logo.png';
    logoPreviewImg.src = logoSrc;
    previewCardLogo.src = logoSrc;
    previewCardName.textContent = currentSettings.businessName || DEFAULT_BRAND_SETTINGS.businessName;
    previewCardSubtitle.textContent = currentSettings.businessSubtitle || DEFAULT_BRAND_SETTINGS.businessSubtitle;
  }

  function populateForm(settings) {
    currentSettings = { ...DEFAULT_BRAND_SETTINGS, ...settings };
    businessNameInput.value = currentSettings.businessName;
    businessSubtitleInput.value = currentSettings.businessSubtitle || '';
    paymentAliasInput.value = currentSettings.paymentAlias || '';
    businessPhoneInput.value = currentSettings.businessPhone || '';
    businessInstagramInput.value = currentSettings.businessInstagram || '';
    primaryColorInput.value = currentSettings.primaryColor;
    primaryColorHex.value = currentSettings.primaryColor.toUpperCase();
    secondaryColorInput.value = currentSettings.secondaryColor;
    secondaryColorHex.value = currentSettings.secondaryColor.toUpperCase();
    syncPreview();
  }

  function renderPresets() {
    colorPresetsGrid.innerHTML = COLOR_PRESETS.map((preset) => `
      <button type="button" data-preset-id="${preset.id}"
              class="p-3 rounded-xl border border-slate-200 hover:border-brand-primary text-left transition flex items-center gap-2.5 bg-slate-50/50 hover:bg-white">
        <span class="flex -space-x-1.5 shrink-0">
          <span class="w-5 h-5 rounded-full border border-white shadow-sm" style="background:${preset.primaryColor}"></span>
          <span class="w-5 h-5 rounded-full border border-white shadow-sm" style="background:${preset.secondaryColor}"></span>
        </span>
        <span class="text-xs font-medium text-slate-700 leading-tight">${preset.name}</span>
      </button>
    `).join('');

    colorPresetsGrid.querySelectorAll('[data-preset-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = COLOR_PRESETS.find((p) => p.id === btn.dataset.presetId);
        if (!found) return;
        currentSettings.primaryColor = found.primaryColor;
        currentSettings.secondaryColor = found.secondaryColor;
        currentSettings.presetId = found.id;
        primaryColorInput.value = found.primaryColor;
        primaryColorHex.value = found.primaryColor.toUpperCase();
        secondaryColorInput.value = found.secondaryColor;
        secondaryColorHex.value = found.secondaryColor.toUpperCase();
        syncPreview();
      });
    });
  }

  renderPresets();
  populateForm(currentSettings);

  // Escuchar cambios si llegaron desde Firebase
  window.addEventListener('bellaDataSynced', (e) => {
    if (e.detail?.source === 'settings' || e.detail?.source === 'initial') {
      populateForm(getStoredBrandSettings(uid));
    }
  });

  businessNameInput.addEventListener('input', () => {
    currentSettings.businessName = businessNameInput.value;
    syncPreview();
  });

  businessSubtitleInput.addEventListener('input', () => {
    currentSettings.businessSubtitle = businessSubtitleInput.value;
    syncPreview();
  });

  paymentAliasInput.addEventListener('input', () => {
    currentSettings.paymentAlias = paymentAliasInput.value;
  });

  businessPhoneInput.addEventListener('input', () => {
    currentSettings.businessPhone = businessPhoneInput.value;
  });

  businessInstagramInput.addEventListener('input', () => {
    currentSettings.businessInstagram = businessInstagramInput.value;
  });

  primaryColorInput.addEventListener('input', () => {
    currentSettings.primaryColor = primaryColorInput.value;
    primaryColorHex.value = primaryColorInput.value.toUpperCase();
    syncPreview();
  });

  primaryColorHex.addEventListener('change', () => {
    if (/^#[0-9A-Fa-f]{6}$/.test(primaryColorHex.value.trim())) {
      currentSettings.primaryColor = primaryColorHex.value.trim();
      primaryColorInput.value = currentSettings.primaryColor;
      syncPreview();
    }
  });

  secondaryColorInput.addEventListener('input', () => {
    currentSettings.secondaryColor = secondaryColorInput.value;
    secondaryColorHex.value = secondaryColorInput.value.toUpperCase();
    syncPreview();
  });

  secondaryColorHex.addEventListener('change', () => {
    if (/^#[0-9A-Fa-f]{6}$/.test(secondaryColorHex.value.trim())) {
      currentSettings.secondaryColor = secondaryColorHex.value.trim();
      secondaryColorInput.value = currentSettings.secondaryColor;
      syncPreview();
    }
  });

  logoFileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await processLogoFile(file, 256);
      currentSettings.logoDataUrl = dataUrl;
      syncPreview();
    } catch (err) {
      showBrandMessage(err.message, 'error');
    }
  });

  resetLogoBtn.addEventListener('click', () => {
    currentSettings.logoDataUrl = '';
    logoFileInput.value = '';
    syncPreview();
  });

  resetAllBrandBtn.addEventListener('click', async () => {
    populateForm({ ...DEFAULT_BRAND_SETTINGS });
    saveLocalBrandSettings(currentSettings, uid);
    if (uid) {
      await saveBrandSettingsToFirebase(currentSettings, uid);
    }
    showBrandMessage('Se restauraron los valores por defecto.');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const saved = saveLocalBrandSettings(currentSettings, uid);
      if (uid) {
        await saveBrandSettingsToFirebase(saved, uid);
      }
      showBrandMessage('¡Tu marca se guardó y sincronizó en todos tus dispositivos!');
    } catch (err) {
      console.error('Error al guardar marca:', err);
      showBrandMessage('No se pudo guardar en la nube. Revisá tu conexión.', 'error');
    }
  });
}

window.__BELLA_INIT_CONFIG__ = initConfiguracionPage;
document.addEventListener('DOMContentLoaded', initConfiguracionPage);
