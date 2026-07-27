export default defineEventHandler(async () => {
    const hoy = new Date()
    hoy.setHours(0, 0, 0, 0)

    return await prisma.menuDiario.findFirst({
        where: {
            fecha: { gte: hoy },
            activo: true
        },
        include: {
            detalles: {
                include: {
                    producto: {
                        include: { categoria: true }
                    }
                }
            }
        }
    })
})