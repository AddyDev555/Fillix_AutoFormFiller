console.log("✅ Content script loaded and running");

// ✅ Wait for dynamic forms (React / Angular / SPA pages)
function collectInputs() {
  const inputs = document.querySelectorAll("input, textarea, select");

  const inputNames = [...inputs]
    .map(input => input.name || input.id || input.placeholder)
    .filter(Boolean);

  console.log("Extracted Input Names:", inputNames);

  if (inputNames.length > 0) {
    chrome.runtime.sendMessage({
      type: "FORM_INPUT_NAMES",
      data: inputNames
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.error("Error sending message:", chrome.runtime.lastError);
      } else {
        console.log("✅ Sent extracted input names to background");
      }
    });
  }
}

// Run immediately & also after DOM changes
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', collectInputs);
} else {
  collectInputs();
}

setTimeout(collectInputs, 1000); // for late-loaded forms
setTimeout(collectInputs, 2000); // additional delay for slower forms

// ✅ CRITICAL: Respond to ALL messages to prevent port closure
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("📨 Content script received message:", message);

  // Handle TEST messages
  if (message.type === "TEST") {
    console.log("✅ Content script responding to TEST");
    sendResponse({ status: "content_script_alive" });
    return true;
  }

  // Handle autofill
  if (message.type === "AUTOFILL_FIELDS") {
    console.log("🔄 Starting autofill process...");
    const fields = message.data;
    
    if (!fields || fields.length === 0) {
      console.warn("⚠️ No fields provided for autofill");
      sendResponse({ status: "error", message: "No fields to fill" });
      return true;
    }

    console.log("Fields to fill:", fields);

    let filledCount = 0;
    const results = [];

    fields.forEach(({ input, value }) => {
      console.log(`Attempting to fill: ${input} = ${value}`);

      // ✅ Stronger selector logic - try exact matches first
      const selectors = [
        `input[name="${input}"]`,
        `input[id="${input}"]`,
        `input[placeholder="${input}"]`,
        `textarea[name="${input}"]`,
        `textarea[id="${input}"]`,
        `select[name="${input}"]`,
        `select[id="${input}"]`,
        // Partial matches as fallback
        `input[name*="${input}"]`,
        `input[id*="${input}"]`,
        `textarea[name*="${input}"]`,
        `textarea[id*="${input}"]`
      ];

      let el = null;
      let usedSelector = "";
      
      for (const selector of selectors) {
        try {
          el = document.querySelector(selector);
          if (el) {
            usedSelector = selector;
            break;
          }
        } catch (e) {
          console.warn("Invalid selector:", selector);
        }
      }

      if (!el) {
        console.warn(`❌ Element not found for: ${input}`);
        results.push({ input, status: "not_found" });
        return;
      }

      console.log(`✅ Found element with: ${usedSelector}`, el);

      try {
        // ✅ Set value using native setter for React compatibility
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          "value"
        )?.set;
        
        const nativeTextAreaValueSetter = Object.getOwnPropertyDescriptor(
          window.HTMLTextAreaElement.prototype,
          "value"
        )?.set;

        // Use native setter
        if (el.tagName === "TEXTAREA" && nativeTextAreaValueSetter) {
          nativeTextAreaValueSetter.call(el, value);
        } else if (el.tagName === "INPUT" && nativeInputValueSetter) {
          nativeInputValueSetter.call(el, value);
        } else {
          el.value = value;
        }

        // Trigger all necessary events
        el.dispatchEvent(new Event("input", { bubbles: true, cancelable: true }));
        el.dispatchEvent(new Event("change", { bubbles: true, cancelable: true }));
        el.dispatchEvent(new Event("blur", { bubbles: true }));
        el.dispatchEvent(new InputEvent("input", { bubbles: true, data: value }));
        
        // Focus and blur to trigger validation
        el.focus();
        setTimeout(() => el.blur(), 50);

        filledCount++;
        results.push({ input, status: "success", value });
        console.log(`✅ Successfully filled: ${input} = ${value}`);

      } catch (error) {
        console.error(`❌ Error filling ${input}:`, error);
        results.push({ input, status: "error", error: error.message });
      }
    });

    console.log(`🎉 Autofill complete: ${filledCount}/${fields.length} fields filled`);
    
    sendResponse({ 
      status: "autofill_complete", 
      filled: filledCount,
      total: fields.length,
      results: results
    });
    
    return true;
  }

  // Default response for unknown message types
  sendResponse({ status: "unknown_message_type" });
  return true;
});

console.log("✅ Content script message listener registered");