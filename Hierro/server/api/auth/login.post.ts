import bcrypt from 'bcryptjs'

export default defineEventHandler(async (event) => {
  const { email, password } = await readBody(event)

  if (!email || !password) {
    throw createError({ statusCode: 401, message: 'Credenciales inválidas' })
  }

  const usuario = await prisma.usuario.findUnique({
    where: { email }
  })

  if (!usuario) {
    throw createError({ statusCode: 401, message: 'Credenciales inválidas' })
  }

  if (!usuario.activo) {
    throw createError({ statusCode: 401, message: 'Usuario inactivo' })
  }

  const passwordValido = await bcrypt.compare(password, usuario.password)
  if (!passwordValido) {
    throw createError({ statusCode: 401, message: 'Credenciales inválidas' })
  }

  await setUserSession(event, {
    user: {
      id: usuario.id,
      email: usuario.email,
      nombre: usuario.nombre,
      rol: usuario.rol
    }
  })

  return { ok: true }
})