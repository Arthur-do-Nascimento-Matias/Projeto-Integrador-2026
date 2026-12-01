import mysql from 'mysql2/promise';

class Conexao {
    static pool = mysql.createPool({
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'simiolab',

        waitForConnections: true,
        connectionLimit: 1000,
        maxIdle: 5,
        idleTimeout: 60000,
        queueLimit: 0
    });

    static async connect() {
        return this.pool;
    }

    static async consultar(sql, parametros = []) {
        const [resultado] = await this.pool.execute(sql, parametros);
        return resultado;
    }
}

export default Conexao;
