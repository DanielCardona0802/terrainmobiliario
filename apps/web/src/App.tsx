import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorDeApi } from './lib/api';
import { AuthProvider } from './lib/auth/AuthContext';
import { LayoutPublico } from './components/Layout';
import { Cargando } from './components/comunes';
import Inicio from './pages/Inicio';
import NoEncontrada from './pages/NoEncontrada';

// Carga diferida: el visitante no descarga el código del admin.
const Propiedades = lazy(() => import('./pages/Propiedades'));
const Historico = lazy(() => import('./pages/Historico'));
const Inmueble = lazy(() => import('./pages/Inmueble'));
const Nosotros = lazy(() => import('./pages/Nosotros'));
const IngresosExtras = lazy(() => import('./pages/IngresosExtras'));
const Login = lazy(() => import('./admin/Login'));
const LayoutAdmin = lazy(() => import('./admin/LayoutAdmin'));
const Inventario = lazy(() => import('./admin/Inventario'));
const FormularioInmueble = lazy(() => import('./admin/FormularioInmueble'));
const Carrusel = lazy(() => import('./admin/Carrusel'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      // No reintentar errores del cliente (404, 401, 400): solo fallas de red o del servidor.
      retry: (n, e) => n < 2 && !(e instanceof ErrorDeApi && e.status >= 400 && e.status < 500),
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<Cargando />}>
            <Routes>
              <Route element={<LayoutPublico />}>
                <Route index element={<Inicio />} />
                <Route path="propiedades" element={<Propiedades />} />
                <Route path="historico" element={<Historico />} />
                <Route path="inmuebles/:id" element={<Inmueble />} />
                <Route path="nosotros" element={<Nosotros />} />
                <Route path="ingresos-extras" element={<IngresosExtras />} />
                <Route path="*" element={<NoEncontrada />} />
              </Route>
              <Route path="admin/login" element={<Login />} />
              <Route path="admin" element={<LayoutAdmin />}>
                <Route index element={<Inventario />} />
                <Route path="nuevo" element={<FormularioInmueble />} />
                <Route path="inmuebles/:id" element={<FormularioInmueble />} />
                <Route path="carrusel" element={<Carrusel />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
