export default defineEventHandler(async (event) => {
    const detalleId = Number(getRouterParam(event, 'detalleId'))

    await prisma.detallePedido.delete({
        where: { id: detalleId }
    })

    return { ok: true }
})