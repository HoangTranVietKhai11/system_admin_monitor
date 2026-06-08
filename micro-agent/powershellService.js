const { exec } = require('child_process');
const util = require('util');
const path = require('path');
const execAsync = util.promisify(exec);

const TIMEOUT_MS = 30000;

function sanitizeInput(input) {
  if (typeof input !== 'string') return '';
  // Allow common AD characters but prevent injection
  return input.replace(/[`$;|&<>]/g, '').trim().substring(0, 255);
}

async function executePowerShell(command) {
  const script = `${command}`;
  const encodedCommand = Buffer.from(script, 'utf16le').toString('base64');
  const psPath = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
  const fullCmd = `"${psPath}" -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -EncodedCommand ${encodedCommand}`;

  try {
    const { stdout, stderr } = await execAsync(fullCmd, {
      timeout: TIMEOUT_MS,
      maxBuffer: 10 * 1024 * 1024,
    });
    return { success: true, output: stdout.trim(), error: null };
  } catch (err) {
    return { success: false, output: null, error: err.message };
  }
}

async function getADUsers() {
  console.log('📡 Fetching AD Users (via Authenticated Script)...');
  
  const psScriptPath = path.join(__dirname, 'fetch_users.ps1');
  const psPath = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
  
  // Get credentials from environment variables
  const adUser = process.env.AD_USER || '';
  const adPass = process.env.AD_PASS || '';
  
  const fullCmd = `"${psPath}" -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "${psScriptPath}" -Username "${adUser}" -Password "${adPass}"`;

  try {
    const { stdout, stderr } = await execAsync(fullCmd, {
      timeout: TIMEOUT_MS,
      maxBuffer: 10 * 1024 * 1024,
    });

    if (stdout.trim()) {
      const users = JSON.parse(stdout.trim());
      const userList = Array.isArray(users) ? users : [users];
      const filteredUsers = userList.filter(u => u.SamAccountName && !u.SamAccountName.endsWith('$'));
      console.log(`✅ Successfully fetched ${filteredUsers.length} users with credentials`);
      return { fromAD: true, users: filteredUsers };
    }
  } catch (err) {
    console.error('❌ Authenticated Fetch Failed:', err.message);
  }
  return { fromAD: false, users: [] };
}

async function getSecurityEvents(hours = 24) {
  console.log(`📡 Fetching Security Events (last ${hours}h)...`);
  const psScriptPath = path.join(__dirname, 'fetch_security_logs.ps1');
  const psPath = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
  const adUser = process.env.AD_USER || '';
  const adPass = process.env.AD_PASS || '';

  const fullCmd = `"${psPath}" -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "${psScriptPath}" -Hours "${hours}" -Username "${adUser}" -Password "${adPass}"`;

  try {
    const { stdout } = await execAsync(fullCmd, { timeout: TIMEOUT_MS });
    if (stdout.trim()) {
      const events = JSON.parse(stdout.trim());
      console.log(`✅ Successfully fetched ${Array.isArray(events) ? events.length : 1} security events`);
      return { fromPS: true, events: Array.isArray(events) ? events : [events] };
    }
  } catch (err) {
    console.error('❌ Fetch Security Events Failed:', err.message);
  }
  return { fromPS: false, events: [] };
}

async function unlockAccount(username) {
  const script = `
    Import-Module ActiveDirectory
    Unlock-ADAccount -Identity "${sanitizeInput(username)}"
    Set-ADUser -Identity "${sanitizeInput(username)}" -Replace @{badPwdCount=0}
  `;
  return await executePowerShell(script);
}

async function createADUser({ username, displayName, password, department, email }) {
  const script = `
    Import-Module ActiveDirectory
    New-ADUser -SamAccountName "${sanitizeInput(username)}" -Name "${sanitizeInput(displayName)}" -DisplayName "${sanitizeInput(displayName)}" -EmailAddress "${sanitizeInput(email)}" -Department "${sanitizeInput(department)}" -AccountPassword (ConvertTo-SecureString -AsPlainText "${sanitizeInput(password)}" -Force) -Enabled $true -PassThru | Select-Object SamAccountName | ConvertTo-Json
  `;
  return await executePowerShell(script);
}

async function resetPassword(username, newPassword) {
  const script = `
    Import-Module ActiveDirectory
    Set-ADAccountPassword -Identity "${sanitizeInput(username)}" -NewPassword (ConvertTo-SecureString -AsPlainText "${sanitizeInput(newPassword)}" -Force) -Reset
  `;
  return await executePowerShell(script);
}

async function getADOUs() {
  return await fetchADMetadata('OU');
}

async function getADGroups() {
  return await fetchADMetadata('Group');
}

async function getGroupMembers(groupDN) {
  const script = `
    Import-Module ActiveDirectory
    Get-ADGroupMember -Identity "${sanitizeInput(groupDN)}" | Select-Object Name, SamAccountName, DistinguishedName, objectClass | ConvertTo-Json
  `;
  const res = await executePowerShell(script);
  if (res.success && res.output) {
    try {
      const data = JSON.parse(res.output);
      return { success: true, members: Array.isArray(data) ? data : [data] };
    } catch (e) {
      return { success: true, members: [] };
    }
  }
  return { success: false, members: [], error: res.error };
}

async function addGroupMember(groupDN, userDN) {
  const script = `
    Import-Module ActiveDirectory
    Add-ADGroupMember -Identity "${sanitizeInput(groupDN)}" -Members "${sanitizeInput(userDN)}"
  `;
  return await executePowerShell(script);
}

async function removeGroupMember(groupDN, userDN) {
  const script = `
    Import-Module ActiveDirectory
    Remove-ADGroupMember -Identity "${sanitizeInput(groupDN)}" -Members "${sanitizeInput(userDN)}" -Confirm:$false
  `;
  return await executePowerShell(script);
}

async function createGroup(name, path, category = 'Security', scope = 'Global') {
  const script = `
    Import-Module ActiveDirectory
    New-ADGroup -Name "${sanitizeInput(name)}" -Path "${sanitizeInput(path)}" -GroupCategory ${sanitizeInput(category)} -GroupScope ${sanitizeInput(scope)}
  `;
  return await executePowerShell(script);
}

async function deleteGroup(dn) {
  const script = `
    Import-Module ActiveDirectory
    Remove-ADGroup -Identity "${sanitizeInput(dn)}" -Confirm:$false
  `;
  return await executePowerShell(script);
}

async function createOU(name, path) {
  const script = `
    Import-Module ActiveDirectory
    New-ADOrganizationalUnit -Name "${sanitizeInput(name)}" -Path "${sanitizeInput(path)}" -PassThru | Select-Object Name, DistinguishedName | ConvertTo-Json
  `;
  return await executePowerShell(script);
}

async function deleteOU(dn) {
  const script = `
    Import-Module ActiveDirectory
    Remove-ADOrganizationalUnit -Identity "${sanitizeInput(dn)}" -Confirm:$false
  `;
  return await executePowerShell(script);
}

async function getServices() {
  const script = `
    Get-Service | Select-Object Name, DisplayName, Status, StartType | ConvertTo-Json
  `;
  const res = await executePowerShell(script);
  if (res.success && res.output) {
    try {
      const data = JSON.parse(res.output);
      return { success: true, data: Array.isArray(data) ? data : [data] };
    } catch (e) {
      return { success: true, data: [] };
    }
  }
  return res;
}

async function controlService(name, action) {
  const safeName = sanitizeInput(name);
  let script = '';
  switch(action.toLowerCase()) {
    case 'start': script = `Start-Service -Name "${safeName}"`; break;
    case 'stop': script = `Stop-Service -Name "${safeName}" -Force`; break;
    case 'restart': script = `Restart-Service -Name "${safeName}" -Force`; break;
    default: return { success: false, error: 'Invalid action' };
  }
  return await executePowerShell(script);
}

async function getADGPOs() {
  return await fetchADMetadata('GPO');
}

async function linkGPO(gpoName, targetDN) {
  const script = `
    Import-Module GroupPolicy
    New-GPLink -Name "${sanitizeInput(gpoName)}" -Target "${sanitizeInput(targetDN)}"
  `;
  return await executePowerShell(script);
}

async function unlinkGPO(gpoName, targetDN) {
  const script = `
    Import-Module GroupPolicy
    Remove-GPLink -Name "${sanitizeInput(gpoName)}" -Target "${sanitizeInput(targetDN)}"
  `;
  return await executePowerShell(script);
}

async function createGPO(name) {
  const script = `
    Import-Module GroupPolicy
    New-GPO -Name "${sanitizeInput(name)}" -Comment "Created via IT Monitor" | ConvertTo-Json
  `;
  return await executePowerShell(script);
}

async function deleteGPO(guid) {
  const script = `
    Import-Module GroupPolicy
    Remove-GPO -Guid "${sanitizeInput(guid)}"
  `;
  return await executePowerShell(script);
}

async function getSystemHealth() {
  console.log('📡 Fetching System Health metrics...');
  const psScriptPath = path.join(__dirname, 'fetch_system_health.ps1');
  const psPath = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
  
  const fullCmd = `"${psPath}" -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "${psScriptPath}"`;

  try {
    const { stdout } = await execAsync(fullCmd, { timeout: 10000 });
    if (stdout.trim()) {
      return { success: true, data: JSON.parse(stdout.trim()) };
    }
  } catch (err) {
    console.error('❌ Fetch Health Failed:', err.message);
  }
  return { success: false, error: 'Failed to retrieve health metrics' };
}

async function fetchADMetadata(type) {
  console.log(`📡 Fetching AD ${type}s...`);
  const psScriptPath = path.join(__dirname, 'fetch_ad_metadata.ps1');
  const psPath = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
  const adUser = process.env.AD_USER || '';
  const adPass = process.env.AD_PASS || '';
  
  const fullCmd = `"${psPath}" -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "${psScriptPath}" -Type "${type}" -Username "${adUser}" -Password "${adPass}"`;

  try {
    const { stdout } = await execAsync(fullCmd, { timeout: TIMEOUT_MS });
    if (stdout.trim()) {
      const data = JSON.parse(stdout.trim());
      console.log(`✅ Successfully fetched ${Array.isArray(data) ? data.length : 1} ${type}s`);
      return { success: true, data: Array.isArray(data) ? data : [data] };
    }
  } catch (err) {
    console.error(`❌ Fetch ${type} Failed:`, err.message);
  }
  return { success: false, data: [] };
}

module.exports = {
  executePowerShell,
  getADUsers,
  getADOUs,
  getADGroups,
  getADGPOs,
  getSecurityEvents,
  unlockAccount,
  createADUser,
  resetPassword,
  sanitizeInput,
  executeCommand: executePowerShell,
  getSystemHealth,
  getServices,
  controlService,
  createOU,
  deleteOU,
  createGroup,
  deleteGroup,
  getADGPOs,
  linkGPO,
  unlinkGPO,
  createGPO,
  deleteGPO,
  addGroupMember,
  removeGroupMember,
  getGroupMembers
};
