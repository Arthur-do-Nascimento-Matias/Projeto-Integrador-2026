import Conexao from "./Conexao.js"

class Ranking {
     static async getPosicao(idUser) {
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

            const [results] = await connection.execute(sql, [idUser])

            return(results[0] ?? { posicao: null })
            
        } 

    static async getRanking() {
            const connection = await Conexao.connect();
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

            const [lista] = await connection.execute(sql)
            return lista
         }
}

export default Ranking
