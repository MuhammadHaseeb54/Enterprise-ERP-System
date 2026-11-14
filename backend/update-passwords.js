const { Client } = require('pg');
const bcrypt = require('bcryptjs');

async function run() {
  const connectionString = 'postgresql://postgres:Reshail50%40@localhost:5432/erp_db';
  
  const client = new Client({
    connectionString: connectionString,
  });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL');

    const newPasswordHash = await bcrypt.hash('admin', 10);
    
    const res = await client.query(
      "UPDATE users SET password = $1 WHERE role IN ('student', 'teacher')",
      [newPasswordHash]
    );

    console.log(`Updated ${res.rowCount} users.`);
    console.log("Passwords updated successfully for students and teachers.");

    await client.end();
  } catch (error) {
    console.error('Error updating passwords:', error);
    process.exit(1);
  }
}

run();
