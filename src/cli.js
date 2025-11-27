const { importCSV } = require('./importer');
const { testConnection, closePool } = require('./db');
require('dotenv').config();

async function main() {
  try {
    const csvPath = process.argv[2] || process.env.CSV_PATH;

    if (!csvPath) {
      console.error('Error: CSV path not provided.');
      console.error('Usage: node src/cli.js [csvPath]');
      console.error('Or set CSV_PATH in .env file');
      process.exit(1);
    }

    console.log('Testing database connection...');
    await testConnection();

    console.log(`\nStarting import from: ${csvPath}\n`);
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

    await closePool();
    process.exit(0);
  } catch (error) {
    console.error('\nError:', error.message);
    console.error(error.stack);
    await closePool();
    process.exit(1);
  }
}

main();

