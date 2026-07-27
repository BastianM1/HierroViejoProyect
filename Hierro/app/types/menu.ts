import type { Producto } from './producto'

export interface DetalleMenu {
    id: number
    menuId: number
    productoId: number
    disponible: boolean
    producto: Producto
}

export interface MenuDiario {
    id: number
    fecha: Date
    activo: boolean
    detalles: DetalleMenu[]
}
