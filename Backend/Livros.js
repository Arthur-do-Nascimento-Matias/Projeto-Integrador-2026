import Conexao from './Conexao.js'

class Livros{

   static async booksSearch() {

      const connection = await Conexao.connect()

        const sql = `
            SELECT capaLivro, idLivro, NomeLivro, autorLivro
            FROM livros
        `

        const [results] = await connection.execute(sql)

        const capas = results.map(element => ({
            img: element.capaLivro
                ? element.capaLivro.toString('base64')
                : null,

            id: element.idLivro,
            titulo: element.NomeLivro,
            autorLivro: element.autorLivro 
        }))

        return capas
    }

    static async openBook(param) {

            const connection = await Conexao.connect()
            let idLivro = param.id
            var sql = 'select pdfLivro from livros where idLivro=?'

            const [results] = await connection.execute(sql, [idLivro])

            const pdf = results[0].pdfLivro;
            return pdf

        }
    }
    

export default Livros
