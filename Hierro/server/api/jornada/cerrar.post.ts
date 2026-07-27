export default defineEventHandler(async () => {
    // Desactivar menú diario
    await prisma.menuDiario.updateMany({
        where: { activo: true },
        data: { activo: false }
    })

    // Cerrar pedidos que quedaron abiertos
    await prisma.pedido.updateMany({
        where: { estado: { not: 'cerrado' } },
        data: { estado: 'cerrado' }
    })

    return { ok: true, mensaje: 'Jornada cerrada correctamente' }
})