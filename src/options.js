"use strict";

// Profile fields shown on the options page: [key, Persian label, input type, wide?]
var FIELDS = [
  ["firstName", "نام", "text"],
  ["lastName", "نام خانوادگی", "text"],
  ["fullName", "نام کامل (نام و نام خانوادگی)", "text", true],
  ["email", "ایمیل", "email"],
  ["phone", "موبایل / تلفن", "tel"],
  ["username", "نام کاربری", "text"],
  ["company", "شرکت / سازمان", "text"],
  ["jobTitle", "سمت / عنوان شغلی", "text"],
  ["website", "وب‌سایت", "url"],
  ["country", "کشور", "text"],
  ["province", "استان", "text"],
  ["city", "شهر", "text"],
  ["address", "آدرس", "text", true],
  ["postalCode", "کد پستی", "text"],
  ["nationalId", "کد ملی (اختیاری)", "text"],
  ["birthDate", "تاریخ تولد (اختیاری)", "date"]
];

var fieldsEl = document.getElementById("fields");
var customEl = document.getElementById("custom-fields");
var statusEl = document.getElementById("status");

FIELDS.forEach(function (f) {
  var label = document.createElement("label");
  label.className = "field" + (f[3] ? " wide" : "");
  label.textContent = f[1];
  var input = document.createElement("input");
  input.type = f[2];
  input.id = "field-" + f[0];
  input.autocomplete = "off";
  label.appendChild(input);
  fieldsEl.appendChild(label);
});

function addCustomRow(labelValue, valueValue) {
  var row = document.createElement("div");
  row.className = "custom-row";
  var labelInput = document.createElement("input");
  labelInput.type = "text";
  labelInput.placeholder = "برچسب فیلد، مثلاً شماره دانشجویی";
  labelInput.value = labelValue || "";
  labelInput.className = "custom-label";
  var valueInput = document.createElement("input");
  valueInput.type = "text";
  valueInput.placeholder = "مقدار";
  valueInput.value = valueValue || "";
  valueInput.className = "custom-value";
  var remove = document.createElement("button");
  remove.type = "button";
  remove.className = "secondary";
  remove.textContent = "حذف";
  remove.addEventListener("click", function () { row.remove(); });
  row.append(labelInput, valueInput, remove);
  customEl.appendChild(row);
}

document.getElementById("add-custom").addEventListener("click", function () {
  addCustomRow("", "");
});

function setStatus(text, isError) {
  statusEl.textContent = text;
  statusEl.className = "status" + (isError ? " error" : "");
}

// Load saved profile (local storage only).
chrome.storage.local.get("profile", function (data) {
  var profile = (data && data.profile) || {};
  FIELDS.forEach(function (f) {
    document.getElementById("field-" + f[0]).value = profile[f[0]] || "";
  });
  (profile.customFields || []).forEach(function (c) { addCustomRow(c.label, c.value); });
});

document.getElementById("profile-form").addEventListener("submit", function (e) {
  e.preventDefault();
  var profile = { customFields: [] };
  FIELDS.forEach(function (f) {
    profile[f[0]] = document.getElementById("field-" + f[0]).value.trim();
  });
  // Derive full name when left empty but first/last are set.
  if (!profile.fullName && (profile.firstName || profile.lastName)) {
    profile.fullName = (profile.firstName + " " + profile.lastName).trim();
  }
  customEl.querySelectorAll(".custom-row").forEach(function (row) {
    var label = row.querySelector(".custom-label").value.trim();
    var value = row.querySelector(".custom-value").value.trim();
    if (label && value) profile.customFields.push({ label: label, value: value });
  });
  chrome.storage.local.set({ profile: profile }, function () {
    if (chrome.runtime.lastError) setStatus("ذخیره نشد: " + chrome.runtime.lastError.message, true);
    else setStatus("ذخیره شد ✓");
  });
});

document.getElementById("clear").addEventListener("click", function () {
  if (!confirm("همه مشخصات ذخیره‌شده پاک بشن؟")) return;
  chrome.storage.local.remove("profile", function () {
    FIELDS.forEach(function (f) { document.getElementById("field-" + f[0]).value = ""; });
    customEl.innerHTML = "";
    setStatus("همه مشخصات پاک شد.");
  });
});
