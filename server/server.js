const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const app = require('./app');
const connectDB = require('./config/db');
const { runSeed } = require('./utils/seed');

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    await connectDB();

    if (process.env.AUTO_SEED === 'true') {
      await runSeed({ forceReset: false });
    }

    app.listen(PORT, () => {
      console.log(`[CollabSpace API] Running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Startup Error]', err.message);
    process.exit(1);
  }
})();
