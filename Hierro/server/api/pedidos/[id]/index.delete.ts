export default defineEventHandler(async (event) => {
    const id = Number(getRouterParam(event, 'id'))

    // Borrar detalles primero
    await prisma.detallePedido.deleteMany({
        where: { pedidoId: id }
    })

    // Borrar pedido
    await prisma.pedido.delete({
        where: { id }
    })

    return { ok: true }
})