export default defineEventHandler(async (event) => {
    const detalleId = Number(getRouterParam(event, 'detalleId'))
    const { cantidad } = await readBody(event)

    if (Number(cantidad) <= 0) {
        await prisma.detallePedido.delete({
            where: { id: detalleId }
        })
    } else {
        await prisma.detallePedido.update({
            where: { id: detalleId },
            data: { cantidad: Number(cantidad) }
        })
    }

    return { ok: true }
})