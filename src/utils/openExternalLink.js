import { Linking } from 'react-native';

export const openExternalLink = async (value) => {
  const input = String(value || '').trim();
  if (!input) throw new Error('Link is empty');

  const url = /^(https?:|mailto:|tel:)/i.test(input) ? input : `https://${input}`;
  await Linking.openURL(url);
};
