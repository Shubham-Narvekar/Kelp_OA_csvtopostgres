const express = require('express');
const { importCSV } = require('./importer');
const { testConnection } = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;


app.use(express.json());


app.get('/health', async (req, res) => {
  try {
    await testConnection();
    res.json({ status: 'ok', message: 'Server and database are healthy' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});


app.post('/import', async (req, res) => {
  try {
    const csvPath = req.body.csvPath || process.env.CSV_PATH;

    if (!csvPath) {
      return res.status(400).json({
        error: 'CSV path not provided. Set CSV_PATH in .env or provide csvPath in request body.'
      });
    }

    console.log(`Starting import from: ${csvPath}`);
    const startTime = Date.now();

    const result = await importCSV(csvPath);

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log('\n=== Age-Group % Distribution ===');
    console.log(`< 20        ${result.distribution['< 20']}%`);
    console.log(`20 to 40    ${result.distribution['20 to 40']}%`);
    console.log(`40 to 60    ${result.distribution['40 to 60']}%`);
    console.log(`> 60        ${result.distribution['> 60']}%`);
    console.log(`\nTotal rows imported: ${result.totalRows}`);
    console.log(`Import completed in ${duration} seconds\n`);

    res.json({
      success: true,
      totalRows: result.totalRows,
      distribution: result.distribution,
      duration: `${duration}s`
    });
  } catch (error) {
    console.error('Import error:', error.message);
    res.status(500).json({
      error: 'Import failed',
      message: error.message
    });
  }
});

async function startServer() {
  try {
    
    await testConnection();

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`POST /import - Trigger CSV import`);
      console.log(`GET /health - Health check\n`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();

