/**
 * Weekly Digest - Weekly Notifications
 * Send honest, factual summaries of tab activity
 */

import { getWeeklyStats, getWeekKey } from '../utils/storage.js';

/**
 * Send weekly digest notification
 */
export async function sendWeeklyDigest() {
  console.log('[Digest] Sending weekly digest');

  try {
    // Get stats for last week
    const lastWeek = getPreviousWeekKey();
    const weeklyStats = await getWeeklyStats();
    const stats = weeklyStats[lastWeek];

    console.log('[Digest] Last week key:', lastWeek);
    console.log('[Digest] Stats:', stats);

    // Create notification message
    const message = stats ? createDigestMessage(stats) : 'No tabs were archived last week.';

    console.log('[Digest] Creating notification with message:', message);

    const notificationId = await chrome.notifications.create('weeklyDigest', {
      type: 'basic',
      iconUrl: chrome.runtime.getURL('assets/icons/icon-128.png'),
      title: 'Finally Close That Tab - Weekly Summary',
      message: message,
      priority: 2,
      requireInteraction: true,
      buttons: [
        { title: 'View Archive' }
      ]
    });

    console.log('[Digest] Notification created with ID:', notificationId);

    // Check if notification was created
    const wasCreated = await chrome.notifications.getAll();
    console.log('[Digest] Active notifications:', wasCreated);

    return { success: true, message };
  } catch (error) {
    console.error('[Digest] Error sending weekly digest:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Create digest message from stats
 */
function createDigestMessage(stats) {
  const total = (stats.cameBackTo || 0) + (stats.forgotten || 0);

  if (total === 0) {
    return 'No tabs were archived last week.';
  }

  const parts = [];

  // Total archived
  parts.push(`${total} tab${total !== 1 ? 's' : ''} archived`);

  // Breakdown
  if (stats.cameBackTo > 0) {
    parts.push(`${stats.cameBackTo} revisited`);
  }

  if (stats.forgotten > 0) {
    parts.push(`${stats.forgotten} unopened`);
  }

  return parts.join(', ');
}

/**
 * Get previous week key
 */
function getPreviousWeekKey() {
  const lastWeek = Date.now() - (7 * 24 * 60 * 60 * 1000);
  return getWeekKey(lastWeek);
}

/**
 * Handle notification click
 */
chrome.notifications.onClicked.addListener((notificationId) => {
  if (notificationId === 'weeklyDigest') {
    // Open archive page
    chrome.tabs.create({
      url: chrome.runtime.getURL('archive/archive.html')
    });

    // Clear notification
    chrome.notifications.clear(notificationId);
  }
});

/**
 * Handle notification button click
 */
chrome.notifications.onButtonClicked.addListener((notificationId, buttonIndex) => {
  if (notificationId === 'weeklyDigest' && buttonIndex === 0) {
    // Open archive page
    chrome.tabs.create({
      url: chrome.runtime.getURL('archive/archive.html')
    });

    // Clear notification
    chrome.notifications.clear(notificationId);
  }
});
