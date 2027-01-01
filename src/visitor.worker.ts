import { buildPortrait, packPortrait } from './portraitCache.ts';

let forms: Parameters<typeof buildPortrait>[0];
self.onmessage = ({ data }) => {
  if (typeof data !== 'number') {
    forms = data;
    return;
  }
  try {
    const message = packPortrait(buildPortrait(forms, data));
    const transfer = [message.indices.buffer, ...message.attributes.map((a) => a.array.buffer)];
    self.postMessage(message, { transfer });
  } catch {
    self.postMessage(null);
  }
};
