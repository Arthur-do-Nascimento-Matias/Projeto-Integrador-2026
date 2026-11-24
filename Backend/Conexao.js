import { expirarOfensiva } from './Ofensiva.js';
import { renovarEnergia, consultar } from './Energia.js';

import { rejects } from 'assert';
import { error } from 'console';
import mysql from 'mysql2';
import { resolve } from 'nodemailer/lib/shared/url.js';
class Conexao {
    static connect() {
        const connection = mysql.createConnection({
                host: process.env.DB_HOST || '127.0.0.1',
                port: Number(process.env.DB_PORT || 3306),
                user: process.env.DB_USER || 'root',
                password: process.env.DB_PASSWORD || '',
                database: process.env.DB_NAME || 'integrador',
            });
        connection.connect();
        return connection;
    }
}

export default Conexao;
