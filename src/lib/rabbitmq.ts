import amqp, { type ConfirmChannel } from "amqplib";

const QUEUE = "submission_queue";

// One shared channel. It is forgotten when it closes, so the next submission connects again
// (after RabbitMQ was restarted, for example).
let channelPromise: Promise<ConfirmChannel> | null = null;

async function openChannel(url: string, forget: () => void): Promise<ConfirmChannel> {
  const connection = await amqp.connect(url);

  // Without a listener, a lost connection would crash the server.
  connection.on("error", (error) => console.error("RabbitMQ connection error:", error.message));
  connection.on("close", forget);

  try {
    const channel = await connection.createConfirmChannel();

    channel.on("error", (error) => console.error("RabbitMQ channel error:", error.message));
    channel.on("close", () => {
      forget();
      connection.close().catch(() => {});
    });

    await channel.assertQueue(QUEUE, { durable: true });

    return channel;
  } catch (error) {
    connection.close().catch(() => {});
    throw error;
  }
}

function getChannel(): Promise<ConfirmChannel> {
  if (channelPromise) {
    return channelPromise;
  }

  const url = process.env.RABBITMQ_URL;

  if (!url) {
    throw new Error("RABBITMQ_URL is not defined");
  }

  const forget = () => {
    if (channelPromise === opening) channelPromise = null;
  };
  const opening: Promise<ConfirmChannel> = openChannel(url, forget);
  opening.catch(forget);
  channelPromise = opening;

  return opening;
}

/** Resolves when RabbitMQ has confirmed that it stored the message. */
export async function publishSubmission(submissionId: string): Promise<void> {
  const channel = await getChannel();

  await new Promise<void>((resolve, reject) => {
    channel.sendToQueue(
      QUEUE,
      Buffer.from(JSON.stringify({ submissionId })),
      { persistent: true },
      (error) => (error ? reject(error) : resolve()),
    );
  });
}
