import PusherServer from 'pusher';

const isMock = process.env.PUSHER_APP_ID === 'mock' || !process.env.PUSHER_APP_ID;

let pusherInstance: PusherServer | null = null;

if (!isMock) {
  pusherInstance = new PusherServer({
    appId: process.env.PUSHER_APP_ID!,
    key: process.env.PUSHER_KEY!,
    secret: process.env.PUSHER_SECRET!,
    cluster: process.env.PUSHER_CLUSTER || 'mt1',
    useTLS: true,
  });
}

export const pusherServerTrigger = async (channel: string, event: string, data: any) => {
  if (isMock || !pusherInstance) {
    console.log(`[Pusher MOCK Trigger] Channel: ${channel}, Event: ${event}`, JSON.stringify(data, null, 2));
    return;
  }

  try {
    await pusherInstance.trigger(channel, event, data);
  } catch (error) {
    console.error(`[Pusher Trigger Error] Channel: ${channel}, Event: ${event}:`, error);
  }
};
