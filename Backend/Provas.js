import Conexao from './Conexao.js';

class Provas {

    static async provasSearch() {

        const connection = await Conexao.connect()

        const sql = `
                    SELECT
                        s.id_simulado AS idProva,
                        s.titulo AS NomeProva,
                        s.ano_escolar AS anoProva,
                        CASE s.id_materia
                            WHEN 1 THEN 'matematica'
                            WHEN 2 THEN 'portugues'
                            WHEN 3 THEN 'historia'
                            WHEN 4 THEN 'geografia'
                            WHEN 5 THEN 'ciencias'
                            WHEN 6 THEN 'ingles'
                        END AS materia,
                        'simulado' AS tipoProva,
                        'SimioLab' AS fonteProva,
                        0 AS temCapa
                    FROM simulados s
                WHERE s.pdf_simulado IS NOT NULL
                AND s.ano_escolar IS NOT NULL
                ORDER BY s.id_simulado ASC
                `;

            const [results] = await connection.execute(sql)
            
            const provas = results.map(element => ({
                idProva: element.idProva,
                NomeProva: element.NomeProva,
                fonteProva: element.fonteProva,
                materia: element.materia,
                tipoProva: element.tipoProva,
                anoProva: element.anoProva,
                temCapa: Boolean(element.temCapa)
            }))

            return provas
    }


    static async abrirProva(param) {

      const connection = await Conexao.connect()

            const idProva = param.id

            const sql = `
                SELECT pdf_simulado AS pdfProva
                FROM simulados
                WHERE id_simulado = ?
            `

            const [results] = await connection.execute(sql, [idProva])

            if (!results || results.length === 0) {
                return(null)
            }

            const pdf = results[0].pdfProva
            return(pdf)
        
        }
    


    static async ascapaProva(param) {

        const connection = await Conexao.connect()

        const idProva = param.id

        const sql = `
            SELECT capaProva
            FROM provas
            WHERE idProva = ?
        `

        const [results] = await connection.execute(sql, [idProva])


                if (!results || results.length === 0 || !results[0].capaProva) {
                    return(null)
                }

                const capa = results[0].capaProva
                return(capa)

            }  
    }

export default Provas