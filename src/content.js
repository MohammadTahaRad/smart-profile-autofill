/*
 * Injected on demand (activeTab + scripting) when the user clicks
 * "فرم رو پر کن" in the popup. Defines window.__smartProfileAutofillFill,
 * which the popup then calls with the saved profile.
 * Nothing here runs on page load and nothing is sent anywhere.
 */
(function () {
  "use strict";
  if (window.__smartProfileAutofillFill) return;
  var M = window.SmartAutofillMapping;
  if (!M) return;

  function labelText(el) {
    var parts = [];
    if (el.id) {
      var lab = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
      if (lab) parts.push(lab.textContent);
    }
    var wrap = el.closest("label");
    if (wrap) parts.push(wrap.textContent);
    var labelledBy = el.getAttribute("aria-labelledby");
    if (labelledBy) {
      labelledBy.split(/\s+/).forEach(function (id) {
        var node = document.getElementById(id);
        if (node) parts.push(node.textContent);
      });
    }
    return parts.join(" ").trim();
  }

  function isVisible(el) {
    var style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    var rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  // Use the native value setter so React/Vue controlled inputs notice.
  function setValue(el, value) {
    var proto = el.tagName === "TEXTAREA"
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
    var setter = Object.getOwnPropertyDescriptor(proto, "value").set;
    setter.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function highlight(el) {
    var old = el.style.outline;
    el.style.outline = "2px solid #16a34a";
    setTimeout(function () { el.style.outline = old; }, 1600);
  }

  window.__smartProfileAutofillFill = function (profile, overwrite) {
    // Derived values (split name/date, ASCII digits) fill more form layouts.
    profile = M.deriveProfile ? M.deriveProfile(profile) : (profile || {});
    var result = { filled: 0, skippedExisting: 0, candidates: 0, keys: [] };
    var elements = document.querySelectorAll("input, textarea, select");

    elements.forEach(function (el) {
      if (el.disabled || el.readOnly || !isVisible(el)) return;
      var descriptor = {
        autocomplete: el.getAttribute("autocomplete") || "",
        type: (el.getAttribute("type") || (el.tagName === "TEXTAREA" ? "textarea" : "text")).toLowerCase(),
        name: el.getAttribute("name") || "",
        id: el.id || "",
        placeholder: el.getAttribute("placeholder") || "",
        label: labelText(el),
        ariaLabel: el.getAttribute("aria-label") || ""
      };
      if (M.isSensitive(descriptor)) return;

      var key = M.matchField(descriptor);
      var value = key ? profile[key] : "";
      if (!value) {
        var custom = M.matchCustomField(descriptor, profile.customFields || []);
        if (custom) { key = "custom:" + custom.label; value = custom.value; }
      }
      if (!key || !value) return;
      result.candidates++;

      if (el.tagName === "SELECT") {
        var options = Array.prototype.map.call(el.options, function (o) {
          return { text: o.text, value: o.value };
        });
        var idx = M.findOptionIndex(options, value);
        if (idx === -1) return;
        if (el.selectedIndex > 0 && el.value && !overwrite) {
          result.skippedExisting++; return;
        }
        el.selectedIndex = idx;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        if (el.value && el.value.trim() && !overwrite) {
          result.skippedExisting++; return;
        }
        setValue(el, value);
      }
      result.filled++;
      result.keys.push(key);
      highlight(el);
    });
    return result;
  };
})();
