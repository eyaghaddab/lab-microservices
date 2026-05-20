const express = require('express');
const router = express.Router();
const clients = require('../grpc/clients');

// Helper pour wrapper les appels gRPC
function grpcCall(client, method, data) {
  return new Promise((resolve, reject) => {
    client[method](data, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
}

// ===== PATIENTS =====
router.post('/patients', async (req, res) => {
  try {
    const result = await grpcCall(clients.patient, 'CreatePatient', req.body);
    res.status(201).json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/patients', async (req, res) => {
  try {
    const result = await grpcCall(clients.patient, 'ListPatients', {});
    res.json(result.patients);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/patients/:id', async (req, res) => {
  try {
    const result = await grpcCall(clients.patient, 'GetPatient', { id: req.params.id });
    res.json(result);
  } catch (err) { res.status(404).json({ error: err.message }); }
});

router.put('/patients/:id', async (req, res) => {
  try {
    const result = await grpcCall(clients.patient, 'UpdatePatient', { id: req.params.id, ...req.body });
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/patients/:id', async (req, res) => {
  try {
    const result = await grpcCall(clients.patient, 'DeletePatient', { id: req.params.id });
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ===== ANALYSES =====
router.post('/analyses', async (req, res) => {
  try {
    const result = await grpcCall(clients.analyse, 'CreateAnalyse', req.body);
    res.status(201).json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/analyses/:id', async (req, res) => {
  try {
    const result = await grpcCall(clients.analyse, 'GetAnalyse', { id: req.params.id });
    res.json(result);
  } catch (err) { res.status(404).json({ error: err.message }); }
});

router.get('/analyses/patient/:patientId', async (req, res) => {
  try {
    const result = await grpcCall(clients.analyse, 'ListAnalysesByPatient', { patientId: req.params.patientId });
    res.json(result.analyses);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/analyses/:id', async (req, res) => {
  try {
    const result = await grpcCall(clients.analyse, 'UpdateStatut', { id: req.params.id, statut: req.body.statut });
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ===== RÉSULTATS =====
router.get('/resultats/:id', async (req, res) => {
  try {
    const result = await grpcCall(clients.resultat, 'GetResultat', { id: req.params.id });
    res.json(result);
  } catch (err) { res.status(404).json({ error: err.message }); }
});

router.get('/resultats/patient/:patientId', async (req, res) => {
  try {
    const result = await grpcCall(clients.resultat, 'GetResultatsByPatient', { patientId: req.params.patientId });
    res.json(result.resultats);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;