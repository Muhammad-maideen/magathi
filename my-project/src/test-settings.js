// Test script to verify settings functionality
import SettingsService from './services/settingsService.js';

console.log('🧪 Testing Settings Service...');

// Test 1: Get all settings
console.log('\n1. Testing getSettings()...');
SettingsService.getSettings().then(result => {
  console.log('✅ getSettings result:', result.success ? 'SUCCESS' : 'FAILED');
  if (result.success) {
    console.log('   Categories available:', Object.keys(result.data));
  }
});

// Test 2: Get settings by category
console.log('\n2. Testing getSettingsByCategory("general")...');
SettingsService.getSettingsByCategory('general').then(result => {
  console.log('✅ getSettingsByCategory result:', result.success ? 'SUCCESS' : 'FAILED');
  if (result.success) {
    console.log('   General settings keys:', Object.keys(result.data));
  }
});

// Test 3: Update settings
console.log('\n3. Testing updateSettings("general", {siteName: "Test Site"})...');
SettingsService.updateSettings('general', { siteName: 'Test Site' }).then(result => {
  console.log('✅ updateSettings result:', result.success ? 'SUCCESS' : 'FAILED');
  console.log('   Message:', result.message);
});

// Test 4: Validate settings
console.log('\n4. Testing validateSettings("general", {siteName: "Test"})...');
SettingsService.validateSettings('general', { siteName: 'Test' }).then(result => {
  console.log('✅ validateSettings result:', result.success ? 'SUCCESS' : 'FAILED');
  console.log('   Message:', result.message);
});

// Test 5: Reset settings
console.log('\n5. Testing resetSettings()...');
SettingsService.resetSettings().then(result => {
  console.log('✅ resetSettings result:', result.success ? 'SUCCESS' : 'FAILED');
  console.log('   Message:', result.message);
});

console.log('\n🎉 Settings service tests completed!');
console.log('Note: All tests should show SUCCESS in development mode.');
