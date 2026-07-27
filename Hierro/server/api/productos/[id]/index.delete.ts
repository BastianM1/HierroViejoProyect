export default defineEventHandler(async (event) => {
    const id = Number(getRouterParam(event, 'id'))

    // Borrar ingredientes asociados
    await prisma.ingrediente.deleteMany({
        where: { productoId: id }
    })

    // Borrar detalles de menú diario asociados
    await prisma.detalleMenuDiario.deleteMany({
        where: { productoId: id }
    })

    // Borrar detalles de pedidos asociados
    await prisma.detallePedido.deleteMany({
        where: { productoId: id }
    })

    // Finalmente borrar el producto
    await prisma.producto.delete({
        where: { id }
    })

    return { ok: true }
})