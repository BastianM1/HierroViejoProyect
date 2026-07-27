export default defineEventHandler(async (event) => {
    const id = Number(getRouterParam(event, 'id'))

    const detalle = await prisma.detalleMenuDiario.findUnique({ where: { id } })

    if (!detalle) {
        throw createError({ statusCode: 404, message: 'Detalle no encontrado' })
    }

    await prisma.detalleMenuDiario.update({
        where: { id },
        data: { disponible: !detalle.disponible }
    })

    return { ok: true }
})