export default defineEventHandler(async (event) => {
    const id = Number(getRouterParam(event, 'id'))

    await prisma.materiaPrima.delete({ where: { id } })

    return { ok: true }
})