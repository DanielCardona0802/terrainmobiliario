import { useQuery } from '@tanstack/react-query';
import { api } from './api';

export const claves = {
  catalogo: ['catalogo'] as const,
  inmueble: (id: string) => ['inmueble', id] as const,
  adminLista: ['admin', 'inmuebles'] as const,
  adminInmueble: (id: string) => ['admin', 'inmueble', id] as const,
};

export const useCatalogo = () => useQuery({ queryKey: claves.catalogo, queryFn: ({ signal }) => api.catalogo(signal), staleTime: 60_000 });

export const useInmueble = (id: string) =>
  useQuery({ queryKey: claves.inmueble(id), queryFn: ({ signal }) => api.inmueble(id, signal), staleTime: 60_000 });
