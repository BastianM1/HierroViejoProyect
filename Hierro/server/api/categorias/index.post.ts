import { prisma } from '~~/server/utils/prisma'

export default defineEventHandler(async (event) => {
    const body = await readBody(event)

    if (!body.nombre) {
        throw createError({
            statusCode: 400,
            message: 'El nombre es obligatorio'
        })
    }

    return await prisma.categoria.create({
        data: {
            nombre: body.nombre,
            descripcion: body.descripcion || null,
            destino: body.destino || 'cocina'
        }
    })
})