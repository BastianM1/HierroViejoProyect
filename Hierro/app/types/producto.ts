import type { Categoria } from './categoria'
import type { Ingrediente } from './ingrediente'

export interface Producto {
    id: number
    nombre: string
    descripcion: string | null
    precio: number
    imagen: string
    activo: boolean
    categoriaId: number
    categoria: Categoria
    ingredientes: Ingrediente[]
}