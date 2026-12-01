import { expirarOfensiva } from './Ofensiva.js'
import { renovarEnergia, consultar } from './Energia.js'
import bcrypt from 'bcrypt'
import crypto from 'crypto'
import Conexao from './Conexao.js';

class Login {

    static sessoes = new Map()


static async login(dados) {

        const connection = await Conexao.connect();

        const sql = `
            SELECT
                id_usuario,
                nome_de_exibicao,
                nome_de_usuario,
                email,
                senha,
                foto_perfil,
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
                atvidades_concluidas_geral
            FROM usuarios
            WHERE nome_de_usuario = ?
            OR email = ?
        `;

        const [results] = await connection.execute(sql, [
            dados.emailOuUsuario,
            dados.emailOuUsuario
        ]);

        if (results.length === 0) {
            return {
                message: 'Login ou senha incorretos'
            };
        }

        const usuario = results[0];

        // Verifica a senha
        const senhaCorreta = await bcrypt.compare(
            dados.senha,
            usuario.senha
        );

        if (!senhaCorreta) {
            return {
                message: 'Login ou senha incorretos'
            };
        }

        // Atualiza energia e ofensiva
        await renovarEnergia(connection, usuario.id_usuario);
        await expirarOfensiva(connection, usuario.id_usuario);

        const atualizados = await consultar(
            connection,
            'SELECT energia, streak FROM usuarios WHERE id_usuario = ?',
            [usuario.id_usuario]
        );

        if (!atualizados.length) {
            throw new Error('Usuário não encontrado.');
        }

        usuario.energia = atualizados[0].energia;
        usuario.streak = atualizados[0].streak;

        // Gera token da sessão
        const token = crypto.randomBytes(32).toString('hex');

        Login.sessoes.set(token, usuario.id_usuario);

        return {
            ok: true,
            token,
            usuario
        };
    }


    static autenticar(token) {

        if (!token) {
            return null
        }

        return Login.sessoes.get(token) || null
    }

    static encerrarSessao(token) {

        Login.sessoes.delete(token)
    }
}

export default Login
