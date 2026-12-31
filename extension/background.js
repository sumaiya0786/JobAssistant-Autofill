// Open an explicitly requested application and fill only on the requested origin.
// No submission, no background filling of arbitrary pages.
chrome.runtime.onInstalled.addListener(() => chrome.storage.local.set({onboarded:true}));
chrome.runtime.onMessage.addListener((message,sender,sendResponse) => {
  if (message?.type !== "OPEN_APPLICATION") return;
  let url;
  try {
    url = new URL(String(message.url || "").trim());
    if (!["http:","https:"].includes(url.protocol) || url.username || url.password) throw new Error();
  } catch {
    sendResponse({ok:false,error:"Please enter a valid application URL."});
    return;
  }
  chrome.tabs.create({url:url.href}, tab => {
    if (chrome.runtime.lastError || !Number.isInteger(tab?.id)) {
      sendResponse({ok:false,error:"Could not open application."}); return;
    }
    sendResponse({ok:true,tabId:tab.id});
    waitForApplication(tab.id,url.origin);
  });
  return true;
});
function waitForApplication(tabId,expectedOrigin) {
  let started=false, timer;
  const cleanup=() => {
    clearTimeout(timer);
    chrome.tabs.onUpdated.removeListener(onUpdated);
    chrome.tabs.onRemoved.removeListener(onRemoved);
  };
  const onRemoved=id => {if(id===tabId) cleanup();};
  const send = async () => {
    if(started)return;
    started=true;
    cleanup();
    // document_idle may not have run yet. Retry only if no receiver exists.
    for(let i=0;i<5;i++) {
      try {
        const current=await chrome.tabs.get(tabId);
        if(!current?.url || new URL(current.url).origin!==expectedOrigin)return;
        await chrome.tabs.sendMessage(tabId,{type:"AUTO_FILL_APPLICATION",expectedOrigin});
        return;
      } catch {
        await new Promise(resolve=>setTimeout(resolve,350));
      }
    }
  };
  const onUpdated=(id,change)=>{if(id===tabId && change.status==="complete") send();};
  chrome.tabs.onUpdated.addListener(onUpdated);
  chrome.tabs.onRemoved.addListener(onRemoved);
  timer=setTimeout(cleanup,20000);
  chrome.tabs.get(tabId).then(tab=>{if(tab.status==="complete")send();}).catch(cleanup);
}
