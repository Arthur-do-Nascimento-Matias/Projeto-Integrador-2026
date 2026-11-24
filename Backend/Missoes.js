import Conexao from './Conexao.js'

const TIPOS_MISSAO = [
    'acertar_questao',
    'concluir_atividade',
    'abrir_livros',
    'acertos_seguidos',
    'atividade_sem_erros',
    'enviar_mensagem_moki',
    'estudar_materias',
    'visitar_biblioteca',
    'tempo_leitura'
]

const COLUNAS_MATERIAS = {
    1: 'atvidades_concluidas_matematica',
    2: 'atvidades_concluidas_portugues',
    3: 'atvidades_concluidas_historia',
    4: 'atvidades_concluidas_geografia',
    5: 'atvidades_concluidas_ciencias',
    6: 'atvidades_concluidas_ingles'
}

const TIPOS_EVENTO = [
    'resposta',
    'atividade',
    'biblioteca',
    'livro',
    'mensagem',
    'leitura'
]

let preparacao = null

function consultar(conexao, sql, valores = []) {
    return new Promise((resolve, reject) => {
        conexao.query(sql, valores, (erro, resultado) => {
            if (erro) {
                reject(erro)
                return
            }

            resolve(resultado)
        })
    })
}

function erroCliente(mensagem) {
    const erro = new Error(mensagem)
    erro.status = 400
    return erro
}

function uuidValido(valor) {
    return /^[a-f0-9-]{36}$/i.test(String(valor || ''))
}

export function calcularProgresso(eventos) {
    const acertos = new Set()
    const atividades = new Set()
    const atividadesSemErros = new Set()
    const materias = new Set()
    const livros = new Set()
    const mensagens = new Set()

    let sequencia = 0
    let melhorSequencia = 0
    let visitasBiblioteca = 0
    let segundosLeitura = 0

    for (const evento of eventos) {
        if (evento.tipo === 'resposta') {
            if (Number(evento.correta) === 1) {
                if (!acertos.has(evento.referencia)) {
                    acertos.add(evento.referencia)
                    sequencia++

                    melhorSequencia = Math.max(
                        melhorSequencia,
                        sequencia
                    )
                }
            } else {
                sequencia = 0
            }
        }

        if (evento.tipo === 'atividade') {
            atividades.add(evento.referencia)
            materias.add(Number(evento.materia))

            if (Number(evento.correta) === 1) {
                atividadesSemErros.add(
                    evento.referencia
                )
            }
        }

        if (evento.tipo === 'livro') {
            livros.add(evento.referencia)
        }

        if (evento.tipo === 'biblioteca') {
            visitasBiblioteca = 1
        }

        if (evento.tipo === 'mensagem') {
            mensagens.add(evento.referencia)
        }

        if (evento.tipo === 'leitura') {
            segundosLeitura +=
                Number(evento.correta) || 0
        }
    }

    return {
        acertar_questao: acertos.size,
        concluir_atividade: atividades.size,
        abrir_livros: livros.size,
        acertos_seguidos: melhorSequencia,
        atividade_sem_erros: atividadesSemErros.size,
        enviar_mensagem_moki: mensagens.size,
        estudar_materias: materias.size,
        visitar_biblioteca: visitasBiblioteca,
        tempo_leitura: Math.floor(segundosLeitura / 60)
    }
}

class Missoes {
    static preparar() {
        if (!preparacao) {
            preparacao = (async () => {
                const conexao = Conexao.connect()

                try {
                    await consultar(
                        conexao,
                        `
                        CREATE TABLE IF NOT EXISTS eventos_missoes (
                            id_evento BIGINT UNSIGNED
                                NOT NULL AUTO_INCREMENT,

                            id_usuario INT NOT NULL,
                            data_evento DATE NOT NULL,
                            tipo VARCHAR(24) NOT NULL,
                            referencia VARCHAR(100) NOT NULL,
                            materia INT NULL,
                            correta TINYINT NULL,

                            criado_em DATETIME NOT NULL
                                DEFAULT CURRENT_TIMESTAMP,

                            PRIMARY KEY (id_evento),

                            UNIQUE KEY uq_evento_missao (
                                id_usuario,
                                data_evento,
                                tipo,
                                referencia
                            ),

                            KEY idx_eventos_dia (
                                id_usuario,
                                data_evento,
                                id_evento
                            )
                        )
                        ENGINE=InnoDB
                        DEFAULT CHARSET=utf8mb4
                        `
                    )
                } finally {
                    conexao.end()
                }
            })().catch(erro => {
                preparacao = null
                throw erro
            })
        }

        return preparacao
    }

    static buscar(conexao, idUsuario) {
        return consultar(
            conexao,
            `
            SELECT
                um.*,
                m.missao,
                m.descricao,
                m.tipo,
                m.meta,
                m.xp_recompensa
            FROM usuarios_missoes AS um
            INNER JOIN missoes AS m
                ON m.id_missao = um.id_missao
            WHERE um.id_usuario = ?
              AND um.data_missao = CURDATE()
            ORDER BY um.id_usuario_missao
            `,
            [idUsuario]
        )
    }

    static async processar(idUsuario, evento = null) {
        console.log('[MISSÕES] Iniciando:', idUsuario);
        await Missoes.preparar()

        const conexao = Conexao.connect()

        try {
            await consultar(
                conexao,
                'START TRANSACTION'
            )
console.log('[MISSÕES] Transação iniciada:', idUsuario);
            // Serializa as atualizações da mesma conta.
            const usuarios = await consultar(
                conexao,
                `
                    SELECT id_usuario
                    FROM usuarios
                    WHERE id_usuario = ?
                `,
                [idUsuario]
            )
console.log('[MISSÕES] Usuário bloqueado:', idUsuario);
            if (!usuarios.length) {
                throw erroCliente(
                    'Usuário não encontrado.'
                )
            }

            let missoes = await Missoes.buscar(
                conexao,
                idUsuario
            )

            if (!missoes.length) {
                const sorteadas = await consultar(
                    conexao,
                    `
                    SELECT id_missao
                    FROM missoes
                    WHERE ativa = 1
                      AND tipo IN (?)
                    ORDER BY RAND()
                    LIMIT 3
                    `,
                    [TIPOS_MISSAO]
                )

                for (const missao of sorteadas) {
                    await consultar(
                        conexao,
                        `
                        INSERT INTO usuarios_missoes (
                            id_usuario,
                            id_missao,
                            data_missao,
                            progresso,
                            concluida,
                            recompensa_entregue
                        )
                        VALUES (?, ?, CURDATE(), 0, 0, 0)
                        `,
                        [
                            idUsuario,
                            missao.id_missao
                        ]
                    )
                }

                missoes = await Missoes.buscar(
                    conexao,
                    idUsuario
                )
            }

            const registrado = evento
                ? await Missoes.registrar(
                    conexao,
                    idUsuario,
                    evento
                )
                : false

            const eventos = await consultar(
                conexao,
                `
                SELECT *
                FROM eventos_missoes
                WHERE id_usuario = ?
                  AND data_evento = CURDATE()
                ORDER BY id_evento
                `,
                [idUsuario]
            )

            const contadores =
                calcularProgresso(eventos)

            // A conclusão da atividade já concede XP em /concluirAtividade.
            // Aqui são contabilizadas apenas recompensas de missões.
            let xpGanho = 0

            for (const missao of missoes) {
                const meta = Number(missao.meta)

                const progresso = Math.min(
                    meta,
                    Math.max(
                        Number(missao.progresso) || 0,
                        contadores[missao.tipo] || 0
                    )
                )

                const concluida = progresso >= meta

                await consultar(
                    conexao,
                    `
                    UPDATE usuarios_missoes
                    SET
                        progresso = ?,
                        concluida = ?,
                        concluida_em = IF(
                            ? = 1,
                            COALESCE(concluida_em, NOW()),
                            concluida_em
                        )
                    WHERE id_usuario_missao = ?
                    `,
                    [
                        progresso,
                        concluida ? 1 : 0,
                        concluida ? 1 : 0,
                        missao.id_usuario_missao
                    ]
                )

                const recompensaEntregue =
                    Number(missao.recompensa_entregue) === 1

                if (
                    concluida &&
                    !recompensaEntregue
                ) {
                const xp = Number(missao.xp_recompensa) || 0;

                // Tenta marcar a recompensa como entregue.
                // Somente uma requisição conseguirá fazer isso.
                const recompensa = await consultar(
                    conexao,
                    `
                        UPDATE usuarios_missoes
                        SET recompensa_entregue = 1
                        WHERE id_usuario_missao = ?
                        AND recompensa_entregue = 0
                    `,
                    [missao.id_usuario_missao]
                );

                // Só concede XP se esta requisição conseguiu marcar a recompensa.
                if (recompensa.affectedRows === 1) {

                    await consultar(
                        conexao,
                        `
                            UPDATE usuarios
                            SET
                                xp = xp + ?,
                                xp_semanal = xp_semanal + ?
                            WHERE id_usuario = ?
                        `,
                        [xp, xp, idUsuario]
                    );

                    await consultar(
                        conexao,
                        `
                            INSERT INTO historico_xp (
                                id_usuario,
                                xp_ganho,
                                origem
                            )
                            VALUES (?, ?, ?)
                        `,
                        [
                            idUsuario,
                            xp,
                            `missao:${missao.id_usuario_missao}`
                        ]
                    );

                    xpGanho += xp;
                }
            }
        }
            const resultado = await Missoes.buscar(
                conexao,
                idUsuario
            )

            await consultar(
                conexao,
                'COMMIT'
            )

            return {
                missoes: resultado,
                xp_ganho: xpGanho,
                registrado
            }
        } catch (erro) {
            await consultar(
                conexao,
                'ROLLBACK'
            ).catch(() => {})

            throw erro
        } finally {
            conexao.end()
        }
    }

    static async registrar(
        conexao,
        idUsuario,
        evento
    ) {
        if (
            !evento ||
            typeof evento !== 'object' ||
            Array.isArray(evento)
        ) {
            throw erroCliente(
                'Evento inválido.'
            )
        }

        const tipo = evento.tipo

        if (!TIPOS_EVENTO.includes(tipo)) {
            throw erroCliente(
                'Tipo de ação inválido.'
            )
        }

        let referencia = evento.referencia
        let materia = null
        let correta = null

        if (tipo === 'resposta') {
            if (!uuidValido(evento.evento_id)) {
                throw erroCliente(
                    'Identificador da resposta inválido.'
                )
            }

            const idAlternativa =
                Number(evento.id_alternativa)

            if (
                !Number.isSafeInteger(idAlternativa) ||
                idAlternativa < 1
            ) {
                throw erroCliente(
                    'Alternativa inválida.'
                )
            }

            const alternativas = await consultar(
                conexao,
                `
                SELECT
                    a.id_pergunta,
                    a.verdadeira,
                    p.id_materia
                FROM alternativas AS a
                INNER JOIN perguntas AS p
                    ON p.id_pergunta = a.id_pergunta
                WHERE a.id_alternativa = ?
                `,
                [idAlternativa]
            )

            const alternativa = alternativas[0]

            if (!alternativa) {
                throw erroCliente(
                    'Alternativa não encontrada.'
                )
            }

            materia = alternativa.id_materia

            correta =
                Number(alternativa.verdadeira) === 1
                    ? 1
                    : 0

            referencia = correta
                ? String(alternativa.id_pergunta)
                : `erro:${alternativa.id_pergunta}:${evento.evento_id}`
        }

        if (tipo === 'atividade') {
            materia = Number(evento.materia)

            const atividade =
                Number(evento.atividade)

            if (
                !COLUNAS_MATERIAS[materia] ||
                !Number.isSafeInteger(atividade) ||
                atividade < 1
            ) {
                throw erroCliente(
                    'Atividade ou matéria inválida.'
                )
            }

            const perguntas = await consultar(
                conexao,
                `
                SELECT id_pergunta
                FROM perguntas
                WHERE id_materia = ?
                  AND ordem BETWEEN ? AND ?
                `,
                [
                    materia,
                    (atividade - 1) * 3 + 1,
                    atividade * 3
                ]
            )

            const respostas = await consultar(
                conexao,
                `
                SELECT referencia, correta
                FROM eventos_missoes
                WHERE id_usuario = ?
                  AND data_evento = CURDATE()
                  AND tipo = 'resposta'
                `,
                [idUsuario]
            )

            const acertos = new Set(
                respostas
                    .filter(item =>
                        Number(item.correta) === 1
                    )
                    .map(item =>
                        String(item.referencia)
                    )
            )

            const todasRespondidas =
                perguntas.length === 3 &&
                perguntas.every(pergunta =>
                    acertos.has(
                        String(pergunta.id_pergunta)
                    )
                )

            if (!todasRespondidas) {
                throw erroCliente(
                    'Conclua as questões da atividade antes de registrá-la.'
                )
            }

            const erros = respostas.filter(
                item => Number(item.correta) === 0
            )

            const teveErro = perguntas.some(pergunta =>
                erros.some(erro =>
                    erro.referencia.startsWith(
                        `erro:${pergunta.id_pergunta}:`
                    )
                )
            )

            correta = teveErro ? 0 : 1
            referencia = `${materia}:${atividade}`
        }

        if (tipo === 'biblioteca') {
            referencia = 'visita'
        }

        if (tipo === 'livro') {
            const idLivro =
                Number(evento.referencia)

            if (
                !Number.isSafeInteger(idLivro) ||
                idLivro < 1
            ) {
                throw erroCliente(
                    'Livro inválido.'
                )
            }

            const livros = await consultar(
                conexao,
                `
                SELECT idLivro
                FROM livros
                WHERE idLivro = ?
                `,
                [idLivro]
            )

            if (!livros.length) {
                throw erroCliente(
                    'Livro não encontrado.'
                )
            }

            referencia =
                String(livros[0].idLivro)
        }

        if (tipo === 'mensagem') {
            if (!uuidValido(referencia)) {
                throw erroCliente(
                    'Identificador da mensagem inválido.'
                )
            }
        }

        if (tipo === 'leitura') {
            const sessao =
                String(evento.sessao || '')

            const pulso =
                Number(evento.pulso)

            if (
                !uuidValido(sessao) ||
                !Number.isSafeInteger(pulso) ||
                pulso < 0
            ) {
                throw erroCliente(
                    'Sessão de leitura inválida.'
                )
            }

            referencia = `${sessao}:${pulso}`
            correta = 0

            if (pulso > 0) {
                const anteriores = await consultar(
                    conexao,
                    `
                    SELECT
                        TIMESTAMPDIFF(
                            SECOND,
                            criado_em,
                            NOW()
                        ) AS segundos
                    FROM eventos_missoes
                    WHERE id_usuario = ?
                      AND data_evento = CURDATE()
                      AND tipo = 'leitura'
                      AND referencia LIKE ?
                    ORDER BY id_evento DESC
                    LIMIT 1
                    `,
                    [
                        idUsuario,
                        `${sessao}:%`
                    ]
                )

                if (anteriores.length) {
                    correta = Math.min(
                        30,
                        Math.max(
                            0,
                            Number(
                                anteriores[0].segundos
                            )
                        )
                    )
                }
            }
        }

        if (
            typeof referencia !== 'string' ||
            !referencia ||
            referencia.length > 100
        ) {
            throw erroCliente(
                'Identificador da ação inválido.'
            )
        }

        const insercao = await consultar(
            conexao,
            `
            INSERT IGNORE INTO eventos_missoes (
                id_usuario,
                data_evento,
                tipo,
                referencia,
                materia,
                correta
            )
            VALUES (?, CURDATE(), ?, ?, ?, ?)
            `,
            [
                idUsuario,
                tipo,
                referencia,
                materia,
                correta
            ]
        )

        const registrado =
            insercao.affectedRows === 1

        // O progresso permanente, streak e XP de atividade são atualizados
        // exclusivamente pela rota /concluirAtividade.
        // Este registro serve apenas para acompanhar missões diárias.

        return registrado
    }
    static buscarOuCriarMissoes(idUsuario) {
        return new Promise((resolve, reject) => {
            const connection = Conexao.connect();
            const sqlBuscar = `
                SELECT
                    um.id_usuario_missao,
                    um.id_usuario,
                    um.id_missao,
                    um.data_missao,
                    um.progresso,
                    um.concluida,
                    um.concluida_em,
                    um.recompensa_entregue,
                    m.missao,
                    m.descricao,
                    m.tipo,
                    m.meta,
                    m.xp_recompensa
                FROM usuarios_missoes AS um
                INNER JOIN missoes AS m
                    ON m.id_missao = um.id_missao
                WHERE um.id_usuario = ?
                    AND um.data_missao = CURDATE()
                ORDER BY um.id_usuario_missao
            `;
            connection.query(
                sqlBuscar,
                [idUsuario],
                (erroBusca, missoesDoDia) => {
                    if (erroBusca) {
                        connection.end();
                        return reject(erroBusca);
                    }
                    if (missoesDoDia.length > 0) {
                        connection.end();
                        return resolve({
                            missoes: missoesDoDia
                        });
                    }
                    const sqlSorteio = `
                        SELECT
                            id_missao,
                            missao,
                            descricao,
                            tipo,
                            meta,
                            xp_recompensa
                        FROM missoes
                        WHERE ativa = 1
                        ORDER BY RAND()
                        LIMIT 3
                    `;
                    connection.query(
                        sqlSorteio,
                        (erroSorteio, missoesSorteadas) => {
                            if (erroSorteio) {
                                connection.end();
                                return reject(erroSorteio);
                            }
                            if (missoesSorteadas.length < 3) {
                                connection.end();
                                return reject(
                                    new Error(
                                        'Não existem três missões ativas disponíveis.'
                                    )
                                );
                            }
                            const valores = missoesSorteadas.map((missao) => [
                                idUsuario,
                                missao.id_missao,
                                new Date(),
                                0,
                                0,
                                0
                            ]);
                            const sqlInserir = `
                                INSERT INTO usuarios_missoes (
                                    id_usuario,
                                    id_missao,
                                    data_missao,
                                    progresso,
                                    concluida,
                                    recompensa_entregue
                                )
                                VALUES ?
                            `;
                            connection.query(
                                sqlInserir,
                                [valores],
                                (erroInsercao) => {
                                    if (erroInsercao) {
                                        connection.end();
                                        return reject(erroInsercao);
                                    }
                                    connection.query(
                                        sqlBuscar,
                                        [idUsuario],
                                        (erroFinal, resultadoFinal) => {
                                            connection.end();
                                            if (erroFinal) {
                                                return reject(erroFinal);
                                            }
                                            resolve({
                                                missoes: resultadoFinal
                                            });
                                        }
                                    );
                                }
                            );
                        }
                    );
                }
            );
        });
    }
}

export default Missoes
