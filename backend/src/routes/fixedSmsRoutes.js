const express = require('express');
const router = express.Router();
const { sendSmsOTP, verifySmsOTP, testSmsOTP, getOtpStatus } = require('../controllers/fixedSmsController');

// Fixed SMS OTP endpoints
router.post('/send-sms-otp', sendSmsOTP);
router.post('/verify-sms-otp', verifySmsOTP);
router.post('/test-sms-otp', testSmsOTP);
router.get('/otp-status', getOtpStatus);

module.exports = router;
