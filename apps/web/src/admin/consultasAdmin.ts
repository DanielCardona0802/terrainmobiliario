import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Estado, InmuebleAdmin, InmuebleInput } from '@terra/schemas';
import { api } from '../lib/api';
import { claves } from '../lib/consultas';

export const useListaAdmin = () => useQuery({ queryKey: claves.adminLista, queryFn: api.admin.listar });

export const useCarruselAdmin = () => useQuery({ queryKey: ['admin', 'carrusel'], queryFn: api.admin.carrusel });

export const useInmuebleAdmin = (id?: string) =>
  useQuery({ queryKey: claves.adminInmueble(id ?? ''), queryFn: () => api.admin.obtener(id!), enabled: !!id });

/** Tras cada cambio: actualiza la ficha en caché e invalida listados (admin y público). */
function useAlGuardar() {
  const qc = useQueryClient();
  return (i: InmuebleAdmin) => {
    qc.setQueryData(claves.adminInmueble(i.id), i);
    void qc.invalidateQueries({ queryKey: claves.adminLista });
    void qc.invalidateQueries({ queryKey: claves.catalogo });
    void qc.invalidateQueries({ queryKey: claves.inmueble(i.id) });
  };
}

export function useGuardarInmueble(id?: string) {
  const alGuardar = useAlGuardar();
  return useMutation({
    mutationFn: (datos: InmuebleInput) => (id ? api.admin.actualizar(id, datos) : api.admin.crear(datos)),
    onSuccess: alGuardar,
  });
}

export function useCambiarEstado() {
  const alGuardar = useAlGuardar();
  return useMutation({
    mutationFn: ({ id, estado, nota }: { id: string; estado: Estado; nota?: string }) => api.admin.cambiarEstado(id, estado, nota),
    onSuccess: alGuardar,
  });
}

export function useFotos(id: string) {
  const alGuardar = useAlGuardar();
  return {
    subir: useMutation({ mutationFn: (f: File) => api.admin.subirFoto(id, f), onSuccess: alGuardar }),
    eliminar: useMutation({ mutationFn: (fotoId: string) => api.admin.eliminarFoto(id, fotoId), onSuccess: alGuardar }),
    ordenar: useMutation({ mutationFn: (ids: string[]) => api.admin.ordenarFotos(id, ids), onSuccess: alGuardar }),
  };
}

export function useDefinirCarrusel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => api.admin.definirCarrusel(ids),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin'] });
      void qc.invalidateQueries({ queryKey: claves.catalogo });
    },
  });
}
