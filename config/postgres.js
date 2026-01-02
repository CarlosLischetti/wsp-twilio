const { Client } = require('pg');
const client = new Client({
  user:     process.env.SQL_USER,
  host:     process.env.SQL_HOST,
  database: process.env.SQL_DATABASE,
  password: process.env.SQL_PASS,
  port:     process.env.SQL_PORT,
})
try {
    client.connect();
} catch (error) {
    console.log('Error al conectar a la base de datos');
    console.log(error);
}
  
module.exports = {client}