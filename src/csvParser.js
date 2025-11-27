const { Readable } = require('stream');

class CSVParser extends Readable {
  constructor(fileStream) {
    super({ objectMode: true });
    this.fileStream = fileStream;
    this.buffer = '';
    this.currentRow = [];
    this.currentField = '';
    this.state = 'OUTSIDE_FIELD';
    this.lineNumber = 0;

    fileStream.on('data', (chunk) => {
      this.buffer += chunk.toString('utf8');
      this.processBuffer();
    });

    fileStream.on('end', () => {
      this.finalizeRow();
      this.push(null); 
    });

    fileStream.on('error', (err) => {
      this.emit('error', err);
    });
  }


  processBuffer() {
    let i = 0;
    while (i < this.buffer.length) {
      const char = this.buffer[i];
      const nextChar = i + 1 < this.buffer.length ? this.buffer[i + 1] : null;

      switch (this.state) {
        case 'OUTSIDE_FIELD':
          if (char === '"') {
            this.state = 'INSIDE_QUOTED';
            i++;
          } else if (char === ',') {
            this.currentRow.push(this.currentField.trim());
            this.currentField = '';
            i++;
          } else if (char === '\n' || char === '\r') {
            if (char === '\r' && nextChar === '\n') {
              i += 2;
            } else {
              i++;
            }
            this.finalizeRow();
          } else if (char === ' ' || char === '\t') {
            i++;
          } else {
            this.state = 'INSIDE_UNQUOTED';
            this.currentField += char;
            i++;
          }
          break;

        case 'INSIDE_UNQUOTED':
          if (char === ',') {
            this.currentRow.push(this.currentField.trim());
            this.currentField = '';
            this.state = 'OUTSIDE_FIELD';
            i++;
          } else if (char === '\n' || char === '\r') {
            if (char === '\r' && nextChar === '\n') {
              i += 2;
            } else {
              i++;
            }
            this.finalizeRow();
          } else {
            this.currentField += char;
            i++;
          }
          break;

        case 'INSIDE_QUOTED':
          if (char === '"' && nextChar === '"') {
            this.currentField += '"';
            i += 2;
          } else if (char === '"') {
            this.state = 'QUOTE_IN_QUOTED';
            i++;
          } else {
            this.currentField += char;
            i++;
          }
          break;

        case 'QUOTE_IN_QUOTED':
          if (char === ',') {
            this.currentRow.push(this.currentField);
            this.currentField = '';
            this.state = 'OUTSIDE_FIELD';
            i++;
          } else if (char === '\n' || char === '\r') {
            if (char === '\r' && nextChar === '\n') {
              i += 2;
            } else {
              i++;
            }
            this.finalizeRow();
          } else if (char === '"') {
            this.currentField += '"';
            this.state = 'INSIDE_QUOTED';
            i++;
          } else {
            this.currentField += '"' + char;
            this.state = 'INSIDE_QUOTED';
            i++;
          }
          break;
      }
    }

    this.buffer = this.buffer.substring(i);
  }

  finalizeRow() {
    if (this.currentField !== '' || this.currentRow.length > 0) {
      if (this.state === 'INSIDE_QUOTED' || this.state === 'QUOTE_IN_QUOTED') {
        this.currentRow.push(this.currentField);
      } else {
        this.currentRow.push(this.currentField.trim());
      }
      this.currentField = '';
      this.state = 'OUTSIDE_FIELD';

      if (this.currentRow.length > 0) {
        this.lineNumber++;
        this.push({
          rowNumber: this.lineNumber,
          fields: [...this.currentRow]
        });
      }
      this.currentRow = [];
    }
  }

  _read() {
  }
}


function parseCSV(fileStream) {
  return new CSVParser(fileStream);
}

module.exports = {
  parseCSV,
  CSVParser
};

