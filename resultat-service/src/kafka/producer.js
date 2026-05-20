const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: 'resultat-service',
  brokers: ['localhost:9092']
});

const producer = kafka.producer();
let connected = false;

async function sendResultatSaved({ analyseId, statut }) {
  if (!connected) {
    await producer.connect();
    connected = true;
  }
  await producer.send({
    topic: 'resultat.saved',
    messages: [{ key: analyseId, value: JSON.stringify({ analyseId, statut }) }]
  });
  console.log('📤 Kafka → resultat.saved :', analyseId);
}

module.exports = { sendResultatSaved };