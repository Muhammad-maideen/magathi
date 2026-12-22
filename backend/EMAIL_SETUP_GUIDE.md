# Email OTP Setup Guide

## Overview
This guide will help you configure email OTP delivery for Magathi Financial Services. The system uses Gmail SMTP for reliable email delivery.

## Prerequisites
- Gmail account with 2-Factor Authentication enabled
- Access to your Gmail account settings
- Backend server running

## Step 1: Enable 2-Factor Authentication

1. Go to your Google Account: https://myaccount.google.com/
2. Click on "Security" in the left sidebar
3. Under "Signing in to Google", click "2-Step Verification"
4. Follow the prompts to enable 2FA

## Step 2: Generate App Password

1. In the same Security section, click "App passwords"
2. Select "Mail" as the app
3. Select "Other" as the device and enter "Magathi Financial Services"
4. Click "Generate"
5. Copy the 16-character password (it will look like: `abcd efgh ijkl mnop`)

## Step 3: Configure Environment Variables

1. Open your `.env` file in the backend directory
2. Set the following variables:

```env
# Email Configuration
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-16-character-app-password
```

**Important Notes:**
- Use your full Gmail address for `EMAIL_USER`
- Use the 16-character App Password (not your regular password)
- Remove spaces from the App Password when setting `EMAIL_PASS`

## Step 4: Test Email Delivery

### Option 1: Using the Test Script
```bash
cd backend
node test-email-delivery.js your-email@example.com
```

### Option 2: Using the API Endpoint
```bash
curl -X POST http://localhost:5000/api/auth/test-email-delivery \
  -H "Content-Type: application/json" \
  -d '{"email": "your-email@example.com"}'
```

### Option 3: Check Service Status
```bash
curl http://localhost:5000/api/auth/service-status
```

## Step 5: Verify Configuration

1. Start your backend server
2. Look for these success messages in the console:
   ```
   ✅ Gmail SMTP service initialized successfully
   📧 Email User: your-email@gmail.com
   🎉 REAL EMAIL DELIVERY ENABLED!
   ```

3. Test the OTP login flow in your frontend

## Troubleshooting

### Common Issues

#### 1. "Invalid Gmail App Password format"
- **Cause**: App Password is not 16 characters or contains placeholder text
- **Solution**: Generate a new App Password and ensure it's exactly 16 characters

#### 2. "Authentication failed"
- **Cause**: Wrong email or password
- **Solution**: 
  - Verify `EMAIL_USER` is your full Gmail address
  - Verify `EMAIL_PASS` is the App Password (not regular password)
  - Ensure 2FA is enabled on your Gmail account

#### 3. "SMTP verification timeout"
- **Cause**: Network issues or Gmail blocking the connection
- **Solution**:
  - Check your internet connection
  - Try again after a few minutes
  - Ensure Gmail account is not locked

#### 4. Emails not received
- **Cause**: Emails might be in spam folder
- **Solution**:
  - Check spam/junk folder
  - Add the sender to your contacts
  - Check Gmail's "All Mail" folder

### Debug Steps

1. **Check Environment Variables**:
   ```bash
   echo $EMAIL_USER
   echo $EMAIL_PASS
   ```

2. **Verify Gmail Settings**:
   - 2FA is enabled
   - App Password is generated
   - Account is not locked

3. **Test with Different Email**:
   - Try with a different Gmail account
   - Try with a non-Gmail address

4. **Check Server Logs**:
   - Look for error messages in console
   - Check for rate limiting issues

## Production Considerations

### Security
- Never commit `.env` file to version control
- Use strong, unique App Passwords
- Regularly rotate credentials
- Monitor email delivery logs

### Performance
- The system includes retry mechanisms for failed deliveries
- Rate limiting prevents abuse
- OTPs expire after 5 minutes

### Monitoring
- Monitor email delivery success rates
- Set up alerts for failed deliveries
- Track OTP usage patterns

## Support

If you continue to have issues:

1. Check the server logs for detailed error messages
2. Verify all environment variables are set correctly
3. Test with the provided test script
4. Ensure your Gmail account is in good standing

## API Endpoints

- `POST /api/auth/test-email-delivery` - Test email delivery
- `GET /api/auth/service-status` - Check service configuration
- `POST /api/auth/send-otp` - Send OTP (production use)

## Rate Limiting

- Maximum 3 OTP requests per hour per email/phone
- Rate limits reset every hour
- Failed attempts are tracked and limited

---

**Note**: This setup ensures reliable email delivery for OTP verification. The system falls back to console logging if email service is not configured, but for production use, proper email configuration is essential.
