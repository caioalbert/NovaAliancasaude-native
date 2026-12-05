// Mirrors WHITELABEL/lib/customer-password-policy.ts. The API also enforces these rules.
// Only for password creation/recovery; never reject an existing password at login.
export const CUSTOMER_PASSWORD_HINT = 'Use pelo menos 8 caracteres, com letras e números. Não precisa de símbolo nem letra maiúscula.'

const commonWords = new Set([
  'senha', 'senhas', 'minhasenha', 'senhatemporaria', 'novasenha',
  'password', 'passwordpassword', 'pass', 'passwd', 'admin', 'administrador',
  'qwerty', 'qwertyuio', 'qwertyuiop', 'qwertyuiopasdfgh', 'qwertyuiopasdfghjkl',
  'asdfgh', 'asdfghjkl', 'zxcvbn', 'zxcvbnm', 'qazwsx',
  'abc', 'abcd', 'abcde', 'abcdef', 'abcdefg', 'abcdefgh',
  'novaalianca', 'novaaliancasaude',
])

export function passwordPolicy(password: string, document: string) {
  const value = password.normalize('NFC')
  const length = Array.from(value).length
  if (Array.from(value.trim()).length < 8 || length > 128) return 'Use uma senha com 8 a 128 caracteres.'
  if (/[\u0000-\u001f\u007f]/.test(value)) return 'Sua senha não pode conter caracteres de controle.'
  if (!/\p{L}/u.test(value) || !/[0-9]/.test(value)) return 'Use pelo menos uma letra e um número na sua senha.'

  // Ignore case, accents and punctuation only when checking predictable choices.
  // The actual password is preserved, including spaces, when it is hashed.
  const compact = value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  const letters = compact.replace(/\p{N}/gu, '')
  const documentDigits = document.replace(/\D/g, '')
  if (documentDigits.length >= 11 && compact.includes(documentDigits)) return 'Sua senha não pode conter seu CPF ou CNPJ.'
  if (commonWords.has(letters) || /^(\p{L})\1*$/u.test(letters) || /^(.{1,4})\1+$/u.test(compact)) {
    return 'Essa senha é muito fácil de adivinhar. Combine palavras e números menos óbvios.'
  }
  return null
}
