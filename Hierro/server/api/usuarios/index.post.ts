import bcrypt from 'bcryptjs'

export default defineEventHandler(async (event) => {
    const { email, password, nombre, rol } = await readBody(event)

    if (!email || !password || !nombre || !rol) {
        throw createError({ statusCode: 400, message: 'Todos los campos son obligatorios' })
    }

    // Validación de seguridad para que el rol esté dentro de los autorizados
    const rolesSoportados = ['Administrador', 'Garzon', 'Cocina']
    if (!rolesSoportados.includes(rol)) {
        throw createError({ statusCode: 400, message: 'El rol especificado no es válido' })
    }

    const existe = await prisma.usuario.findUnique({ where: { email } })
    if (existe) {
        throw createError({ statusCode: 400, message: 'El correo ya está registrado' })
    }

    const hash = await bcrypt.hash(password, 10)

    const usuario = await prisma.usuario.create({
        data: { email, password: hash, nombre, rol, activo: true }
    })

    return { ok: true, usuario }
})