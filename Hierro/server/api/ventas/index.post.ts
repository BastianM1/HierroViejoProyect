export default defineEventHandler(async (event) => {
    const { pedidoId, metodoPago } = await readBody(event)

    if (!pedidoId || !metodoPago) {
        throw createError({ statusCode: 400, message: 'Todos los campos son obligatorios' })
    }

    const pedido = await prisma.pedido.findUnique({
        where: { id: Number(pedidoId) },
        include: {
            detalles: {
                include: {
                    producto: {
                        include: {
                            ingredientes: true
                        }
                    }
                }
            }
        }
    })

    if (!pedido) {
        throw createError({ statusCode: 404, message: 'Pedido no encontrado' })
    }

    // Validar stock antes de procesar
    for (const detalle of pedido.detalles) {
        for (const ingrediente of detalle.producto.ingredientes) {
            const materia = await prisma.materiaPrima.findUnique({
                where: { id: ingrediente.materiaPrimaId }
            })

            const cantidadNecesaria = ingrediente.cantidad * detalle.cantidad

            if (materia && materia.cantidadDisponible < cantidadNecesaria) {
                throw createError({
                    statusCode: 400,
                    message: `Stock insuficiente de "${materia.nombre}". Disponible: ${materia.cantidadDisponible} ${materia.unidadMedida}, necesario: ${cantidadNecesaria} ${materia.unidadMedida}`
                })
            }
        }
    }

    // Calcular total
    const total = pedido.detalles.reduce((acc, d) => acc + d.producto.precio * d.cantidad, 0)

    // Crear venta
    const venta = await prisma.venta.create({
        data: {
            pedidoId: Number(pedidoId),
            metodoPago,
            total
        }
    })

    // Cerrar pedido
    await prisma.pedido.update({
        where: { id: Number(pedidoId) },
        data: { estado: 'cerrado' }
    })

    // Descontar stock
    for (const detalle of pedido.detalles) {
        for (const ingrediente of detalle.producto.ingredientes) {
            await prisma.materiaPrima.update({
                where: { id: ingrediente.materiaPrimaId },
                data: {
                    cantidadDisponible: {
                        decrement: ingrediente.cantidad * detalle.cantidad
                    }
                }
            })
        }
    }

    return { ok: true, venta, total }
})