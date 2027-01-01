/*
 * Pure field-mapping logic for Smart Profile Autofill.
 * Works in the browser (window.SmartAutofillMapping) and in Node (require),
 * so the matching rules can be unit-tested without a DOM.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SmartAutofillMapping = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  // Normalize English/Persian text for matching: lowercase, unify Arabic/Persian
  // letter variants, drop ZWNJ/diacritics/punctuation, split camelCase.
  function normalizeText(value) {
    if (!value) return "";
    return String(value)
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .toLowerCase()
      .replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/ة/g, "ه")
      .replace(/‌/g, " ").replace(/[ً-ٰٟ]/g, "")
      .replace(/[_\-./\\:;،,()[\]{}"'*#+|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Fields we must NEVER fill, whatever the profile contains.
  var SENSITIVE_AUTOCOMPLETE = [
    "current-password", "new-password", "one-time-code",
    "cc-number", "cc-csc", "cc-exp", "cc-exp-month", "cc-exp-year", "cc-type"
  ];
  var SENSITIVE_KEYWORDS = [
    "password", "passwd", "رمز عبور", "گذرواژه", "کلمه عبور",
    "otp", "one time code", "verification code", "کد تایید", "کد تأیید", "کد پیامکی",
    "captcha", "کپچا", "کد امنیتی",
    "card number", "شماره کارت", "cvv", "cvc", "شماره شبا", "iban"
  ];

  // Ordered most-specific first so e.g. "نام خانوادگی" wins over "نام",
  // and "کد پستی" / "کد ملی" win over generic code-like words.
  var FIELD_DEFS = [
    { key: "nationalId", autocomplete: ["national-id"],
      keywords: ["nationalid", "nationalcode", "national id", "national code", "کد ملی", "شماره ملی", "شناسه ملی"] },
    { key: "postalCode", autocomplete: ["postal-code"],
      keywords: ["postalcode", "postal code", "zip code", "zipcode", "کد پستی"] },
    // Split birth-date fields (many signup forms ask day/month/year apart);
    // values are derived from the saved birthDate by deriveProfile().
    { key: "birthDay", autocomplete: ["bday-day"],
      keywords: ["birth day", "day of birth", "روز تولد"] },
    { key: "birthMonth", autocomplete: ["bday-month"],
      keywords: ["birth month", "month of birth", "ماه تولد"] },
    { key: "birthYear", autocomplete: ["bday-year"],
      keywords: ["birth year", "year of birth", "سال تولد"] },
    { key: "birthDate", autocomplete: ["bday"],
      keywords: ["birthdate", "dateofbirth", "birth date", "date of birth", "birthday", "تاریخ تولد"] },
    { key: "fullName", autocomplete: ["name"],
      keywords: ["fullname", "full name", "your name", "نام و نام خانوادگی", "نام کامل"] },
    { key: "firstName", autocomplete: ["given-name"],
      keywords: ["firstname", "first name", "given name", "نام کوچک"] },
    { key: "lastName", autocomplete: ["family-name"],
      keywords: ["lastname", "last name", "family name", "surname", "نام خانوادگی", "فامیلی"] },
    { key: "email", autocomplete: ["email"], types: ["email"],
      keywords: ["confirm email", "repeat email", "email again", "تکرار ایمیل", "تایید ایمیل", "تأیید ایمیل",
        "emailaddress", "email", "e mail", "ایمیل", "پست الکترونیک", "پست الکترونیکی"] },
    { key: "phone", autocomplete: ["tel", "tel-national", "tel-country-code"], types: ["tel"],
      keywords: ["phonenumber", "mobilenumber", "phone", "mobile", "cellphone", "telephone", "تلفن", "موبایل", "شماره تماس", "تلفن همراه"] },
    { key: "username", autocomplete: ["username"],
      keywords: ["username", "user name", "نام کاربری"] },
    { key: "company", autocomplete: ["organization"],
      keywords: ["company", "organization", "organisation", "شرکت", "سازمان", "محل کار"] },
    { key: "jobTitle", autocomplete: ["organization-title"],
      keywords: ["jobtitle", "job title", "position", "سمت", "عنوان شغلی", "شغل"] },
    { key: "website", autocomplete: ["url"], types: ["url"],
      keywords: ["website", "web site", "homepage", "وب سایت", "وبسایت", "سایت شخصی"] },
    { key: "address", autocomplete: ["street-address", "address-line1", "address-line2"],
      keywords: ["address", "street", "آدرس", "نشانی", "خیابان"] },
    { key: "city", autocomplete: ["address-level2"],
      keywords: ["city", "town", "شهر"] },
    { key: "province", autocomplete: ["address-level1"],
      keywords: ["province", "state", "استان", "ایالت"] },
    { key: "country", autocomplete: ["country", "country-name"],
      keywords: ["country", "کشور"] },
    // Bare "نام" / "name" last: only reached when nothing more specific matched.
    { key: "fullName", autocomplete: [], keywords: ["name", "نام"] }
  ];

  var SKIP_TYPES = ["password", "file", "checkbox", "radio", "submit",
    "button", "reset", "image", "hidden", "search", "range", "color"];

  function descriptorText(d) {
    return normalizeText([d.name, d.id, d.placeholder, d.label, d.ariaLabel]
      .filter(Boolean).join(" "));
  }

  // The autocomplete attribute can carry several tokens, e.g.
  // "shipping postal-code" or "billing cc-number" (section/group tokens
  // first, the field token last). Compare token by token, never the
  // whole joined value.
  function autocompleteTokens(d) {
    return String(d.autocomplete || "").toLowerCase().split(/\s+/).filter(Boolean);
  }

  function isSensitive(d) {
    if ((d.type || "").toLowerCase() === "password") return true;
    var tokens = autocompleteTokens(d);
    for (var i = 0; i < tokens.length; i++) {
      if (SENSITIVE_AUTOCOMPLETE.indexOf(tokens[i]) !== -1) return true;
    }
    var text = descriptorText(d);
    return SENSITIVE_KEYWORDS.some(function (kw) {
      return text.indexOf(normalizeText(kw)) !== -1;
    });
  }

  /*
   * descriptor: {autocomplete, type, name, id, placeholder, label, ariaLabel}
   * Returns a profile key (e.g. "email") or null.
   * Priority: autocomplete attribute > input type > keyword match on text.
   */
  function matchField(d) {
    if (!d || isSensitive(d)) return null;
    var type = (d.type || "").toLowerCase();
    if (SKIP_TYPES.indexOf(type) !== -1) return null;

    var tokens = autocompleteTokens(d).filter(function (t) {
      return t !== "off" && t !== "on";
    });
    if (tokens.length) {
      for (var i = 0; i < FIELD_DEFS.length; i++) {
        for (var t = 0; t < tokens.length; t++) {
          if (FIELD_DEFS[i].autocomplete.indexOf(tokens[t]) !== -1) {
            return FIELD_DEFS[i].key;
          }
        }
      }
    }
    for (var j = 0; j < FIELD_DEFS.length; j++) {
      if (FIELD_DEFS[j].types && FIELD_DEFS[j].types.indexOf(type) !== -1) {
        return FIELD_DEFS[j].key;
      }
    }
    var text = " " + descriptorText(d) + " ";
    if (text.trim()) {
      for (var k = 0; k < FIELD_DEFS.length; k++) {
        var keywords = FIELD_DEFS[k].keywords;
        for (var m = 0; m < keywords.length; m++) {
          var kw = normalizeText(keywords[m]);
          // ASCII single words need word boundaries ("city" in "electricity"
          // must not match); Persian labels often attach to other words.
          var hit = /^[a-z0-9]+$/.test(kw)
            ? text.indexOf(" " + kw + " ") !== -1
            : text.indexOf(kw) !== -1;
          if (hit) return FIELD_DEFS[k].key;
        }
      }
    }
    return null;
  }

  // Custom user fields: [{label, value}] matched against the field's text.
  // The longest matching label wins, so a specific custom field such as
  // "نام خانوادگی" is not shadowed by a generic "نام" listed before it.
  function matchCustomField(d, customFields) {
    if (!d || isSensitive(d) || !customFields) return null;
    var text = descriptorText(d);
    if (!text) return null;
    var best = null;
    var bestLength = -1;
    for (var i = 0; i < customFields.length; i++) {
      var label = normalizeText(customFields[i] && customFields[i].label);
      if (label && text.indexOf(label) !== -1 && label.length > bestLength) {
        best = customFields[i];
        bestLength = label.length;
      }
    }
    return best;
  }

  // For <select>: find option index matching a value by value or visible text.
  function findOptionIndex(options, value) {
    var wanted = normalizeText(value);
    if (!wanted) return -1;
    for (var i = 0; i < options.length; i++) {
      if (normalizeText(options[i].value) === wanted ||
          normalizeText(options[i].text) === wanted) return i;
    }
    for (var j = 0; j < options.length; j++) {
      var text = normalizeText(options[j].text);
      var val = normalizeText(options[j].value);
      if ((text && (text.indexOf(wanted) !== -1 || wanted.indexOf(text) !== -1)) ||
          (val && val.indexOf(wanted) !== -1)) return j;
    }
    return -1;
  }

  // Persian (۰-۹) and Arabic-Indic (٠-٩) digits -> ASCII, for numeric fields
  // whose validators usually reject non-ASCII digits.
  function toAsciiDigits(value) {
    return String(value == null ? "" : value)
      .replace(/[۰-۹]/g, function (ch) { return String(ch.charCodeAt(0) - 0x06F0); })
      .replace(/[٠-٩]/g, function (ch) { return String(ch.charCodeAt(0) - 0x0660); });
  }

  /*
   * Enrich a saved profile with values a form may ask for in another shape
   * than the one saved, so one saved profile fills more form layouts:
   * - fullName <-> firstName/lastName (split or join as needed)
   * - birthDate -> birthDay / birthMonth / birthYear for split date fields
   * - numeric ids/codes/phone normalized to ASCII digits without separators
   * The saved profile itself is never modified.
   */
  function deriveProfile(profile) {
    var p = {};
    profile = profile || {};
    Object.keys(profile).forEach(function (k) { p[k] = profile[k]; });

    if (!p.fullName && (p.firstName || p.lastName)) {
      p.fullName = ((p.firstName || "") + " " + (p.lastName || "")).trim();
    }
    if (p.fullName && (!p.firstName || !p.lastName)) {
      var parts = String(p.fullName).trim().split(/\s+/);
      if (!p.firstName) p.firstName = parts[0] || "";
      if (!p.lastName) p.lastName = parts.slice(1).join(" ");
    }

    if (p.birthDate) {
      var m = toAsciiDigits(p.birthDate).trim()
        .match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
      if (m) {
        if (!p.birthYear) p.birthYear = m[1];
        if (!p.birthMonth) p.birthMonth = String(parseInt(m[2], 10));
        if (!p.birthDay) p.birthDay = String(parseInt(m[3], 10));
      }
    }

    ["nationalId", "postalCode"].forEach(function (k) {
      if (p[k]) p[k] = toAsciiDigits(p[k]).replace(/[\s-]+/g, "");
    });
    if (p.phone) {
      p.phone = toAsciiDigits(p.phone).replace(/[\s\-()]+/g, "");
    }
    if (p.email) p.email = String(p.email).trim();
    return p;
  }

  return {
    normalizeText: normalizeText,
    toAsciiDigits: toAsciiDigits,
    deriveProfile: deriveProfile,
    isSensitive: isSensitive,
    matchField: matchField,
    matchCustomField: matchCustomField,
    findOptionIndex: findOptionIndex,
    FIELD_KEYS: ["firstName", "lastName", "fullName", "email", "phone",
      "username", "company", "jobTitle", "website", "address", "city",
      "province", "postalCode", "country", "nationalId", "birthDate"]
  };
});
