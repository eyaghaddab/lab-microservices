const clients = require('../grpc/clients');

function grpcCall(client, method, data) {
  return new Promise((resolve, reject) => {
    client[method](data, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
}

const resolvers = {
  // Queries
  patient: ({ id }) => grpcCall(clients.patient, 'GetPatient', { id }),
  patients: () => grpcCall(clients.patient, 'ListPatients', {}).then(r => r.patients),
  analyse: ({ id }) => grpcCall(clients.analyse, 'GetAnalyse', { id }),
  analysesByPatient: ({ patientId }) =>
    grpcCall(clients.analyse, 'ListAnalysesByPatient', { patientId }).then(r => r.analyses),
  resultat: ({ id }) => grpcCall(clients.resultat, 'GetResultat', { id }),
  resultatsByPatient: ({ patientId }) =>
    grpcCall(clients.resultat, 'GetResultatsByPatient', { patientId }).then(r => r.resultats),

  // Mutations
  createPatient: (args) => grpcCall(clients.patient, 'CreatePatient', args),
  createAnalyse: (args) => grpcCall(clients.analyse, 'CreateAnalyse', args)
};

module.exports = resolvers;