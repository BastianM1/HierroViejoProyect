export default defineEventHandler(async (event) => {
    const { nombre, categoria, unidadMedida, cantidadDisponible, stockMinimo, fechaVencimiento } = await readBody(event)

    if (!nombre || !unidadMedida) {
        throw createError({ statusCode: 400, message: 'Nombre y unidad de medida son obligatorios' })
    }

    const materiaPrima = await prisma.materiaPrima.create({
        data: {
            nombre,
            categoria: categoria || 'General',
            unidadMedida,
            cantidadDisponible: Number(cantidadDisponible) || 0,
            stockMinimo: Number(stockMinimo) || 0,
            fechaVencimiento: fechaVencimiento ? new Date(fechaVencimiento) : null,
            activo: true
        }
    })

    return { ok: true, materiaPrima }
})