const { createRxDatabase, addRxPlugin } = require('rxdb');
const { getRxStorageLoki } = require('rxdb/plugins/storage-lokijs');

const resultatSchema = {
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 100 },
    analyseId: { type: 'string' },
    patientId: { type: 'string' },
    type: { type: 'string' },
    mesures: { type: 'array', items: { type: 'object' } },
    interpretation: { type: 'string' },
    alerte: { type: 'boolean' },
    createdAt: { type: 'string' }
  },
  required: ['id', 'analyseId', 'patientId']
};

let db = null;

async function getDb() {
  if (!db) {
    db = await createRxDatabase({
      name: 'resultatsdb',
      storage: getRxStorageLoki({ autosave: true }),
      ignoreDuplicate: true
    });
    await db.addCollections({
      resultats: { schema: resultatSchema }
    });
    console.log('✅ RxDB Résultat DB prête');
  }
  return db;
}

module.exports = { getDb };