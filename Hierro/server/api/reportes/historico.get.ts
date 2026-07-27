export default defineEventHandler(async () => {
    const ventas = await prisma.venta.findMany({
        orderBy: { fecha: 'desc' },
        include: {
            pedido: {
                include: {
                    mesa: true,
                    detalles: {
                        include: { producto: true }
                    }
                }
            }
        }
    })

    const porDia: Record<string, {
        fecha: string
        totalVentas: number
        cantidadVentas: number
        efectivo: number
        tarjeta: number
        productosVendidos: Record<string, { nombre: string, cantidad: number, total: number }>
    }> = {}

    for (const venta of ventas) {
        const fecha = new Date(venta.fecha).toLocaleDateString('es-CL')

        if (!porDia[fecha]) {
            porDia[fecha] = {
                fecha,
                totalVentas: 0,
                cantidadVentas: 0,
                efectivo: 0,
                tarjeta: 0,
                productosVendidos: {}
            }
        }

        porDia[fecha].totalVentas += venta.total
        porDia[fecha].cantidadVentas++

        if (venta.metodoPago === 'efectivo') {
            porDia[fecha].efectivo += venta.total
        } else {
            porDia[fecha].tarjeta += venta.total
        }

        for (const detalle of venta.pedido.detalles) {
            const key = detalle.producto.nombre
            if (!porDia[fecha].productosVendidos[key]) {
                porDia[fecha].productosVendidos[key] = { nombre: key, cantidad: 0, total: 0 }
            }
            porDia[fecha].productosVendidos[key].cantidad += detalle.cantidad
            porDia[fecha].productosVendidos[key].total += detalle.producto.precio * detalle.cantidad
        }
    }

    return Object.values(porDia)
})