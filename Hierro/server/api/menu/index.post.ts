export default defineEventHandler(async (event) => {
    const { productoIds } = await readBody(event)

    if (!productoIds || productoIds.length === 0) {
        throw createError({ statusCode: 400, message: 'Selecciona al menos un producto' })
    }

    // Desactivar menú anterior
    await prisma.menuDiario.updateMany({
        where: { activo: true },
        data: { activo: false }
    })

    // Crear nuevo menú diario
    const menu = await prisma.menuDiario.create({
        data: {
            activo: true,
            detalles: {
                create: productoIds.map((id: number) => ({
                    productoId: id,
                    disponible: true
                }))
            }
        },
        include: {
            detalles: {
                include: { producto: true }
            }
        }
    })

    return { ok: true, menu }
})