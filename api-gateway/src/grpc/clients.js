const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

const options = {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true
};

function loadClient(protoFile, pkg, service, address) {
  const def = protoLoader.loadSync(path.join(__dirname, `../../../proto/${protoFile}`), options);
  const proto = grpc.loadPackageDefinition(def)[pkg];
  return new proto[service](address, grpc.credentials.createInsecure());
}

module.exports = {
  patient: loadClient('patient.proto', 'patient', 'PatientService', 'localhost:50051'),
  analyse: loadClient('analyse.proto', 'analyse', 'AnalyseService', 'localhost:50052'),
  resultat: loadClient('resultat.proto', 'resultat', 'ResultatService', 'localhost:50053')
};