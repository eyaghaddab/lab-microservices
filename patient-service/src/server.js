const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const { getDb, save } = require('./db');

const PROTO_PATH = path.join(__dirname, '../../proto/patient.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true
});
const proto = grpc.loadPackageDefinition(packageDef).patient;

// Convertir une ligne SQL en objet patient
function rowToPatient(row) {
  if (!row) return null;
  const cols = ['id','nom','prenom','dateNaissance','email','telephone','createdAt'];
  const obj = {};
  cols.forEach((c, i) => obj[c] = row[i] ?? '');
  return obj;
}

const patientService = {

  CreatePatient: async (call, callback) => {
    try {
      const db = await getDb();
      const id = uuidv4();
      const { nom, prenom, dateNaissance, email, telephone } = call.request;
      db.run(
        `INSERT INTO patients (id,nom,prenom,dateNaissance,email,telephone) VALUES (?,?,?,?,?,?)`,
        [id, nom, prenom, dateNaissance||'', email||'', telephone||'']
      );
      save();
      const res = db.exec(`SELECT * FROM patients WHERE id='${id}'`);
      callback(null, rowToPatient(res[0]?.values[0]));
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  GetPatient: async (call, callback) => {
    try {
      const db = await getDb();
      const res = db.exec(`SELECT * FROM patients WHERE id='${call.request.id}'`);
      if (!res[0]) return callback({ code: grpc.status.NOT_FOUND, message: 'Patient non trouvé' });
      callback(null, rowToPatient(res[0].values[0]));
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  ListPatients: async (call, callback) => {
    try {
      const db = await getDb();
      const res = db.exec(`SELECT * FROM patients`);
      const patients = res[0] ? res[0].values.map(rowToPatient) : [];
      callback(null, { patients });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  UpdatePatient: async (call, callback) => {
    try {
      const db = await getDb();
      const { id, nom, prenom, dateNaissance, email, telephone } = call.request;
      db.run(
        `UPDATE patients SET nom=?,prenom=?,dateNaissance=?,email=?,telephone=? WHERE id=?`,
        [nom, prenom, dateNaissance||'', email||'', telephone||'', id]
      );
      save();
      const res = db.exec(`SELECT * FROM patients WHERE id='${id}'`);
      if (!res[0]) return callback({ code: grpc.status.NOT_FOUND, message: 'Patient non trouvé' });
      callback(null, rowToPatient(res[0].values[0]));
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  },

  DeletePatient: async (call, callback) => {
    try {
      const db = await getDb();
      db.run(`DELETE FROM patients WHERE id=?`, [call.request.id]);
      save();
      callback(null, { success: true, message: 'Patient supprimé' });
    } catch (err) {
      callback({ code: grpc.status.INTERNAL, message: err.message });
    }
  }
};

async function main() {
  const server = new grpc.Server();
  server.addService(proto.PatientService.service, patientService);
  server.bindAsync('0.0.0.0:50051', grpc.ServerCredentials.createInsecure(), (err, port) => {
    if (err) { console.error(err); return; }
    console.log(`✅ Patient Service gRPC démarré sur le port ${port}`);
  });
}

main();