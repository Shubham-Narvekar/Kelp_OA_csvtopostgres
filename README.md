# CSV to Postgres Importer

A Node.js application that reads CSV files, parses them with custom logic (no CSV npm libraries), and imports data into PostgreSQL with nested JSON support.

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL database
- pnpm (package manager)

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your PostgreSQL credentials and CSV file path.

3. **Create database and table:**
   run the SQL manually in your PostgreSQL client.

## Usage

### Option 1: Express API

Start the server:
```bash
npm start
```

### Option 2: CLI Script

Run import directly:
```bash
npm run import
```

## CSV Format Requirements

- First row must contain headers
- Mandatory fields (must be present):
  - `name.firstName`
  - `name.lastName`
  - `age`
- Other fields can use dotted notation (e.g., `address.line1`, `address.city`)
- Fields can be quoted and may contain commas/newlines

## Database Schema

```sql
CREATE TABLE public.users (
  id serial4 PRIMARY KEY,
  "name" varchar NOT NULL,
  age int4 NOT NULL,
  address jsonb NULL,
  additional_info jsonb NULL
);
```

## Age Distribution

After import, the application prints age-group percentage distribution:
- `< 20`
- `20 to 40` (inclusive)
- `40 to 60` (inclusive)
- `> 60`

## Project Structure

```
.
├── src/
│   ├── index.js          # Express server
│   ├── cli.js            # CLI entry point
│   ├── csvParser.js      # Custom CSV parser
│   ├── importer.js       # Main import logic
│   ├── db.js             # Database connection
│   └── utils.js          # Utility functions
├── migrations/
│   └── create_users_table.sql
├── data/
│   └── sample.csv        # Example CSV file
├── .env.example
├── package.json
└── README.md
```
