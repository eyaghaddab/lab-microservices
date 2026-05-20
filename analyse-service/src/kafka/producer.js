const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: 'analyse-service',
  brokers: ['localhost:9092']
});

const producer = kafka.producer();
let connected = false;

async function sendAnalyseCreated(analyse) {
  if (!connected) {
    await producer.connect();
    connected = true;
  }
  await producer.send({
    topic: 'analyse.created',
    messages: [{ key: analyse.id, value: JSON.stringify(analyse) }]
  });
  console.log('📤 Kafka → analyse.created :', analyse.id);
}

module.exports = { sendAnalyseCreated };