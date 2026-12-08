const NodeCache = require('node-cache');

const DOCTORS_CACHE_KEY = 'doctors:all';

// Shared in-memory cache with 60-second TTL
const cache = new NodeCache({ stdTTL: 60 });

module.exports = {
  cache,
  DOCTORS_CACHE_KEY,
};
