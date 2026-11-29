import { createContext, useContext } from 'react';
import catalogs from '../data/catalogs.json';

const DataContext = createContext();

// Solo los catálogos y plantillas son estáticos. Los datos de las historias
// se consultan y modifican mediante los servicios de Express y PostgreSQL.
const value = {
  careers: catalogs.careers,
  departments: catalogs.departments,
  academicDegrees: catalogs.academic_degrees,
  researchLines: catalogs.research_lines,
  deliveryPlanTemplates: catalogs.delivery_plan_templates,
  semester: catalogs.semester,
};

export function DataProvider({ children }) {
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  return useContext(DataContext);
}
