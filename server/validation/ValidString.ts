import z from 'zod'

const maxCharacters = 65000 as const
const validString = (errorMessage: string, typeErrorMessage: string | undefined = undefined) =>
  z.string({ error: typeErrorMessage }).max(maxCharacters, {
    error: errorMessage.replace('{{ maxCharacters }}', maxCharacters.toString()),
  })
export default validString
