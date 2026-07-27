export default defineEventHandler(async () => {
    // Buscar el último menú diario activo
    const menuActivo = await prisma.menuDiario.findFirst({
        where: { activo: true },
        orderBy: { fecha: 'desc' }
    })

    // Si no hay jornada activa, no mostrar ventas
    if (!menuActivo) {
        return []
    }

    // Traer solo las ventas desde que se activó el menú actual
    return await prisma.venta.findMany({
        where: { fecha: { gte: menuActivo.fecha } },
        orderBy: { fecha: 'desc' },
        include: {
            pedido: {
                include: {
                    mesa: true,
                    usuario: { select: { nombre: true } },
                    detalles: { include: { producto: true } }
                }
            }
        }
    })
})