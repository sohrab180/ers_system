// hash.js
const bcrypt = require('bcryptjs');
const pw = process.argv[2] || 'Admin@123';
bcrypt.hash(pw, 10).then(h => {
  console.log(h);
  process.exit(0);
});
