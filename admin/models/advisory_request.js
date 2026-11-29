import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const AdvisoryRequest = sequelize.define(
  'AdvisoryRequest',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    project_id: { type: DataTypes.INTEGER, allowNull: false },
    advisor_id: { type: DataTypes.INTEGER, allowNull: false },
    mensaje_sustento: { type: DataTypes.TEXT, allowNull: false },
    estado: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'pendiente' },
    motivo_resolucion: { type: DataTypes.TEXT, allowNull: true },
    resolved_at: { type: DataTypes.DATE, allowNull: true },
  },
  {
    tableName: 'advisory_requests',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  }
);

export default AdvisoryRequest;
