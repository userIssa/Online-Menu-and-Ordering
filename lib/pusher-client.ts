import PusherClient from 'pusher-js';

const PUSHER_KEY = process.env.NEXT_PUBLIC_PUSHER_KEY;
const PUSHER_CLUSTER = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || 'mt1';

export const isPusherMock = PUSHER_KEY === 'mock' || !PUSHER_KEY;

let pusherClientInstance: PusherClient | null = null;

export const getPusherClient = (): PusherClient | null => {
  if (isPusherMock) {
    return null;
  }

  if (!pusherClientInstance) {
    pusherClientInstance = new PusherClient(PUSHER_KEY!, {
      cluster: PUSHER_CLUSTER,
      forceTLS: true
    });
  }

  return pusherClientInstance;
};
