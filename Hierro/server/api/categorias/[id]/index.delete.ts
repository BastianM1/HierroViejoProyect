export default defineEventHandler(async (event) => {
    const id = Number(getRouterParam(event, 'id'))

    await prisma.categoria.delete({ where: { id } })

    return { ok: true }
})