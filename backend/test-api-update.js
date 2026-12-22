const fetch = require('node-fetch');

async function testAPIUpdate() {
  try {
    const response = await fetch('http://localhost:5000/api/blogs/admin/68c92bb928d1e349b052f9e5', {
      method: 'PUT',
      headers: {
        'Authorization': 'Bearer mock-admin-token',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ status: 'draft' })
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Blog update successful!');
      console.log('Response:', data);
    } else {
      console.log('❌ Blog update failed!');
      console.log('Status:', response.status);
      console.log('Error:', data);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testAPIUpdate();
