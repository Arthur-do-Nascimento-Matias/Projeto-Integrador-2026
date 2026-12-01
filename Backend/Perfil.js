import Conexao from "./Conexao.js";
import { renovarEnergia } from "./Energia.js";
import { expirarOfensiva } from "./Ofensiva.js";

class Perfil {
    static async getPerfil(idUsuario) {
        const connection = await Conexao.connect();

        await renovarEnergia(connection, idUsuario);
        await expirarOfensiva(connection, idUsuario);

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

            const [results] = await connection.execute(sql, [idUsuario])

            if (!results || results.length === 0) {
                return(null);
            }

            const usuario = results[0];
            return(usuario);
    }
    static async mudarNome(dados) {
            const connection = await Conexao.connect();
            const sql = `
                UPDATE usuarios
                SET nome_de_exibicao = ?
                WHERE id_usuario = ?
            `;

            const [results] = await connection.execute(
                sql, 
                [
                    dados.nome,
                    dados.id
                ]
            )

            return results
    }
    static async mudarPerfil(dados) {
            const connection = await Conexao.connect();
            const sql = `
                UPDATE usuarios
                SET bio = ?
                WHERE id_usuario = ?
            `;

            const [results] = await connection.execute(
                sql,
                [
                    dados.bio,
                    dados.id
                ])
                return results
    }

    static async atualizarFoto(dados) {
            const connection = await Conexao.connect();
            const sql = `
                UPDATE usuarios
                SET foto_perfil_texto = ?
                WHERE id_usuario = ?
            `;

            const [results] = await connection.execute(
                sql,
                [
                    dados.foto,
                    dados.id
                ])

            return results
    }
    static async atualizarAparencia(dados) {
            const connection = await Conexao.connect();

            const sql = `UPDATE usuarios 
                            SET foto_perfil_texto = ?, 
                            cor_fundo = ? 
                            WHERE id_usuario = ?`

            const [results] = await connection.execute(
                sql,
                [
                    dados.foto,
                    dados.cor_fundo,
                    dados.id
                ])

            return results
    }
}

export default Perfil
