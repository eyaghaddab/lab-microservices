const express = require('express');
const { graphqlHTTP } = require('express-graphql');
const schema = require('./graphql/schema');
const resolvers = require('./graphql/resolvers');
const restRoutes = require('./rest/routes');

const app = express();
app.use(express.json());

// ✅ CORS — autoriser le navigateur à accéder à l'API
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// Routes REST
app.use('/api', restRoutes);

// GraphQL
app.use('/graphql', graphqlHTTP({
  schema,
  rootValue: resolvers,
  graphiql: true
}));

// Page d'accueil
app.get('/', (req, res) => {
  res.json({
    message: '🧪 API Gateway - Laboratoire Médical',
    endpoints: {
      rest: 'http://localhost:3000/api',
      graphql: 'http://localhost:3000/graphql'
    }
  });
});

app.listen(3000, () => {
  console.log('✅ API Gateway démarré sur http://localhost:3000');
  console.log('📊 GraphQL UI : http://localhost:3000/graphql');
});