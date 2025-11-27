const fs = require('fs');
const { parseCSV } = require('./csvParser');
const { insertBatch } = require('./db');
const { setNested, getNested, parseEmptyToNull, getAgeBucket, formatAgeDistribution } = require('./utils');


async function importCSV(csvPath) {
  
  if (!fs.existsSync(csvPath)) {
    throw new Error(`CSV file not found: ${csvPath}`);
  }

  
  const ageCounts = {
    lt20: 0,
    '20to40': 0,
    '40to60': 0,
    gt60: 0
  };

  let headers = null;
  let batch = [];
  const batchSize = parseInt(process.env.BATCH_SIZE || '1000');
  let totalRows = 0;

  return new Promise((resolve, reject) => {
    const fileStream = fs.createReadStream(csvPath, { encoding: 'utf8' });
    const csvStream = parseCSV(fileStream);

    csvStream.on('data', async (rowData) => {
      try {
        
        if (!headers) {
          headers = rowData.fields.map(h => h.trim());
          validateHeaders(headers);
          return;
        }

        
        const rowObj = buildRowObject(headers, rowData.fields);
        const mappedUser = mapToUser(rowObj);

        
        if (mappedUser.age === null || isNaN(mappedUser.age)) {
          throw new Error(`Invalid age at row ${rowData.rowNumber}: ${rowObj.age}`);
        }

        
        const bucket = getAgeBucket(mappedUser.age);
        ageCounts[bucket]++;

        
        batch.push(mappedUser);
        totalRows++;

        
        if (batch.length >= batchSize) {
          csvStream.pause(); 
          try {
            await insertBatch(batch);
            console.log(`Inserted batch of ${batch.length} rows (total: ${totalRows})`);
            batch = [];
            csvStream.resume();
          } catch (error) {
            csvStream.destroy();
            reject(new Error(`Batch insert failed at row ${rowData.rowNumber}: ${error.message}`));
          }
        }
      } catch (error) {
        csvStream.destroy();
        reject(new Error(`Error processing row ${rowData.rowNumber}: ${error.message}`));
      }
    });

    csvStream.on('end', async () => {
      try {
        
        if (batch.length > 0) {
          await insertBatch(batch);
          console.log(`Inserted final batch of ${batch.length} rows (total: ${totalRows})`);
        }

        
        const distribution = formatAgeDistribution(ageCounts);
        resolve({
          totalRows,
          distribution
        });
      } catch (error) {
        reject(new Error(`Error finalizing import: ${error.message}`));
      }
    });

    csvStream.on('error', (error) => {
      reject(new Error(`CSV parsing error: ${error.message}`));
    });
  });
}


function validateHeaders(headers) {
  const requiredHeaders = ['name.firstName', 'name.lastName', 'age'];
  const headerSet = new Set(headers);

  for (const required of requiredHeaders) {
    if (!headerSet.has(required)) {
      throw new Error(`Missing required header: ${required}`);
    }
  }
}


function buildRowObject(headers, values) {
  const rowObj = {};

  for (let i = 0; i < headers.length; i++) {
    const header = headers[i];
    const rawValue = values[i] || '';
    const value = parseEmptyToNull(rawValue.trim());

    if (header.includes('.')) {
      
      const path = header.split('.');
      setNested(rowObj, path, value);
    } else {
      
      rowObj[header] = value;
    }
  }

  return rowObj;
}


function mapToUser(rowObj) {
  
  const firstName = getNested(rowObj, ['name', 'firstName']) || '';
  const lastName = getNested(rowObj, ['name', 'lastName']) || '';
  const name = `${firstName} ${lastName}`.trim();

  const ageStr = rowObj.age || getNested(rowObj, ['age']);
  const age = ageStr !== null && ageStr !== undefined ? parseInt(ageStr, 10) : null;

  
  const address = rowObj.address || null;

  
  const additional_info = {};
  for (const key in rowObj) {
    if (key !== 'name' && key !== 'age' && key !== 'address') {
      const value = rowObj[key];
      if (value !== undefined && value !== null) {
        additional_info[key] = value;
      }
    }
  }

  return {
    name,
    age,
    address: address && Object.keys(address).length > 0 ? address : null,
    additional_info: Object.keys(additional_info).length > 0 ? additional_info : null
  };
}

module.exports = {
  importCSV
};

