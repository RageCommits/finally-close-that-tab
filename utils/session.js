/**
 * Session Grouping
 * Group archived tabs by 30-minute session windows
 */

// Session window duration in milliseconds (30 minutes)
const SESSION_WINDOW_MS = 30 * 60 * 1000;

/**
 * Get session key for a timestamp
 * Rounds down to 30-minute boundaries
 * @param {number} timestamp - Unix timestamp in milliseconds
 * @returns {string} Session key in ISO format (e.g., "2024-03-06T19:30")
 */
export function getSessionKey(timestamp) {
  const date = new Date(timestamp);

  // Round down to 30-minute boundary
  const minutes = date.getMinutes();
  const roundedMinutes = minutes < 30 ? 0 : 30;

  date.setMinutes(roundedMinutes);
  date.setSeconds(0);
  date.setMilliseconds(0);

  // Format as ISO string without seconds
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');

  return `${year}-${month}-${day}T${hours}:${mins}`;
}

/**
 * Group archive records by session
 * @param {Array<Object>} archiveRecords - Array of archive records
 * @returns {Object} Object with session keys as keys, arrays of records as values
 */
export function groupBySession(archiveRecords) {
  const sessions = {};

  for (const record of archiveRecords) {
    const sessionKey = record.sessionGroup || getSessionKey(record.archivedAt);

    if (!sessions[sessionKey]) {
      sessions[sessionKey] = [];
    }

    sessions[sessionKey].push(record);
  }

  return sessions;
}

/**
 * Get human-readable session label
 * @param {string} sessionKey - Session key (e.g., "2024-03-06T19:30")
 * @returns {string} Human-readable label (e.g., "Mar 6, 2024 at 7:30 PM")
 */
export function getSessionLabel(sessionKey) {
  const date = new Date(sessionKey);

  const options = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  };

  return date.toLocaleString('en-US', options);
}

/**
 * Check if two timestamps are in the same session
 * @param {number} timestamp1 - First timestamp
 * @param {number} timestamp2 - Second timestamp
 * @returns {boolean} True if in same session
 */
export function isInSameSession(timestamp1, timestamp2) {
  return getSessionKey(timestamp1) === getSessionKey(timestamp2);
}

/**
 * Sort sessions by timestamp (most recent first)
 * @param {Array<string>} sessionKeys - Array of session keys
 * @returns {Array<string>} Sorted array of session keys
 */
export function sortSessions(sessionKeys) {
  return sessionKeys.sort((a, b) => {
    const dateA = new Date(a);
    const dateB = new Date(b);
    return dateB - dateA; // Most recent first
  });
}
