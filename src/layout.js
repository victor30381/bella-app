// src/layout.js - Navegación compartida moderna, fluida (SPA) y menú de engranaje (Perfil & Mi Marca)
import { authReady, getCurrentUser, isLoginPage, signOutUser } from './firebase/auth.js';
import { applyBrandSettings, getStoredBrandSettings, isDarkModeEnabled, toggleDarkMode } from './theme.js';

const NAV_ITEMS = [
  { href: 'index.html', id: 'page-index', icon: 'fa-chart-pie', label: 'Inicio' },
  { href: 'stock.html', id: 'page-stock', icon: 'fa-boxes-stacked', label: 'Stock' },
  { href: 'ventas.html', id: 'page-registrar-venta', icon: 'fa-cash-register', label: 'Ventas' },
  { href: 'clientes.html', id: 'page-clientes', icon: 'fa-users', label: 'Clientes' },
  { href: 'estadisticas.html', id: 'page-estadisticas', icon: 'fa-chart-line', label: 'Estadísticas' },
  { href: 'configuracion.html', id: 'page-configuracion', icon: 'fa-palette', label: 'Mi Marca' },
];

const MOBILE_TABS = NAV_ITEMS.filter((i) => i.id !== 'page-configuracion');
const SPA_PAGES = new Set(NAV_ITEMS.map((item) => item.href));
const pageHtmlCache = new Map();

function buildNavLinksHtml(activePageId) {
  return NAV_ITEMS.map((item) => {
    const active = activePageId === item.id;
    return `
      <a href="${item.href}" data-nav-page-id="${item.id}"
         class="group flex items-center gap-3 px-4 py-2.5 rounded-2xl font-semibold transition-all duration-200 ${
           active
             ? 'bg-gradient-to-r from-brand-primary to-brand-secondary text-white shadow-md shadow-brand-primary/20'
             : 'text-slate-600 hover:bg-brand-primary-soft hover:text-brand-primary hover:translate-x-1'
         }">
        <span class="w-8 h-8 rounded-xl flex items-center justify-center transition ${
          active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-brand-primary'
        }">
          <i class="fas ${item.icon} text-sm"></i>
        </span>
        <span>${item.label}</span>
      </a>
    `;
  }).join('');
}

function buildMobileTabsHtml(activePageId) {
  return MOBILE_TABS.map((item) => {
    const active = activePageId === item.id;
    return `
      <a href="${item.href}"
         class="px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
           active
             ? 'bg-white text-brand-primary shadow-sm'
             : 'text-white/85 hover:bg-white/15 hover:text-white'
         }">
        <i class="fas ${item.icon} text-[11px]"></i>
        <span>${item.label}</span>
      </a>
    `;
  }).join('');
}

function updateActiveNavLinks(activePageId) {
  const desktopNav = document.querySelector('#desktop-sidebar nav');
  const mobileTabs = document.getElementById('mobile-quick-tabs');
  if (desktopNav) desktopNav.innerHTML = buildNavLinksHtml(activePageId);
  if (mobileTabs) mobileTabs.innerHTML = buildMobileTabsHtml(activePageId);
}

export function renderAppShell() {
  const appShell = document.getElementById('app-shell');
  if (!appShell || document.getElementById('desktop-sidebar')) return;

  const pageId = document.body.id;
  const user = getCurrentUser();
  const brand = getStoredBrandSettings(user?.uid);
  const navLinksHtml = buildNavLinksHtml(pageId);
  const mobileTabsHtml = buildMobileTabsHtml(pageId);

  const avatarSrc =
    user?.photoURL ||
    `https://ui-avatars.com/api/?background=random&name=${encodeURIComponent(user?.displayName || 'Usuario')}`;

  const sidebarHtml = `
    <aside id="desktop-sidebar" class="hidden lg:flex lg:flex-col lg:w-72 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200/80 shadow-sm z-30">
      <div class="p-5 border-b border-slate-100 flex items-center gap-3">
        <a href="index.html" class="flex items-center gap-3 min-w-0">
          <img data-brand-logo src="${brand.logoDataUrl || 'assets/logo.png'}" alt="Logo"
               class="w-12 h-12 rounded-full object-contain shrink-0 shadow-xs"
               onerror="this.style.display='none'">
          <div class="min-w-0">
            <h1 data-brand-name class="font-bold text-slate-800 text-base leading-tight truncate">${brand.businessName}</h1>
            <p data-brand-subtitle class="text-xs text-slate-400 truncate mt-0.5">${brand.businessSubtitle}</p>
          </div>
        </a>
      </div>

      <nav class="flex-1 p-4 space-y-1.5 overflow-y-auto">
        ${navLinksHtml}
      </nav>

      <div class="p-4 border-t border-slate-100 bg-slate-50/70">
        <div class="flex items-center gap-3 mb-2">
          <img src="${avatarSrc}" alt="Usuario" class="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0">
          <div class="min-w-0">
            <p class="text-sm font-semibold text-slate-800 truncate">${user?.displayName || 'Usuario'}</p>
            <p class="text-xs text-slate-500 truncate">${user?.email || ''}</p>
          </div>
        </div>
        <div id="cloud-sync-status" class="mb-2 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-medium flex items-center gap-1.5">
          <i class="fas fa-cloud"></i>
          <span>Sincronizado en la nube</span>
        </div>
        <button data-dark-toggle type="button"
                class="w-full mb-2 py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-sm font-medium transition flex items-center justify-between">
          <span class="flex items-center gap-2"><i class="fas fa-moon"></i><span>Modo Oscuro</span></span>
          <span data-dark-badge class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">OFF</span>
        </button>
        <button data-logout-btn
                class="w-full py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 text-slate-600 text-sm font-medium transition flex items-center justify-center gap-2">
          <i class="fas fa-sign-out-alt"></i>
          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>
  `;

  const mobileHeaderHtml = `
    <header class="lg:hidden sticky top-0 z-30 bg-gradient-to-r from-brand-secondary to-brand-primary text-white shadow-md">
      <div class="px-4 py-3 flex items-center justify-between gap-3">
        <a href="index.html" class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-full bg-white/15 p-0.5 ring-2 ring-white/25 flex items-center justify-center shrink-0 overflow-hidden">
            <img data-brand-logo src="${brand.logoDataUrl || 'assets/logo.png'}" alt="Logo"
                 class="w-full h-full rounded-full object-contain"
                 onerror="this.style.display='none'">
          </div>
          <div class="min-w-0">
            <span data-brand-name class="block font-bold text-white text-base leading-tight truncate">${brand.businessName}</span>
            <span data-brand-subtitle class="block text-[11px] text-white/80 truncate">${brand.businessSubtitle}</span>
          </div>
        </a>

        <div class="relative shrink-0">
          <button id="settings-gear-btn" type="button" title="Perfil y Personalización"
                  class="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 shadow-sm flex items-center justify-center transition">
            <i class="fas fa-cog text-lg"></i>
          </button>

          <!-- Menú desplegable del Engranaje -->
          <div id="settings-gear-menu"
               class="hidden absolute right-0 mt-2.5 w-72 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50">
            <div class="p-4 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
              <img src="${avatarSrc}" alt="Usuario" class="w-11 h-11 rounded-full object-cover border-2 border-white shadow-sm shrink-0">
              <div class="min-w-0">
                <p class="text-sm font-bold text-slate-800 truncate">${user?.displayName || 'Usuario'}</p>
                <p class="text-xs text-slate-500 truncate">${user?.email || ''}</p>
              </div>
            </div>
            <div class="p-2 space-y-1">
              <a href="configuracion.html" id="gear-customize-link"
                 class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-brand-primary-soft hover:text-brand-primary transition">
                <span class="w-8 h-8 rounded-lg bg-brand-primary-soft text-brand-primary flex items-center justify-center">
                  <i class="fas fa-palette text-sm"></i>
                </span>
                <span>Editar perfil y Mi Marca</span>
              </a>
              <button data-dark-toggle type="button"
                      class="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition">
                <span class="flex items-center gap-3">
                  <span class="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                    <i class="fas fa-moon text-sm"></i>
                  </span>
                  <span>Modo Oscuro</span>
                </span>
                <span data-dark-badge class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">OFF</span>
              </button>
              <button data-logout-btn type="button"
                      class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition">
                <span class="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                  <i class="fas fa-sign-out-alt text-sm"></i>
                </span>
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Barra de navegación rápida horizontal (sin menú hamburguesa) -->
      <div id="mobile-quick-tabs" class="px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        ${mobileTabsHtml}
      </div>
    </header>
  `;

  appShell.insertAdjacentHTML('afterbegin', sidebarHtml + mobileHeaderHtml);

  const gearBtn = document.getElementById('settings-gear-btn');
  const gearMenu = document.getElementById('settings-gear-menu');

  const closeGearMenu = () => {
    gearMenu?.classList.add('hidden');
  };

  gearBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    gearMenu?.classList.toggle('hidden');
  });

  document.addEventListener('click', (e) => {
    if (!gearMenu || gearMenu.classList.contains('hidden')) return;
    if (!e.target.closest('#settings-gear-menu') && !e.target.closest('#settings-gear-btn')) {
      closeGearMenu();
    }
  });

  const updateDarkBadges = (isDark) => {
    document.querySelectorAll('[data-dark-badge]').forEach((badge) => {
      badge.textContent = isDark ? 'ON' : 'OFF';
      badge.className = isDark
        ? 'text-[11px] font-bold px-2 py-0.5 rounded-full bg-brand-primary text-white'
        : 'text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600';
    });
  };
  updateDarkBadges(isDarkModeEnabled());

  document.querySelectorAll('[data-dark-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = toggleDarkMode();
      updateDarkBadges(next);
    });
  });

  document.querySelectorAll('[data-logout-btn]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await signOutUser();
        window.location.href = 'login.html';
      } catch (err) {
        console.error('Error al cerrar sesión:', err);
        alert('No se pudo cerrar sesión. Intentá nuevamente.');
      }
    });
  });

  applyBrandSettings(brand);
  setupSpaNavigation(closeGearMenu);
}

async function navigateSpa(href, pushState = true) {
  const cleanHref = href.split('#')[0].split('?')[0].replace(/^\//, '');
  if (!SPA_PAGES.has(cleanHref)) {
    window.location.href = href;
    return;
  }

  try {
    let htmlText = pageHtmlCache.get(cleanHref);
    if (!htmlText) {
      const resp = await fetch(cleanHref);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      htmlText = await resp.text();
      pageHtmlCache.set(cleanHref, htmlText);
    }

    const parsed = new DOMParser().parseFromString(htmlText, 'text/html');
    const newMain = parsed.querySelector('#app-shell main');
    const currentMain = document.querySelector('#app-shell main');
    if (!newMain || !currentMain) {
      window.location.href = href;
      return;
    }

    const newPageId = parsed.body.id;
    const newPageTitle = parsed.body.dataset.pageTitle || '';

    currentMain.replaceWith(newMain);

    document.querySelectorAll('body > .modal').forEach((m) => m.remove());
    parsed.querySelectorAll('body > .modal').forEach((m) => {
      document.body.appendChild(document.importNode(m, true));
    });
    document.body.style.overflow = '';

    document.body.id = newPageId;
    document.body.dataset.pageTitle = newPageTitle;
    updateActiveNavLinks(newPageId);
    applyBrandSettings(getStoredBrandSettings(getCurrentUser()?.uid));

    if (pushState) {
      window.history.pushState({ href: cleanHref }, '', cleanHref);
    }

    if (newPageId === 'page-configuracion') {
      const mod = await import('./pages/configuracion.js');
      await mod.initConfiguracionPage();
    } else if (typeof window.__BELLA_INIT_PAGE__ === 'function') {
      window.__BELLA_INIT_PAGE__(newPageId);
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
  } catch (err) {
    console.warn('Fallback navegación estándar:', err);
    window.location.href = href;
  }
}

function setupSpaNavigation(onNavigateCallback) {
  if (window.__BELLA_SPA_BOUND__) return;
  window.__BELLA_SPA_BOUND__ = true;

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    if (link.target === '_blank' || e.ctrlKey || e.metaKey || e.shiftKey) return;

    const rawHref = link.getAttribute('href');
    if (!rawHref || rawHref.startsWith('http') || rawHref.startsWith('#') || rawHref.startsWith('mailto:')) return;

    const cleanHref = rawHref.split('#')[0].split('?')[0].replace(/^\//, '');
    if (!SPA_PAGES.has(cleanHref)) return;

    e.preventDefault();
    onNavigateCallback?.();
    navigateSpa(cleanHref, true);
  });

  window.addEventListener('popstate', () => {
    const currentFile = window.location.pathname.split('/').pop() || 'index.html';
    if (SPA_PAGES.has(currentFile)) {
      navigateSpa(currentFile, false);
    }
  });
}

export async function initProtectedLayout() {
  if (!isLoginPage() && getCurrentUser()) {
    renderAppShell();
  }

  const user = await authReady;
  if (!user && !isLoginPage()) {
    window.location.href = 'login.html';
    return null;
  }
  if (user && !isLoginPage()) {
    renderAppShell();
  }

  window.addEventListener('authStateChanged', (e) => {
    if (!e.detail?.user && !isLoginPage()) {
      window.location.href = 'login.html';
    }
  });

  return user;
}
