const { spawn } = require('child_process');
const path = require('path');

async function restartServer() {
  console.log('🔄 Restarting backend server...\n');
  
  // Kill existing Node processes (be careful in production!)
  console.log('🛑 Stopping existing Node processes...');
  
  try {
    // Kill processes on port 5000
    const killProcess = spawn('netstat', ['-ano'], { shell: true });
    let output = '';
    
    killProcess.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    killProcess.on('close', async (code) => {
      const lines = output.split('\n');
      const port5000Lines = lines.filter(line => line.includes(':5000') && line.includes('LISTENING'));
      
      if (port5000Lines.length > 0) {
        console.log('🔍 Found processes on port 5000:');
        port5000Lines.forEach(line => {
          const parts = line.trim().split(/\s+/);
          const pid = parts[parts.length - 1];
          if (pid && pid !== '0') {
            console.log(`   PID: ${pid}`);
            try {
              process.kill(parseInt(pid), 'SIGTERM');
              console.log(`   ✅ Killed process ${pid}`);
            } catch (err) {
              console.log(`   ⚠️  Could not kill process ${pid}: ${err.message}`);
            }
          }
        });
      }
      
      // Wait a moment for processes to stop
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Start the server
      console.log('\n🚀 Starting backend server...');
      const serverProcess = spawn('node', ['src/server.js'], {
        cwd: __dirname,
        stdio: 'inherit',
        shell: true
      });
      
      serverProcess.on('error', (err) => {
        console.error('❌ Failed to start server:', err.message);
      });
      
      serverProcess.on('exit', (code) => {
        console.log(`\n🔄 Server exited with code ${code}`);
      });
      
      // Wait for server to start
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      console.log('\n✅ Server restart completed');
      console.log('🧪 You can now test the OTP system');
      console.log('📧 Rate limits should be cleared');
      console.log('🔓 Development mode should bypass rate limiting');
      
      // Keep the script running to keep the server alive
      process.on('SIGINT', () => {
        console.log('\n🛑 Shutting down server...');
        serverProcess.kill('SIGTERM');
        process.exit(0);
      });
    });
    
  } catch (error) {
    console.error('❌ Error restarting server:', error.message);
  }
}

// Run the restart
restartServer().catch(error => {
  console.error('❌ Restart failed:', error.message);
  process.exit(1);
});
