// Right-click menu on pictures and on links to a PDF. The work itself happens in the side panel (panel.js).
const t = (k, ...a) => chrome.i18n.getMessage(k, a);
const KB = [20, 50, 100, 200];
const FORMATS = { jpeg: 'JPG', png: 'PNG', webp: 'WebP' };

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  chrome.contextMenus.removeAll(() => {
    const add = (o) => chrome.contextMenus.create({ contexts: ['image'], ...o });
    add({ id: 'root', title: 'Tuloza' });
    for (const kb of KB) add({ id: `kb:${kb}`, parentId: 'root', title: t('menuKb', String(kb)) });
    add({ id: 'line1', parentId: 'root', type: 'separator' });
    for (const [f, name] of Object.entries(FORMATS)) add({ id: `fmt:${f}`, parentId: 'root', title: t('menuSaveAs', name) });
    add({ id: 'line2', parentId: 'root', type: 'separator' });
    add({ id: 'open', parentId: 'root', title: t('menuOpen') });
    chrome.contextMenus.create({ id: 'pdf', title: t('menuPdf'), contexts: ['link'], targetUrlPatterns: ['*://*/*.pdf', '*://*/*.PDF', '*://*/*.pdf?*'] });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  // The panel may only be opened while the click is still fresh, so this comes first.
  if (tab?.windowId) chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
  chrome.storage.session.set({
    job: { id: crypto.randomUUID(), at: Date.now(), windowId: tab?.windowId, action: String(info.menuItemId), src: info.menuItemId === 'pdf' ? info.linkUrl : info.srcUrl, tabId: tab?.id ?? -1, frameId: info.frameId ?? 0 },
  });
});
