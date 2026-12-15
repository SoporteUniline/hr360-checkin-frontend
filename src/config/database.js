const mysql = require("mysql2");

if (!global._mysqlPool) {
  global._mysqlPool = mysql
    .createPool({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "tu_base_de_datos",
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      // (02/12/2026) Conexiones vivas: sin esto, una conexión inactiva que el servidor o la red cerraron podía dejar
      // colgada la siguiente consulta (p. ej. «Validando suscripción…» del reloj) hasta que el sistema la daba por muerta.
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      connectTimeout: 8000,
      maxIdle: 5,
      idleTimeout: 60000,
    })
    .promise();
}

module.exports = global._mysqlPool;
