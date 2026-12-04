'use strict';

{
  const routes = new Map([
    ['/', 'home'],
    ['/index', 'home'],
    ['/eishockeywetter', 'weather'],
    ['/stadionreporter', 'reporters']
  ]);
  const routeFor = url => url.origin === location.origin &&
    routes.get(url.pathname.replace(/\.html$/, '').replace(/(.)\/$/, '$1') || '/');
  const pages = new Map();
  let active = {
    content: document.querySelector('[data-radio-page]'),
    title: document.title,
    bodyClasses: [...document.body.classList]
  };
  let navigation;
  pages.set(active.content.dataset.radioPage, active);

  function announcePage() {
    const year = active.content.querySelector('#year');
    if (year) year.textContent = new Date().getFullYear();
    document.dispatchEvent(new CustomEvent('hockeyradio:page', {detail: active.content}));
  }

  function setMenu(open) {
    const menu = active.content.querySelector('.menu-toggle');
    active.content.querySelector('.header nav').classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  }

  function focusDestination(url) {
    let section;
    try {
      section = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    } catch { /* Invalid fragments fall back to the main content. */ }
    if (section) section.scrollIntoView();
    else window.scrollTo({top: 0, behavior: 'instant'});
    const target = section || active.content.querySelector('main');
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({preventScroll: true});
  }

  let reporterStyles;
  function loadReporterStyles() {
    if (reporterStyles) return reporterStyles;
    if (document.querySelector('link[href="/stadionreporter.css"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/stadionreporter.css';
    reporterStyles = new Promise((resolve, reject) => {
      link.onload = resolve;
      link.onerror = () => {
        link.remove();
        reporterStyles = undefined;
        reject(new Error('Reporter styles unavailable'));
      };
    });
    document.head.append(link);
    return reporterStyles;
  }

  async function navigate(url, push) {
    navigation?.abort();
    const request = new AbortController();
    navigation = request;
    const route = routeFor(url);
    try {
      let next = pages.get(route);
      if (!next) {
        const response = await fetch(url, {signal: request.signal});
        if (!response.ok) throw new Error('Page unavailable');
        const page = new DOMParser().parseFromString(await response.text(), 'text/html');
        const content = page.querySelector('[data-radio-page]');
        if (content?.dataset.radioPage !== route) throw new Error('Invalid page');
        next = {content, title: page.title, bodyClasses: [...page.body.classList]};
        pages.set(route, next);
      }
      if (route === 'reporters') await loadReporterStyles();
      if (request.signal.aborted) return;
      if (push && url.href !== location.href) history.pushState(null, '', url);
      if (next !== active) {
        active.content.querySelector('dialog[open]')?.close();
        active.content.replaceWith(next.content);
        document.body.classList.remove(...active.bodyClasses);
        document.body.classList.add(...next.bodyClasses);
        document.title = next.title;
        active = next;
        announcePage();
      }
      focusDestination(url);
    } catch {
      if (!request.signal.aborted) {
        if (push) location.assign(url);
        else location.reload();
      }
    }
  }

  document.addEventListener('click', event => {
    const menu = event.target.closest('.menu-toggle');
    if (menu) setMenu(menu.getAttribute('aria-expanded') !== 'true');
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
    if (link.closest('.header nav')) {
      setMenu(false);
      if (active.content.dataset.radioPage === 'home' && link.hash) {
        active.content.querySelectorAll('.header nav a').forEach(item=>item.classList.toggle('active', item === link));
      }
    }
    const url = new URL(link.href);
    const route = routeFor(url);
    if (!route) return;
    if (route === active.content.dataset.radioPage && url.hash && url.pathname === location.pathname) {
      navigation?.abort();
      return;
    }
    event.preventDefault();
    navigate(url, true);
  });
  window.addEventListener('popstate', () => {
    const url = new URL(location.href);
    if (routeFor(url) !== active.content.dataset.radioPage) navigate(url, false);
    else navigation?.abort();
  });

  announcePage();
}
