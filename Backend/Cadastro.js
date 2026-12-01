import { DIA_ENERGIA_SQL } from './Energia.js'
import bcrypt from 'bcrypt'
import Email from './Email.js'
import Conexao from './Conexao.js'

class Cadastro {

    // Guarda temporariamente os cadastros que ainda não foram verificados
    static verificacoes = new Map()
    static async cadastrar(dados) {
            const connection = await Conexao.connect()
            const sqlVerificador = `
                SELECT nome_de_usuario, email
                FROM usuarios
                WHERE email = ? OR nome_de_usuario = ?
            `
            const [results] = await connection.execute(
                sqlVerificador, 
                [dados.email, dados.nomeUsuario]
            )
        
            if (results.length > 0) {
                if (results.some(usuario => usuario.email === dados.email)) {
                    return{
                        ok: false,
                        message: 'Email já cadastrado'
                    }
                }
                if (results.some(usuario => usuario.nome_de_usuario === dados.nomeUsuario)) {
                    return{
                        ok: false,
                        message: 'Nome de usuário já cadastrado'
                    }
                }
            }

            // Gera um código de 6 dígitos
            const codigo = Math.floor(
                100000 + Math.random() * 900000
            ).toString()

            // Expira em 10 minutos
            const expira = Date.now() + 10 * 60 * 1000

            // Guarda TODOS os dados originais
            Cadastro.verificacoes.set(dados.email, {
                dados,
                codigo,
                expira
            })

            try {

                await Email.enviarCodigo(
                    dados.email,
                    codigo
                )

                return{
                    ok: true,
                    message: 'Código enviado para o email'
                }

            } catch (erro) {

                // Se o email falhar, remove a verificação
                Cadastro.verificacoes.delete(dados.email)

                console.error(erro)

                return{
                    ok: false,
                    message: 'Não foi possível enviar o código'
                }
            }
}


    static async verificarCodigo(dados) {

        const verificacao = Cadastro.verificacoes.get(dados.email)

        if (!verificacao) {
            return{
                ok: false,
                message: 'Nenhum código de verificação encontrado'
            }
        }

        if (Date.now() > verificacao.expira) {

            Cadastro.verificacoes.delete(dados.email)

            return{
                ok: false,
                message: 'O código expirou'
            }
        }

        if (dados.codigo !== verificacao.codigo) {

            return{
                ok: false,
                message: 'Código incorreto'
            }}

        const dadosCadastro = verificacao.dados

        try {

            const hash = await bcrypt.hash(
                dadosCadastro.senha,
                10
            )

            const connection = await Conexao.connect()

            const sql = `
                INSERT INTO usuarios
                (
                    nome_de_exibicao,
                    nome_de_usuario,
                    bio,
                    email,
                    senha,
                    energia,
                    energia_renovada_em,
                    streak,
                    xp,
                    xp_semanal,
                    atvidades_concluidas_portugues,
                    atvidades_concluidas_matematica,
                    atvidades_concluidas_ciencias,
                    atvidades_concluidas_geografia,
                    atvidades_concluidas_ingles,
                    atvidades_concluidas_historia,
                    atvidades_concluidas_geral
                )
                VALUES (?, ?, 'Este aluno ainda não adicionou uma bio.', ?, ?, 5, ${DIA_ENERGIA_SQL}, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
            `

            const [results] = await connection.execute(
                sql, 
                [
                    dadosCadastro.nomeExibição,
                    dadosCadastro.nomeUsuario,
                    dadosCadastro.email,
                    hash
                ]
            )

            Cadastro.verificacoes.delete(dados.email)

            return{
                ok: true,
                message: 'Conta criada com sucesso'
            }

        } catch (erro) {

            console.error(erro)

            return{
                ok: false,
                message: 'Erro ao criar conta'
            }
        }
}}

export default Cadastro
