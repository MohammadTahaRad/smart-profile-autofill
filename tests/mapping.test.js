"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const M = require("../src/mapping.js");

test("autocomplete attribute wins", () => {
  assert.equal(M.matchField({ autocomplete: "given-name", type: "text", name: "x" }), "firstName");
  assert.equal(M.matchField({ autocomplete: "email", type: "text" }), "email");
  assert.equal(M.matchField({ autocomplete: "postal-code", type: "text" }), "postalCode");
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
