import Conexao from "./Conexao.js";

function formatarData(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
}

class Sequencia {

    static async streak(idUser) {

      const connection = await Conexao.connect()

            const hoje = formatarData(new Date());

            // Atualiza somente se ainda não houve atividade hoje.
            // O cálculo e o salvamento acontecem no mesmo UPDATE.
            const atualizar = `
                UPDATE usuarios
                SET
                    streak = CASE
                        WHEN ultima_atividade = DATE_SUB(?, INTERVAL 1 DAY)
                        THEN COALESCE(streak, 0) + 1
                        ELSE 1
                    END,
                    ultima_atividade = ?
                WHERE id_usuario = ?
                  AND (
                      ultima_atividade IS NULL
                      OR ultima_atividade < ?
                  )
            `;

            const [update] = await connection.execute(
                atualizar,
                [
                    hoje,
                    hoje,
                    idUser,
                    hoje
                ])

                const consultar = `
                    SELECT streak, ultima_atividade
                    FROM usuarios
                    WHERE id_usuario = ?
                `;

                const [results] = await connection.execute(consultar, [idUser])

                if (results.length === 0) {
                    return (
                        new Error("Usuário não encontrado")
                    );
                }
                return{
                    streak: Number(results[0].streak) || 0,
                    ultima_atividade: results[0].ultima_atividade
                };
            }      
        }

export default Sequencia;
