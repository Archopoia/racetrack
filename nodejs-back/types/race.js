/**
 * @typedef {Object} RaceSession
 * @property {string} session_id
 * @property {string} session_label - A human-readable label/name for the session
 * @property {'upcoming' | 'ongoing' | 'completed'} status
 * @property {Date} createdAt - Creation date/time of the session
 * @property {Driver[]} drivers -
 */

/**
 * @typedef {Object} Driver
 * @property {string} driver_id
 * @property {string} driver_name
 * @property {number} driver_car
 */
