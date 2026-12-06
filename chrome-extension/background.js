chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "translate-to-darija",
    title: "Translate \"%s\" to Darija",
    contexts: ["selection"]
  });

  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "translate-to-darija" && info.selectionText) {
    if (tab && tab.id) {
      chrome.sidePanel.open({ tabId: tab.id });
    }
    chrome.storage.local.set({
      pendingText: info.selectionText.trim(),
      pendingTimestamp: Date.now()
    });
  }
});