export default defineEventHandler(async (event) => {
    const id = Number(getRouterParam(event, 'id'))

    await prisma.usuario.delete({ where: { id } })

    return { ok: true }
})