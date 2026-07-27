export default defineEventHandler(async () => {
    const hoy = new Date()
    hoy.setHours(0, 0, 0, 0)

    // Verificar si hay jornada activa
    const menuActivo = await prisma.menuDiario.findFirst({
        where: { activo: true }
    })

    // Si no hay menú activo significa que la jornada fue cerrada
    if (!menuActivo) {
        return {
            totalDia: 0,
            cantidadVentas: 0,
            efectivo: 0,
            tarjeta: 0,
            masVendidos: [],
            stockCritico: await prisma.materiaPrima.findMany({
                where: { activo: true }
            }),
            jornadaCerrada: true
        }
    }

    // Ventas del día
    const ventasHoy = await prisma.venta.findMany({
        where: { fecha: { gte: hoy } },
        include: {
            pedido: {
                include: {
                    mesa: true,
                    detalles: { include: { producto: true } }
                }
            }
        }
    })

    const totalDia = ventasHoy.reduce((acc, v) => acc + v.total, 0)
    const efectivo = ventasHoy.filter(v => v.metodoPago === 'efectivo').reduce((acc, v) => acc + v.total, 0)
    const tarjeta = ventasHoy.filter(v => v.metodoPago === 'tarjeta').reduce((acc, v) => acc + v.total, 0)

    const productosVendidos: Record<string, { nombre: string, cantidad: number, total: number }> = {}
    for (const venta of ventasHoy) {
        for (const detalle of venta.pedido.detalles) {
            const key = detalle.producto.nombre
            if (!productosVendidos[key]) {
                productosVendidos[key] = { nombre: key, cantidad: 0, total: 0 }
            }
            productosVendidos[key].cantidad += detalle.cantidad
            productosVendidos[key].total += detalle.producto.precio * detalle.cantidad
        }
    }

    const masVendidos = Object.values(productosVendidos).sort((a, b) => b.cantidad - a.cantidad)

    return {
        totalDia,
        cantidadVentas: ventasHoy.length,
        efectivo,
        tarjeta,
        masVendidos,
        stockCritico: await prisma.materiaPrima.findMany({
            where: { activo: true }
        }),
        jornadaCerrada: false
    }
})