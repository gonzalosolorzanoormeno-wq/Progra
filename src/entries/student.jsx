import DataLoadError from '../components/DataLoadError';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';

import NoEncontrado from '../pages/public/NoEncontrado';
import ProtectedRole from '../components/ProtectedRole';
import { TfcProvider } from '../context/TfcContext';
import FooterStudent from '../partials/FooterStudent';
import CabeceraStudent from '../partials/CabeceraStudent';

import AlertasEntregables from '../pages/students/AlertasEntregables';
import DirectorioAsesores from '../pages/students/DirectorioAsesores';
import EquipoTrabajo from '../pages/students/EquipoTrabajo';
import FichaTrabajo from '../pages/students/FichaTrabajo';
import HistorialVersiones from '../pages/students/HistorialVersiones';
import MisTrabajos from '../pages/students/MisTrabajos';
import PlanEntregables from '../pages/students/PlanEntregables';
import RegistrarTrabajo from '../pages/students/RegistrarTrabajo';
import Retroalimentacion from '../pages/students/Retroalimentacion';
import VistaConsolidada from '../pages/students/VistaConsolidada';

import MiCuenta from '../pages/shared/MiCuenta';
import SustentacionPlaceholder from '../pages/shared/SustentacionPlaceholder';

function StudentLayout() {
  return (
    <ProtectedRole role="student">
      <CabeceraStudent />

      <main className="tfc-main">
        <div className="tfc-content-width">
          <DataLoadError />
          <Outlet />
        </div>
      </main>

      <FooterStudent />
    </ProtectedRole>
  );
}

function StudentRoutes() {
  return (
    <Routes>
      <Route path="/student" element={<StudentLayout />}>
        <Route index element={<Navigate to="trabajo" replace />} />
        <Route path="trabajo" element={<MisTrabajos />} />
        <Route path="trabajo/nuevo" element={<RegistrarTrabajo />} />
        <Route path="trabajo/editar" element={<RegistrarTrabajo edit />} />
        <Route path="trabajo/equipo" element={<EquipoTrabajo />} />
        <Route path="trabajo/ficha" element={<FichaTrabajo />} />
        <Route path="trabajo/consolidado" element={<VistaConsolidada />} />
        <Route path="directorio-asesores" element={<DirectorioAsesores />} />
        <Route path="entregables" element={<PlanEntregables />} />
        <Route path="alertas" element={<AlertasEntregables />} />
        <Route path="retroalimentacion" element={<Retroalimentacion />} />
        <Route path="historial/:id" element={<HistorialVersiones />} />
        <Route path="cuenta" element={<MiCuenta />} />
        <Route path="sustentacion" element={<SustentacionPlaceholder />} />
        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <TfcProvider>
      <StudentRoutes />
    </TfcProvider>
  );
}

const root = document.getElementById('root');

if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>
  );
}
