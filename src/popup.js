"use strict";

var stateEl = document.getElementById("profile-state");
var statusEl = document.getElementById("status");
var fillBtn = document.getElementById("fill");
var profile = null;

function setStatus(text, isError) {
  statusEl.textContent = text;
  statusEl.className = "status" + (isError ? " error" : "");
}

chrome.storage.local.get("profile", function (data) {
  profile = (data && data.profile) || null;
  var hasData = profile && Object.keys(profile).some(function (k) {
    return k !== "customFields" && profile[k];
  });
  if (hasData) {
    var who = profile.fullName || profile.email || "مشخصات ذخیره شده";
    stateEl.textContent = "مشخصات آماده است: " + who;
  } else {
    stateEl.textContent = "هنوز مشخصاتی ذخیره نکردی؛ اول «ویرایش مشخصات من» رو بزن.";
    fillBtn.disabled = true;
  }
});

document.getElementById("open-options").addEventListener("click", function () {
  chrome.runtime.openOptionsPage();
});

fillBtn.addEventListener("click", async function () {
  setStatus("در حال پر کردن فرم…");
  try {
    var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    var tab = tabs[0];
    if (!tab || !/^https?:/.test(tab.url || "")) {
      setStatus("این صفحه قابل پر کردن نیست؛ روی یه سایت معمولی امتحان کن.", true);
      return;
    }
    // Inject mapping + content logic into the active tab only (activeTab).
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["src/mapping.js", "src/content.js"]
    });
    var overwrite = document.getElementById("overwrite").checked;
    var results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: function (p, ow) { return window.__smartProfileAutofillFill(p, ow); },
      args: [profile, overwrite]
    });
    var r = results && results[0] && results[0].result;
    if (!r) { setStatus("پاسخی از صفحه نیومد؛ دوباره امتحان کن.", true); return; }
    if (r.filled > 0) {
      setStatus(r.filled + " فیلد پر شد ✓" +
        (r.skippedExisting ? " (" + r.skippedExisting + " فیلد چون از قبل پر بود دست نخورد)" : ""));
    } else if (r.candidates > 0) {
      setStatus("فیلدهای فرم از قبل پر بودن؛ اگه می‌خوای عوض بشن، بازنویسی رو روشن کن.");
    } else {
      setStatus("فیلد قابل شناسایی‌ای توی این صفحه پیدا نشد.");
    }
  } catch (err) {
    setStatus("نشد: " + (err && err.message ? err.message : err), true);
  }
});
