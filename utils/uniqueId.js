const fs = require('fs');
const path = require('path');

// Persists a small incrementing counter across runs so generated names stay short
// (e.g. "Program 12") instead of a long timestamp/random string.
const COUNTER_FILE = path.join(__dirname, '..', 'test-data', '.name-counter.json');

function nextCount() {
  let count = 0;
  try {
    count = JSON.parse(fs.readFileSync(COUNTER_FILE, 'utf-8')).count || 0;
  } catch (e) {
    count = 0;
  }
  count += 1;
  fs.writeFileSync(COUNTER_FILE, JSON.stringify({ count }));
  return count;
}

function generateUniqueId() {
  return String(nextCount());
}

module.exports = { generateUniqueId };
