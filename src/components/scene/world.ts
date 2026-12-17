/** Convierte coordenadas de la arena (0-600 px) a coordenadas del mundo 3D (XZ). */
export const toWorld = (x: number, y: number): [number, number] => [(x - 300) / 100, (y - 300) / 100];
