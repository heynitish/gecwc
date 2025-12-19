const axios = require('axios');

/**
 * Sends a push notification using Expo's push service. Can send to a single token or an array of tokens.
 * @param {string} pushToken - The recipient's Expo Push Token.
 * @param {string} title - The title of the notification.
 * @param {string} body - The body of the notification.
 * @param {object} [data] - Optional data to send with the notification.
 */
const sendPushNotification = async (pushToken, title, body, data = {}) => {
  const message = {
    to: pushToken,
    sound: 'default',
    title: title,
    body: body,
    data: data,
  };

  try {
    // The Expo API will validate tokens and return an error for invalid ones.
    // It's robust enough to handle this without pre-checking `isExpoPushToken`.
    // For very large batches, you might consider chunking the tokens into groups of 100.
    // https://docs.expo.dev/push-notifications/sending-notifications/#sending-notifications-in-batches

    await axios.post('https://exp.host/--/api/v2/push/send', message, {
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error('Error sending push notification:', error.response ? error.response.data : error.message);
  }
};

module.exports = sendPushNotification;