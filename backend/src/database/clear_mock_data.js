const { query, getDb } = require('../database/db');

async function clearData() {
  console.log('🧹 Clearing mock data from Supabase...');
  
  try {
    // Delete in order to respect potential (though not strictly enforced) dependencies
    await query('DELETE FROM security_alerts');
    await query('DELETE FROM security_events');
    await query('DELETE FROM ad_users');
    await query('DELETE FROM admin_actions WHERE admin_username != $1', ['SYSTEM']);
    
    console.log('✅ All mock data cleared successfully!');
    console.log('💡 The system is now ready to sync real data from your Windows Server.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to clear data:', err.message);
    process.exit(1);
  }
}

clearData();
