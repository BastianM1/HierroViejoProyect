import { prisma } from '~~/server/utils/prisma'

export default defineEventHandler(async (event) => {
    const id = Number(getRouterParam(event, 'id'))
    const body = await readBody(event)

    if (isNaN(id)) {
        throw createError({
            statusCode: 400,
            message: 'ID de categoría inválido'
        })
    }

    return await prisma.categoria.update({
        where: { id },
        data: {
            nombre: body.nombre,
            descripcion: body.descripcion || null,
            destino: body.destino || 'cocina'
        }
    })
})