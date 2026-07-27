export default defineEventHandler(async (event) => {
    const body = await readBody(event)
    const { mesaId, usuarioId, productos } = body

    if (!mesaId || !usuarioId || !productos || productos.length === 0) {
        throw createError({ statusCode: 400, message: 'Faltan datos obligatorios para crear el pedido.' })
    }

    try {
        // 1. Obtener el inicio del día de hoy (00:00:00)
        const hoy = new Date()
        hoy.setHours(0, 0, 0, 0)

        // 2. Buscar el último pedido creado hoy para saber cuál es el número más alto
        const ultimoPedidoHoy = await prisma.pedido.findFirst({
            where: {
                fecha: { gte: hoy }
            },
            orderBy: {
                numeroPedido: 'desc'
            }
        })

        // 3. Si no hay pedidos hoy, empieza en 1. Si hay, se le suma 1.
        const siguienteNumero = (ultimoPedidoHoy?.numeroPedido || 0) + 1

        // 4. Crear el pedido con su número diario correlativo
        const nuevoPedido = await prisma.pedido.create({
            data: {
                numeroPedido: siguienteNumero,
                estado: 'pendiente',
                mesaId,
                usuarioId,
                detalles: {
                    create: productos.map((p: any) => ({
                        productoId: p.productoId,
                        cantidad: p.cantidad,
                        observacion: p.observacion
                    }))
                }
            }
        })

        return { ok: true, pedido: nuevoPedido }
    } catch (err: any) {
        throw createError({
            statusCode: 500,
            message: err.message || 'No se pudo registrar el pedido.'
        })
    }
})