const crypto = require('crypto');

const generateOTP = () => {
  return crypto.randomInt(100000, 999999).toString();
};

const generateSecureOTP = () => {
  // Generate cryptographically secure 6-digit OTP
  const bytes = crypto.randomBytes(4);
  const number = bytes.readUInt32BE(0);
  return (number % 900000 + 100000).toString();
};

module.exports = {
  generateOTP,
  generateSecureOTP
};