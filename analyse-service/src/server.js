const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const { getDb, save } = require('./db');
const { sendAnalyseCreated } = require('./kafka/producer');
const { startConsumer } = require('./kafka/consumer');

const PROTO_PATH = path.join(__dirname, '../../proto/analyse.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true
});
const proto = grpc.loadPackageDefinition(packageDef).analyse;

function rowToAnalyse(row) {
  if (!row) return null;
  const cols = ['id','patientId','type','statut','notes','createdAt'];
  const obj = {};
  cols.forEach((c, i) => obj[c] = row[i] ?? '');
  return obj;
}

const analyseService = {

  CreateAnalyse: async (call, callback) => {
    try {
      const db = await getDb();
      const id = uuidv4();
      const { patientId, type, notes } = call.request;
      db.run(
        `INSERT INTO analyses (id,patientId,type,notes) VALUES (?,?,?,?)`,
        [id, patientId, type, notes||'']
      );
      save();
      const res = db.exec(`SELECT * FROM analyses WHERE id='${id}'`);
      const analyse = rowToAnalyse(res[0].values[0]);
      await sendAnalyseCreated(analyse);
      callback(null, analyse);
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  GetAnalyse: async (call, callback) => {
    try {
      const db = await getDb();
      const res = db.exec(`SELECT * FROM analyses WHERE id='${call.request.id}'`);
      if (!res[0]) return callback({ code: grpc.status.NOT_FOUND, message: 'Analyse non trouvée' });
      callback(null, rowToAnalyse(res[0].values[0]));
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  ListAnalysesByPatient: async (call, callback) => {
    try {
      const db = await getDb();
      const res = db.exec(`SELECT * FROM analyses WHERE patientId='${call.request.patientId}'`);
      const analyses = res[0] ? res[0].values.map(rowToAnalyse) : [];
      callback(null, { analyses });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  UpdateStatut: async (call, callback) => {
    try {
      const db = await getDb();
      const { id, statut } = call.request;
      db.run(`UPDATE analyses SET statut=? WHERE id=?`, [statut, id]);
      save();
      const res = db.exec(`SELECT * FROM analyses WHERE id='${id}'`);
      callback(null, rowToAnalyse(res[0].values[0]));
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  }
};

async function main() {
  const server = new grpc.Server();
  server.addService(proto.AnalyseService.service, analyseService);
  server.bindAsync('0.0.0.0:50052', grpc.ServerCredentials.createInsecure(), async (err, port) => {
    if (err) { console.error(err); return; }
    console.log(`✅ Analyse Service gRPC démarré sur le port ${port}`);
    try {
      await startConsumer();
      console.log('✅ Analyse Kafka Consumer démarré');
    } catch (e) {
      console.warn('⚠️ Kafka non disponible:', e.message);
    }
  });
}

main();