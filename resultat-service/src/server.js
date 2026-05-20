const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const { getDb } = require('./db');
const { startConsumer } = require('./kafka/consumer');
const { v4: uuidv4 } = require('uuid');

const PROTO_PATH = path.join(__dirname, '../../proto/resultat.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true
});
const proto = grpc.loadPackageDefinition(packageDef).resultat;

const resultatService = {

  SaveResultat: async (call, callback) => {
    try {
      const db = await getDb();
      const data = { id: uuidv4(), ...call.request, createdAt: new Date().toISOString() };
      await db.resultats.insert(data);
      callback(null, data);
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  GetResultat: async (call, callback) => {
    try {
      const db = await getDb();
      const doc = await db.resultats.findOne(call.request.id).exec();
      if (!doc) return callback({ code: grpc.status.NOT_FOUND, message: 'Résultat non trouvé' });
      callback(null, doc.toJSON());
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  GetResultatsByPatient: async (call, callback) => {
    try {
      const db = await getDb();
      const docs = await db.resultats.find({
        selector: { patientId: call.request.patientId }
      }).exec();
      callback(null, { resultats: docs.map(d => d.toJSON()) });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  }
};

async function main() {
  const server = new grpc.Server();
  server.addService(proto.ResultatService.service, resultatService);
  server.bindAsync('0.0.0.0:50053', grpc.ServerCredentials.createInsecure(), async (err, port) => {
    if (err) { console.error(err); return; }
    console.log(`✅ Résultat Service gRPC démarré sur le port ${port}`);
    try {
      await startConsumer();
      console.log('✅ Résultat Kafka Consumer démarré');
    } catch (e) {
      console.warn('⚠️ Kafka non disponible:', e.message);
    }
  });
}

main();