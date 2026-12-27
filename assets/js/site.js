(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const motion = document.querySelector('.motion-toggle');
  const label = document.querySelector('[data-motion-label]');
  let paused = false;
  try { paused = localStorage.getItem('perspective-motion') === 'paused'; } catch {}
  const animations = new Set();
  const canMove = () => !paused && !reduced.matches && !document.hidden;
  const emitSound = kind => window.dispatchEvent(new CustomEvent('grok:sound', { detail: { kind } }));
  const animate = (el, frames, options) => {
    if (!el?.animate || !canMove()) return;
    const a = el.animate(frames, { duration: 1000, easing: 'cubic-bezier(.22,.75,.2,1)', ...options });
    animations.add(a);
    a.finished.catch(() => {}).finally(() => animations.delete(a));
  };
  const updateMotion = () => {
    const off = paused || reduced.matches;
    root.classList.toggle('motion-paused', off);
    if (off) { animations.forEach(a => a.cancel()); animations.clear(); }
    if (motion) {
      motion.hidden = false;
      motion.setAttribute('aria-pressed', String(off));
      motion.disabled = reduced.matches;
      label.textContent = reduced.matches ? 'Reduced motion' : paused ? 'Resume motion' : 'Pause motion';
    }
  };
  motion?.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem('perspective-motion', paused ? 'paused' : 'playing'); } catch {}
    updateMotion();
  });
  reduced.addEventListener?.('change', updateMotion);
  updateMotion();
  document.querySelector('[data-year]')?.replaceChildren(String(new Date().getFullYear()));

  // Email copy with visible confirmation pill and screen-reader announcement.
  const status = document.querySelector('[data-copy-status]');
  document.querySelectorAll('[data-copy-email]').forEach(button => {
    if (!navigator.clipboard?.writeText) return;
    const emailLink = button.closest('.email-options').querySelector('a');
    const address = emailLink.getAttribute('href').slice(7);
    button.hidden = false;
    let resetTimer = 0;
    button.addEventListener('click', async () => {
      button.disabled = true;
      clearTimeout(resetTimer);
      try {
        await navigator.clipboard.writeText(address);
        if (status) status.textContent = 'Email copied: ' + address;
        button.setAttribute('aria-label', 'Email copied');
        button.classList.add('is-copied');
        emitSound('copy');
      } catch {
        const range = document.createRange(); range.selectNodeContents(emailLink);
        const selection = getSelection(); selection?.removeAllRanges(); selection?.addRange(range);
        if (status) status.textContent = 'The email address is selected. Copy it or use the email link.';
      } finally {
        button.disabled = false;
        resetTimer = setTimeout(() => {
          button.classList.remove('is-copied');
          button.setAttribute('aria-label', 'Copy email address');
        }, 2600);
      }
    });
  });

  // Mobile header menu enhancement (works natively without JS via <details>).
  document.querySelectorAll('.mobile-menu').forEach(menu => {
    menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { menu.open = false; }));
    document.addEventListener('click', event => { if (menu.open && !menu.contains(event.target)) menu.open = false; });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary')?.focus({ preventScroll: true });
      }
    });
  });

  // Scene tracking, header scroll glass, and top reading-progress hairline.
  const sections = [...document.querySelectorAll('section[data-scene]')];
  const sceneLinks = [...document.querySelectorAll('.scene-nav a')];
  const header = document.querySelector('.site-header');
  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress';
  progressBar.setAttribute('aria-hidden', 'true');
  document.body.prepend(progressBar);

  let frame = 0;
  const updateScene = () => {
    frame = 0;
    header?.classList.toggle('is-scrolled', scrollY > 50);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const ratio = Math.max(0, Math.min(1, scrollY / maxScroll));
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    progressBar.classList.toggle('is-active', scrollY > 24);
    if (sections.length) {
      let active = 0;
      sections.forEach((section, index) => {
        if (section.getBoundingClientRect().top <= innerHeight * .46) active = index;
      });
      const name = sections[active]?.dataset.scene || 'arrival';
      if (root.dataset.scene !== name) root.dataset.scene = name;
      sceneLinks.forEach((link, i) => {
        if (i === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
  };
  const requestScene = () => { if (!frame) frame = requestAnimationFrame(updateScene); };
  addEventListener('scroll', requestScene, { passive: true });
  addEventListener('resize', requestScene, { passive: true });
  updateScene();

  // Direct service hash links & accordion polish.
  const openHash = () => {
    if (!location.hash.startsWith('#service-')) return;
    const target = document.getElementById(location.hash.slice(1));
    const row = target?.closest('details');
    if (!row) return;
    row.open = true;
    if (target !== row) requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
  };
  openHash(); addEventListener('hashchange', openHash);
  document.querySelectorAll('.index-row').forEach(row => {
    row.addEventListener('toggle', () => {
      if (row.open) {
        animate(row.querySelector('.row-body'), [{ opacity: .2, transform: 'translateY(-7px)' }, { opacity: 1, transform: 'none' }], { duration: 480 });
        emitSound('tick');
      }
      requestScene();
      window.grokExperience?.refresh?.();
    });
  });

  // Service-page FAQ smooth reveal & optional sound tick.
  document.querySelectorAll('.service-faq details').forEach(item => {
    item.addEventListener('toggle', () => {
      if (item.open) {
        const answer = item.querySelector('p');
        if (answer) animate(answer, [{ opacity: .2, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 420 });
      }
    });
  });

  // Flicker-free progressive reveals.
  const revealTargets = [...document.querySelectorAll('.perception-copy,.practice-intro,.work-heading,.project-preview,.project-meta,.contact-content,.ai-playground,.obstacle-strip,.blueprint-builder,.credibility-strip,.service-card,.comparison-card,.pricing-step,.risk-strip')];
  if (typeof IntersectionObserver === 'function' && revealTargets.length) {
    revealTargets.forEach(el => {
      el.setAttribute('data-reveal', el.matches('.project-preview') ? 'window' : 'up');
      const rect = el.getBoundingClientRect();
      if (rect.top < innerHeight * .95) el.classList.add('is-revealed');
    });
    root.classList.add('js-reveal');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      observer.unobserve(entry.target);
    }), { threshold: .1, rootMargin: '0px 0px -4% 0px' });
    revealTargets.forEach(el => { if (!el.classList.contains('is-revealed')) observer.observe(el); });
  }

  // Headings arrive as three offset layers and settle into one, like the planes behind them.
  const layered = [...document.querySelectorAll('h1,h2,.playground-head h3,.obstacle-head h3,.blueprint-head h3,.offer-block h3,.local-introduction h3,.conversation-note h3')].filter(el => !el.closest('.perception'));
  if (typeof IntersectionObserver === 'function') {
    const settle = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      settle.unobserve(entry.target);
      requestAnimationFrame(() => entry.target.classList.add('is-one'));
    }), { threshold: .35, rootMargin: '0px 0px -10% 0px' });
    layered.forEach(el => { el.classList.add('is-layered'); settle.observe(el); });
  }

  // Gentle count-in for verified credibility metrics (21 years, 99.99%).
  const counters = [...document.querySelectorAll('[data-count]')];
  if (typeof IntersectionObserver === 'function' && counters.length) {
    const countObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      countObserver.unobserve(el);
      if (!canMove()) return;
      const end = Number(el.dataset.count);
      const decimals = Number(el.dataset.decimals || 0);
      const start = decimals ? end - .8 : 0;
      const duration = 620;
      const t0 = performance.now();
      const step = now => {
        if (!canMove()) { el.textContent = end.toFixed(decimals); return; }
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = (start + (end - start) * eased).toFixed(decimals);
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = end.toFixed(decimals);
      };
      requestAnimationFrame(step);
    }), { threshold: .15 });
    counters.forEach(el => countObserver.observe(el));
  }

  // Interactive "Imagine Your Private AI" Scenario Playground.
  document.querySelectorAll('[data-playground]').forEach(playground => {
    const tabs = [...playground.querySelectorAll('[role="tab"]')];
    const panels = [...playground.querySelectorAll('[role="tabpanel"]')];
    if (!tabs.length || !panels.length) return;
    const activate = (tab, userInitiated = false) => {
      const targetId = tab.getAttribute('aria-controls');
      tabs.forEach(t => {
        const active = t === tab;
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
      });
      panels.forEach(panel => {
        const match = panel.id === targetId;
        panel.hidden = !match;
        if (match && userInitiated) {
          animate(panel, [{ opacity: .25, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 420 });
        }
      });
      if (userInitiated) {
        emitSound('tick');
      }
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab, true));
      tab.addEventListener('keydown', event => {
        let next = -1;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        if (next >= 0) {
          event.preventDefault();
          tabs[next].focus();
          activate(tabs[next], true);
        }
      });
    });
  });

  // Interactive Free Private AI Blueprint Builder (zero-obligation software lead magnet).
  document.querySelectorAll('[data-blueprint]').forEach(builder => {
    const state = { who: 'solo', job: 'docs', place: 'onsite', privacy: 'standard' };
    const titleEl = builder.querySelector('[data-bp-title]');
    const badgeEl = builder.querySelector('[data-bp-badge]');
    const summaryEl = builder.querySelector('[data-bp-summary]');
    const listEl = builder.querySelector('[data-bp-list]');
    const sendEl = builder.querySelector('[data-bp-send]');
    const copyBtn = builder.querySelector('[data-bp-copy]');
    const labels = {
      who: { solo: 'Individual setup', team: 'Small team (2 to 15 people)', org: 'Larger or technical team' },
      job: { docs: 'Search & summarize private files', writing: 'Writing, research & daily work', workflows: 'Code & connected workflows' },
      place: { onsite: 'At my home or workplace', hosted: 'Hosted in a professional data center', unsure: 'Not decided yet' },
      privacy: { standard: 'Everyday privacy', strict: 'Confidential client or regulated files' }
    };

    // Every answer changes the result. Package prices match the published offer.
    const plan = {
      who: {
        solo: { name: 'Personal AI', layers: [0, 2], hardware: 'One quiet machine sized for one person.', training: 'One-on-one sessions using your own tasks.' },
        team: { name: 'Small-team AI', layers: [0, 1, 2], hardware: 'One shared system sized for 2 to 15 people.', training: 'Group sessions built around the tasks your team repeats.' },
        org: { name: 'Larger-team AI', layers: [0, 1, 2], hardware: 'A dedicated server sized for your user count, with redundancy scoped if you need it.', training: 'Sessions by role, plus handover documentation for whoever administers it.' }
      },
      job: {
        docs: { name: 'document search', first: 'Search and summarize the folders and PDFs you choose, with sources you can check.', next: 'Pick a folder of typical files and three questions you want answered from it.' },
        writing: { name: 'writing and research', first: 'Draft, edit and research with your own notes and examples as the guide.', next: 'Pick three pieces of recent writing and one task that eats up your week.' },
        workflows: { name: 'connected workflows', first: 'Connect one repeated task to your existing tools, with a person approving each action.', next: 'Write down one repeated task, step by step, and the tools it touches.' }
      },
      place: {
        onsite: { name: 'at your place', badge: 'On-premises', text: 'Installed at your home or office, with no hosting charge from me.' },
        hosted: { name: 'in a data center', badge: 'Hosted', text: 'Your hardware runs in a professional data center with physical security, fire suppression and a backup generator, plus private remote access. Hosting runs $1,500 to $2,950 a month.' },
        unsure: { name: 'location to be decided', badge: 'Location open', text: 'We compare your place and a professional data center on cost, noise, power and access before you buy anything.' }
      },
      privacy: {
        standard: 'Processing starts local. Any outside service stays off until you approve it.',
        strict: 'Outside services off, access limited by person, and written records of where files, logs and backups live.'
      }
    };

    const packageFor = () => {
      if (state.who === 'solo') return 'the Launch package, from $12,000 for setup and training.';
      if (state.who === 'team') return 'the Launch package, from $12,000 for up to five users, or Scale, from $28,000 for a bigger team.';
      if (state.privacy === 'strict' || state.job === 'workflows') return 'a comparison of Scale, from $28,000, and Sovereign, from $50,000 with redundant hardware and deeper integration.';
      return 'the Scale package, from $28,000 for setup and training.';
    };

    const compose = () => {
      const who = plan.who[state.who];
      const job = plan.job[state.job];
      const place = plan.place[state.place];
      return {
        title: `${who.name} for ${job.name}, ${place.name}`,
        badge: state.privacy === 'strict' ? `${place.badge} / Confidential` : place.badge,
        summary: `Best starting point: ${packageFor()} Hardware is quoted separately.`,
        layers: who.layers,
        items: [
          `Hardware: ${who.hardware} You approve the quote and own it outright.`,
          `Location: ${place.text}`,
          `First job: ${job.first}`,
          `Data: ${plan.privacy[state.privacy]}`,
          `Training: ${who.training}`,
          `Next step: ${job.next}`
        ]
      };
    };

    const formatPlain = data => [
      'Private AI Blueprint',
      data.title,
      '',
      'Your answers',
      `- Users: ${labels.who[state.who]}`,
      `- Main job: ${labels.job[state.job]}`,
      `- Location: ${labels.place[state.place]}`,
      `- Data: ${labels.privacy[state.privacy]}`,
      '',
      'Your plan',
      data.summary,
      ...data.items.map(item => `- ${item}`),
      '',
      'Talk it through: https://calendly.com/groktech or contact@groktech.xyz'
    ].join('\n');

    let latestPlain = '';
    const render = (userTriggered = false) => {
      const data = compose();
      latestPlain = formatPlain(data);
      if (titleEl) titleEl.textContent = data.title;
      if (badgeEl) badgeEl.textContent = data.badge;
      if (summaryEl) summaryEl.textContent = data.summary;
      if (listEl) {
        listEl.replaceChildren(...data.items.map(text => {
          const li = document.createElement('li');
          li.textContent = text;
          return li;
        }));
      }
      if (sendEl) {
        const subject = encodeURIComponent(`Private AI Blueprint: ${data.title}`);
        const body = encodeURIComponent(`Hi,\n\nHere is the starting blueprint I put together on groktech.xyz:\n\n${latestPlain}\n\nHere is a bit more about what I want AI to help with:\n`);
        sendEl.href = `mailto:contact@groktech.xyz?subject=${subject}&body=${body}`;
      }
      if (userTriggered) {
        emitSound('tick');
        const result = builder.querySelector('.bp-result');
        if (result) { result.classList.remove('is-tracing'); void result.offsetWidth; result.classList.add('is-tracing'); }
        const card = builder.querySelector('.bp-result');
        if (card) animate(card, [{ opacity: .65, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 320 });
      }
    };

    builder.querySelectorAll('[data-bp-group]').forEach(group => {
      const key = group.dataset.bpGroup;
      const buttons = [...group.querySelectorAll('button[data-bp-value]')];
      buttons.forEach(btn => {
        btn.addEventListener('click', () => {
          state[key] = btn.dataset.bpValue;
          buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
          render(true);
        });
      });
    });

    // The Clipboard API can be missing or refused, so fall back to a selection copy.
    const copyText = async text => {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        const field = document.createElement('textarea');
        field.value = text;
        field.readOnly = true;
        field.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.append(field);
        field.select();
        let copied = false;
        try { copied = document.execCommand('copy'); } catch {}
        field.remove();
        copyBtn.focus({ preventScroll: true });
        return copied;
      }
    };
    if (copyBtn) {
      let resetTimer = 0;
      copyBtn.addEventListener('click', async () => {
        clearTimeout(resetTimer);
        const copied = await copyText(latestPlain);
        copyBtn.classList.toggle('is-copied', copied);
        copyBtn.textContent = copied ? 'Blueprint copied ✓' : 'Copy failed. Try email.';
        if (status) status.textContent = copied ? 'Private AI blueprint copied to clipboard.' : 'Copy failed. Use the email link to send the blueprint instead.';
        if (copied) emitSound('copy');
        resetTimer = setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          copyBtn.textContent = 'Copy blueprint';
        }, 2600);
      });
    }

    render(false);
  });

  // Playful cursor-glancing eyes on the smiling conversation card.
  document.querySelectorAll('.conversation-note').forEach(card => {
    const eyes = card.querySelector('.smile-eyes');
    if (!eyes) return;
    card.addEventListener('pointermove', event => {
      if (!fine.matches || !canMove() || event.pointerType === 'touch') return;
      const rect = card.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - .5) * 2));
      const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - .5) * 2));
      eyes.style.transform = `translate(${(nx * 2.1).toFixed(2)}px, ${(ny * 1.6).toFixed(2)}px)`;
    }, { passive: true });
    card.addEventListener('pointerleave', () => { eyes.style.transform = ''; });
  });

  if (!location.hash) document.querySelectorAll('h1>span').forEach((el, index) => animate(el, [{ opacity: 0, transform: 'translateY(25px)' }, { opacity: 1, transform: 'none' }], { duration: 1200, delay: index * 140, fill: 'backwards' }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { animations.forEach(a => a.cancel()); animations.clear(); }
    else requestScene();
  });
})();
