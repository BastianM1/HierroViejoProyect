export default defineEventHandler(async (event) => {
    const id = Number(getRouterParam(event, 'id'))

    return await prisma.venta.findUnique({
        where: { id },
        include: {
            pedido: {
                include: {
                    mesa: true,
                    usuario: { select: { nombre: true } },
                    detalles: {
                        include: { producto: true }
                    }
                }
            }
        }
    })
})
