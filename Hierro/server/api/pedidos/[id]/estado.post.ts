export default defineEventHandler(async (event) => {
    const id = getRouterParam(event, 'id')
    const body = await readBody(event)
    const { estado } = body

    if (!id || !estado) {
        throw createError({ statusCode: 400, message: 'Faltan parámetros requeridos.' })
    }

    const estadosValidos = ['pendiente', 'en_cocina', 'entregado', 'cerrado']
    if (!estadosValidos.includes(estado)) {
        throw createError({ statusCode: 400, message: 'Estado inválido.' })
    }

    try {
        const pedidoId = parseInt(id)
        
        const pedidoActualizado = await prisma.pedido.update({
            where: { id: pedidoId },
            data: { estado },
            include: {
                mesa: true,
                detalles: { include: { producto: true } }
            }
        })

        return { ok: true, pedido: pedidoActualizado }
    } catch (err: any) {
        throw createError({
            statusCode: 500,
            message: err.message || 'No se pudo actualizar el estado de la comanda.'
        })
    }
})