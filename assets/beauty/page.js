// Set the clinic's confirmed WhatsApp number in international format, digits only.
const clinicWhatsApp = '989123806285';
if (/^[1-9]\d{7,14}$/.test(clinicWhatsApp)) {
  document.querySelectorAll('[data-whatsapp]').forEach((link) => {
    const url = new URL(link.href);
    url.pathname = `/${clinicWhatsApp}`;
    link.href = url.href;
  });
  document.querySelector('[data-whatsapp-hint]').textContent = 'دربارهٔ دغدغهٔ پوست یا مویتان در واتساپ پیام بدهید.';
}

// ResizeObserver runs after layout. Measure every tab group before any group writes.
const tabMeasurements = [];
const tabResizeObserver = new ResizeObserver(() => {
  const updates = tabMeasurements.map((measure) => measure());
  updates.forEach((update) => update());
});

// Sliding selection marker adapted from 21st.dev Animated Tabs for native RTL controls.
document.querySelectorAll('[data-tabs]').forEach((switcher) => {
  const list = switcher.querySelector('[data-tablist]');
  const scroller = list.parentElement;
  const hint = switcher.querySelector('.tab-hint');
  const tabs = Array.from(list.querySelectorAll('a'));
  const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));
  const marker = document.createElement('span');
  let activeIndex = 0;

  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', list.dataset.tablist);
  list.setAttribute('aria-orientation', 'horizontal');
  marker.className = 'tab-marker';
  marker.setAttribute('aria-hidden', 'true');
  list.append(marker);

  let layoutFrame = 0;
  let revealTarget = null;
  let geometry = null;
  let scrollPosition = 0;

  function updateLayout() {
    layoutFrame = 0;
    if (!geometry) return;
    const activeTab = tabs[activeIndex];
    const active = geometry.tabs[activeIndex];
    const target = revealTarget || (!list.contains(document.activeElement) ? activeTab : null);
    revealTarget = null;
    marker.style.transform = `translateX(${active.left}px) scaleX(${active.markerWidth})`;
    hint.hidden = !geometry.overflow;
    if (target) {
      const bounds = geometry.tabs[tabs.indexOf(target)];
      const left = bounds.viewportLeft - scrollPosition;
      const delta = Math.min(0, left) + Math.max(0, left + bounds.width - geometry.viewportWidth);
      if (delta) {
        scrollPosition += delta;
        scroller.scrollBy({ left: delta, behavior: 'instant' });
      }
    }
  }

  function scheduleLayout() {
    if (!layoutFrame) layoutFrame = requestAnimationFrame(updateLayout);
  }

  function revealTab(tab) {
    revealTarget = tab;
    scheduleLayout();
  }

  tabMeasurements.push(() => {
    const viewport = scroller.getBoundingClientRect();
    const position = scroller.scrollLeft;
    const measured = {
      viewportWidth: viewport.width,
      overflow: scroller.scrollWidth > scroller.clientWidth + 1,
      tabs: tabs.map((tab) => {
        const bounds = tab.getBoundingClientRect();
        return {
          left: tab.offsetLeft,
          width: bounds.width,
          markerWidth: tab.offsetWidth,
          viewportLeft: bounds.left - viewport.left + position,
        };
      }),
    };
    return () => {
      geometry = measured;
      scrollPosition = position;
      scheduleLayout();
    };
  });

  scroller.addEventListener('scroll', () => {
    scrollPosition = scroller.scrollLeft;
  }, { passive: true });

  function select(index, animate = false) {
    activeIndex = index;
    tabs.forEach((tab, position) => {
      const selected = position === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[position].hidden = !selected;
      panels[position].classList.toggle('enter', selected && animate);
    });
    revealTab(tabs[index]);
  }

  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.id = `tab-${panel.id}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;

    tab.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(index, index !== activeIndex);
    });

    tab.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        select(index, index !== activeIndex);
        return;
      }

      const distance = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
      let next;
      if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else if (distance) next = (index + distance + tabs.length) % tabs.length;
      else return;

      event.preventDefault();
      tabs[activeIndex].tabIndex = -1;
      tab.tabIndex = -1;
      tabs[next].tabIndex = 0;
      tabs[next].focus({ preventScroll: true });
      revealTab(tabs[next]);
    });
  });

  // Restore the active tab as the group's entry point after keyboard focus leaves.
  list.addEventListener('focusout', (event) => {
    if (!list.contains(event.relatedTarget)) {
      tabs.forEach((tab, index) => { tab.tabIndex = index === activeIndex ? 0 : -1; });
    }
  });

  function syncHash() {
    const index = tabs.findIndex((tab) => tab.hash === location.hash);
    if (index >= 0) select(index);
  }

  const initialIndex = tabs.findIndex((tab) => tab.hash === location.hash);
  select(Math.max(0, initialIndex));
  requestAnimationFrame(() => marker.classList.add('move'));
  tabResizeObserver.observe(scroller);
  tabResizeObserver.observe(list);
  tabs.forEach((tab) => tabResizeObserver.observe(tab));
  window.addEventListener('hashchange', syncHash);

  if (switcher.closest('#services, #results')) {
    const preloadImages = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      preloadImages.disconnect();
      panels.forEach((panel, index) => {
        if (index === activeIndex) return;
        const image = panel.querySelector('img');
        image.fetchPriority = 'low';
        // Lazy images in hidden panels otherwise wait until the first click.
        image.loading = 'eager';
      });
    }, { rootMargin: '400px 0px' });
    preloadImages.observe(list);
  }
});

document.querySelector('.faq-items').addEventListener('click', (event) => {
  const summary = event.target.closest('summary');
  if (!summary || summary.parentElement.open) return;

  // An answer above the selected question can close in the same click.
  const top = summary.getBoundingClientRect().top;
  requestAnimationFrame(() => {
    const shift = summary.getBoundingClientRect().top - top;
    if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
  });
});
