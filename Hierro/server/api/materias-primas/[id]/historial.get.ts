export default defineEventHandler(async (event) => {
    const id = Number(getRouterParam(event, 'id'))

    return await prisma.ajusteStock.findMany({
        where: { materiaPrimaId: id },
        orderBy: { fecha: 'desc' }
    })
})