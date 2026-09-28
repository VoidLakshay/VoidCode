import amqp, { Channel, ChannelModel } from "amqplib";

let connection: ChannelModel | null = null;
let channel: Channel | null = null;

export async function getRabbitMQChannel(): Promise<Channel> {
  if (channel) {
    return channel;
  }

  if (!process.env.RABBITMQ_URL) {
    throw new Error("RABBITMQ_URL is not defined");
  }

  if (!connection) {
    connection = await amqp.connect(process.env.RABBITMQ_URL);
  }

  const newChannel = await connection.createChannel();

  channel = newChannel;

  return newChannel;
}
export async function getSubmissionQueue() {
  const channel = await getRabbitMQChannel();

  await channel.assertQueue("submission_queue", {
    durable: true,
  });

  return channel;
}
export async function publishSubmission(submissionId: string) {
  const channel = await getSubmissionQueue();

  const message = {
    submissionId,
  };

  channel.sendToQueue(
    "submission_queue",
    Buffer.from(JSON.stringify(message)),
    {
      persistent: true,
    },
  );
}