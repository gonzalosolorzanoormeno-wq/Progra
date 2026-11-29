import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const Project = sequelize.define(
  'Project',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    codigo: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    titulo: { type: DataTypes.STRING(200), allowNull: false },
    linea_investigacion: { type: DataTypes.STRING(120), allowNull: false },
    carrera: { type: DataTypes.STRING(100), allowNull: false },
    resumen: { type: DataTypes.TEXT, allowNull: false },
    objetivos: { type: DataTypes.TEXT, allowNull: false },
    palabras_clave: { type: DataTypes.TEXT, allowNull: false },
    estado: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'propuesta' },
    motivo_estado: { type: DataTypes.TEXT, allowNull: true },
    advisor_id: { type: DataTypes.INTEGER, allowNull: true },
  },
  {
    tableName: 'projects',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

export default Project;
