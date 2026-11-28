# models/

Data-access layer. From Step 4 onwards this holds thin, table-focused query
modules (e.g. `student.model.js`) that run parameterized SQL against the shared
pool from `config/database.js`. No SQL is written in routes or controllers.
