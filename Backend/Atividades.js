import Conexao from "./Conexao.js"
import { renovarEnergia } from "./Energia.js"
import { consultar } from "./Energia.js"
import { DIA_ENERGIA_SQL } from './Energia.js';

class Atividades{
    constructor(nome, pergunta, alternativa1, alternativa2, alternativa3, respostaCertas) {
        this.nome = nome
        this.pergunta = pergunta
        this.alternativas = [alternativa1, alternativa2, alternativa3]
        this.respostaCertas = respostaCertas
    }
    static async getAtividades(param) {
        const connection = Conexao.connect();
        try {
            await renovarEnergia(connection, param.id);
            const usuarios = await consultar(connection,
                'SELECT energia FROM usuarios WHERE id_usuario = ?', [param.id]);
            if (!usuarios.length) {
                throw Object.assign(new Error('Usuário não encontrado.'), { status: 404 });
            }
            if (Number(usuarios[0].energia) <= 0) {
                throw Object.assign(new Error('Energia insuficiente. Você recebe 5 energias no próximo dia.'), { status: 403 });
            }
            const perguntas = await consultar(connection,
                'SELECT * FROM perguntas WHERE id_materia = ? AND ordem = ?',
                [param.materia, param.atividadeAtual]);
            if (!perguntas.length) {
                return { concluido: true, perguntas: [], alternativas: [] };
            }
            const alternativas = await consultar(connection,
                'SELECT * FROM alternativas WHERE id_pergunta = ?',
                [perguntas[0].id_pergunta]);
            return { perguntas, alternativas };
        } finally {
            connection.end();
        }
    }
    static criarTrilha(id, idUser) {
        const colunas = [
            'atvidades_concluidas_geral',
            'atvidades_concluidas_matematica',
            'atvidades_concluidas_portugues',
            'atvidades_concluidas_historia',
            'atvidades_concluidas_geografia',
            'atvidades_concluidas_ciencias',
            'atvidades_concluidas_ingles'
        ];
        return new Promise((resolve, reject) => {
            const connection = Conexao.connect();
            console.log("ID da matéria:", id);
            console.log("ID do usuário:", idUser);
            const sql = `
                SELECT
                    p.*,
                    u.${colunas[id]} AS atividades_concluidas
                FROM perguntas p
                JOIN usuarios u ON u.id_usuario = ?
                WHERE p.id_materia = ?
                ORDER BY p.ordem ASC;
`;
            connection.query(sql, [idUser, id], (error, indices) => {
                connection.end();
                if (error) {
                    return reject(error);
                }
                console.log('here')
                console.log(indices)
                resolve({
                    indices
                });
            });
        });
    }
    static async atualizarAtividade(dados) {
        const colunas = [
            'atvidades_concluidas_geral',
            'atvidades_concluidas_matematica',
            'atvidades_concluidas_portugues',
            'atvidades_concluidas_historia',
            'atvidades_concluidas_geografia',
            'atvidades_concluidas_ciencias',
            'atvidades_concluidas_ingles'
        ];
        const materia = Number(dados.materia);
        const atividade = Number(dados.atividade);
        const idUsuario = Number(dados.id);
        const falha = (mensagem, status = 400) => Object.assign(new Error(mensagem), { status });
        if (!Number.isInteger(materia) || materia < 1 || materia >= colunas.length) {
            throw falha('Matéria inválida.');
        }
        if (!Number.isSafeInteger(atividade) || atividade < 1) {
            throw falha('Informe o número da atividade, não o índice da pergunta.');
        }
        if (!Number.isSafeInteger(idUsuario) || idUsuario < 1) {
            throw falha('Usuário inválido.');
        }
        const coluna = colunas[materia];
        const xp = 50;
        const connection = Conexao.connect();
        const query = (sql, params) => new Promise((resolve, reject) => {
            connection.query(sql, params, (erro, resultado) => erro ? reject(erro) : resolve(resultado));
        });
        let transacaoAberta = false;
        try {
            await query('START TRANSACTION');
            transacaoAberta = true;
            await renovarEnergia(connection, idUsuario);
            // Compare e atualize na mesma instrução SQL: duas chamadas concorrentes
            // para a atividade 1 não conseguem avançar o contador até 2.
            const resultado = await query(`
                UPDATE usuarios
                SET ${coluna} = ?,
                    energia = energia - 1,
                    atvidades_concluidas_geral = COALESCE(atvidades_concluidas_geral, 0) + 1,
                    xp = COALESCE(xp, 0) + ?,
                    xp_semanal = COALESCE(xp_semanal, 0) + ?,
                    streak = CASE
                        WHEN data_ultima_atividade = ${DIA_ENERGIA_SQL}
                            THEN COALESCE(streak, 0)
                        WHEN data_ultima_atividade = ${DIA_ENERGIA_SQL} - INTERVAL 1 DAY
                            THEN COALESCE(streak, 0) + 1
                        ELSE 1
                    END,
                    data_ultima_atividade = ${DIA_ENERGIA_SQL}
                WHERE id_usuario = ?
                  AND COALESCE(${coluna}, 0) = ?
                  AND energia > 0
            `, [atividade, xp, xp, idUsuario, atividade - 1]);
            if (resultado.affectedRows === 1) {
                await query('COMMIT');
                transacaoAberta = false;
                return { registrada: true, jaRegistrada: false, xp_ganho: xp, atividades_concluidas: atividade };
            }
            const usuarios = await query(`
                SELECT COALESCE(${coluna}, 0) AS concluidas, energia
                FROM usuarios WHERE id_usuario = ? LIMIT 1
            `, [idUsuario]);
            if (!usuarios.length) throw falha('Usuário não encontrado.', 404);
            const concluidas = Number(usuarios[0].concluidas);
            if (concluidas >= atividade) {
                await query('COMMIT');
                transacaoAberta = false;
                return { registrada: false, jaRegistrada: true, xp_ganho: 0, atividades_concluidas: concluidas };
            }
            if (Number(usuarios[0].energia) <= 0) throw falha('Energia insuficiente.', 403);
            throw falha('Esta atividade ainda está bloqueada. Atualize a trilha.', 409);
        } finally {
            try {
                if (transacaoAberta) await query('ROLLBACK');
            } finally {
                connection.end();
            }
        }
    }
}

export default Atividades
