/** Shared controls for the standalone case and the portfolio reader. */
export function mountIconLab(root) {
  const $ = (s) => root.querySelector(s),
    all = (s) => [...root.querySelectorAll(s)];
  const contents = $('#contents'),
    photo = $('#photo'),
    image = photo.querySelector('img');
  all('section').forEach((s, i) => {
    const a = document.createElement('a');
    a.href = '#' + s.id;
    a.innerHTML = '<i>' + String(i + 1).padStart(2, '0') + '</i>' + s.dataset.title;
    a.onclick = () => contents.close();
    $('nav').append(a);
  });
  all('.folio button').forEach((b) => (b.onclick = () => contents.showModal()));
  all('dialog').forEach((d) => {
    d.querySelector('button').onclick = () => d.close();
    d.addEventListener('click', (e) => {
      if (e.target === d) d.close();
    });
  });
  all('[data-photo]').forEach(
    (btn) =>
      (btn.onclick = () => {
        image.src = (
          btn.querySelector('img') ||
          $('#screens').content.querySelector('[data-id="' + btn.dataset.photo + '"]')
        ).src;
        image.alt = btn.dataset.name;
        photo.querySelector('b').textContent = btn.dataset.name;
        image.classList.remove('large');
        photo.showModal();
        $('.viewport').scrollTo(0, 0);
      }),
  );
  image.onclick = (e) => {
    const box = image.getBoundingClientRect(),
      fx = (e.clientX - box.x) / box.width,
      fy = (e.clientY - box.y) / box.height;
    if (image.classList.toggle('large')) {
      const v = $('.viewport');
      v.scrollTo(
        image.width * (e.detail ? fx : 0.5) - v.clientWidth / 2,
        image.height * (e.detail ? fy : 0.5) - v.clientHeight / 2,
      );
    }
  };
  image.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      image.click();
    }
  };
  const cycles = new Map();
  const cycleObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const cycle = cycles.get(entry.target);
      if (entry.isIntersecting && entry.intersectionRatio >= 0.25) cycle.start();
      else cycle.stop();
    }
  }, { threshold: [0, 0.25] });
  function choice(selector, apply) {
    const group = $(selector);
    const list = all(selector + ' button');
    let index = list.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
    let timer;
    const delay = selector === '.versions' ? 2500 : selector === '.sizes' ? 5000 : 4500;
    function select(i) {
      index = i;
      list.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
      apply(i, list[i]);
    }
    function schedule(wait = delay) {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!document.hidden && !motionPreference.matches && !photo.open && !contents.open)
          select((index + 1) % list.length);
        schedule();
      }, wait);
    }
    list.forEach((item, i) => {
      item.onclick = () => {
        select(i);
        schedule(8000);
      };
    });
    cycles.set(group, { start: schedule, stop: () => clearTimeout(timer) });
    cycleObserver.observe(group);
  }
  choice('.spec', (i) => ($('.blueprint').dataset.which = i));
  choice('.decisions', (i) => ($('.annotated').dataset.focus = String(i)));
  const projections = [
    { w: 32, label: '方形', ratio: '1 ∶ 1' },
    { w: 48, label: '矩形', ratio: '3 ∶ 2' },
  ];
  function showRun(i) {
    const { w, label, ratio } = projections[i],
      x = 350 - w * 5,
      r = 350 + w * 5,
      d = r + 42;
    all('.sheet-rect').forEach((el) => {
      el.setAttribute('width', w * 10);
      el.setAttribute('x', x);
    });
    $('#measure-h').setAttribute(
      'd',
      'M' +
        x +
        ' 104V63M' +
        r +
        ' 104V63M' +
        x +
        ' 77H318M382 77H' +
        r +
        'M' +
        x +
        ' 77l10-5m-10 5 10 5M' +
        r +
        ' 77l-10-5m10 5-10 5',
    );
    $('#measure-v').setAttribute('transform', 'translate(' + (r - 590) + ' 0)');
    $('#measure-height').setAttribute('x', d);
    $('#measure-width').textContent = w;
    $('#knobs').setAttribute(
      'd',
      [x, r]
        .flatMap((a) => [120, 440].map((b) => 'M' + (a - 6) + ' ' + (b - 6) + 'h12v12h-12Z'))
        .join(''),
    );
    $('#canvas-tag').textContent = w + ' × 32　/　' + ratio;
    $('#canvas-note').textContent = label + '画布 · ' + w + ' × 32';
    $('#canvas-desc').textContent = w + ' × 32 画布比例示意，中心的相机为手绘图形。';
  }
  choice('.runs', showRun);
  const opinions = [
    'A 的两排日期点只相隔 1 个设计单位。缩到 16 px，行间的空隙不到 1 px，我会先去掉一排点。',
    $('#judgment').textContent,
    'C 的对勾适合表示「已完成」。如果三个候选都在强调完成状态，我会把「点击后仅查看日历」写进需求再生成。',
  ];
  choice('.choices', (i) => {
    $('#judgment').textContent = opinions[i];
    $('#study-preview').setAttribute('href', ['#dates', '#draft', '#check'][i]);
  });
  const sizeTips = [
    '16 px · 看两个日期点能否分开，与外框之间是否还有空隙。',
    '24 px · 看两个点在分隔线和底边之间是否居中。',
    '32 px · 对比旁边的文件夹和提醒图标，检查深浅背景上的视觉重量。',
  ];
  choice('.sizes', (i, b) => {
    all('.tools').forEach((t) => t.style.setProperty('--sz', parseInt(b.textContent) + 'px'));
    $('#size-tip').textContent = sizeTips[i];
  });
  choice('.versions', (i) =>
    all('.tools .new use').forEach((u) => u.setAttribute('href', i ? '#cal' : '#draft')),
  );
  $('.compare input').oninput = (e) =>
    $('.compare').style.setProperty('--pos', e.target.value + '%');
  // Both demos start on their own. A reader can pause either one independently.
  const demoStages = all('#motion .stage');
  const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  function setDemoMode(button, paused, manual) {
    button.toggleAttribute('data-paused', paused);
    button.toggleAttribute('data-manual', manual);
    const name = button.id === 'morph' ? '菜单变形' : '收藏反馈';
    const action = (paused ? '继续' : '暂停') + name + '演示';
    button.setAttribute('aria-label', action);
    button.setAttribute('title', action);
  }
  function resetDemos() {
    demoStages.forEach((stage) =>
      setDemoMode(stage.querySelector('button'), !!motionPreference?.matches, false),
    );
  }
  resetDemos();
  motionPreference?.addEventListener?.('change', resetDemos);
  demoStages.forEach((stage) => {
    const button = stage.querySelector('button');
    button.addEventListener('click', () =>
      setDemoMode(button, !button.hasAttribute('data-paused'), true),
    );
  });
  let observer;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          entry.target.toggleAttribute('data-offscreen', !entry.isIntersecting);
      },
      { threshold: 0 },
    );
    demoStages.forEach((stage) => observer.observe(stage));
  }
  function syncVisibility() {
    (root.host || document.documentElement).toggleAttribute('data-suspended', document.hidden);
  }
  syncVisibility();
  document.addEventListener('visibilitychange', syncVisibility);

  return () => {
    cycleObserver.disconnect();
    cycles.forEach((cycle) => cycle.stop());
    motionPreference?.removeEventListener?.('change', resetDemos);
    observer?.disconnect();
    document.removeEventListener('visibilitychange', syncVisibility);
  };
}
