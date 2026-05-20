const { Kafka } = require('kafkajs');
const db = require('../db');

const kafka = new Kafka({
  clientId: 'analyse-consumer',
  brokers: ['localhost:9092']
});

const consumer = kafka.consumer({ groupId: 'analyse-group' });

async function startConsumer() {
  await consumer.connect();
  await consumer.subscribe({ topic: 'resultat.saved', fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ message }) => {
      const { analyseId, statut } = JSON.parse(message.value.toString());
      db.prepare('UPDATE analyses SET statut = ? WHERE id = ?').run(statut, analyseId);
      console.log(`📥 Kafka ← resultat.saved : analyse ${analyseId} → statut: ${statut}`);
    }
  });
}

module.exports = { startConsumer };