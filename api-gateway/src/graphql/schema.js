const { buildSchema } = require('graphql');

const schema = buildSchema(`
  type Patient {
    id: String
    nom: String
    prenom: String
    dateNaissance: String
    email: String
    telephone: String
    createdAt: String
  }

  type Mesure {
    nom: String
    valeur: String
    unite: String
    norme: String
  }

  type Analyse {
    id: String
    patientId: String
    type: String
    statut: String
    notes: String
    createdAt: String
  }

  type Resultat {
    id: String
    analyseId: String
    patientId: String
    type: String
    mesures: [Mesure]
    interpretation: String
    alerte: Boolean
    createdAt: String
  }

  type Query {
    patient(id: String!): Patient
    patients: [Patient]
    analyse(id: String!): Analyse
    analysesByPatient(patientId: String!): [Analyse]
    resultat(id: String!): Resultat
    resultatsByPatient(patientId: String!): [Resultat]
  }

  type Mutation {
    createPatient(nom: String!, prenom: String!, dateNaissance: String, email: String, telephone: String): Patient
    createAnalyse(patientId: String!, type: String!, notes: String): Analyse
  }
`);

module.exports = schema;