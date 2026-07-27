import type { Mesa } from './mesa'
import type { Producto } from './producto'

export interface DetallePedido {
    id: number
    cantidad: number
    observacion: string | null
    productoId: number
    pedidoId: number
    producto: Producto
}

export interface Pedido {
    id: number
    fecha: Date
    estado: string
    mesaId: number
    usuarioId: number
    mesa: Mesa
    usuario: { nombre: string }
    detalles: DetallePedido[]
}