import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const Deliverable = sequelize.define(
  'Deliverable',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    project_id: { type: DataTypes.INTEGER, allowNull: false },
    orden: { type: DataTypes.INTEGER, allowNull: false },
    nombre: { type: DataTypes.STRING(150), allowNull: false },
    descripcion: { type: DataTypes.TEXT, allowNull: true },
    fecha_limite: { type: DataTypes.DATEONLY, allowNull: false },
    peso: { type: DataTypes.INTEGER, allowNull: false },
    es_obligatorio: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    estado: { type: DataTypes.STRING(25), allowNull: false, defaultValue: 'pendiente' },
  },
  {
    tableName: 'deliverables',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  }
);

export default Deliverable;
