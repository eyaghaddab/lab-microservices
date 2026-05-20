const { Kafka } = require('kafkajs');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../db');
const { sendResultatSaved } = require('./producer');

const kafka = new Kafka({
  clientId: 'resultat-consumer',
  brokers: ['localhost:9092']
});

const consumer = kafka.consumer({ groupId: 'resultat-group' });

// Générer des mesures selon le type d'analyse
function generateMesures(type) {
  const map = {
    glycemie: [{ nom: 'glycemie', valeur: (Math.random() * 1.5 + 0.6).toFixed(2), unite: 'g/L', norme: '0.7-1.1' }],
    cholesterol: [
      { nom: 'LDL', valeur: (Math.random() * 1.5 + 0.8).toFixed(2), unite: 'g/L', norme: '<1.6' },
      { nom: 'HDL', valeur: (Math.random() * 0.5 + 0.4).toFixed(2), unite: 'g/L', norme: '>0.4' }
    ],
    NFS: [
      { nom: 'hemoglobine', valeur: (Math.random() * 5 + 10).toFixed(1), unite: 'g/dL', norme: '12-17' },
      { nom: 'globules_blancs', valeur: (Math.random() * 5000 + 4000).toFixed(0), unite: '/mm³', norme: '4000-10000' },
      { nom: 'plaquettes', valeur: (Math.random() * 200000 + 150000).toFixed(0), unite: '/mm³', norme: '150000-400000' }
    ]
  };
  return map[type] || [{ nom: type, valeur: (Math.random() * 10).toFixed(2), unite: 'U/L', norme: 'N/A' }];
}

// Vérifier si une valeur est hors norme
function checkAlerte(mesures) {
  return mesures.some(m => {
    if (m.nom === 'glycemie') return parseFloat(m.valeur) > 1.1;
    if (m.nom === 'LDL') return parseFloat(m.valeur) > 1.6;
    if (m.nom === 'hemoglobine') return parseFloat(m.valeur) < 12 || parseFloat(m.valeur) > 17;
    return false;
  });
}

async function startConsumer() {
  await consumer.connect();
  await consumer.subscribe({ topic: 'analyse.created', fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ message }) => {
      const analyse = JSON.parse(message.value.toString());
      console.log('📥 Kafka ← analyse.created :', analyse.id);

      const mesures = generateMesures(analyse.type);
      const alerte = checkAlerte(mesures);

      const resultat = {
        id: uuidv4(),
        analyseId: analyse.id,
        patientId: analyse.patientId,
        type: analyse.type,
        mesures,
        interpretation: alerte ? '⚠️ Valeurs anormales détectées' : '✅ Résultats dans les normes',
        alerte,
        createdAt: new Date().toISOString()
      };

      const db = await getDb();
      await db.resultats.insert(resultat);
      console.log('💾 Résultat sauvegardé en RxDB :', resultat.id);

      await sendResultatSaved({ analyseId: analyse.id, statut: 'terminee' });
    }
  });
}

module.exports = { startConsumer };