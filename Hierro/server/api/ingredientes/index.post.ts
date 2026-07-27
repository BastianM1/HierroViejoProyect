export default defineEventHandler(async (event) => {
    const { productoId, materiaPrimaId, cantidad, unidadMedida } = await readBody(event)

    if (!productoId || !materiaPrimaId || !cantidad || !unidadMedida) {
        throw createError({ statusCode: 400, message: 'Todos los campos son obligatorios' })
    }

    const ingrediente = await prisma.ingrediente.create({
        data: {
            productoId: Number(productoId),
            materiaPrimaId: Number(materiaPrimaId),
            cantidad: Number(cantidad),
            unidadMedida
        }
    })

    return { ok: true, ingrediente }
})