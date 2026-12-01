import Conexao from './Conexao.js'

class Redacoes {

    static async listarTemas() {

            const connection = await Conexao.connect()

            const sql = `
                SELECT
                    id_tema,
                    titulo,
                    descricao,
                    textos_motivadores,
                    tipo,
                    dificuldade,
                    xp_recompensa

                FROM temas_redacao
                WHERE ativo = 1
                ORDER BY criado_em DESC
            `

            const [temas] = await connection.execute(sql)
            return temas
    }

    static async buscarTema(idTema) {

            const connection = await Conexao.connect()

            const sql = `
                SELECT
                    id_tema,
                    titulo,
                    descricao,
                    textos_motivadores,
                    tipo,
                    dificuldade,
                    xp_recompensa

                FROM temas_redacao

                WHERE id_tema = ?
                  AND ativo = 1

                LIMIT 1
            `

            const [temas] = await connection.execute(sql, [idTema])
            return(temas[0] || null)
    }

    static async salvarRascunho(dados) {

            const idUsuario = Number(dados.id_usuario)
            const idTema = Number(dados.id_tema)
            const titulo = String(dados.titulo || '').trim() || null
            const conteudo = String(dados.conteudo || '')

            const quantidadePalavras = conteudo.trim()
                ? conteudo.trim().split(/\s+/).length
                : 0

            if (!idUsuario || !idTema) {
                reject(new Error('Usuário ou tema inválido.'))
                return
            }

            const connection = await Conexao.connect()

            const sqlBuscar = `
                SELECT id_redacao

                FROM redacoes

                WHERE id_usuario = ?
                  AND id_tema = ?
                  AND status = 'rascunho'

                ORDER BY id_redacao DESC

                LIMIT 1
            `

            const [rascunhos] = await connection.execute(
                sqlBuscar, 
                [
                    idUsuario, 
                    idTema
                ])


                 if (rascunhos.length > 0) {

                    const idRedacao = rascunhos[0].id_redacao

                    const sqlAtualizar = `
                        UPDATE redacoes
                        SET
                            titulo = ?,
                            conteudo = ?,
                            quantidade_palavras = ?
                        WHERE id_redacao = ?
                    `

                    const [atualizar] = await connection.execute(
                        sqlAtualizar,
                        [
                            titulo,
                            conteudo,
                            quantidadePalavras,
                            idRedacao
                        ])

                        return{
                            id_redacao: idRedacao,
                            criado: false,
                            quantidade_palavras: quantidadePalavras
                        }
                    }

                    const sqlInserir = `
                        INSERT INTO redacoes (
                            id_usuario,
                            id_tema,
                            titulo,
                            conteudo,
                            status,
                            quantidade_palavras
                        )

                        VALUES (?, ?, ?, ?, 'rascunho', ?)
                    `

                    const [resultado] = await connection.execute(
                        sqlInserir,
                        [
                            idUsuario,
                            idTema,
                            titulo,
                            conteudo,
                            quantidadePalavras
                        ]
                    )

                    return{
                        id_redacao: resultado.insertId,
                        criado: true,
                        quantidade_palavras: quantidadePalavras
                    }
                }
            
    

   static async buscarRascunho(idUsuario, idTema) {
        const connection = await Conexao.connect()

        const sql = `
            SELECT
                id_redacao,
                id_usuario,
                id_tema,
                titulo,
                conteudo,
                quantidade_palavras,
                atualizada_em
            FROM redacoes
            WHERE id_usuario = ?
              AND id_tema = ?
              AND status = 'rascunho'
            ORDER BY id_redacao DESC
            LIMIT 1
        `

        const [rascunhos] = await connection.execute(sql, [idUsuario, idTema])
            return(rascunhos[0] || null)
        }

    static async listarHistorico(idUsuario) {

            const connection = await Conexao.connect()

            const sql = `
                SELECT
                    r.id_redacao,
                    r.titulo,
                    r.status,
                    r.quantidade_palavras,
                    r.enviada_em,
                    r.atualizada_em,
                    t.id_tema,
                    t.titulo AS tema,
                    c.nota_total

                FROM redacoes AS r

                INNER JOIN temas_redacao AS t
                    ON t.id_tema = r.id_tema

                LEFT JOIN correcoes_redacao AS c
                    ON c.id_correcao = (
                        SELECT MAX(c2.id_correcao)

                        FROM correcoes_redacao AS c2

                        WHERE c2.id_redacao = r.id_redacao
                    )

                WHERE r.id_usuario = ?
                  AND r.status != 'rascunho'

                ORDER BY r.atualizada_em DESC
            `

            const [historico] = await connection.execute(sql, [idUsuario])
            return historico
    }

        static async listarReferencias() {

            const connection = await Conexao.connect()

            const sql = `
                SELECT
                    r.id_referencia,
                    r.id_tema,
                    r.titulo,
                    r.autor,
                    r.fonte,
                    r.fonte_url,
                    r.conteudo,
                    r.nota_competencia_1,
                    r.nota_competencia_2,
                    r.nota_competencia_3,
                    r.nota_competencia_4,
                    r.nota_competencia_5,
                    r.nota_total,
                    r.analise_geral,
                    r.anotacoes,
                    r.destaque,
                    r.criado_em,
                    t.titulo AS tema

                FROM redacoes_referencia AS r

                INNER JOIN temas_redacao AS t
                    ON t.id_tema = r.id_tema

                WHERE r.ativo = 1

                ORDER BY r.destaque DESC, r.criado_em DESC
            `

            const [referencias] = await connection.execute(sql)

            return referencias
    }
}

export default Redacoes
