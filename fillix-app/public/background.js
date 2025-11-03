let extractedInputs = [];

console.log("🚀 Background script loaded");

// ✅ Helper function to ensure content script is injected
async function ensureContentScriptInjected(tabId) {
  try {
    // Test if content script is already loaded with a short timeout
    await Promise.race([
      chrome.tabs.sendMessage(tabId, { type: "TEST" }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 500))
    ]);
    console.log("✅ Content script already loaded");
    return true;
  } catch (error) {
    console.log("⚠️ Content script not responding, injecting manually...");
    try {
      // Check if we can inject (some pages like chrome:// don't allow it)
      const tab = await chrome.tabs.get(tabId);
      if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
        console.error("❌ Cannot inject into chrome:// or extension pages");
        return false;
      }

      await chrome.scripting.executeScript({
        target: { tabId: tabId },
        files: ['content.js']
      });
      console.log("✅ Content script injected successfully");
      
      // Wait for initialization
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Verify injection worked
      try {
        await chrome.tabs.sendMessage(tabId, { type: "TEST" });
        console.log("✅ Content script verified working");
        return true;
      } catch (verifyError) {
        console.error("❌ Content script injected but not responding");
        return false;
      }
    } catch (injectError) {
      console.error("❌ Failed to inject content script:", injectError);
      return false;
    }
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("📨 Background received:", message);

  // ✅ Store input names sent from content script
  if (message.type === "FORM_INPUT_NAMES") {
    extractedInputs = message.data;
    console.log("💾 Stored input names:", extractedInputs);

    // Notify popup/sidepanel about updated inputs
    chrome.runtime.sendMessage({
      type: "UPDATE_INPUTS",
      data: extractedInputs,
    }).catch(err => {
      console.log("ℹ️ Popup not available:", err.message);
    });

    sendResponse({ status: "inputs_received" });
    return true;
  }

  // ✅ Provide stored inputs to popup / UI
  if (message.type === "GET_INPUTS") {
    console.log("📤 Sending inputs to requester:", extractedInputs);
    sendResponse(extractedInputs);
    return true;
  }

  // ✅ Autofill request from popup → send to content script
  if (message.type === "AUTOFILL_FIELDS") {
    console.log("🔄 Autofill triggered with", message.data.length, "fields");

    (async () => {
      try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        
        if (!tabs || tabs.length === 0) {
          console.error("❌ No active tab found");
          sendResponse({ status: "error", message: "No active tab found" });
          return;
        }

        const tabId = tabs[0].id;
        const tabUrl = tabs[0].url;
        console.log("📍 Target tab:", tabId, tabUrl);

        // Check if it's a restricted page
        if (tabUrl.startsWith('chrome://') || tabUrl.startsWith('chrome-extension://')) {
          console.error("❌ Cannot autofill on chrome:// pages");
          sendResponse({ status: "error", message: "Cannot autofill on this page" });
          return;
        }

        // Ensure content script is loaded
        console.log("🔍 Checking content script status...");
        const isInjected = await ensureContentScriptInjected(tabId);
        
        if (!isInjected) {
          console.error("❌ Content script not available");
          sendResponse({ status: "error", message: "Content script not available. Try refreshing the page." });
          return;
        }

        console.log("📨 Sending autofill message to content script...");

        // Send message to content script with timeout
        const response = await Promise.race([
          chrome.tabs.sendMessage(tabId, {
            type: "AUTOFILL_FIELDS",
            data: message.data
          }),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error("Content script timeout")), 5000)
          )
        ]);

        console.log("✅ Autofill complete:", response);
        sendResponse({ status: "success", response });

      } catch (error) {
        console.error("❌ Autofill error:", error);
        sendResponse({ 
          status: "error", 
          message: error.message || "Unknown error occurred" 
        });
      }
    })();

    return true; // Keep message channel open
  }

  return false;
});

// Listen for tab updates
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    console.log("🔄 Tab loaded:", tab.url);
  }
});