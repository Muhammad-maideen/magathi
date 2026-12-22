const handleEmailVerify = async (email) => {
  try {
    setIsLoading(true);
    await sendOTP({
      email,
      type: 'EMAIL'
    });
    setIsOtpSent(true);
  } catch (error) {
    console.error('❌ Send email OTP error:', error);
    // Show user-friendly error message
    setError(error.message || 'Failed to send OTP. Please try again.');
  } finally {
    setIsLoading(false);
  }
};