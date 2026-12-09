/* Show Hive profile photos beside standalone account names. */
(function () {
  'use strict';
  if (window.MDEHiveAvatars) return;
  window.MDEHiveAvatars = true;

  const style = document.createElement('style');
  style.textContent = '.mde-hive-avatar{display:inline-block;width:24px;height:24px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:6px;background:#e8d9ed;flex:none}.mde-hive-avatar[hidden]{display:none}.appbar-account-btn .mde-hive-avatar{width:26px;height:26px}';
  document.head.appendChild(style);

  const excluded = 'script,style,textarea,input,select,option,pre,code,svg,[contenteditable],.mde-hive-avatar';
  function update(element) {
    if (!(element instanceof Element) || element.closest(excluded)) return;
    // Only decorate single text-node labels: never split text or alter controls.
    const texts = Array.from(element.childNodes).filter(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    if (texts.length !== 1 || Array.from(element.children).some(child => !child.classList.contains('mde-hive-avatar'))) return;
    const match = texts[0].textContent.trim().match(/^@([a-z][a-z0-9.-]{2,15})(?:\s*[▼▾])?$/i);
    const old = element.querySelector(':scope > .mde-hive-avatar');
    if (!match) { if (old) old.remove(); return; }
    const username = match[1].toLowerCase();
    if (old && old.dataset.username === username) return;
    if (old) old.remove();
    const image = document.createElement('img');
    image.className = 'mde-hive-avatar';
    image.dataset.username = username;
    image.alt = '';
    image.width = 24;
    image.height = 24;
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.onerror = function () { image.hidden = true; };
    image.src = 'https://images.hive.blog/u/' + encodeURIComponent(username) + '/avatar/small';
    element.insertBefore(image, texts[0]);
  }
  function scan(node) {
    if (node.nodeType === Node.TEXT_NODE) { update(node.parentElement); return; }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    update(node);
    node.querySelectorAll('*').forEach(update);
  }
  function start() {
    scan(document.body);
    new MutationObserver(records => records.forEach(record => {
      if (record.type === 'characterData') scan(record.target);
      else {
        update(record.target);
        record.addedNodes.forEach(scan);
      }
    })).observe(document.body, { subtree: true, childList: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
