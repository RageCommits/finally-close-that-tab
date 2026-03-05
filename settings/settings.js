/**
 * Settings Page
 */

import { getSettings, saveSettings } from '../utils/storage.js';

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  setupEventListeners();
});

/**
 * Load current settings
 */
async function loadSettings() {
  const settings = await getSettings();

  document.getElementById('agingThresholdValue').value = settings.agingThresholdValue;
  document.getElementById('agingThresholdUnit').value = settings.agingThresholdUnit;
  document.getElementById('agingCycleHours').value = settings.agingCycleHours;
  document.getElementById('weeklyDigestEnabled').checked = settings.weeklyDigestEnabled;
  document.getElementById('weeklyDigestDay').value = settings.weeklyDigestDay;
  document.getElementById('weeklyDigestHour').value = settings.weeklyDigestHour;
  document.getElementById('restoreToOriginalWindow').checked = settings.restoreToOriginalWindow;

  // Reset invalid retention values to 90 days
  const retention = settings.archiveRetentionDays;
  const validValues = [0, 30, 60, 90, 180, 365];
  document.getElementById('archiveRetentionDays').value = validValues.includes(retention) ? retention : 90;

  // Show/hide digest schedule based on toggle
  toggleDigestSchedule();

  updateAgingThresholdHint();
}

/**
 * Update aging threshold hint based on selected unit
 */
function updateAgingThresholdHint() {
  const unit = document.getElementById('agingThresholdUnit').value;
  const hint = document.getElementById('agingThresholdHint');

  const hints = {
    minutes: 'Range: 1-60 minutes',
    hours: 'Range: 1-24 hours',
    days: 'Range: 1-30 days'
  };

  hint.textContent = hints[unit] || '';
}

/**
 * Toggle digest schedule visibility
 */
function toggleDigestSchedule() {
  const enabled = document.getElementById('weeklyDigestEnabled').checked;
  const schedule = document.getElementById('digestSchedule');
  schedule.style.display = enabled ? 'block' : 'none';
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  // Update hint when unit changes
  document.getElementById('agingThresholdUnit').addEventListener('change', updateAgingThresholdHint);

  // Toggle digest schedule when checkbox changes
  document.getElementById('weeklyDigestEnabled').addEventListener('change', toggleDigestSchedule);

  // Save form
  document.getElementById('settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const settings = {
      agingThresholdValue: parseInt(document.getElementById('agingThresholdValue').value),
      agingThresholdUnit: document.getElementById('agingThresholdUnit').value,
      agingCycleHours: parseInt(document.getElementById('agingCycleHours').value),
      weeklyDigestEnabled: document.getElementById('weeklyDigestEnabled').checked,
      weeklyDigestDay: parseInt(document.getElementById('weeklyDigestDay').value),
      weeklyDigestHour: parseInt(document.getElementById('weeklyDigestHour').value),
      restoreToOriginalWindow: document.getElementById('restoreToOriginalWindow').checked,
      archiveRetentionDays: parseFloat(document.getElementById('archiveRetentionDays').value)
    };

    await saveSettings(settings);

    // Show success message
    const msg = document.getElementById('saveMessage');
    msg.style.display = 'block';
    setTimeout(() => {
      msg.style.display = 'none';
    }, 3000);

    // Notify service worker to reconfigure alarms
    chrome.runtime.sendMessage({ type: 'settingsUpdated' });
  });

  // Cancel button
  document.getElementById('cancelBtn').addEventListener('click', () => {
    window.close();
  });
}
