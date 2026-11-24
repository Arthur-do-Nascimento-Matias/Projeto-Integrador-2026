import Conexao from "./Conexao.js"

class Ranking {
     static async getPosicao(idUser) {
        return new Promise((resolve, reject) => {
            const connection = Conexao.connect()
            const sql = `SELECT posicao
                            FROM (
                                SELECT
                                    id_usuario,
                                    ROW_NUMBER() OVER (
                                        ORDER BY xp_semanal DESC, id_usuario ASC
                                    ) AS posicao
                                FROM usuarios
                            ) AS ranking
                            WHERE id_usuario = ?;`
            connection.query(sql, [idUser], (error, results) => {
                if(error) {
                    connection.end()
                    return reject(error)
                }
                connection.end()
                resolve(results[0] ?? { posicao: null })
            })
        })
    }

    static async getRanking() {
        return new Promise((resolve, reject) => {
            const connection = Conexao.connect();
            const sql = `SELECT
                            id_usuario,
                            nome_de_exibicao,
                            nome_de_usuario,
                            xp_semanal,
                            foto_perfil_texto AS foto,
                            cor_fundo
                            FROM usuarios
                            ORDER BY
                            xp_semanal DESC,
                            nome_de_exibicao ASC,
                            id_usuario ASC`
            connection.query(sql, (error, lista) => {
                if (error) {
                    connection.end()
                    return reject(error)
                }
                connection.end()
                resolve(lista)
            })
        })
    }
}

export default Ranking
