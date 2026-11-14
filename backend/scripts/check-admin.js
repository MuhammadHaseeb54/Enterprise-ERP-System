const { Client } = require("pg");

const url = "postgresql://postgres:Reshail50%40@localhost:5432/erp_db";

async function main() {
  const client = new Client({ connectionString: url });
  await client.connect();
  const res = await client.query("select * from users where email = $1", ["admin@gmail.com"]);
  console.log(res.rows);
  await client.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
