"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const M = require("../src/mapping.js");

test("autocomplete attribute wins", () => {
  assert.equal(M.matchField({ autocomplete: "given-name", type: "text", name: "x" }), "firstName");
  assert.equal(M.matchField({ autocomplete: "email", type: "text" }), "email");
  assert.equal(M.matchField({ autocomplete: "postal-code", type: "text" }), "postalCode");
  // Multi-token autocomplete: section/group token + field token.
  assert.equal(M.matchField({ autocomplete: "shipping postal-code", type: "text" }), "postalCode");
  assert.equal(M.matchField({ autocomplete: "section-blue billing street-address", type: "text" }), "address");
});

test("input type fallback", () => {
  assert.equal(M.matchField({ type: "email", name: "contact" }), "email");
  assert.equal(M.matchField({ type: "tel", name: "contact" }), "phone");
});

test("English labels and names", () => {
  assert.equal(M.matchField({ type: "text", name: "firstName" }), "firstName");
  assert.equal(M.matchField({ type: "text", label: "Last name" }), "lastName");
  assert.equal(M.matchField({ type: "text", placeholder: "Your full name" }), "fullName");
  assert.equal(M.matchField({ type: "text", name: "company_name" }), "company");
  assert.equal(M.matchField({ type: "text", ariaLabel: "ZIP code" }), "postalCode");
});

test("Persian labels", () => {
  assert.equal(M.matchField({ type: "text", label: "نام" }), "fullName");
  assert.equal(M.matchField({ type: "text", label: "نام خانوادگی" }), "lastName");
  assert.equal(M.matchField({ type: "text", label: "ایمیل" }), "email");
  assert.equal(M.matchField({ type: "text", label: "شماره موبایل" }), "phone");
  assert.equal(M.matchField({ type: "text", label: "کد ملی" }), "nationalId");
  assert.equal(M.matchField({ type: "text", label: "کد پستی" }), "postalCode");
  assert.equal(M.matchField({ type: "text", label: "استان محل سکونت" }), "province");
  assert.equal(M.matchField({ type: "text", label: "شهر" }), "city");
  assert.equal(M.matchField({ type: "text", label: "آدرس دقیق" }), "address");
  assert.equal(M.matchField({ type: "text", label: "نام کاربری" }), "username");
  assert.equal(M.matchField({ type: "text", label: "وب‌سایت شخصی" }), "website");
});

test("specific beats generic", () => {
  // نام خانوادگی must not be read as plain نام; کد پستی not as generic code
  assert.equal(M.matchField({ type: "text", label: "نام و نام خانوادگی" }), "fullName");
  assert.notEqual(M.matchField({ type: "text", label: "کد پستی" }), "nationalId");
});

test("sensitive fields are never matched", () => {
  assert.equal(M.matchField({ type: "password", name: "password" }), null);
  assert.equal(M.matchField({ type: "text", label: "رمز عبور" }), null);
  assert.equal(M.matchField({ type: "text", autocomplete: "one-time-code", label: "کد تایید" }), null);
  assert.equal(M.matchField({ type: "text", label: "شماره کارت" }), null);
  assert.equal(M.matchField({ type: "text", autocomplete: "cc-number" }), null);
  // Sensitive token inside a multi-token autocomplete is still sensitive.
  assert.equal(M.matchField({ type: "text", autocomplete: "billing cc-number" }), null);
  assert.equal(M.matchField({ type: "text", autocomplete: "section-x current-password" }), null);
  assert.equal(M.matchField({ type: "text", label: "کد امنیتی (کپچا)" }), null);
});

test("non-fillable types skipped", () => {
  for (const type of ["checkbox", "radio", "file", "hidden", "submit"]) {
    assert.equal(M.matchField({ type, label: "ایمیل" }), null, type);
  }
});

test("no false positive from substrings", () => {
  assert.equal(M.matchField({ type: "text", label: "Electricity bill" }), null);
  assert.equal(M.matchField({ type: "text", name: "statement" }), null);
  assert.equal(M.matchField({ type: "text", label: "توضیحات" }), null);
});

test("custom fields", () => {
  const custom = [{ label: "شماره دانشجویی", value: "123" }];
  assert.equal(M.matchCustomField({ type: "text", label: "شماره دانشجویی" }, custom).value, "123");
  assert.equal(M.matchCustomField({ type: "text", label: "رمز عبور" },
    [{ label: "رمز عبور", value: "x" }]), null);
  // Longest label wins: generic "نام" must not shadow "نام خانوادگی".
  const both = [{ label: "نام", value: "generic" },
    { label: "نام خانوادگی", value: "specific" }];
  assert.equal(M.matchCustomField({ type: "text", label: "نام خانوادگی" }, both).value,
    "specific");
});

test("select option matching", () => {
  const opts = [{ text: "انتخاب کنید", value: "" }, { text: "ایران", value: "IR" },
    { text: "ترکیه", value: "TR" }];
  assert.equal(M.findOptionIndex(opts, "ایران"), 1);
  assert.equal(M.findOptionIndex(opts, "TR"), 2);
  assert.equal(M.findOptionIndex(opts, "آلمان"), -1);
});

test("normalize unifies Persian/Arabic variants", () => {
  assert.equal(M.normalizeText("نام‌خانوادگي"), "نام خانوادگی");
  assert.equal(M.matchField({ type: "text", label: "نام خانوادگي" }), "lastName");
});

test("split birth-date fields match before generic birth date", () => {
  assert.equal(M.matchField({ type: "text", label: "روز تولد" }), "birthDay");
  assert.equal(M.matchField({ type: "text", label: "ماه تولد" }), "birthMonth");
  assert.equal(M.matchField({ type: "text", label: "سال تولد" }), "birthYear");
  assert.equal(M.matchField({ type: "text", autocomplete: "bday-month" }), "birthMonth");
  assert.equal(M.matchField({ type: "date", label: "تاریخ تولد" }), "birthDate");
});

test("confirm-email fields get the saved email", () => {
  assert.equal(M.matchField({ type: "text", label: "تکرار ایمیل" }), "email");
  assert.equal(M.matchField({ type: "text", label: "Confirm email" }), "email");
});

test("deriveProfile splits and joins names", () => {
  const a = M.deriveProfile({ fullName: "Ali Reza Ahmadi" });
  assert.equal(a.firstName, "Ali");
  assert.equal(a.lastName, "Reza Ahmadi");
  const b = M.deriveProfile({ firstName: "Sara", lastName: "Karimi" });
  assert.equal(b.fullName, "Sara Karimi");
  // Explicit values are never overwritten by derived ones.
  const c = M.deriveProfile({ fullName: "Ali Ahmadi", firstName: "Alireza" });
  assert.equal(c.firstName, "Alireza");
});

test("deriveProfile splits birth date and normalizes digits", () => {
  const p = M.deriveProfile({
    birthDate: "2008-04-24",
    nationalId: "۰۱۲۳۴۵۶۷۸۹",
    postalCode: "12345-67890",
    phone: "۰۹۱۲ ۳۴۵ ۶۷۸۹",
  });
  assert.equal(p.birthYear, "2008");
  assert.equal(p.birthMonth, "4");
  assert.equal(p.birthDay, "24");
  assert.equal(p.nationalId, "0123456789");
  assert.equal(p.postalCode, "1234567890");
  assert.equal(p.phone, "09123456789");
});

test("deriveProfile leaves the saved profile untouched", () => {
  const saved = { fullName: "Ali Ahmadi", nationalId: "۰۱۲۳" };
  M.deriveProfile(saved);
  assert.equal(saved.firstName, undefined);
  assert.equal(saved.nationalId, "۰۱۲۳");
});
