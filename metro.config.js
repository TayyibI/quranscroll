// Sentry's Expo Metro config adds debug IDs so stack traces map to source.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
