import Conexao from "./Conexao.js";
import { renovarEnergia } from "./Energia.js";
import { expirarOfensiva } from "./Ofensiva.js";

class Perfil {
    static async getPerfil(idUsuario) {
        const renovacao = Conexao.connect();
        try {
            await renovarEnergia(renovacao, idUsuario);
            await expirarOfensiva(renovacao, idUsuario);
        } finally {
            renovacao.end();
        }
        return new Promise((resolve, reject) => {
            const connection = Conexao.connect();
            const sql = `
                        SELECT
                            id_usuario,
                            adm,
                            nome_de_exibicao,
                            nome_de_usuario,
                            bio,
                            streak,
                            email,
                            foto_perfil_texto AS foto,
                            cor_fundo,
                            energia,
                            streak,
                            xp,
                            xp_semanal,
                            posicao_ranking,
                            divisao,
                            atvidades_concluidas_portugues,
                            atvidades_concluidas_matematica,
                            atvidades_concluidas_ciencias,
                            atvidades_concluidas_geografia,
                            atvidades_concluidas_ingles,
                            atvidades_concluidas_historia,
                            atvidades_concluidas_geral,
                            (SELECT COUNT(*) FROM perguntas) AS total_perguntas
                        FROM usuarios
                        WHERE id_usuario = ?
                        LIMIT 1;
            `;
            connection.query(sql, [idUsuario], (error, results) => {
                connection.end();
                if (error) {
                    console.error('Erro ao buscar perfil:', error);
                    return reject(error);
                }
                if (!results || results.length === 0) {
                    return resolve(null);
                }
                const usuario = results[0];
                resolve(usuario);
            });
        });
    }
    static mudarNome(dados) {
        return new Promise((resolve, reject) => {
            const connection = Conexao.connect();
            const sql = `
                UPDATE usuarios
                SET nome_de_exibicao = ?
                WHERE id_usuario = ?
            `;
            connection.query(
                sql,
                [dados.nome, dados.id],
                (error, results) => {
                    connection.end();
                    if (error) {
                        console.error('Erro ao atualizar perfil:', error);
                        return reject(error);
                    }
                    resolve(results);
                }
            );
        })
    }
    static mudarPerfil(dados) {
        return new Promise((resolve, reject) => {
            const connection = Conexao.connect();
            const sql = `
                UPDATE usuarios
                SET bio = ?
                WHERE id_usuario = ?
            `;
            connection.query(
                sql,
                [dados.bio, dados.id],
                (error, results) => {
                    connection.end();
                    if (error) {
                        console.error('Erro ao atualizar perfil:', error);
                        return reject(error);
                    }
                    resolve(results);
                }
            );
        });
    }
    static atualizarFoto(dados) {
        return new Promise((resolve, reject) => {
            const connection = Conexao.connect();
            const sql = `
                UPDATE usuarios
                SET foto_perfil_texto = ?
                WHERE id_usuario = ?
            `;
            connection.query(
                sql,
                [dados.foto, dados.id],
                (error, results) => {
                    connection.end();
                    if (error) {
                        console.error('Erro ao atualizar foto:', error);
                        return reject(error);
                    }
                    resolve(results);
                }
            );
        });
    }
    static atualizarAparencia(dados) {
        return new Promise((resolve, reject) => {
            const connection = Conexao.connect();
            connection.query(
                'UPDATE usuarios SET foto_perfil_texto = ?, cor_fundo = ? WHERE id_usuario = ?',
                [dados.foto, dados.cor_fundo, dados.id],
                (error, results) => {
                    connection.end();
                    if (error) return reject(error);
                    resolve(results);
                }
            );
        });
    }
}

export default Perfil
