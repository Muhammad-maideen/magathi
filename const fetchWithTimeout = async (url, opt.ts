const fetchWithTimeout = async (url, options, timeout = 5000) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timeout');
    }
    throw new Error(`Network error: ${error.message}`);
  }
}

export const sendOTP = async (payload) => {
  try {
    console.log('🚀 Sending OTP request: ', payload);
    
    const response = await fetchWithTimeout(`${API_BASE_URL}/auth/send-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('❌ Send OTP error:', error);
    throw new Error(`Network error: Unable to connect to server. Please check your internet connection and ensure the backend is running.`);
  }
};