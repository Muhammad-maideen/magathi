const express = require('express');
const router = express.Router();
const unifiedOtpService = require('../services/unifiedOtpService');

// Twilio status webhook
router.post('/status', async (req, res) => {
  try {
    const { MessageSid, MessageStatus, To, From } = req.body;
    
    console.log('📱 Twilio webhook received:', {
      MessageSid,
      MessageStatus,
      To,
      From
    });
    
    if (MessageSid && MessageStatus) {
      // Update delivery status in database
      await unifiedOtpService.updateDeliveryStatus(MessageSid, MessageStatus);
      
      console.log(`✅ Updated delivery status for ${MessageSid}: ${MessageStatus}`);
    }
    
    // Always respond with 200 OK to Twilio
    res.status(200).send('OK');
  } catch (error) {
    console.error('❌ Twilio webhook error:', error);
    // Still respond with 200 OK to prevent Twilio from retrying
    res.status(200).send('OK');
  }
});

// Twilio message status callback (alternative endpoint)
router.post('/message-status', async (req, res) => {
  try {
    const { MessageSid, MessageStatus, To, From, ErrorCode, ErrorMessage } = req.body;
    
    console.log('📱 Twilio message status callback:', {
      MessageSid,
      MessageStatus,
      To,
      From,
      ErrorCode,
      ErrorMessage
    });
    
    if (MessageSid && MessageStatus) {
      // Update delivery status in database
      await unifiedOtpService.updateDeliveryStatus(MessageSid, MessageStatus);
      
      console.log(`✅ Updated message status for ${MessageSid}: ${MessageStatus}`);
      
      if (ErrorCode) {
        console.log(`❌ Twilio error for ${MessageSid}: ${ErrorCode} - ${ErrorMessage}`);
      }
    }
    
    // Always respond with 200 OK to Twilio
    res.status(200).send('OK');
  } catch (error) {
    console.error('❌ Twilio message status callback error:', error);
    // Still respond with 200 OK to prevent Twilio from retrying
    res.status(200).send('OK');
  }
});

// Health check endpoint for Twilio webhooks
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Twilio webhook service is running',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
