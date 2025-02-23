/**
 * @typedef {Object} Driver
 * @property {string} driver_id
 * @property {string} driver_name
 * @property {number} driver_car - The car number (1-8).
 */

/**
 * @typedef {Object} RaceSession
 * @property {string} session_id
 * @property {'upcoming'|'current'|'completed'} status
 * @property {Driver[]} drivers - Array of drivers
 * @property {Date} [startTime]
 * @property {Date} createdAt - The date/time the session was created
 */

/**
 * @typedef {Object} AuthResponse
 * @property {boolean} success
 * @property {string} [message]
 * @property {string} [token]
 */


module.exports = {};
