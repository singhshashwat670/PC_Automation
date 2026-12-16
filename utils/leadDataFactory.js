/**
 * leadDataFactory.js
 * Builds unique, clearly-labelled test data for the Lead Manager suite so that
 * runs never collide with each other or with manual testers.
 * All records are prefixed with "AIQA Auto" so they are easy to find/clean up.
 */

/** yyyy-mm-dd for <input type="date">, offset in days from today */
function dateFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/** Short unique suffix: time based + random, e.g. "0930a1b2" */
function uniqueSuffix() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

/** Random 10 digit mobile number starting with 9 */
function mobileNumber() {
  return `9${Math.floor(100000000 + Math.random() * 899999999)}`;
}

/**
 * A valid "Add lead" payload (field values as shown in the UI).
 * @param {object} overrides - e.g. { source: 'Referral', referralName: 'x' }
 */
function newLead(overrides = {}) {
  const id = uniqueSuffix();
  return {
    source: 'Website',
    type: 'Email',
    title: 'Mr',
    firstName: `AIQA Auto ${id}`,
    lastName: 'Lead',
    countryCode: 'IN (+91)',
    mobile: mobileNumber(),
    email: `aiqa.auto.${id}@yopmail.com`,
    residency: 'India',
    citizenship: 'India',
    preferredDate: dateFromToday(7),
    preferredTime: '10:30',
    comments: 'Created by Playwright automation (AI QA)',
    referralName: '',
    ...overrides
  };
}

/** A valid follow-up payload */
function newFollowUp(overrides = {}) {
  return {
    type: 'Email',
    name: `AIQA Auto FU ${uniqueSuffix()}`,
    dueDate: dateFromToday(3),
    dueTime: '10:00',
    priority: 'High',
    reminder: '2 Business Days',
    details: 'Follow-up created by Playwright automation',
    ...overrides
  };
}

/** Counsellors available in the testv5 assignment dropdown (matched by e-mail; display names repeat) */
const STAFF = {
  first: { name: 'QATest Counsellor', email: 'qa.test.counsellor@mailinator.com' },
  second: { name: 'Bhavna Chadha', email: 'Oce.bhavna.c@mailinator.com' }
};

module.exports = { dateFromToday, uniqueSuffix, newLead, newFollowUp, STAFF };
