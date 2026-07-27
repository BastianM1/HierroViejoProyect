export default defineEventHandler(async (event) => {
    const id = Number(getRouterParam(event, 'id'))
    const { cantidad, tipo, motivo } = await readBody(event)

    if (!cantidad || !tipo) {
        throw createError({ statusCode: 400, message: 'Cantidad y tipo son obligatorios' })
    }

    // Registrar el ajuste
    await prisma.ajusteStock.create({
        data: {
            materiaPrimaId: id,
            cantidad: Number(cantidad),
            tipo,
            motivo: motivo || null
        }
    })

    // Actualizar stock según tipo
    await prisma.materiaPrima.update({
        where: { id },
        data: {
            cantidadDisponible: tipo === 'entrada'
                ? { increment: Number(cantidad) }
                : { decrement: Number(cantidad) }
        }
    })

    return { ok: true }
})