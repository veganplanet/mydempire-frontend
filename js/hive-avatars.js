/* Add Hive profile pictures to displayed @mentions, including live updates. */
(function () {
  'use strict';
  if (window.MDEHiveAvatars) return;
  window.MDEHiveAvatars = true;

  const style = document.createElement('style');
  style.textContent = '.mde-hive-avatar{display:inline-block;width:24px;height:24px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:6px;background:#e8d9ed;flex:none}.mde-hive-avatar[hidden]{display:none}.appbar-account-btn .mde-hive-avatar{width:26px;height:26px}';
  document.head.appendChild(style);

  const excluded = 'script,style,textarea,input,select,option,pre,code,svg,[contenteditable],.mde-hive-mention';
  const mention = /(^|[^a-z0-9_@./-])@([a-z][a-z0-9.-]{1,14}[a-z0-9])(?=$|[^a-z0-9_.-])/gi;

  function decorate(node) {
    const parent = node.parentElement;
    if (!parent || parent.closest(excluded) || !node.data.includes('@')) return;
    // Addresses and URLs should remain plain text.
    if (/\b(?:https?:\/\/|www\.)\S*@|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(node.data)) return;
    mention.lastIndex = 0;
    const matches = Array.from(node.data.matchAll(mention));
    if (!matches.length) return;
    const fragment = document.createDocumentFragment();
    let last = 0;
    for (const match of matches) {
      const start = match.index + match[1].length;
      fragment.append(node.data.slice(last, start));
      const wrapper = document.createElement('span');
      wrapper.className = 'mde-hive-mention';
      const img = document.createElement('img');
      img.className = 'mde-hive-avatar';
      img.alt = '';
      img.width = 24;
      img.height = 24;
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.onerror = function () { img.hidden = true; };
      img.src = 'https://images.hive.blog/u/' + encodeURIComponent(match[2].toLowerCase()) + '/avatar/small';
      wrapper.append(img, '@' + match[2]);
      fragment.append(wrapper);
      last = start + match[2].length + 1;
    }
    fragment.append(node.data.slice(last));
    node.replaceWith(fragment);
  }
  function scan(node) {
    if (node.nodeType === Node.TEXT_NODE) { decorate(node); return; }
    if (node.nodeType !== Node.ELEMENT_NODE || node.closest(excluded)) return;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach(decorate);
  }
  function start() {
    scan(document.body);
    new MutationObserver(records => records.forEach(record => {
      if (record.type === 'characterData') scan(record.target);
      else record.addedNodes.forEach(scan);
    })).observe(document.body, { subtree: true, childList: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
