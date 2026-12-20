// src/main.js - Punto de entrada común para páginas protegidas
import '@fortawesome/fontawesome-free/css/all.min.css';
import './styles/main.css';

import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import Chart from 'chart.js/auto';

// Exponer librerías globales para compatibilidad con app.js
window.jsPDF = jsPDF;
window.Chart = Chart;

import { initProtectedLayout } from './layout.js';
import './firebase/sync.js';
import { applyBrandSettings, getStoredBrandSettings } from './theme.js';
import '../app.js';

// Aplicar tema guardado inmediatamente para evitar parpadeo visual
applyBrandSettings(getStoredBrandSettings());
document.body.classList.add('app-ready');

document.addEventListener('DOMContentLoaded', () => {
  initProtectedLayout();
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http') && !window.Capacitor?.isNativePlatform?.()) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
