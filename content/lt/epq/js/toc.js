/* Dynamic floating table of contents for the EPQ pages.
 *
 * Builds a contents list from the h2/h3 headings that already have ids, then
 * highlights the section currently at the top of the viewport. Headings inside
 * collapsed <details> are left out because they are not visible until opened.
 */
(function () {
  function collectHeadings() {
    const content = document.querySelector('main');
    if (!content) return [];
    return Array.from(content.querySelectorAll('h2, h3'))
      .filter(h => !h.closest('details'))
      .map(h => {
        // The build normally supplies ids; this keeps the TOC working if a
        // heading ever arrives without one.
        if (!h.id) {
          h.id = h.textContent.trim().toLowerCase()
            .replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '');
        }
        return h;
      })
      .filter(h => h.id);
  }

  function buildList(headings) {
    const list = document.createElement('ul');
    list.className = 'toc-list';
    const entries = [];
    let lastH2 = null;

    for (const heading of headings) {
      const li = document.createElement('li');
      li.className = `toc-${heading.tagName.toLowerCase()}`;

      const link = document.createElement('a');
      link.href = `#${heading.id}`;
      link.textContent = heading.textContent;
      li.appendChild(link);
      entries.push({ heading, li, link });

      if (heading.tagName === 'H3' && lastH2) {
        let sublist = lastH2.querySelector('.toc-sublist');
        if (!sublist) {
          sublist = document.createElement('ul');
          sublist.className = 'toc-sublist';
          lastH2.appendChild(sublist);
        }
        sublist.appendChild(li);
      } else {
        list.appendChild(li);
        lastH2 = li;
      }
    }

    return { list, entries };
  }

  function init() {
    const toc = document.getElementById('toc');
    if (!toc) return;

    const headings = collectHeadings();
    if (headings.length === 0) {
      toc.hidden = true;
      return;
    }

    const title = document.createElement('div');
    title.className = 'toc-title';
    title.textContent = 'Contents';
    toc.appendChild(title);

    const { list, entries } = buildList(headings);
    toc.appendChild(list);

    const root = document.documentElement;
    const rootFontSize = parseFloat(getComputedStyle(root).fontSize) || 16;
    const sitebar = parseFloat(getComputedStyle(root).getPropertyValue('--sitebar')) || 2.75;
    // A little tolerance covers sub-pixel rounding after anchor navigation.
    const offset = (sitebar + 0.5) * rootFontSize + 2;

    let active = null;
    function setActive(entry) {
      if (active === entry) return;
      if (active) active.li.classList.remove('toc-active');
      active = entry;
      if (active) active.li.classList.add('toc-active');
    }

    // Make a clicked entry active immediately, rather than waiting for the
    // scroll event to land exactly on the heading.
    for (const entry of entries) {
      entry.link.addEventListener('click', () => setActive(entry));
    }

    function update() {
      let current = null;
      for (const entry of entries) {
        if (entry.heading.getBoundingClientRect().top <= offset) {
          current = entry;
        } else {
          break;
        }
      }
      setActive(current);
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
