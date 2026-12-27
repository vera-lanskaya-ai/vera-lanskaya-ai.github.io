(function () {
  // 1. Плавное появление секций при скролле
  const revs = document.querySelectorAll('.rev');
  if ('IntersectionObserver' in window && revs.length) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.08 });
    revs.forEach(el => io.observe(el));
  } else {
    revs.forEach(el => el.classList.add('in'));
  }

  // 2. Переключение B2B / B2C на uslugi.html
  const tabs = document.querySelectorAll('.seg-tab');
  const panels = document.querySelectorAll('[data-seg-panel]');
  if (tabs.length && panels.length) {
    const setSeg = key => {
      tabs.forEach(t => {
        const on = t.dataset.seg === key;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
      });
      panels.forEach(p => {
        const show = key === 'all' || p.dataset.segPanel === key;
        p.classList.toggle('hidden', !show);
      });
    };
    tabs.forEach(t => t.addEventListener('click', () => setSeg(t.dataset.seg)));
    if (location.hash === '#b2b') setSeg('b2b');
    else if (location.hash === '#b2c') setSeg('b2c');
  }

  // 3. Интерактивный калькулятор на uslugi.html
  const calcEl = document.getElementById('calc-app');
  const form = document.getElementById('lead-form-el');
  const serviceSelect = document.getElementById('f-service');
  const msgInput = document.getElementById('f-msg');

  function applySelectionToForm(serviceTitle, packageLabel, priceText) {
    if (serviceSelect) {
      for (const opt of serviceSelect.options) {
        if (opt.value === serviceTitle) { serviceSelect.value = serviceTitle; break; }
      }
    }
    if (msgInput) {
      const line = `Интересует: ${serviceTitle}${packageLabel ? ' — ' + packageLabel : ''}${priceText ? ' (' + priceText + ')' : ''}.`;
      msgInput.value = line;
    }
    const lf = document.getElementById('lead-form');
    if (lf) lf.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (calcEl && window.CALC_DATA) {
    const data = window.CALC_DATA;
    let curGroup = 'b2b';
    let curSlug = data.b2b[0].slug;
    let curPkgIdx = 0;

    const grpBox = document.getElementById('calc-groups');
    const srvBox = document.getElementById('calc-services');
    const pkgBox = document.getElementById('calc-packages');
    const resTag = document.getElementById('calc-res-tag');
    const resTitle = document.getElementById('calc-res-title');
    const resPrice = document.getElementById('calc-res-price');
    const resMeta = document.getElementById('calc-res-meta');
    const resDesc = document.getElementById('calc-res-desc');
    const resLink = document.getElementById('calc-res-link');
    const resApply = document.getElementById('calc-res-apply');

    function renderCalc() {
      grpBox.querySelectorAll('.chip').forEach(b => b.classList.toggle('active', b.dataset.g === curGroup));
      const list = data[curGroup];
      if (!list.some(x => x.slug === curSlug)) { curSlug = list[0].slug; curPkgIdx = 0; }
      const item = list.find(x => x.slug === curSlug);
      if (curPkgIdx >= item.packages.length) curPkgIdx = 0;
      const pkg = item.packages[curPkgIdx];

      srvBox.innerHTML = '';
      list.forEach(s => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip' + (s.slug === curSlug ? ' active' : '');
        b.textContent = s.nav_title;
        b.addEventListener('click', () => { curSlug = s.slug; curPkgIdx = 0; renderCalc(); });
        srvBox.appendChild(b);
      });

      pkgBox.innerHTML = '';
      item.packages.forEach((pk, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip' + (idx === curPkgIdx ? ' active' : '');
        b.textContent = pk.name;
        b.addEventListener('click', () => { curPkgIdx = idx; renderCalc(); });
        pkgBox.appendChild(b);
      });

      resTag.textContent = curGroup === 'b2b' ? 'Для бизнеса и брендов' : 'Для семей, школ и экспертов';
      resTitle.textContent = `${item.nav_title} · ${pkg.name}`;
      resPrice.textContent = pkg.price;
      resMeta.textContent = pkg.meta;
      resDesc.textContent = pkg.desc;
      resLink.href = item.slug;
      resApply.onclick = () => applySelectionToForm(item.nav_title, pkg.name, pkg.price);
    }

    grpBox.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => {
      curGroup = b.dataset.g; curSlug = data[curGroup][0].slug; curPkgIdx = 0; renderCalc();
    }));
    renderCalc();
  }

  // 4. Интерактивный выбор пакета на страницах услуг
  const pkgCards = document.querySelectorAll('.pkg-card');
  if (pkgCards.length) {
    pkgCards.forEach(card => {
      card.addEventListener('click', () => {
        pkgCards.forEach(c => {
          c.classList.remove('selected');
          const lbl = c.querySelector('.pkg-pick');
          if (lbl) lbl.textContent = 'Выбрать этот пакет →';
        });
        card.classList.add('selected');
        const lbl = card.querySelector('.pkg-pick');
        if (lbl) lbl.textContent = '✦ Пакет выбран — перейти к заявке';
        applySelectionToForm(card.dataset.service || '', card.dataset.pkg || '', card.dataset.price || '');
      });
    });
  }

  // 5. Веб-форма #lead-form (FormSubmit AJAX + быстрая отправка в Telegram)
  const status = document.getElementById('lead-status');
  const tgBtn = document.getElementById('lead-tg-btn');

  function buildSummary() {
    if (!form) return '';
    const fd = new FormData(form);
    const parts = [];
    if (fd.get('service')) parts.push('Услуга: ' + fd.get('service'));
    if (fd.get('name')) parts.push('Имя: ' + fd.get('name'));
    if (fd.get('contact')) parts.push('Контакт: ' + fd.get('contact'));
    if (fd.get('message')) parts.push('Задача: ' + fd.get('message'));
    return parts.join('\n');
  }

  if (tgBtn && form) {
    tgBtn.addEventListener('click', e => {
      const txt = buildSummary();
      if (txt) {
        e.preventDefault();
        window.open('https://t.me/margarita_1003?text=' + encodeURIComponent(txt), '_blank', 'noopener');
      }
    });
  }

  if (form && status) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      const prevText = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Отправляем...'; }
      status.className = 'form-status';
      status.textContent = '';
      try {
        const fd = new FormData(form);
        const payload = Object.fromEntries(fd.entries());
        payload._subject = 'Заявка с сайта Vera Lanskaya AI: ' + (payload.service || 'Услуги');
        payload._template = 'table';
        const res = await fetch('https://formsubmit.co/ajax/vera.lanskaya.studio@gmail.com', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        if (typeof window.vlGoal === 'function') {
          window.vlGoal('lead_form_submit', { service: payload.service || 'Общая' });
        } else if (typeof window.ym === 'function') {
          window.ym(115183781, 'reachGoal', 'lead_form_submit', { service: payload.service || 'Общая' });
        }
        form.reset();
        status.className = 'form-status ok';
        status.textContent = 'Заявка отправлена! Ответим в ближайшее время и пришлём расчёт или пробный кадр.';
      } catch (err) {
        status.className = 'form-status err';
        status.textContent = 'Не удалось отправить автоматически — нажмите «Написать в Telegram» рядом или напишите на vera.lanskaya.studio@gmail.com.';
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = prevText; }
      }
    });
  }
})();
